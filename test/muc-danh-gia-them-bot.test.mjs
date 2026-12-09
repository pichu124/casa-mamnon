// Bài canh BỘ MỨC ĐÁNH GIÁ nhà trường tự thêm / bớt (Đ271, chủ dự án 02/12).
//
// Chạy bằng:  node test/muc-danh-gia-them-bot.test.mjs
//
// *"để cho có quyền tự thêm tự bớt và diễn giải (cả ký tự và diễn giải) nhưng
// vẫn k vi phạm quy tắc 2 là đánh giá xếp loại trẻ"*.
//
// Bài này chốt:
//   1. Trường không đổi gì: năm mức như cũ.
//   2. Chỉ ban giám hiệu ghi được bộ mức; quản lý cơ sở, văn phòng, cô, gia đình 403.
//   3. Mức mới "HT — Hoàn thành" dùng được ở Kế hoạch của bé, Hành trình, Báo
//      cáo học tập (Thang mức độ + chữ quy ước điền sẵn) và Xuất báo cáo Excel;
//      và là một NHẬN ĐỊNH — kéo theo việc làm tiếp (QUY TẮC 5).
//   4. Bớt = ẩn: bản cũ vẫn ra đúng chữ, ô mang sẵn mức ấy vẫn lưu lại được,
//      ô chọn mới thì không nhận nó; dữ liệu không mất; hiện lại được.
//   5. "Chưa quan sát thấy" không ẩn được, không rơi khỏi bộ (QUY TẮC 2).
//   6. Chữ xếp loại / chê bé / con số / phần trăm bị chặn ở nhãn, ký tự, diễn
//      giải; số mức 2–8; ký tự và chữ không trùng; màu không đỏ, không cam.
import path from 'path';
import { createRequire } from 'module';
import {
  GOC, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, khoaVaoCoSo, datChucVu, HOM_NAY,
} from './_chung.mjs';

const require = createRequire(import.meta.url);
const Database = require(path.join(GOC, 'node_modules', 'better-sqlite3'));
const xlsx = require(path.join(GOC, 'lib', 'xlsx.js'));

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('muc-danh-gia-them-bot');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe', 'hanhtrinh', 'baocaohoctap', 'xuatbaocao']);
const mk = {
  ht: taoQuanTri(DIR, 'Hiệu Trưởng Đ271', 'mdg_ht'),
  ql: taoQuanTri(DIR, 'Quản Lý CS1 Đ271', 'mdg_ql'),
  vp: taoQuanTri(DIR, 'Văn Phòng CS1 Đ271', 'mdg_vp'),
};
datChucVu(DIR, 'mdg_ht', 'hieu-truong');
khoaVaoCoSo(DIR, 'mdg_ql', 'cs1'); datChucVu(DIR, 'mdg_ql', 'quanly-coso');
khoaVaoCoSo(DIR, 'mdg_vp', 'cs1'); datChucVu(DIR, 'mdg_vp', 'vanphong-coso');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 9711), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

async function vao(u, m) {
  const d = await login(u, m);
  await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
  return (await login(u, 'quantri2026')).cookie;
}
function sql(fn) {
  const c = new Database(path.join(DIR, 'school.db'));
  c.pragma('busy_timeout = 5000');
  try { return fn(c); } finally { c.close(); }
}
async function tai(duong, cookie) {
  const r = await fetch(sv.BASE + duong, { headers: { Cookie: cookie } });
  const buf = Buffer.from(await r.arrayBuffer());
  return { status: r.status, bang: r.status === 200 ? xlsx.doc(buf) : [] };
}
const chuTep = (t) => (t.bang || []).map(b => b.hang.map(h => (h || []).join('\t')).join('\n')).join('\n');

const HOM = HOM_NAY();
const THANG = HOM.slice(0, 7);
const MAU_XAU = /red|orange|danger|warning/;

try {
  const HT = await vao('mdg_ht', mk.ht);
  const QL = await vao('mdg_ql', mk.ql);
  const VP = await vao('mdg_vp', mk.vp);
  const GV = (await login('giaovien', '123456')).cookie;   // cô nhóm c1
  const PH = (await login('phuhuynh', '123456')).cookie;

  const doc = async (ck = HT) => (await req('GET', '/api/admin/nhan-danh-gia', { cookie: ck })).data || {};
  const ghi = (boMuc, ck = HT) => req('PUT', '/api/admin/nhan-danh-gia/bo-muc', { cookie: ck, body: { boMuc } });
  const gui = (ds) => ds.map(m => ({ ma: m.ma, kyTu: m.kyTu, nhan: m.nhan, dienGiai: m.dienGiai, an: m.an }));
  const theoMa = (ds) => Object.fromEntries((ds || []).map(m => [m.ma, m]));

  // =========================================================================
  console.log('\n[1] Trường không đổi gì: năm mức như cũ, có ký tự và diễn giải');
  let goc;
  {
    const d = await doc();
    goc = d.boMuc || [];
    check('năm mức, đúng năm mã, đúng thứ tự',
      goc.map(m => m.ma).join(',') === 'chua-day,chua-quan-sat-thay,dang-hinh-thanh,da-vung,vuot-troi', goc.map(m => m.ma));
    check('ký tự quy ước của tờ giấy trường: NA N W S M', goc.map(m => m.kyTu).join(' ') === 'NA N W S M', goc.map(m => m.kyTu));
    check('không mức nào đang ẩn', goc.every(m => m.an === false));
    check('"Chưa quan sát thấy" có câu diễn giải nói rõ không phải con không làm được',
      /không phải con không làm được/.test(theoMa(goc)['chua-quan-sat-thay']?.dienGiai || ''), theoMa(goc)['chua-quan-sat-thay']);
    check('màn có giới hạn để nhắc trước (2–8 mức, ký tự ≤ 4, diễn giải ≤ 200)',
      d.gioiHan?.soMucHien?.itNhat === 2 && d.gioiHan?.soMucHien?.nhieuNhat === 8 && d.gioiHan?.kyTu === 4 && d.gioiHan?.dienGiai === 200, d.gioiHan);
    const ke = (await req('GET', '/api/kehoachbe?classId=c1', { cookie: GV })).data || {};
    check('Kế hoạch của bé vẫn đúng năm mức', (ke.mucDo || []).map(m => m.chuCai).join(' ') === 'NA N W S M', ke.mucDo);
  }

  // =========================================================================
  console.log('\n[2] Quyền ghi bộ mức: ban giám hiệu được, người khác 403');
  {
    const ds = gui(goc);
    for (const [ten, ck] of [['quản lý cơ sở', QL], ['văn phòng cơ sở', VP], ['cô', GV], ['gia đình', PH]]) {
      const r = await ghi(ds, ck);
      check(`${ten} KHÔNG ghi được bộ mức (403)`, r.status === 403, r.status);
    }
    check('quản lý cơ sở vẫn XEM được bộ mức, kể cả diễn giải', ((await doc(QL)).boMuc || []).length === 5);
    const r = await ghi(ds);
    check('hiệu trưởng ghi được (gửi lại nguyên bộ)', r.status === 200, r.data);
  }

  // =========================================================================
  console.log('\n[3] Thêm mức "HT — Hoàn thành"');
  let HT_MA;
  {
    const r = await ghi([...gui(goc), { kyTu: 'HT', nhan: 'Hoàn thành', dienGiai: 'Con tự làm trọn việc này theo cách của mình.' }]);
    check('thêm được mức mới', r.status === 200, r.data);
    const moi = (r.data?.boMuc || []).find(m => m.kyTu === 'HT');
    HT_MA = moi?.ma;
    check('mức mới có MÃ mới ổn định, không trùng năm mã cũ', /^muc_[a-z0-9]+$/.test(HT_MA || ''), moi);
    check('mức mới màu trung tính', moi?.mau === 'gray', moi?.mau);
    const doi = await ghi((r.data.boMuc || []).map(m => (m.ma === HT_MA ? { ...m, nhan: 'Đã hoàn thành' } : m)));
    check('đổi chữ của mức mới KHÔNG đổi mã', (doi.data?.boMuc || []).some(m => m.ma === HT_MA && m.nhan === 'Đã hoàn thành'), doi.data);
    await ghi((doi.data.boMuc || []).map(m => (m.ma === HT_MA ? { ...m, nhan: 'Hoàn thành' } : m)));
  }

  // =========================================================================
  console.log('\n[4] Kế hoạch của bé: HT có trong ô chọn và lưu được');
  const dm = (await req('GET', '/api/kehoachbe/bai-hoc', { cookie: GV })).data.baiHoc;
  const bai = (ten) => dm.find(b => b.ten === ten);
  const [thapHong, rotNuoc] = [bai('Tháp hồng'), bai('Rót nước')];
  check('đối chứng — danh mục có bài mẫu', !!thapHong && !!rotNuoc);
  async function lapKe(studentId, baiHoc) {
    await req('PUT', '/api/kehoachbe', { cookie: GV, body: { classId: 'c1', thang: THANG, danhSach: [{ studentId, baiHoc }] } });
    return ((await req('GET', `/api/kehoachbe?classId=c1&thang=${THANG}`, { cookie: GV })).data.danhSach || [])
      .find(x => x.studentId === studentId).ke;
  }
  const nhinLai = (ke, ds) => req('PUT', '/api/kehoachbe/nhin-lai', { cookie: GV, body: { id: ke.id, baiHoc: ds } });
  const dongBai = (ke, id) => ke.baiHoc.find(b => b.baiHocId === id).id;
  const ke1 = await lapKe('s1', [{ baiHocId: thapHong.id, nhan: 'hoc-moi' }]);
  const ke3 = await lapKe('s3', [{ baiHocId: rotNuoc.id, nhan: 'on-tap' }]);
  {
    const d = (await req('GET', `/api/kehoachbe?classId=c1&thang=${THANG}`, { cookie: GV })).data || {};
    const ht = (d.mucDo || []).find(m => m.ma === HT_MA);
    check('màn nhìn lại nhận HT kèm ký tự và diễn giải', ht?.chuCai === 'HT' && ht?.ten === 'Hoàn thành' && /trọn việc/.test(ht?.dienGiai || ''), ht);
    // Từ 09/12 (mục 9) nhìn lại cuối tháng theo THANG CỦA CHƯƠNG TRÌNH; mức
    // trường thêm vào bộ chung nằm ngoài thang Montessori nên không chọn MỚI
    // được ở đây (thêm mức cho Kế hoạch là việc của thang theo chương trình).
    // Bản đã lưu HT trước ngày đổi thang vẫn đọc ra chữ và lưu lại được —
    // phần còn lại của bài (báo cáo, Excel) đọc chính bản ấy.
    const moiHt = await nhinLai(ke1, [{ id: dongBai(ke1, thapHong.id), mucDo: HT_MA, tiepTuc: '' }]);
    check('mức bộ chung ngoài thang Montessori: chọn MỚI ở Kế hoạch → 400', moiHt.status === 400, moiHt.data);
    sql(c => c.prepare(`INSERT INTO kehoachbe_bai_muc_do (mucBaiId, mucDo, tiepTuc, nguoiGhi, capNhatLuc)
                        VALUES (?, ?, '', 't1', ?)`).run(dongBai(ke1, thapHong.id), HT_MA, new Date().toISOString()));
    const r = await nhinLai(ke1, [{ id: dongBai(ke1, thapHong.id), mucDo: HT_MA, tiepTuc: '' }]);
    check('bài đang mang sẵn HT (bản cũ): gửi lại nguyên vẫn lưu được', r.status === 200, r.data);
    const r3 = await nhinLai(ke3, [{ id: dongBai(ke3, rotNuoc.id), mucDo: 'vuot-troi', tiepTuc: '' }]);
    check('đối chứng — bé s3 nhìn lại bằng "Vượt trội" (sẽ ẩn ở mục [7])', r3.status === 200, r3.data);
    const sau = ((await req('GET', `/api/kehoachbe?classId=c1&thang=${THANG}`, { cookie: GV })).data.danhSach || [])
      .find(x => x.studentId === 's1').ke.baiHoc[0];
    check('đọc lại ra đúng mã HT', sau.mucDo === HT_MA, sau);
    const la = await nhinLai(ke1, [{ id: dongBai(ke1, thapHong.id), mucDo: 'xuat-sac', tiepTuc: '' }]);
    check('mã lạ ngoài bộ mức vẫn bị từ chối', la.status === 400, la.status);
  }

  // =========================================================================
  console.log('\n[5] Hành trình: HT là một nhận định — phải kèm việc làm tiếp');
  let qsVt;
  {
    const ds = ((await req('GET', '/api/hanhtrinh?studentId=s1', { cookie: GV })).data || {}).trangThai || [];
    check('Hành trình gửi HT cho màn của cô', ds.some(t => t.ma === HT_MA && t.ten === 'Hoàn thành'), ds.map(t => t.ma));
    const q = (await req('POST', '/api/hanhtrinh', { cookie: GV, body: { studentId: 's1', moTa: 'Bé tự xếp tháp hồng.' } })).data;
    const thieu = await req('PUT', `/api/hanhtrinh/${q.id}`, { cookie: GV, body: { linhVuc: 'nhan-thuc', trangThai: HT_MA } });
    check('chọn HT mà không ghi việc làm tiếp → từ chối (QUY TẮC 5)', thieu.status === 400 && /ở lớp cô làm gì tiếp/.test(thieu.data?.error || ''), thieu);
    const du = await req('PUT', `/api/hanhtrinh/${q.id}`, { cookie: GV, body: { linhVuc: 'nhan-thuc', trangThai: HT_MA, oLopLamGi: 'Mời bé xếp tháp nhắm mắt' } });
    check('có việc làm tiếp thì lưu được HT', du.status === 200 && du.data?.trangThai === HT_MA, du.data);
    qsVt = (await req('POST', '/api/hanhtrinh', { cookie: GV, body: { studentId: 's1', moTa: 'Bé rót nước không đổ.' } })).data;
    const vt = await req('PUT', `/api/hanhtrinh/${qsVt.id}`, { cookie: GV, body: { linhVuc: 'the-chat', trangThai: 'vuot-troi', oLopLamGi: 'Cho bé rót bình to hơn' } });
    check('đối chứng — một quan sát "Vượt trội" (sẽ ẩn ở mục [7])', vt.status === 200, vt.data);
  }

  // =========================================================================
  console.log('\n[6] Báo cáo học tập (Thang mức độ, chữ điền sẵn) và Xuất báo cáo Excel');
  let ban1;
  let ban3;
  {
    const mauGv = (await req('GET', '/api/baocaohoctap/mau', { cookie: GV })).data || {};
    check('câu "Thang mức độ" nhận HT', (mauGv.muc || []).some(m => m.ma === HT_MA && m.chuCai === 'HT'), mauGv.muc);
    const mau = await req('POST', '/api/baocaohoctap/mau', { cookie: HT, body: {
      loai: 'thang', ten: 'Báo cáo tháng Đ271', tuThang: 0, denThang: 72,
      dong: [
        { nhom: 'II. NHẬN THỨC', tieuDe: 'Giác quan', kieu: 'chu', gocLinhVuc: 'giac-quan' },
        { nhom: 'II. NHẬN THỨC', tieuDe: 'Thực hành cuộc sống', kieu: 'chu', gocLinhVuc: 'thuc-hanh-cuoc-song' },
        { nhom: 'III. THANG', tieuDe: 'Tự phục vụ', kieu: 'muc' },
      ] } });
    check('đối chứng — tạo được mẫu có câu Thang mức độ', !!mau.data?.mau?.id, mau.data);
    const moBan = async (studentId) => (await req('POST', '/api/baocaohoctap/ban', { cookie: GV, body: {
      studentId, mauId: mau.data.mau.id, tuNgay: `${THANG}-01`, denNgay: HOM } })).data.ban;
    ban1 = await moBan('s1');
    const chu = (ban1.dong || []).map(d => d.chu).join('\n');
    check('chữ điền sẵn mang ký tự HT cạnh bài', /• Tháp hồng \(học mới · HT\)/.test(chu), chu);
    check('và dòng chú giải đọc chữ mới: "HT = hoàn thành"', /HT = hoàn thành/.test(chu), chu);
    // Trước 02/12: bản có mức HT mà chưa ghi việc làm tiếp thì KHÔNG gửi được
    // (400). Chủ dự án bỏ luật chặn gửi QUY TẮC 5 riêng ở báo cáo học tập 02/12
    // (Đ270), lý do: "hành động đó đã được cô ghi rõ ở trong ảnh hay nhận xét
    // trong hành trình của bé rồi" — QUY TẮC 5 ở Hành trình (mục trên) giữ
    // nguyên. Thử trên bản của s4 để bản của s1 còn là nháp cho các mục sau.
    const ban4 = await moBan('s4');
    const o4 = (ban4.dong || []).find(d => d.kieu === 'muc');
    await req('PUT', `/api/baocaohoctap/ban/${ban4.id}`, { cookie: GV, body: { o: [{ dongId: o4.id, muc: HT_MA }] } });
    const g = await req('POST', `/api/baocaohoctap/ban/${ban4.id}/gui`, { cookie: GV, body: {} });
    check('bản có mức HT, chưa ghi việc làm tiếp → gửi duyệt được (chủ dự án bỏ luật chặn ở báo cáo 02/12)',
      g.status === 200 && g.data?.choDuyet === true, g);
    const oMuc = (ban1.dong || []).find(d => d.kieu === 'muc');
    const luu = await req('PUT', `/api/baocaohoctap/ban/${ban1.id}`, { cookie: GV, body: { o: [{ dongId: oMuc.id, muc: HT_MA }] } });
    check('ô Thang mức độ lưu được HT', luu.status === 200 && luu.data.ban.dong.find(d => d.id === oMuc.id)?.muc === HT_MA, luu.data);
    ban3 = await moBan('s3');
    const o3 = (ban3.dong || []).find(d => d.kieu === 'muc');
    const l3 = await req('PUT', `/api/baocaohoctap/ban/${ban3.id}`, { cookie: GV, body: { o: [{ dongId: o3.id, muc: 'vuot-troi' }] } });
    check('đối chứng — bản của s3 chấm "Vượt trội" (sẽ ẩn ở mục [7])', l3.status === 200, l3.data);

    const ke = await tai(`/api/xuatbaocao/kehoach-be?pham=be&studentId=s1&thang=${THANG}`, HT);
    const dong = ((ke.bang[0] || {}).hang || []).find(h => (h || []).includes('Tháp hồng')) || [];
    check('Excel Kế hoạch của bé: cột nhìn lại ghi HT', ke.status === 200 && dong.includes('HT'), dong);
    check('và trang Chú giải có HT — Hoàn thành kèm diễn giải', /HT\tHoàn thành — Con tự làm trọn việc/.test(chuTep(ke)), chuTep(ke).slice(-600));
    const bc = await tai(`/api/xuatbaocao/baocao-hoctap?pham=be&studentId=s1&loai=thang&thang=${THANG}`, HT);
    check('Excel Báo cáo học tập: ô Thang mức độ ghi "Hoàn thành (HT)"', /Hoàn thành \(HT\)/.test(chuTep(bc)), chuTep(bc).slice(0, 600));
  }

  // =========================================================================
  console.log('\n[7] BỚT = ẨN: bản cũ giữ chữ, ô chọn mới không nhận, dữ liệu còn, hiện lại được');
  {
    const cu = (await doc()).boMuc;
    const r = await ghi(cu.map(m => (m.ma === 'vuot-troi' ? { ...m, an: true } : m)));
    check('ẩn được "Vượt trội"', r.status === 200 && theoMa(r.data.boMuc)['vuot-troi']?.an === true, r.data);
    check('mức đã ẩn VẪN nằm trong bộ (không xoá)', (r.data.boMuc || []).length === 6, (r.data.boMuc || []).map(m => m.ma));

    const ke = (await req('GET', `/api/kehoachbe?classId=c1&thang=${THANG}`, { cookie: GV })).data || {};
    const vt = (ke.mucDo || []).find(m => m.ma === 'vuot-troi');
    check('màn của cô vẫn tra ra chữ "Vượt trội" cho bản cũ, kèm cờ đã ẩn', vt?.ten === 'Vượt trội' && vt?.an === true, vt);
    const giu = await nhinLai(ke3, [{ id: dongBai(ke3, rotNuoc.id), mucDo: 'vuot-troi', tiepTuc: '' }]);
    check('ô ĐANG MANG mức đã ẩn: gửi lại nguyên vẫn lưu được (bản cũ không vỡ)', giu.status === 200, giu.data);
    // Kế hoạch của bé theo thang Montessori (09/12): mức đã ẩn ở THANG ấy là
    // "Đã vững" (S) — chọn mới thì từ chối, như luật bớt = ẩn của bộ chung.
    const moi = await nhinLai(ke1, [{ id: dongBai(ke1, thapHong.id), mucDo: 'da-vung', tiepTuc: '' }]);
    check('chọn MỚI mức đã ẩn ở ô khác → từ chối', moi.status === 400, moi.status);
    check('dữ liệu cũ không mất: bản ghi "vuot-troi" vẫn nằm trong cơ sở dữ liệu',
      sql(c => c.prepare("SELECT COUNT(*) AS n FROM kehoachbe_bai_muc_do WHERE mucDo = 'vuot-troi'").get().n) === 1);

    const b3 = (await req('GET', `/api/baocaohoctap/ban/${ban3.id}`, { cookie: GV })).data.ban;
    const o3 = b3.dong.find(d => d.kieu === 'muc');
    check('bản báo cáo cũ vẫn giữ mức "Vượt trội"', o3.muc === 'vuot-troi', o3);
    const l3 = await req('PUT', `/api/baocaohoctap/ban/${ban3.id}`, { cookie: GV, body: { o: [{ dongId: o3.id, muc: 'vuot-troi' }] } });
    check('lưu lại bản cũ (ô không đổi) vẫn được', l3.status === 200, l3.data);
    const o1 = ban1.dong.find(d => d.kieu === 'muc');
    const l1 = await req('PUT', `/api/baocaohoctap/ban/${ban1.id}`, { cookie: GV, body: { o: [{ dongId: o1.id, muc: 'vuot-troi' }] } });
    check('ô Thang mức độ của bản khác KHÔNG nhận mức đã ẩn', l1.status === 400, l1.status);
    const x = await tai(`/api/xuatbaocao/baocao-hoctap?pham=be&studentId=s3&loai=thang&thang=${THANG}`, HT);
    check('Excel của bản cũ vẫn ghi "Vượt trội (M)"', /Vượt trội \(M\)/.test(chuTep(x)), chuTep(x).slice(0, 400));

    const sua = await req('PUT', `/api/hanhtrinh/${qsVt.id}`, { cookie: GV, body: { minhChung: 'Ba lần trong tuần' } });
    check('Hành trình: quan sát cũ mang mức đã ẩn vẫn sửa được phần khác', sua.status === 200 && sua.data?.trangThai === 'vuot-troi', sua.data);
    const q2 = (await req('POST', '/api/hanhtrinh', { cookie: GV, body: { studentId: 's1', moTa: 'Bé tự cất giày.' } })).data;
    const chon = await req('PUT', `/api/hanhtrinh/${q2.id}`, { cookie: GV, body: { linhVuc: 'the-chat', trangThai: 'vuot-troi', oLopLamGi: 'Thêm kệ giày' } });
    check('Hành trình: chọn mới mức đã ẩn → từ chối', chon.status === 400, chon.status);

    const lai = await ghi((await doc()).boMuc.map(m => (m.ma === 'vuot-troi' ? { ...m, an: false } : m)));
    check('HIỆN LẠI được', lai.status === 200 && theoMa(lai.data.boMuc)['vuot-troi']?.an === false, lai.data);
    const l1b = await req('PUT', `/api/baocaohoctap/ban/${ban1.id}`, { cookie: GV, body: { o: [{ dongId: o1.id, muc: 'vuot-troi' }] } });
    check('hiện lại rồi thì ô mới chọn được', l1b.status === 200, l1b.status);
  }

  // =========================================================================
  console.log('\n[8] "Chưa quan sát thấy" luôn phải còn (QUY TẮC 2)');
  {
    const cu = (await doc()).boMuc;
    const r = await ghi(cu.map(m => (m.ma === 'chua-quan-sat-thay' ? { ...m, an: true } : m)));
    check('KHÔNG ẩn được "Chưa quan sát thấy"', r.status === 400 && /luôn phải còn/.test(r.data?.error || ''), r.data);
    const bo = await ghi(cu.filter(m => m.ma !== 'chua-quan-sat-thay'));
    check('gửi thiếu nó thì nó vẫn ở lại, vẫn đang dùng',
      bo.status === 200 && theoMa(bo.data.boMuc)['chua-quan-sat-thay']?.an === false, bo.data);
    const doiChu = await ghi(cu.map(m => (m.ma === 'chua-quan-sat-thay' ? { ...m, kyTu: 'CQ', nhan: 'Cô chưa có dịp thấy', dienGiai: 'Cô chưa thấy con làm ở lớp.' } : m)));
    check('nhưng đổi chữ / ký tự / diễn giải của nó thì được', doiChu.status === 200
      && theoMa(doiChu.data.boMuc)['chua-quan-sat-thay']?.kyTu === 'CQ', doiChu.data);
    const thatBai = await ghi(cu.map(m => (m.ma === 'chua-quan-sat-thay' ? { ...m, nhan: 'Không làm được' } : m)));
    check('và chữ của nó không được mang nghĩa thất bại', thatBai.status === 400, thatBai.data);
    await ghi(cu);
  }

  // =========================================================================
  console.log('\n[9] Chặn chữ xếp loại / chê bé / con số ở nhãn, ký tự, diễn giải');
  {
    const cu = (await doc()).boMuc;
    const truoc = JSON.stringify(cu);
    const thu = (vi) => ghi([...gui(cu).filter(m => m.ma !== HT_MA), { ...theoMa(cu)[HT_MA], ...vi }]);
    const camNhan = ['Giỏi', 'Khá', 'Trung bình', 'Yếu', 'Kém', 'Chưa đạt', 'chua dat', 'Không đạt', 'Chưa tốt',
      'Không thực hiện được', 'Xuất sắc', '8 điểm', '80%', 'Mức 3', 'Hạng nhất', 'Xếp loại A',
      // Vòng rà Đ271: chữ dán từ tài liệu gõ kiểu Unicode tổ hợp (NFD) trông y hệt; so với mức chung.
      'Đạt'.normalize('NFD'), 'Rất giỏi'.normalize('NFD'), 'Xếp loại A'.normalize('NFD'), 'Dưới chuẩn', 'Vượt chuẩn'];
    let chan = 0;
    for (const t of camNhan) { const r = await thu({ nhan: t }); if (r.status === 400) chan++; else check(`CHẶN nhãn "${t}"`, false, r.status); }
    check(`chặn đủ ${camNhan.length} nhãn xếp loại / chê bé / con số`, chan === camNhan.length, `${chan}/${camNhan.length}`);
    const camKy = ['1', 'A', 'B', 'S+', '%', '★', 'HT1', 'GIOI', 'KEM', 'NANAN', 'I', 'II', 'IV'];
    chan = 0;
    for (const t of camKy) { const r = await thu({ kyTu: t }); if (r.status === 400) chan++; else check(`CHẶN ký tự "${t}"`, false, r.status); }
    check(`chặn đủ ${camKy.length} ký tự là số / chữ cái xếp loại / dấu thang`, chan === camKy.length, `${chan}/${camKy.length}`);
    const camDg = ['Con đạt 80% yêu cầu.', 'Con ở mức trung bình so với bạn.', 'Con còn yếu ở phần này.',
      'Con chưa đạt yêu cầu.', 'Con xếp hạng nhì của nhóm.', 'x'.repeat(201)];
    chan = 0;
    for (const t of camDg) { const r = await thu({ dienGiai: t }); if (r.status === 400) chan++; else check(`CHẶN diễn giải "${t.slice(0, 30)}"`, false, r.status); }
    check(`chặn đủ ${camDg.length} diễn giải xếp loại / chê / số / quá dài`, chan === camDg.length, `${chan}/${camDg.length}`);
    const r = await thu({ nhan: 'Giỏi' });
    check('câu từ chối nói bằng tiếng của trường và chỉ đúng mức', /không xếp các bé trên dưới nhau/.test(r.data?.error || '') && /Mức "Giỏi"/.test(r.data?.error || ''), r.data);
    check('bị chặn thì KHÔNG ghi gì (cả lượt dừng)', JSON.stringify((await doc()).boMuc) === truoc);
    for (const [vi, ten] of [[{ nhan: 'Đang thực hiện', kyTu: 'ĐTH' }, 'chữ trường dùng thật'], [{ dienGiai: '' }, 'diễn giải để trống']]) {
      const ok = await thu(vi);
      check(`không bắt oan: ${ten}`, ok.status === 200, ok.data);
    }
    await ghi(cu);
  }

  // =========================================================================
  console.log('\n[10] Giới hạn: 2–8 mức đang dùng, không trùng ký tự / chữ, mã cũ không bịa được');
  {
    const cu = gui((await doc()).boMuc);
    const CHU = 'abcdefghijklmnopq';
    const them = (n) => Array.from({ length: n }, (_, i) => ({ kyTu: `Q${CHU[i]}`, nhan: `Mức thêm ${CHU[i]}`, dienGiai: '' }));
    const chin = await ghi([...cu, ...them(3)]);
    check('9 mức đang dùng → từ chối', chin.status === 400 && /từ 2 đến 8/.test(chin.data?.error || ''), chin.data);
    const mot = await ghi(cu.map(m => ({ ...m, an: m.ma !== 'chua-quan-sat-thay' })));
    check('chỉ còn 1 mức đang dùng → từ chối', mot.status === 400, mot.data);
    const trungKy = await ghi([...cu, { kyTu: 'ht', nhan: 'Một chữ khác', dienGiai: '' }]);
    check('trùng ký tự (không phân biệt hoa thường) → từ chối', trungKy.status === 400 && /trùng ký tự/.test(trungKy.data?.error || ''), trungKy.data);
    const trungChu = await ghi([...cu, { kyTu: 'HX', nhan: 'hoan thanh', dienGiai: '' }]);
    check('trùng chữ (không phân biệt dấu) → từ chối', trungChu.status === 400 && /trùng chữ/.test(trungChu.data?.error || ''), trungChu.data);
    const nhieu = await ghi([...cu, ...them(15).map(m => ({ ...m, an: true }))]);
    check('quá 20 dòng kể cả mức đã ẩn → từ chối', nhieu.status === 400 && /tối đa 20/.test(nhieu.data?.error || ''), nhieu.data);
    const bia = await ghi([...cu, { ma: 'muc_bia1234', kyTu: 'BI', nhan: 'Bịa', dienGiai: '' }]);
    check('mã không có trong bộ (màn cũ / bịa) → từ chối', bia.status === 400 && /tải lại trang/.test(bia.data?.error || ''), bia.data);
  }

  // =========================================================================
  console.log('\n[11] Màu: không mức nào đỏ hay cam; hai mức "chưa" xám');
  {
    const bo = (await doc()).boMuc;
    check('không mức nào mang màu cảnh báo', bo.every(m => !MAU_XAU.test(m.mau)), bo.map(m => m.mau));
    check('chỉ dùng màu trung tính có sẵn (xám / xanh)', bo.every(m => ['gray', 'blue', 'green'].includes(m.mau)), bo.map(m => m.mau));
    check('"Chưa dạy" và "Chưa quan sát thấy" xám', theoMa(bo)['chua-day'].mau === 'gray' && theoMa(bo)['chua-quan-sat-thay'].mau === 'gray');
  }

  // =========================================================================
  console.log('\n[12] Sổ bộ mức hỏng / bị sửa thẳng dưới cơ sở dữ liệu: không nổ, không hiện chữ cấm');
  {
    sql(c => c.prepare("UPDATE settings SET value = ? WHERE key = 'bo-muc-danh-gia'")
      .run(JSON.stringify({ thuTu: ['vuot-troi'], muc: { [HT_MA]: { kyTu: 'HT', nhan: 'Giỏi', dienGiai: 'Con đạt 9 điểm', an: false } } })));
    const d = await doc();
    const ht = theoMa(d.boMuc)[HT_MA];
    check('chữ cấm nằm sẵn trong sổ KHÔNG hiện ra', ht && ht.nhan !== 'Giỏi' && !/điểm/.test(ht.dienGiai), ht);
    check('năm mức gốc vẫn đủ', ['chua-day', 'chua-quan-sat-thay', 'dang-hinh-thanh', 'da-vung', 'vuot-troi'].every(m => theoMa(d.boMuc)[m]));
    sql(c => c.prepare("UPDATE settings SET value = ? WHERE key = 'bo-muc-danh-gia'").run('{hỏng'));
    const h = await req('GET', '/api/admin/nhan-danh-gia', { cookie: HT });
    check('sổ hỏng hẳn: màn quản trị vẫn mở, về năm mức mặc định', h.status === 200 && (h.data.boMuc || []).length === 5, h.status);
    const ke = await req('GET', '/api/kehoachbe?classId=c1', { cookie: GV });
    check('và màn của cô vẫn mở', ke.status === 200 && (ke.data.mucDo || []).length === 5, ke.status);
  }

  // =========================================================================
  console.log('\n[13] App vẫn đăng nhập được, gia đình đọc được diễn giải');
  {
    for (const [u, p] of [['giaovien', '123456'], ['phuhuynh', '123456'], ['mdg_ht', 'quantri2026']]) {
      const r = await login(u, p);
      check(`${u} vẫn đăng nhập được`, r.status === 200 && !!r.cookie, r.status);
    }
    const m = (await req('GET', '/api/baocaohoctap/mau', { cookie: PH })).data || {};
    check('gia đình nhận thang mức kèm diễn giải để đọc báo cáo', (m.muc || []).some(x => x.ma === 'chua-quan-sat-thay' && x.dienGiai), m.muc);
  }
} finally {
  await sv.dung();
  donThuMucTam(DIR);
}

tongKet('Bộ mức đánh giá: thêm, bớt, diễn giải — không thành xếp loại');
