// Bài canh XUẤT EXCEL KẾ HOẠCH THÁNG CỦA NHÓM (Đ281, phản hồi trường 09/12
// mục 11 — U13).
//
// Chạy bằng:  node test/ke-hoach-xuat-excel.test.mjs
//
//   [1] Cô của nhóm tải được: ba trang "Kế hoạch tháng", "Cambridge Block n",
//       "Chú giải"; đúng bộ cột; mỗi bài một hàng — tháng này, các tháng trước
//       từ đầu năm học, mức gần nhất, mức nhìn lại theo thang của chương trình
//       (cùng mã `dang-hinh-thanh`: W ở Montessori, N ở Thể chất), ghi chú,
//       trạng thái duyệt; "Việc khác" một hàng; bé chưa lập một hàng; bé nhóm
//       khác không lọt vào. Trang Cambridge: block chứa giữa tháng, mục tiêu
//       kèm mã, mức nhìn lại theo thang Cambridge. Ghi nhật ký đúng mã.
//   [2] Một bé (`studentId`): chỉ hàng của bé đó; bé nhóm khác → 404 / 403.
//   [3] Quyền: cô nhóm khác, gia đình → 403; văn phòng cơ sở, quản lý cơ sở
//       khác → đúng như màn lập kế hoạch (GET /api/kehoachbe) của cùng vai.
//   [4] Không cột phần trăm, không cột đếm, không ký tự "%" trong tệp.
import path from 'path';
import Database from 'better-sqlite3';
import { createRequire } from 'module';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, khoaVaoCoSo, datChucVu, GOC,
} from './_chung.mjs';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('ke-hoach-xuat-excel');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'kxe_ht');
const mkVp = taoQuanTri(DIR, 'Văn Phòng Một', 'kxe_vp1');
khoaVaoCoSo(DIR, 'kxe_vp1', 'cs1');
datChucVu(DIR, 'kxe_vp1', 'vanphong-coso');
const mkVp2 = taoQuanTri(DIR, 'Văn Phòng Hai', 'kxe_vp2');
khoaVaoCoSo(DIR, 'kxe_vp2', 'cs2');
datChucVu(DIR, 'kxe_vp2', 'vanphong-coso');
const mkQl2 = taoQuanTri(DIR, 'Quản Lý Hai', 'kxe_ql2');
khoaVaoCoSo(DIR, 'kxe_ql2', 'cs2');
datChucVu(DIR, 'kxe_ql2', 'quanly-coso');
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8335), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const csdl = (fn) => { const c = new Database(path.join(DIR, 'school.db')); c.pragma('busy_timeout = 5000'); try { return fn(c); } finally { c.close(); } };

// Tháng cố định: tệp xuất theo tháng truyền vào, không theo hôm nay.
const THANG = '2026-11';
const THANG_TRUOC = '2026-10';
const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

async function tai(cookie, q) {
  const r = await fetch(`${sv.BASE}/api/kehoachbe/xuat-excel?${q}`, { headers: { Cookie: cookie } });
  const buf = Buffer.from(await r.arrayBuffer());
  let bang = null;
  if (r.status === 200) bang = xlsx.doc(buf);
  return { status: r.status, loai: r.headers.get('content-type') || '', bang, chu: r.status === 200 ? '' : buf.toString('utf8') };
}
const dongCua = (hang) => (hang || []).slice(1).map(h => Array.from({ length: 13 }, (_, i) => String(h[i] ?? '')));

async function vaoQuanTri(u, m) {
  const d = await login(u, m);
  await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
  return (await login(u, 'quantri2026')).cookie;
}

try {
  const QL = await vaoQuanTri('kxe_ht', mk);
  const VP1 = await vaoQuanTri('kxe_vp1', mkVp);
  const VP2 = await vaoQuanTri('kxe_vp2', mkVp2);
  const QL2 = await vaoQuanTri('kxe_ql2', mkQl2);
  const GV = (await login('giaovien', '123456')).cookie;      // t1 — nhóm c1
  const GV2 = (await login('giaovien2', '123456')).cookie;    // t2 — nhóm c2
  const NN = (await login('giaovien.nn', '123456')).cookie;   // t5 — cô Cambridge c1
  const PH = (await login('phuhuynh', '123456')).cookie;      // mẹ của s1

  // ---------------------------------------------------------------- DỰNG CẢNH
  const dm = (await req('GET', '/api/kehoachbe/bai-hoc', { cookie: GV })).data || {};
  const bai = (goc, ten) => (dm.baiHoc || []).find(b => b.gocLinhVuc === goc && (!ten || b.ten === ten));
  const thapHong = bai('giac-quan', 'Tháp hồng');
  const hopMau = bai('giac-quan', 'Hộp màu 1');
  const theChat = bai('the-chat');
  check('đối chứng — kho có bài Montessori và Thể chất', thapHong && hopMau && theChat);
  const luc = '2026-11-20T08:00:00.000Z';
  csdl(c => {
    const ke = c.prepare(`INSERT INTO kehoachbe_ke (id, studentId, classId, thang, trangThai, coLap, lapLuc, yKienDuyet, capNhatLuc)
                          VALUES (?, ?, 'c1', ?, ?, 't1', ?, '', ?)`);
    const mb = c.prepare(`INSERT INTO kehoachbe_muc_bai (id, keId, baiHocId, nhan, ketQua, nhanXet, tiepTucThangSau, capNhatLuc)
                          VALUES (?, ?, ?, ?, '', ?, 0, ?)`);
    const md = c.prepare(`INSERT INTO kehoachbe_bai_muc_do (mucBaiId, mucDo, tiepTuc, nguoiGhi, capNhatLuc) VALUES (?, ?, ?, 't1', ?)`);
    ke.run('kxe_k10', 's1', THANG_TRUOC, 'da-duyet', luc, luc);
    mb.run('kxe_mb10', 'kxe_k10', thapHong.id, 'hoc-moi', '', luc);
    md.run('kxe_mb10', 'dang-hinh-thanh', 'on-tap', luc);
    ke.run('kxe_k11', 's1', THANG, 'nhap', luc, luc);
    mb.run('kxe_mb11a', 'kxe_k11', thapHong.id, 'on-tap', 'Con xếp tháp rất chăm', luc);
    md.run('kxe_mb11a', 'vuot-troi', '', luc);
    mb.run('kxe_mb11b', 'kxe_k11', hopMau.id, 'hoc-moi', '', luc);
    mb.run('kxe_mb11c', 'kxe_k11', theChat.id, 'hoc-moi', '', luc);
    md.run('kxe_mb11c', 'dang-hinh-thanh', '', luc);
    c.prepare(`INSERT INTO kehoachbe_muc (id, keId, gocLinhVuc, noiDung, ketQua, nhanXet, tiepTucThangSau, capNhatLuc)
               VALUES ('kxe_m11', 'kxe_k11', 'toan', 'Đếm bậc thang khi lên lầu', '', '', 0, ?)`).run(luc);
    // Bé nhóm khác cũng có kế hoạch tháng này — không được lọt vào tệp của c1.
    ke.run('kxe_k_s2', 's2', THANG, 'nhap', luc, luc);
    c.prepare('UPDATE kehoachbe_ke SET classId = ? WHERE id = ?').run('c2', 'kxe_k_s2');
    mb.run('kxe_mb_s2', 'kxe_k_s2', hopMau.id, 'hoc-moi', 'Ghi chú của bé nhóm khác', luc);
  });

  // Cambridge: lộ trình Maths 4–5 tuổi (30 tuần, Block 1–6), lịch nhóm c1
  // Block 1 từ thứ Hai 07/09/2026 (7 tuần) → giữa tháng 11 là Block 2.
  const COT = ['Block', 'Tuần', 'Tuần chung (1–30)', 'Nhóm chính', 'Mảng', 'Mã', 'Learning statement', 'Loại'];
  const hangLt = [COT];
  for (let w = 1; w <= 30; w++) {
    hangLt.push([`Block ${Math.ceil(w / 5)}`, `Tuần ${((w - 1) % 5) + 1}`, String(w), 'Group', 'Strand', `2Mn.${w}`, `Count shells in tray ${w} (made up)`, 'Focus']);
  }
  const tepLt = { ten: 'EY2_Maths_Ke_hoach_theo_tuan.xlsx', du: `data:${MIME};base64,${xlsx.ghi([
    { ten: 'Đọc trước', hang: [['CAMBRIDGE EARLY YEARS 2 – Mathematics: Kế hoạch học theo tuần']] },
    { ten: 'Kế hoạch theo tuần', dongTieuDe: true, hang: hangLt },
  ]).toString('base64')}` };
  const nap = await req('POST', '/api/kehoachbe/lo-trinh/nap-excel', { cookie: QL, body: { tep: [tepLt], luu: true } });
  const lich = await req('PUT', '/api/kehoachbe/block/lich', { cookie: QL, body: { classId: 'c1', ngayBatDau: '2026-09-07' } });
  const luuBlock = await req('PUT', '/api/kehoachbe/block', { cookie: NN, body: { studentId: 's1', soBlock: 2, ghiChu: 'Đếm vỏ sò' } });
  const blk = (await req('GET', '/api/kehoachbe/block?studentId=s1&soBlock=2', { cookie: NN })).data || {};
  const mucB6 = (blk.block?.mon || []).flatMap(m => m.tuan.flatMap(t => t.muc)).find(m => m.ma === '2Mn.6');
  const nlBlock = mucB6 ? await req('PUT', '/api/kehoachbe/block/nhin-lai', { cookie: NN,
    body: { id: luuBlock.data?.ke?.id, muc: [{ baiHocId: mucB6.baiHocId, mucDo: 'da-vung', tiepTuc: 'cung-co', nhanXet: 'Đếm tới 6' }], oLop: 'Đếm tiếp' } }) : {};
  check('đối chứng — nạp lộ trình, đặt lịch, lập block 2, nhìn lại 2Mn.6',
    nap.status === 200 && lich.status === 200 && luuBlock.status === 200 && nlBlock.status === 200, [nap.data, lich.data, luuBlock.data, nlBlock.data]);

  // =========================================================================
  console.log('\n[1] Cô của nhóm tải tệp cả nhóm');
  const r = await tai(GV, `classId=c1&thang=${THANG}`);
  check('cô nhóm c1 → 200, đúng kiểu tệp Excel', r.status === 200 && r.loai.startsWith(MIME), [r.status, r.loai, r.chu]);
  const tenTrang = (r.bang || []).map(b => b.ten);
  check('ba trang: Kế hoạch tháng · Cambridge Block 2 · Chú giải',
    tenTrang.join('|') === 'Kế hoạch tháng|Cambridge Block 2|Chú giải', tenTrang);
  const [tThang, tBlock, tGiai] = r.bang || [];
  check('bộ cột trang tháng đúng thứ tự',
    (tThang?.hang[0] || []).join('|') === 'Bé|Lứa|Chương trình|Lĩnh vực|Môn|Bài / việc|Tháng này|Các tháng trước|Gần nhất|Nhìn lại tháng này|Ghi chú|Trạng thái|Ghi chép tay',
    tThang?.hang[0]);
  const ds = dongCua(tThang?.hang);
  const ten1 = csdl(c => c.prepare("SELECT name FROM students WHERE id = 's1'").get().name);
  const hang = (tenBai) => ds.find(h => h[0] === ten1 && h[5] === tenBai) || [];
  const th = hang('Tháp hồng');
  check('Tháp hồng: Montessori · Giác quan · tháng này Ôn tập',
    th[2] === 'Montessori' && th[3] === 'Giác quan' && th[6] === 'Ôn tập', th);
  check('Tháp hồng: các tháng trước "T10 dạy mới", gần nhất "W · Đang tập luyện (T10)"',
    th[7] === 'T10 dạy mới' && th[8] === 'W · Đang tập luyện (T10)', th);
  check('Tháp hồng: nhìn lại tháng này "M · Thành thạo", ghi chú của cô, trạng thái Nháp, ô ghi tay trống',
    th[9] === 'M · Thành thạo' && th[10] === 'Con xếp tháp rất chăm' && th[11] === 'Nháp' && th[12] === '', th);
  const hm = hang('Hộp màu 1');
  check('Hộp màu 1: chưa nhìn lại → ô nhìn lại trống, không lịch sử', hm[6] === 'Dạy mới' && hm[7] === '' && hm[8] === '' && hm[9] === '', hm);
  const tc = hang(theChat.ten);
  check('Thể chất: cùng mã dang-hinh-thanh mà ra "N · Đang hình thành" (thang Thể chất)',
    tc[2] === 'Thể chất chuyên sâu' && tc[9] === 'N · Đang hình thành', tc);
  const vk = hang('Đếm bậc thang khi lên lầu');
  check('việc cô tự ghi: một hàng "Việc khác" ở lĩnh vực Toán', vk[6] === 'Việc khác' && vk[3] === 'Toán', vk);
  check('hàng xếp theo lĩnh vực (Toán trước Giác quan, Thể chất cuối)',
    ds.indexOf(vk) < ds.indexOf(th) && ds.indexOf(th) < ds.indexOf(tc), ds.filter(h => h[0] === ten1).map(h => h[5]));
  const chuaLap = ds.filter(h => h[5] === 'Chưa lập kế hoạch tháng này');
  check('bé chưa lập: mỗi bé một hàng "Chưa lập kế hoạch tháng này" (4 bé còn lại của c1)', chuaLap.length === 4, chuaLap.map(h => h[0]));
  const chuTep = (r.bang || []).flatMap(b => b.hang).flat().map(x => String(x ?? ''));
  check('bé nhóm khác không lọt vào tệp', !chuTep.includes('Ghi chú của bé nhóm khác'));

  check('bộ cột trang Cambridge',
    (tBlock?.hang[0] || []).join('|') === 'Bé|Block|Môn|Tuần|Mã|Mục tiêu|Loại|Nhìn lại|Ở block sau|Ghi chú|Trạng thái|Ghi chép tay', tBlock?.hang[0]);
  const dsB = dongCua(tBlock?.hang);
  const b6 = dsB.find(h => h[0] === ten1 && h[4] === '2Mn.6') || [];
  check('Cambridge s1: Block 2 (26/10/2026 – 13/12/2026), mục 2Mn.6 kèm câu, loại Focus',
    b6[1] === 'Block 2 (26/10/2026 – 13/12/2026)' && b6[5] === 'Count shells in tray 6 (made up)' && b6[6] === 'Focus', b6);
  check('Cambridge s1: nhìn lại theo thang Cambridge "S · Đạt yêu cầu", ở block sau, ghi chú, trạng thái Nháp',
    b6[7] === 'S · Đạt yêu cầu' && b6[8] === 'Củng cố ở block sau' && b6[9] === 'Đếm tới 6' && b6[10] === 'Nháp', b6);
  check('Cambridge s1: đủ mục tiêu của Block 2 (2Mn.6 … 2Mn.10), không mục của block khác',
    ['2Mn.6', '2Mn.7', '2Mn.8', '2Mn.9', '2Mn.10'].every(m => dsB.some(h => h[0] === ten1 && h[4] === m))
      && !dsB.some(h => h[4] === '2Mn.5' || h[4] === '2Mn.11'), dsB.filter(h => h[0] === ten1).map(h => h[4]));

  const giai = (tGiai?.hang || []).map(h => (h || []).map(x => String(x ?? '')));
  const coGiai = (ct, chu, nghia) => giai.some(h => h[0] === ct && h[1] === chu && h[2].startsWith(nghia));
  check('chú giải theo ba thang: Montessori W, Thể chất N, Cambridge S',
    coGiai('Montessori', 'W', 'Đang tập luyện') && coGiai('Thể chất chuyên sâu', 'N', 'Đang hình thành') && coGiai('Cambridge', 'S', 'Đạt yêu cầu'),
    giai.slice(0, 16));
  const nk = csdl(c => c.prepare("SELECT * FROM audit_log WHERE action = 'kehoachbe-xuat-excel' ORDER BY rowid DESC LIMIT 1").get());
  check('nhật ký "kehoachbe-xuat-excel" kèm nhóm, tháng, số bé', !!nk && /"classId":"c1"/.test(nk.detail || '')
    && /"thang":"2026-11"/.test(nk.detail || '') && /"soBe":5/.test(nk.detail || ''), nk);

  // =========================================================================
  console.log('\n[2] Một bé');
  {
    const m = await tai(GV, `classId=c1&thang=${THANG}&studentId=s1`);
    const d = dongCua(m.bang?.[0]?.hang);
    check('chỉ hàng của s1 (4 hàng: 3 bài + 1 việc khác)', m.status === 200 && d.length === 4 && d.every(h => h[0] === ten1), d.map(h => h[0]));
    const khac = await tai(GV, `classId=c1&thang=${THANG}&studentId=s2`);
    check('bé nhóm khác qua nhóm c1 (cô không dạy bé đó) → 403', khac.status === 403, [khac.status, khac.chu]);
    const g3 = (await login('giaovien3', '123456')).cookie;   // t3 dạy cả c1 lẫn c2
    const lech = await tai(g3, `classId=c1&thang=${THANG}&studentId=s2`);
    check('cô dạy cả hai nhóm, bé không thuộc nhóm đã chọn → 404', lech.status === 404, [lech.status, lech.chu]);
    const sai = await tai(GV, 'classId=c1&thang=11-2026');
    check('tháng sai dạng → 400 tiếng Việt', sai.status === 400 && /Tháng chưa đúng dạng/.test(sai.chu), sai.chu);
  }

  // =========================================================================
  console.log('\n[3] Quyền');
  {
    const cacVai = [['cô nhóm khác (giaovien2)', GV2], ['gia đình', PH], ['văn phòng cơ sở 1', VP1],
      ['văn phòng cơ sở 2', VP2], ['quản lý cơ sở 2', QL2], ['hiệu trưởng', QL]];
    for (const [ten, ck] of cacVai) {
      const x = await tai(ck, `classId=c1&thang=${THANG}`);
      const man = await req('GET', `/api/kehoachbe?classId=c1&thang=${THANG}`, { cookie: ck });
      check(`${ten}: xuất Excel ${x.status} = màn lập kế hoạch ${man.status}`, x.status === man.status, [x.status, man.status]);
    }
    check('cô nhóm khác → 403', (await tai(GV2, `classId=c1&thang=${THANG}`)).status === 403);
    check('gia đình → 403', (await tai(PH, `classId=c1&thang=${THANG}`)).status === 403);
    check('văn phòng cơ sở (cả cơ sở của nhóm) → 403', (await tai(VP1, `classId=c1&thang=${THANG}`)).status === 403);
    check('văn phòng cơ sở khác → 403', (await tai(VP2, `classId=c1&thang=${THANG}`)).status === 403);
    check('quản lý cơ sở khác → 403', (await tai(QL2, `classId=c1&thang=${THANG}`)).status === 403);
    check('cô Cambridge của nhóm → 200', (await tai(NN, `classId=c1&thang=${THANG}`)).status === 200);
  }

  // =========================================================================
  console.log('\n[4] Không phần trăm, không cột đếm');
  {
    const tieuDe = (r.bang || []).flatMap(b => b.hang[0] || []).map(String);
    check('không cột nào mang chữ phần trăm / số lượng / tổng / tỉ lệ',
      !tieuDe.some(t => /%|phần trăm|số lượng|số bài|tổng|tỉ lệ|tỷ lệ|điểm|xếp hạng/i.test(t)), tieuDe);
    check('không ký tự "%" trong toàn tệp', !chuTep.some(x => x.includes('%')));
  }
} finally {
  await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
