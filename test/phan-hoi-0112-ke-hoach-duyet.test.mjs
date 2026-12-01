// Bài canh DUYỆT KẾ HOẠCH CỦA BÉ — phản hồi của trường 01/12 (Đ264a).
//
// Chạy bằng:  node test/phan-hoi-0112-ke-hoach-duyet.test.mjs   (TEST_PORT đổi được cổng)
//
// Phiếu 1: "Tài khoản quản lý 1 cơ sở hiệu trưởng tạo cho lại không thể duyệt
// kế hoạch của học sinh cơ sở mình" — màn báo "Phần này do chính tài khoản của
// anh/chị lập". Nguyên nhân: người lập của một phần là người LƯU ĐẦU TIÊN, giữ
// nguyên qua mọi lần sửa và cả lúc gửi duyệt. Quản lý đặt sẵn kế hoạch chung cho
// cả nhóm, cô sửa rồi gửi — quản lý vẫn bị coi là người lập, không duyệt được.
// Luật chống tự duyệt nay so với NGƯỜI GỬI DUYỆT bản ấy.
//
// Phiếu 5: cô gửi duyệt thì quản lý phải nhận chuông (không chỉ huy hiệu đỏ);
// quản lý duyệt / gửi lại thì cô nhận chuông, và gia đình nhận tin khi phần kế
// hoạch được duyệt — mang mã bé để nhà hai con mở đúng bé, không gửi lặp, không
// lộ phần nháp của cô.
import path from 'path';
import Database from 'better-sqlite3';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, HOM_NAY,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('phan-hoi-0112-ke-hoach-duyet');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe', 'hanhtrinh']);
const CSDL = path.join(DIR, 'school.db');
const mkHT = taoQuanTri(DIR, 'Hiệu Trưởng', 'hieutruong');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 7800), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
async function vao(u, m) {
  const d = await login(u, m);
  await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
  return (await login(u, 'quantri2026')).cookie;
}
const doc = (sql, ...ts) => {
  const c = new Database(CSDL, { readonly: true });
  try { return c.prepare(sql).all(...ts); } finally { c.close(); }
};
const THANG = HOM_NAY().slice(0, 7);
const chuongNv = (userId, loai) => doc('SELECT * FROM thongbao_nv WHERE userId = ? AND loai = ?', userId, loai);
const tinGiaDinh = (studentId) => doc("SELECT * FROM thongbao_be WHERE studentId = ? AND loai = 'ke-hoach'", studentId);

try {
  const HT = await vao('hieutruong', mkHT);
  // Đúng đường của trường: hiệu trưởng tạo tài khoản quản lý cơ sở trên màn hình.
  const tao = (body) => req('POST', '/api/admin/managers', { cookie: HT, body });
  const r1 = await tao({ name: 'Quản Lý CS1', username: 'quanly.cs1', chucVu: 'quanly-coso', campusId: 'cs1' });
  const r2 = await tao({ name: 'Quản Lý CS2', username: 'quanly.cs2', chucVu: 'quanly-coso', campusId: 'cs2' });
  check('đối chứng — hiệu trưởng tạo được hai quản lý cơ sở', r1.status === 201 && r2.status === 201, [r1.data, r2.data]);
  const QL = await vao('quanly.cs1', r1.data.temporaryPassword);
  const QL2 = await vao('quanly.cs2', r2.data.temporaryPassword);
  const ID = {
    HT: doc("SELECT id FROM users WHERE username = 'hieutruong'")[0].id,
    QL: r1.data.id, QL2: r2.data.id,
  };
  const GV = (await login('giaovien', '123456')).cookie;       // t1 — cô phụ trách c1 (cơ sở 1)
  const GVNN = (await login('giaovien.nn', '123456')).cookie;  // t5 — cô nước ngoài của c1
  const PH = (await login('ph.tuan', '123456')).cookie;        // bố s4 (c1) và s8 (c2): nhà hai con

  const dm = (await req('GET', '/api/kehoachbe/bai-hoc', { cookie: GV })).data || {};
  const bai = (goc) => (dm.baiHoc || []).find(b => b.gocLinhVuc === goc);
  const thapHong = bai('giac-quan');
  const toan = bai('toan');
  const colours = bai('cambridge');
  const keCua = async (sid) => (((await req('GET', `/api/kehoachbe?classId=c1&thang=${THANG}`, { cookie: GV })).data || {}).danhSach || [])
    .find(x => x.studentId === sid)?.ke || null;
  const luu = (cookie, ct, sid, baiHoc, muc = []) => req('PUT', '/api/kehoachbe', {
    cookie, body: { classId: 'c1', thang: THANG, chuongTrinh: ct, danhSach: [{ studentId: sid, baiHoc, muc }] },
  });
  const gui = (cookie, ct, sid) => req('POST', '/api/kehoachbe/gui-duyet', {
    cookie, body: { classId: 'c1', thang: THANG, studentId: sid, chuongTrinh: ct },
  });
  const duyet = (cookie, keId, ct, quyetDinh = 'da-duyet', yKienDuyet = '') => req('POST', '/api/kehoachbe/duyet', {
    cookie, body: { quyetDinh, yKienDuyet, phan: [{ keId, chuongTrinh: ct }] },
  });

  // =========================================================================
  console.log('\n[1] Phiếu 1 — quản lý đặt sẵn kế hoạch chung, cô sửa và gửi, quản lý duyệt được');
  {
    const dat = await req('POST', '/api/kehoachbe/dat-ca-nhom', { cookie: QL, body: {
      classId: 'c1', thang: THANG, chuongTrinh: 'chu-nhiem', baiHoc: [{ baiHocId: thapHong.id, nhan: 'hoc-moi' }] } });
    check('đối chứng — quản lý cơ sở 1 đặt kế hoạch chung cho cả nhóm', dat.status === 200 && dat.data.daDat >= 1, dat.data);
    const sua = await luu(GV, 'chu-nhiem', 's4', [{ baiHocId: thapHong.id, nhan: 'hoc-moi' }, { baiHocId: toan.id, nhan: 'hoc-moi' }]);
    check('cô sửa kế hoạch của bé s4', sua.status === 200 && sua.data.daLuu === 1, sua.data);
    const g = await gui(GV, 'chu-nhiem', 's4');
    check('cô gửi duyệt', g.status === 200 && g.data.daGui === 1, g.data);

    const cd = (await req('GET', `/api/kehoachbe/cho-duyet?ky=thang&moc=${THANG}`, { cookie: QL })).data || {};
    const dong = (cd.nhom || []).flatMap(n => n.ds).find(x => x.studentId === 's4' && x.chuongTrinh === 'chu-nhiem');
    check('màn duyệt của quản lý: phần của bé s4 KHÔNG bị đánh là "của chính mình"', dong && dong.laCuaToi === false, dong);
    check('…và ghi đúng cô đã gửi', dong && /Mai Anh/.test(dong.coLapTen || ''), dong && dong.coLapTen);

    const k = await keCua('s4');
    const d = await duyet(QL, k.id, 'chu-nhiem');
    check('QUẢN LÝ CƠ SỞ 1 DUYỆT ĐƯỢC (200)', d.status === 200 && d.data.so === 1, d.data);
  }

  // =========================================================================
  console.log('\n[2] Người gửi duyệt là chính quản lý thì vẫn không tự duyệt — và câu báo nói rõ ai');
  {
    await luu(QL, 'the-chat', 's5', [{ baiHocId: bai('the-chat').id, nhan: 'hoc-moi' }]);
    const g = await gui(QL, 'the-chat', 's5');
    check('đối chứng — quản lý lập giúp và gửi duyệt phần Thể chất của bé s5', g.status === 200 && g.data.daGui === 1, g.data);
    const k = await keCua('s5');
    const tu = await duyet(QL, k.id, 'the-chat');
    check('quản lý tự duyệt bản chính mình gửi → 403', tu.status === 403, tu.status);
    check('câu báo nêu tên người gửi, tên bé và phần', /Quản Lý CS1/.test(tu.data?.error || '')
      && /Đỗ Khánh Vy/.test(tu.data?.error || '') && /Thể chất/.test(tu.data?.error || ''), tu.data);
    // Phiếu 5 + "nhờ một quản lý khác": bản quản lý gửi phải tới chuông người duyệt được.
    check('hiệu trưởng (người duyệt được) nhận chuông bản quản lý gửi', chuongNv(ID.HT, 'ke-hoach-gui').some(r => /Quản Lý CS1/.test(r.noiDung)),
      chuongNv(ID.HT, 'ke-hoach-gui'));
    check('quản lý tự gửi không tự nhận chuông của chính mình', !chuongNv(ID.QL, 'ke-hoach-gui').some(r => /Quản Lý CS1/.test(r.noiDung)),
      chuongNv(ID.QL, 'ke-hoach-gui'));
    const ht = await duyet(HT, k.id, 'the-chat');
    check('hiệu trưởng duyệt giúp được', ht.status === 200, ht.data);
  }

  // =========================================================================
  console.log('\n[3] Phiếu 5 — cô gửi duyệt: chuông tới quản lý duyệt được bé đó');
  {
    check('quản lý cơ sở 1 có chuông "kế hoạch chờ duyệt" từ lượt gửi của cô',
      chuongNv(ID.QL, 'ke-hoach-gui').some(r => /Mai Anh/.test(r.noiDung)), chuongNv(ID.QL, 'ke-hoach-gui'));
    check('quản lý cơ sở 2 không có', chuongNv(ID.QL2, 'ke-hoach-gui').length === 0, chuongNv(ID.QL2, 'ke-hoach-gui'));
    const ds = (await req('GET', '/api/notifications/rieng-nv', { cookie: QL })).data || [];
    check('dòng ấy hiện trong chuông của quản lý (đường màn hình đọc)', ds.some(x => x.loai === 'ke-hoach-gui'), ds.map(x => x.loai));
  }

  // =========================================================================
  console.log('\n[4] Duyệt → chuông tới cô của phần đó; gia đình nhận tin mang mã bé');
  {
    check('cô đã gửi (t1) có chuông "đã được duyệt"', chuongNv('t1', 'ke-hoach-duyet').some(r => /Vũ Đức Anh/.test(r.noiDung)),
      chuongNv('t1', 'ke-hoach-duyet'));
    check('cô cùng phụ trách phần Montessori của nhóm (t3) cũng được báo', chuongNv('t3', 'ke-hoach-duyet').some(r => /Vũ Đức Anh/.test(r.noiDung)),
      chuongNv('t3', 'ke-hoach-duyet'));
    check('cô nước ngoài (phần khác) không bị làm phiền', !chuongNv('t5', 'ke-hoach-duyet').some(r => /Vũ Đức Anh/.test(r.noiDung)),
      chuongNv('t5', 'ke-hoach-duyet'));

    const tin = tinGiaDinh('s4');
    check('gia đình bé s4 nhận MỘT tin "kế hoạch đã duyệt"', tin.length === 1, tin);
    check('tin mang mã bé: mở Hành trình của đúng bé', tin[0] && tin[0].hash === '#/hanhtrinh/s4', tin[0]);
    check('tin nêu tên bé và phần đã duyệt', tin[0] && /Vũ Đức Anh/.test(tin[0].tieuDe + tin[0].noiDung) && /Montessori/.test(tin[0].noiDung), tin[0]);
    const ds = (await req('GET', '/api/notifications/rieng-be', { cookie: PH })).data || [];
    check('bố bé thấy tin trong chuông', ds.some(x => x.loai === 'ke-hoach' && x.studentId === 's4'), ds.map(x => x.loai));
    const ht = (await req('GET', '/api/hanhtrinh?studentId=s4', { cookie: PH })).data || {};
    check('đối chứng — mở theo tin: Hành trình của bé s4 có bài vừa duyệt',
      JSON.stringify(ht.baiThangNay || ht.baiThangNayTheoMuc || []).includes(toan.ten), Object.keys(ht));
    check('nhà khác (mẹ s1) không nhận tin về bé s4', !doc("SELECT * FROM thongbao_be WHERE loai = 'ke-hoach' AND studentId <> 's4' AND studentId <> 's5'").length);
  }

  // =========================================================================
  console.log('\n[5] Không lộ nháp, không báo khi gửi lại, không gửi lặp khi duyệt lại');
  {
    // Cô nước ngoài lưu nháp phần Cambridge của s4 (dữ liệu lớp 1 — không bao giờ sang gia đình).
    const nn = await luu(GVNN, 'nuoc-ngoai', 's4', [{ baiHocId: colours.id, nhan: 'hoc-moi' }],
      [{ gocLinhVuc: 'cambridge', noiDung: 'NHAP-RIENG-CUA-CO-NN' }]);
    check('đối chứng — cô nước ngoài lưu nháp phần Cambridge', nn.status === 200, nn.data);

    // Phần Montessori của s6: cô gửi → quản lý gửi lại kèm lý do.
    await luu(GV, 'chu-nhiem', 's6', [{ baiHocId: thapHong.id, nhan: 'hoc-moi' }], [{ gocLinhVuc: 'toan', noiDung: 'Đếm tới 5' }]);
    await gui(GV, 'chu-nhiem', 's6');
    const k6 = await keCua('s6');
    const tra = await duyet(QL, k6.id, 'chu-nhiem', 'tra-lai', 'LY-DO-NOI-BO ghi rõ bộ nào');
    check('đối chứng — quản lý gửi lại phần của s6', tra.status === 200, tra.data);
    check('cô được báo "gửi lại để sửa"', chuongNv('t1', 'ke-hoach-tra-lai').some(r => /Hoàng Gia Bảo/.test(r.noiDung)));
    check('gửi lại KHÔNG báo gia đình', tinGiaDinh('s6').length === 0, tinGiaDinh('s6'));

    // s4: đề xuất sửa → đồng ý (mở lại) → cô gửi lại → quản lý duyệt lần hai.
    const k4 = await keCua('s4');
    const dx = await req('POST', `/api/kehoachbe/${k4.id}/de-xuat`, { cookie: GV, body: { chuongTrinh: 'chu-nhiem', lyDo: 'Bé cần ôn thêm' } });
    check('đối chứng — cô đề xuất sửa', dx.status === 201, dx.data);
    const dxId = dx.data?.deXuat?.id;
    const dy = await req('POST', `/api/kehoachbe/de-xuat/${dxId}/duyet`, { cookie: QL, body: { quyetDinh: 'da-duyet' } });
    check('đối chứng — quản lý đồng ý, phần mở lại', dy.status === 200, dy.data);
    await luu(GV, 'chu-nhiem', 's4', [{ baiHocId: thapHong.id, nhan: 'on-tap' }, { baiHocId: toan.id, nhan: 'hoc-moi' }]);
    await gui(GV, 'chu-nhiem', 's4');
    const lan2 = await duyet(QL, k4.id, 'chu-nhiem');
    check('duyệt lần hai được (200)', lan2.status === 200, lan2.data);
    check('gia đình vẫn chỉ có MỘT tin cho phần ấy — không gửi lặp', tinGiaDinh('s4').length === 1, tinGiaDinh('s4'));

    const moiTin = JSON.stringify(doc("SELECT tieuDe, noiDung FROM thongbao_be WHERE loai = 'ke-hoach'"));
    check('không tin gia đình nào chứa nháp của cô hay lý do nội bộ',
      !moiTin.includes('NHAP-RIENG-CUA-CO-NN') && !moiTin.includes('LY-DO-NOI-BO'), moiTin);
  }
} catch (err) {
  check('bài chạy không lỗi', false, err.stack || err.message);
} finally {
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
