// Bài canh KẾ HOẠCH CAMBRIDGE THEO BLOCK Ở MÀN GIA ĐÌNH (Đ276, đơn vị 4).
//
// Chạy bằng:  node test/hanh-trinh-block-cambridge.test.mjs
//
// Chủ dự án (03–04/12): phần Cambridge lập theo block; phụ huynh thấy kế hoạch
// block ĐÃ DUYỆT của con — tên block, khoảng ngày, câu tiếng Anh theo môn —
// không mã mục tiêu, không mục "Chưa xếp tuần", không đánh giá.
//
//   [1] Trước khi duyệt (nháp, chờ duyệt): `keHoachBlock` null.
//   [2] Sau khi duyệt: block đang học, khoảng ngày, lời nhắn của cô, câu theo
//       môn đúng bằng bản đã duyệt cô thấy; block đã duyệt khác nằm ở `khac`;
//       block còn nháp vắng.
//   [3] Gói gia đình (duyệt đệ quy) không có khoá ma / mucDo / nhanXet / oLop /
//       oNha / loai, không có chuỗi mã, nhãn loại, mục chưa xếp tuần, chữ nhìn
//       lại hay chữ của bản nháp.
//   [4] Phụ huynh nhà khác → 403.
//   [5] Bảng của Kế hoạch thiếu, hoặc phân hệ Kế hoạch tắt → `keHoachBlock`
//       null, Hành trình vẫn 200 (Nguyên tắc số 1).
//   [6] Kỳ nghỉ hè: block sắp tới của năm học mới đứng trước block đã qua.
//   [7] "Mở lại" (Đ277): trong lúc nháp / chờ duyệt / trả lại, gia đình vẫn
//       đọc đúng bản đã duyệt lần trước (mục tiêu và lời nhắn cũ, không chữ
//       nháp, không lộ trình sống); duyệt lại → bản mới; kế hoạch chưa từng
//       duyệt vẫn vắng; nhà khác 403.
//
// Phần trình duyệt (390px) ở test/hanh-trinh-block-cambridge-giao-dien.test.mjs.
//
// Câu tiếng Anh trong bài là câu tự đặt — chữ thật của Cambridge có bản quyền,
// không nằm trong kho mã.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, GOC, HOM_NAY,
} from './_chung.mjs';
import Database from 'better-sqlite3';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const xlsx = require(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const CONG = Number(process.env.TEST_PORT || 4951);

// --------------------------------------------------------------- TỆP TỔNG HỢP
// Cùng bố cục với tệp kế hoạch theo tuần của trường (xem
// test/ke-hoach-block-cambridge.test.mjs), câu tự đặt.
const COT = ['Block', 'Tuần', 'Tuần chung (1–30)', 'Nhóm chính', 'Mảng', 'Mã', 'Learning statement', 'Loại'];
const LOAI = ['Focus', 'Ongoing', 'Partial'];
const TEN_MON = { Maths: 'Mathematics', ESL: 'ESL', KP: 'Let’s Explore' };
const du = (buf) => `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${buf.toString('base64')}`;
function tep(ey, mon, tuan, chua = []) {
  const hang = [COT];
  for (const [w, ds] of tuan) {
    ds.forEach(([ma, cau], i) => hang.push([`Block ${Math.ceil(w / 5)}`, `Tuần ${((w - 1) % 5) + 1}`, String(w),
      'Group', 'Strand', ma, cau, LOAI[(w + i) % 3]]));
  }
  const trang = [
    { ten: 'Đọc trước', hang: [[`CAMBRIDGE EARLY YEARS ${ey} – ${TEN_MON[mon]}: Kế hoạch học theo tuần`]] },
    { ten: 'Kế hoạch theo tuần', dongTieuDe: true, hang },
  ];
  if (chua.length) {
    trang.push({ ten: 'Chưa có hoạt động', hang: [['Learning statement không có tick nào'],
      ['Mã', 'Nhóm chính', 'Mảng', 'Learning statement'], ...chua.map(([ma, cau]) => [ma, 'Group', 'Strand', cau])] });
  }
  return { ten: `EY${ey}_${mon}_Ke_hoach_theo_tuan.xlsx`, du: du(xlsx.ghi(trang)) };
}
const tuanDen = (n, muc) => Array.from({ length: n }, (_, i) => [i + 1, muc(i + 1)]);
const CAU_CHUA_XEP = 'Wonder about the evening wind (unscheduled, made up)';
const MA_MAU = /\b2(Mn|EL|KX)\.\d/;
const KHOA_CAM = new Set(['ma', 'mucDo', 'nhanXet', 'oLop', 'oNha', 'loai']);

function khoaCam(x, duong = '$', ra = []) {
  if (Array.isArray(x)) x.forEach((v, i) => khoaCam(v, `${duong}[${i}]`, ra));
  else if (x && typeof x === 'object') {
    for (const [k, v] of Object.entries(x)) {
      if (KHOA_CAM.has(k)) ra.push(`${duong}.${k}`);
      khoaCam(v, `${duong}.${k}`, ra);
    }
  }
  return ra;
}
const csdl = (viec) => {
  const c = new Database(path.join(DIR, 'school.db'));
  try { return viec(c); } finally { c.close(); }
};
const cong = (d, n) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

const DIR = thuMucTam('hanh-trinh-block-cambridge');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe', 'hanhtrinh']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'blk276u4_ht');
daDoiMatKhau(DIR, 'blk276u4_ht');

const sv = await dungMayChu({ port: CONG, dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
try {
  const QL = (await login('blk276u4_ht', mk)).cookie;
  const GVNN = (await login('giaovien.nn', '123456')).cookie;   // cô Cambridge của nhóm c1
  const PH2 = (await login('phuhuynh2', '123456')).cookie;      // bố của s3 (c1), chỉ một con
  const PH1 = (await login('phuhuynh', '123456')).cookie;       // nhà khác (s1, s2)
  const SID = 's3';
  const BL = '/api/kehoachbe/block';
  const homNay = HOM_NAY();
  const D0 = cong(homNay, -59);   // Block 1 đã qua, Block 2 đang học, Block 3 sắp tới
  const hanhTrinh = (cookie, sid = SID) => req('GET', `/api/hanhtrinh?studentId=${sid}`, { cookie });
  const luu = (soBlock, ghiChu) => req('PUT', BL, { cookie: GVNN, body: { studentId: SID, soBlock, ghiChu } });
  const gui = (soBlock) => req('POST', `${BL}/gui-duyet`, { cookie: GVNN, body: { studentId: SID, soBlock } });
  const duyet = (id) => req('POST', `${BL}/duyet`, { cookie: QL, body: { ids: [id], quyetDinh: 'da-duyet', yKienDuyet: '' } });

  // ------------------------------------------------------------- CHUẨN BỊ
  const nap = await req('POST', '/api/kehoachbe/lo-trinh/nap-excel', { cookie: QL, body: { luu: true, tep: [
    tep(2, 'Maths', tuanDen(15, w => [[`2Mn.${w}`, `Count pebbles in a row, set ${w} (made up)`]])),
    tep(2, 'ESL', tuanDen(15, w => [[`2EL.${w}`, `Greet a friend in a new way, round ${w} (made up)`]])),
    tep(2, 'KP', tuanDen(15, w => [[`2KX.${w}`, `Watch how bean ${w} grows (made up)`]]), [['2KX.90', CAU_CHUA_XEP]]),
  ] } });
  check('chuẩn bị: nạp lộ trình lứa 4–5 (ba môn, 15 tuần, một mục chưa xếp tuần) → 200', nap.status === 200, nap.data);
  const lich = await req('PUT', `${BL}/lich`, { cookie: QL, body: { classId: 'c1', ngayBatDau: D0, soTuanBlock: 7 } });
  check('chuẩn bị: đặt lịch nhóm c1 (Block 2 đang học) → 200',
    lich.status === 200 && lich.data.cacBlock.find(b => b.hienTai)?.soBlock === 2, lich.data?.cacBlock);
  const xemCo = await req('GET', `${BL}?studentId=${SID}&soBlock=2`, { cookie: GVNN });
  check('chuẩn bị: bé s3 học làn 4–5, Block 2 có mục tiêu kèm mã (vai cô)',
    xemCo.status === 200 && xemCo.data.lua === '4-5' && xemCo.data.block?.soMucTieu > 0
      && xemCo.data.block.mon.every(m => m.tuan.every(t => t.muc.every(x => MA_MAU.test(x.ma)))), xemCo.data?.lua);

  // =========================================================================
  console.log('\n[1] Trước khi duyệt: gia đình không thấy gì');
  let ht = await hanhTrinh(PH2);
  check('chưa có kế hoạch block nào → Hành trình 200, keHoachBlock null',
    ht.status === 200 && 'keHoachBlock' in ht.data && ht.data.keHoachBlock === null, ht.data?.keHoachBlock);
  const l2 = await luu(2, 'Con thích hát bài chào, cô và con tập thêm ở góc âm nhạc (thử)');
  const KE2 = l2.data?.ke?.id;
  ht = await hanhTrinh(PH2);
  check('kế hoạch Block 2 còn nháp → keHoachBlock null', l2.status === 200 && ht.data.keHoachBlock === null, ht.data?.keHoachBlock);
  const g2 = await gui(2);
  ht = await hanhTrinh(PH2);
  check('kế hoạch Block 2 chờ duyệt → keHoachBlock null', g2.data?.daGui === 1 && ht.data.keHoachBlock === null, ht.data?.keHoachBlock);

  // =========================================================================
  console.log('\n[2] Sau khi duyệt: block đang học, câu tiếng Anh theo môn');
  const d2 = await duyet(KE2);
  check('quản lý duyệt Block 2 → 200', d2.status === 200, d2.data);
  // Block 1 (đã qua): lập, gửi, duyệt, rồi cô nhìn lại một mục kèm việc ở nhà.
  const l1 = await luu(1, 'Block 1: con làm quen với lớp (thử)');
  const KE1 = l1.data?.ke?.id;
  await gui(1);
  const d1 = await duyet(KE1);
  const b1 = (await req('GET', `${BL}?studentId=${SID}&soBlock=1`, { cookie: GVNN })).data?.block;
  const muc1 = b1?.mon?.[0]?.tuan?.find(t => t.muc.length)?.muc?.[0];
  const nl = await req('PUT', `${BL}/nhin-lai`, { cookie: GVNN, body: { id: KE1,
    muc: [{ baiHocId: muc1?.baiHocId, mucDo: 'da-vung', tiepTuc: 'mo-rong', nhanXet: 'NHAN-XET-LOP-HAI (thử)' }],
    oLop: 'O-LOP-LOP-HAI (thử)', oNha: 'O-NHA-LOP-HAI (thử)' } });
  check('chuẩn bị: Block 1 đã duyệt và có nhìn lại (mức, nhận xét, việc ở lớp / ở nhà)',
    d1.status === 200 && nl.status === 200, [d1.data, nl.data]);
  // Block 3 (sắp tới): chỉ nháp.
  const l3 = await luu(3, 'BAN-NHAP-BLOCK-BA (thử)');
  check('chuẩn bị: Block 3 còn nháp', l3.status === 200 && l3.data.ke.trangThai === 'nhap', l3.data);

  ht = await hanhTrinh(PH2);
  const kb = ht.data?.keHoachBlock;
  check('Hành trình 200; keHoachBlock là block đang học "Block 2"', ht.status === 200 && kb?.tenBlock === 'Block 2', kb?.tenBlock);
  check('khoảng ngày đúng lịch nhóm (Block 2 = ngày đầu + 49 … + 97 ngày)',
    kb?.tuNgay === cong(D0, 49) && kb?.denNgay === cong(D0, 97), [kb?.tuNgay, kb?.denNgay]);
  check('lời nhắn của cô đi kèm', kb?.ghiChu === 'Con thích hát bài chào, cô và con tập thêm ở góc âm nhạc (thử)', kb?.ghiChu);
  // Đối chiếu với bản đã duyệt cô đang thấy: cùng môn, cùng thứ tự, cùng câu.
  const coThay = (await req('GET', `${BL}?studentId=${SID}&soBlock=2`, { cookie: GVNN })).data?.block;
  const kyVong = (coThay?.mon || []).map(m => ({ ten: m.ten,
    muc: [...new Map(m.tuan.flatMap(t => t.muc).map(x => [x.baiHocId, x.ten])).values()] })).filter(m => m.muc.length);
  check('môn theo thứ tự Communication and Language / Maths / Let\'s Explore',
    (kb?.mon || []).map(m => m.ten).join('|') === "Communication and Language|Maths|Let's Explore", (kb?.mon || []).map(m => m.ten));
  check('mỗi môn đúng bằng các câu của bản đã duyệt (không lặp, đúng thứ tự)',
    JSON.stringify(kb?.mon) === JSON.stringify(kyVong) && kyVong.length === 3, [kb?.mon, kyVong]);
  check('mỗi mục là đúng câu tiếng Anh (chuỗi), mỗi môn chỉ có hai khoá ten / muc',
    (kb?.mon || []).every(m => Object.keys(m).join() === 'ten,muc' && m.muc.every(c => typeof c === 'string' && /made up/.test(c))));
  check('các block đã duyệt khác: chỉ Block 1 (Block 3 còn nháp thì vắng)',
    (kb?.khac || []).map(b => b.tenBlock).join() === 'Block 1' && kb.khac[0].ghiChu === 'Block 1: con làm quen với lớp (thử)'
      && kb.khac[0].tuNgay === D0, kb?.khac?.map(b => [b.tenBlock, b.tuNgay]));
  check('khoá của một block đúng sáu: tenBlock, tuNgay, denNgay, ghiChu, mon, khac',
    Object.keys(kb || {}).join() === 'tenBlock,tuNgay,denNgay,ghiChu,mon,khac'
      && (kb?.khac || []).every(b => Object.keys(b).join() === 'tenBlock,tuNgay,denNgay,ghiChu,mon'), Object.keys(kb || {}));

  // =========================================================================
  console.log('\n[3] Gói gia đình không mang chữ nghề, nhìn lại hay bản nháp');
  // Duyệt khoá trên `keHoachBlock`: phần còn lại của gói có sẵn danh mục
  // `trangThai[].ma`, `linhVuc[].ma`… (mã của danh mục, không phải mã mục
  // tiêu) — chuỗi mã mục tiêu thì soát trên CẢ gói ngay dưới.
  const cam = khoaCam(kb, '$.keHoachBlock');
  check('duyệt đệ quy keHoachBlock (cả `khac`): không khoá ma / mucDo / nhanXet / oLop / oNha / loai',
    cam.length === 0 && kb && khoaCam({ ma: 1, x: [{ loai: 1 }] }).length === 2, cam.slice(0, 5));
  const chu = JSON.stringify(ht.data);
  check('không chuỗi mã mục tiêu nào (2Mn. / 2EL. / 2KX.)', !MA_MAU.test(chu), (chu.match(MA_MAU) || [])[0]);
  check('không nhãn loại Focus / Ongoing / Partial', !/\b(Focus|Ongoing|Partial)\b/.test(chu));
  check('mục "Chưa xếp tuần" vắng', !chu.includes(CAU_CHUA_XEP));
  check('chữ nhìn lại của cô (nhận xét, ở lớp, ở nhà) vắng',
    !/NHAN-XET-LOP-HAI|O-LOP-LOP-HAI|O-NHA-LOP-HAI/.test(chu) && !/da-vung|mo-rong/.test(JSON.stringify(kb)));
  check('chữ của bản nháp Block 3 vắng', !chu.includes('BAN-NHAP-BLOCK-BA'));

  // =========================================================================
  console.log('\n[4] Phụ huynh nhà khác');
  const nhaKhac = await hanhTrinh(PH1);
  check('phụ huynh nhà khác xem Hành trình của s3 → 403, không lộ kế hoạch',
    nhaKhac.status === 403 && !JSON.stringify(nhaKhac.data).includes('made up'), nhaKhac.data);
  const nhaMinh = await hanhTrinh(PH1, 's1');
  check('phụ huynh ấy xem con mình (s1, chưa có kế hoạch block) → 200, keHoachBlock null',
    nhaMinh.status === 200 && nhaMinh.data.keHoachBlock === null, nhaMinh.data?.keHoachBlock);

  // =========================================================================
  console.log('\n[5] Bảng thiếu / phân hệ Kế hoạch tắt — Hành trình vẫn chạy');
  csdl(c => c.prepare('ALTER TABLE kehoachbe_block_ban RENAME TO kehoachbe_block_ban_tam').run());
  const thieu = await hanhTrinh(PH2);
  csdl(c => c.prepare('ALTER TABLE kehoachbe_block_ban_tam RENAME TO kehoachbe_block_ban').run());
  check('bảng bản chụp vắng (đổi tên tạm trong CSDL thử) → Hành trình 200, keHoachBlock null, phần còn lại vẫn có',
    thieu.status === 200 && thieu.data.keHoachBlock === null && Array.isArray(thieu.data.quanSat)
      && Array.isArray(thieu.data.nhomCoTab), [thieu.status, thieu.data?.keHoachBlock]);
  const lai = await hanhTrinh(PH2);
  check('đổi tên lại → kế hoạch hiện lại (đúng là bảng thiếu làm nó vắng)', lai.data?.keHoachBlock?.tenBlock === 'Block 2');
  const tat = await req('PUT', '/api/admin/modules/kehoachbe', { cookie: QL, body: { enabled: false } });
  const sauTat = await hanhTrinh(PH2);
  check('tắt phân hệ Kế hoạch của bé → Hành trình 200, keHoachBlock null, phần còn lại vẫn có',
    tat.status === 200 && sauTat.status === 200 && sauTat.data.keHoachBlock === null
      && Array.isArray(sauTat.data.quanSat) && Array.isArray(sauTat.data.nhomCoTab), [tat.data, sauTat.data?.keHoachBlock]);
  const bat = await req('PUT', '/api/admin/modules/kehoachbe', { cookie: QL, body: { enabled: true } });
  const sauBat = await hanhTrinh(PH2);
  check('bật lại → kế hoạch đã duyệt hiện lại nguyên vẹn (tắt không mất dữ liệu)',
    bat.status === 200 && sauBat.data?.keHoachBlock?.tenBlock === 'Block 2' && sauBat.data.keHoachBlock.khac.length === 1);

  // =========================================================================
  console.log('\n[6] Kỳ nghỉ hè: Block 1 sắp tới của năm học mới đứng trước block đã qua của năm học trước');
  // Dựng thẳng trong CSDL thử: Block 6 năm trước đã kết thúc 12 ngày trước,
  // Block 1 năm mới đã duyệt, 10 ngày nữa mới bắt đầu.
  const yy = Number(homNay.slice(0, 4));
  const NAM_TRUOC = `${yy - 1}-${yy}`;
  const NAM_MOI = `${yy}-${yy + 1}`;
  const baiHe = csdl(c => c.prepare('SELECT baiHocId FROM kehoachbe_lotrinh_muctieu ORDER BY rowid LIMIT 1').get().baiHocId);
  csdl(c => {
    const ke = c.prepare(`INSERT INTO kehoachbe_block_kh (id, studentId, classId, namHoc, lua, soBlock, tuNgay, denNgay, trangThai, ghiChu)
                          VALUES (?, 's4', 'c1', ?, ?, ?, ?, ?, 'da-duyet', ?)`);
    ke.run('khbk_he_cu', NAM_TRUOC, '4-5', 6, cong(homNay, -60), cong(homNay, -12), 'BLOCK-SAU-NAM-TRUOC (thử)');
    ke.run('khbk_he_moi', NAM_MOI, '5-6', 1, cong(homNay, 10), cong(homNay, 58), 'BLOCK-MOT-NAM-MOI (thử)');
    const ban = c.prepare(`INSERT INTO kehoachbe_block_ban (keBlockId, tuanId, baiHocId, linhVucCon, tenMon)
                           VALUES (?, 'khlt_he', ?, 'cam-toan', 'Maths')`);
    ban.run('khbk_he_cu', baiHe);
    ban.run('khbk_he_moi', baiHe);
  });
  const PH3 = (await login('ph.tuan', '123456')).cookie;   // bố của s4
  const he = (await hanhTrinh(PH3, 's4')).data?.keHoachBlock;
  check('thẻ chính là Block 1 sắp tới của năm học mới; Block 6 năm trước nằm trong các block khác',
    he?.tenBlock === 'Block 1' && he.ghiChu === 'BLOCK-MOT-NAM-MOI (thử)' && (he.khac || []).map(b => b.tenBlock).join() === 'Block 6',
    [he?.tenBlock, he?.ghiChu, (he?.khac || []).map(b => b.tenBlock)]);
  // Đối chứng: cùng một năm học thì block đã bắt đầu gần nhất vẫn là thẻ chính.
  csdl(c => c.prepare("UPDATE kehoachbe_block_kh SET namHoc = ? WHERE id = 'khbk_he_moi'").run(NAM_TRUOC));
  const cungNam = (await hanhTrinh(PH3, 's4')).data?.keHoachBlock;
  check('đối chứng: hai block cùng năm học → block đã bắt đầu gần nhất (Block 6) vẫn là thẻ chính',
    cungNam?.tenBlock === 'Block 6', cungNam?.tenBlock);

  // =========================================================================
  console.log('\n[7] "Mở lại": gia đình vẫn đọc đúng bản đã duyệt lần trước cho tới khi duyệt lại');
  // Chủ dự án 06/12 (Đ277, "2A"): mở lại để cô sửa không làm kế hoạch biến
  // khỏi màn gia đình. Trong lúc nháp / chờ duyệt / trả lại, gia đình đọc bản
  // chụp và lời nhắn của lần duyệt trước — không đọc lộ trình sống, không đọc
  // chữ cô đang sửa. Duyệt lại thì bản mới thay vào.
  const GHI_CU_B2 = 'Con thích hát bài chào, cô và con tập thêm ở góc âm nhạc (thử)';
  const GHI_CU_B1 = 'Block 1: con làm quen với lớp (thử)';
  const NHAP_B2 = 'NHAP-DANG-SUA-BLOCK-HAI (thử)';
  const NHAP_B1 = 'NHAP-DANG-SUA-BLOCK-MOT (thử)';
  const LY_DO = 'LY-DO-MO-LAI-NOI-BO (thử)';
  const traLai = (id) => req('POST', `${BL}/duyet`, { cookie: QL, body: { ids: [id], quyetDinh: 'tra-lai', yKienDuyet: 'Y-KIEN-TRA-LAI (thử)' } });
  const truoc = (await hanhTrinh(PH2)).data?.keHoachBlock;
  const monCu = JSON.stringify(truoc?.mon);
  const monCuB1 = JSON.stringify(truoc?.khac?.[0]?.mon);
  check('chuẩn bị: gia đình đang thấy Block 2 (lời nhắn cũ) và Block 1 trong các block khác',
    truoc?.tenBlock === 'Block 2' && truoc.ghiChu === GHI_CU_B2 && truoc.khac?.[0]?.ghiChu === GHI_CU_B1, [truoc?.tenBlock, truoc?.ghiChu]);

  // Văn phòng sửa lộ trình của Block 2 TRƯỚC khi mở lại cũng được, nhưng làm
  // trong lúc mở lại thì mới thử được "không đọc lộ trình sống".
  const mo2 = await req('POST', `${BL}/mo-lai`, { cookie: QL, body: { id: KE2, lyDo: LY_DO } });
  const mo1 = await req('POST', `${BL}/mo-lai`, { cookie: QL, body: { id: KE1, lyDo: LY_DO } });
  const sua2 = await luu(2, NHAP_B2);
  const sua1 = await luu(1, NHAP_B1);
  const lt = (await req('GET', '/api/kehoachbe/lo-trinh?tatCa=1', { cookie: QL })).data || {};
  const idMa = (ma) => Object.keys(lt.mucTieu || {}).find(id => lt.mucTieu[id].ma === ma);
  const lan = (con) => (lt.lan || []).find(l => l.lua === '4-5' && l.linhVucCon === con) || { tuan: [] };
  const toanB2T1 = lan('cam-toan').tuan.find(t => t.nhan === 'Block 2 · Tuần 1');
  const kpB2T1 = lan('cam-kham-pha').tuan.find(t => t.nhan === 'Block 2 · Tuần 1');
  const CAU_BO = 'Count pebbles in a row, set 6 (made up)';
  const bo = await req('POST', `/api/kehoachbe/lo-trinh/tuan/${toanB2T1?.id}/bo-muc`, { cookie: QL, body: { baiHocId: idMa('2Mn.6') } });
  const them = await req('POST', `/api/kehoachbe/lo-trinh/tuan/${kpB2T1?.id}/muc`, { cookie: QL, body: { baiHocId: idMa('2KX.90') } });
  check('chuẩn bị: quản lý mở lại Block 2 và Block 1, cô sửa lời nhắn cả hai; văn phòng bỏ 2Mn.6 và xếp mục "Chưa xếp tuần" vào Block 2',
    mo2.status === 200 && mo1.status === 200 && sua2.status === 200 && sua2.data.ke.trangThai === 'nhap'
      && sua1.status === 200 && bo.status === 200 && them.status === 200 && monCu.includes(CAU_BO),
    [mo2.data, mo1.data, sua2.data, sua1.data, bo.data, them.data]);

  const kiemBanCu = (kb2, nhan) => {
    check(`${nhan}: gia đình vẫn thấy Block 2 với lời nhắn CŨ`,
      kb2?.tenBlock === 'Block 2' && kb2.ghiChu === GHI_CU_B2, [kb2?.tenBlock, kb2?.ghiChu]);
    check(`${nhan}: mục tiêu đúng bản đã duyệt lần trước (2Mn.6 còn, mục mới xếp vào lộ trình chưa vào)`,
      JSON.stringify(kb2?.mon) === monCu && !JSON.stringify(kb2).includes(CAU_CHUA_XEP), kb2?.mon);
    check(`${nhan}: Block 1 (đã qua) vẫn trong các block khác với lời nhắn CŨ, mục tiêu như cũ`,
      (kb2?.khac || []).map(b => b.tenBlock).join() === 'Block 1' && kb2.khac[0].ghiChu === GHI_CU_B1
        && JSON.stringify(kb2.khac[0].mon) === monCuB1, kb2?.khac?.map(b => [b.tenBlock, b.ghiChu]));
  };
  const kiemKhongLo = (data, nhan) => {
    const chu = JSON.stringify(data);
    check(`${nhan}: không lộ chữ nháp, lý do mở lại, ý kiến trả lại, mã mục tiêu, nhãn loại, khoá cấm`,
      !/NHAP-DANG-SUA|LY-DO-MO-LAI|Y-KIEN-TRA-LAI|BAN-NHAP-BLOCK-BA/.test(chu) && !MA_MAU.test(chu)
        && !/\b(Focus|Ongoing|Partial)\b/.test(chu) && khoaCam(data?.keHoachBlock).length === 0,
      (chu.match(/NHAP-DANG-SUA|LY-DO-MO-LAI|Y-KIEN-TRA-LAI|BAN-NHAP-BLOCK-BA/) || [])[0]);
  };

  ht = await hanhTrinh(PH2);
  check('mở lại (nháp) → Hành trình 200', ht.status === 200, ht.data);
  kiemBanCu(ht.data?.keHoachBlock, 'nháp sau mở lại');
  kiemKhongLo(ht.data, 'nháp sau mở lại');
  const nhaKhacMo = await hanhTrinh(PH1);
  check('nháp sau mở lại: phụ huynh nhà khác → 403, không lộ kế hoạch',
    nhaKhacMo.status === 403 && !JSON.stringify(nhaKhacMo.data).includes('made up'), nhaKhacMo.data);

  const gui2 = await gui(2);
  ht = await hanhTrinh(PH2);
  check('cô gửi duyệt lại Block 2 → chờ duyệt', gui2.data?.daGui === 1, gui2.data);
  kiemBanCu(ht.data?.keHoachBlock, 'chờ duyệt lại');
  kiemKhongLo(ht.data, 'chờ duyệt lại');

  const tl2 = await traLai(KE2);
  ht = await hanhTrinh(PH2);
  check('quản lý trả lại Block 2 → 200', tl2.status === 200, tl2.data);
  kiemBanCu(ht.data?.keHoachBlock, 'bị trả lại');
  kiemKhongLo(ht.data, 'bị trả lại');

  // Kế hoạch CHƯA TỪNG duyệt vẫn vắng, ở cả nháp lẫn chờ duyệt.
  const gui3 = await gui(3);
  ht = await hanhTrinh(PH2);
  check('Block 3 chưa từng duyệt, đang chờ duyệt → vẫn vắng khỏi màn gia đình',
    gui3.data?.daGui === 1 && !(ht.data?.keHoachBlock?.khac || []).some(b => b.tenBlock === 'Block 3')
      && ht.data?.keHoachBlock?.tenBlock === 'Block 2', ht.data?.keHoachBlock?.khac?.map(b => b.tenBlock));

  // Duyệt lại → bản mới thay vào.
  await gui(2);
  await gui(1);
  const dl2 = await duyet(KE2);
  const dl1 = await duyet(KE1);
  ht = await hanhTrinh(PH2);
  const sau = ht.data?.keHoachBlock;
  const coThayMoi = (await req('GET', `${BL}?studentId=${SID}&soBlock=2`, { cookie: GVNN })).data?.block;
  const kyVongMoi = (coThayMoi?.mon || []).map(m => ({ ten: m.ten,
    muc: [...new Map(m.tuan.flatMap(t => t.muc).map(x => [x.baiHocId, x.ten])).values()] })).filter(m => m.muc.length);
  check('duyệt lại Block 2 và Block 1 → 200', dl2.status === 200 && dl1.status === 200, [dl2.data, dl1.data]);
  check('sau khi duyệt lại: gia đình thấy lời nhắn MỚI của Block 2',
    sau?.tenBlock === 'Block 2' && sau.ghiChu === NHAP_B2, [sau?.tenBlock, sau?.ghiChu]);
  check('sau khi duyệt lại: mục tiêu là bản chụp MỚI (2Mn.6 đã bỏ thì vắng, mục mới xếp vào thì có), đúng bằng bản cô thấy',
    JSON.stringify(sau?.mon) === JSON.stringify(kyVongMoi) && !JSON.stringify(sau?.mon).includes(CAU_BO)
      && JSON.stringify(sau?.mon).includes(CAU_CHUA_XEP), [sau?.mon, kyVongMoi]);
  check('sau khi duyệt lại: Block 1 (đã qua) lời nhắn mới, mục tiêu đứng yên như bản cũ (luật lịch sử)',
    sau?.khac?.[0]?.tenBlock === 'Block 1' && sau.khac[0].ghiChu === NHAP_B1 && JSON.stringify(sau.khac[0].mon) === monCuB1,
    sau?.khac?.map(b => [b.tenBlock, b.ghiChu]));
  check('sau khi duyệt lại: Block 3 chưa từng duyệt vẫn vắng',
    !(sau?.khac || []).some(b => b.tenBlock === 'Block 3') && !JSON.stringify(ht.data).includes('BAN-NHAP-BLOCK-BA'));

  // Kế hoạch mở lại TRƯỚC Đ277 không có dòng lời nhắn đã chép: gia đình vẫn
  // thấy mục tiêu đã duyệt, lời nhắn trống — không bao giờ lấy chữ nháp.
  const moLan2 = await req('POST', `${BL}/mo-lai`, { cookie: QL, body: { id: KE2, lyDo: LY_DO } });
  csdl(c => c.prepare('DELETE FROM kehoachbe_block_ban_ghi_chu WHERE keBlockId = ?').run(KE2));
  const suaLan2 = await luu(2, 'NHAP-DANG-SUA-LAN-HAI (thử)');
  ht = await hanhTrinh(PH2);
  check('mở lại mà chưa có lời nhắn đã chép (dữ liệu trước Đ277) → mục tiêu bản đã duyệt, lời nhắn trống, không lộ chữ nháp',
    moLan2.status === 200 && suaLan2.status === 200 && ht.data?.keHoachBlock?.tenBlock === 'Block 2'
      && ht.data.keHoachBlock.ghiChu === '' && JSON.stringify(ht.data.keHoachBlock.mon) === JSON.stringify(sau?.mon)
      && !JSON.stringify(ht.data).includes('NHAP-DANG-SUA-LAN-HAI'), ht.data?.keHoachBlock?.ghiChu);
} finally {
  await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
