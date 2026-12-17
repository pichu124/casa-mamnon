// Bài canh XUẤT EXCEL BÁO CÁO CAMBRIDGE THEO BLOCK (Đ289, lỗi baocao-xuat-3 —
// review 17/12).
//
// Chạy bằng:  node test/xuat-bao-cao-cambridge-block-1712.test.mjs
//
// Bản Cambridge theo block có phần chính là các mục tiêu của block kèm mức cô
// ghi ở Nhìn lại cuối block (`baocaohoctap_cam_muc`), cộng một ô nhận xét
// chung của mẫu. Đường xuất chỉ đọc ô của mẫu, nên tệp Excel chỉ còn dòng
// "Nhận xét chung": nhà trường tưởng cô chưa đánh giá, hồ sơ lưu thiếu.
//
//   [1] Dựng bản thật: lộ trình Maths, kế hoạch Block 2 đã duyệt, cô nước ngoài
//       mở bản, nhìn lại một mục tiêu "Đạt yêu cầu", lấy lại mức, viết nhận xét.
//   [2] Tệp xuất có mỗi mục tiêu một dòng: Phần = môn, Mục = nhóm › mảng, Nội
//       dung = câu mục tiêu — mức (ký tự); mục chưa nhìn lại chỉ có câu.
//   [3] Vẫn còn dòng nhận xét chung; bản Cambridge theo kỳ ngày (không block)
//       ra như cũ, không có dòng mục tiêu nào.
//
// ĐỒNG HỒ CỐ ĐỊNH thứ Tư 04/11/2026 (Block 2 của nhóm c1 = 26/10–13/12).
// Câu tiếng Anh trong bài là câu tự đặt — chữ thật của Cambridge có bản quyền.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, datChucVu, dungMayChu, taoBoDem, taoReq,
  taoLogin, batPhanHe, GOC,
} from './_chung.mjs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const xlsx = require(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const CONG = Number(process.env.TEST_PORT || 8410);
const GIO_THU = '2026-11-04T10:00';
process.env.CASA_GIO_THU = GIO_THU;

// Cùng bố cục tệp kế hoạch theo tuần với test/bao-cao-cambridge-theo-block.test.mjs.
const COT = ['Block', 'Tuần', 'Tuần chung (1–30)', 'Nhóm chính', 'Mảng', 'Mã', 'Learning statement', 'Loại'];
const du = (buf) => `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${buf.toString('base64')}`;
const TOAN = (w) => `Count pebbles in a row, set ${w} (made up)`;
const NHOM = (w) => `Group Maths ${w % 2 ? 'A' : 'B'}`;
const MANG = (w) => `Strand ${w % 3}`;
const tepToan = () => {
  const hang = [COT];
  for (let w = 1; w <= 15; w++) {
    hang.push([`Block ${Math.ceil(w / 5)}`, `Tuần ${((w - 1) % 5) + 1}`, String(w), NHOM(w), MANG(w), `2Mn.${w}`, TOAN(w), 'Focus']);
  }
  return { ten: 'EY2_Maths_Ke_hoach_theo_tuan.xlsx', du: du(xlsx.ghi([
    { ten: 'Đọc trước', hang: [['CAMBRIDGE EARLY YEARS 2 – Mathematics: Kế hoạch học theo tuần']] },
    { ten: 'Kế hoạch theo tuần', dongTieuDe: true, hang },
  ])) };
};

const DIR = thuMucTam('xuat-bao-cao-cambridge-block-1712');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe', 'baocaohoctap', 'xuatbaocao']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'xbcb1712_ht');
daDoiMatKhau(DIR, 'xbcb1712_ht');
datChucVu(DIR, 'xbcb1712_ht', 'hieu-truong');

const sv = await dungMayChu({ port: CONG, dir: DIR, env: { CASA_GIO_THU: GIO_THU } });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
async function tai(duong, cookie) {
  const r = await fetch(sv.BASE + duong, { headers: { Cookie: cookie } });
  const buf = Buffer.from(await r.arrayBuffer());
  return { status: r.status, bang: r.status === 200 ? xlsx.doc(buf) : null, chu: r.status === 200 ? '' : buf.toString('utf8') };
}
try {
  const QL = (await login('xbcb1712_ht', mk)).cookie;
  const GVNN = (await login('giaovien.nn', '123456')).cookie;  // cô nước ngoài của nhóm c1
  const BL = '/api/kehoachbe/block';

  // =========================================================================
  console.log('\n[1] Dựng một bản Cambridge theo block có mức');
  const mau = await req('POST', '/api/baocaohoctap/mau', { cookie: QL, body: {
    loai: 'cambridge', ten: 'Cambridge theo block (thử)', tuThang: 36, denThang: 72,
    dong: [{ nhom: 'CAMBRIDGE', tieuDe: 'Nhận xét chung', tieuDeEn: 'General comment', kieu: 'chu' }] } });
  const MAU = mau.data?.mau?.id;
  const nap = await req('POST', '/api/kehoachbe/lo-trinh/nap-excel', { cookie: QL, body: { luu: true, tep: [tepToan()] } });
  const lich = await req('PUT', `${BL}/lich`, { cookie: QL, body: { classId: 'c1', ngayBatDau: '2026-09-07', soTuanBlock: 7 } });
  const l2 = await req('PUT', BL, { cookie: GVNN, body: { studentId: 's1', soBlock: 2, ghiChu: '' } });
  const KE2 = l2.data?.ke?.id;
  await req('POST', `${BL}/gui-duyet`, { cookie: GVNN, body: { studentId: 's1', soBlock: 2 } });
  const dy = await req('POST', `${BL}/duyet`, { cookie: QL, body: { ids: [KE2], quyetDinh: 'da-duyet', yKienDuyet: '' } });
  check('chuẩn bị: mẫu Cambridge, lộ trình Maths, lịch c1, kế hoạch Block 2 của s1 đã duyệt',
    mau.status === 200 && nap.status === 200 && lich.status === 200 && dy.status === 200,
    [mau.data?.error, nap.data?.error, lich.data?.error, dy.data?.error]);

  const tao = await req('POST', '/api/baocaohoctap/ban', { cookie: GVNN, body: { studentId: 's1', mauId: MAU, keBlockId: KE2 } });
  const BAN = tao.data?.ban?.id;
  const kh = (await req('GET', `${BL}?studentId=s1&soBlock=2`, { cookie: GVNN })).data?.block;
  const mucKh = (kh?.mon || []).flatMap(m => (m.tuan || []).flatMap(t => t.muc || []));
  const A = mucKh.find(x => x.ten === TOAN(6) || x.cau === TOAN(6));
  const nl = await req('PUT', `${BL}/nhin-lai`, { cookie: GVNN, body: { id: KE2, muc: [{ baiHocId: A?.baiHocId, mucDo: 'da-vung' }],
    oLop: 'Cô chơi đếm sỏi đầu giờ (thử)', oNha: 'Đếm bậc thang cùng con (thử)' } });
  const lm = await req('POST', `/api/baocaohoctap/ban/${BAN}/lam-moi-cam`, { cookie: GVNN, body: {} });
  const nx = (lm.data?.ban?.dong || []).find(d => d.tieuDe === 'Nhận xét chung') || {};
  const sua = await req('PUT', `/api/baocaohoctap/ban/${BAN}`, { cookie: GVNN, body: { o: [{ dongId: nx.id, chu: 'NHAN-XET-CHUNG (thử)' }] } });
  const cam = (lm.data?.ban?.camMuc?.mon || []).flatMap(m => m.nhom.flatMap(n => n.mang.flatMap(g => g.muc)));
  check('bản theo block mở được, nhìn lại một mục "Đạt yêu cầu", màn hình hiện mục tiêu kèm ký tự S',
    tao.status === 201 && nl.status === 200 && lm.status === 200 && sua.status === 200
      && cam.length >= 5 && cam.find(x => x.cau === TOAN(6))?.chuCai === 'S',
    [tao.status, tao.data?.error, nl.data?.error, lm.data?.error, sua.data?.error, cam.length]);

  // =========================================================================
  console.log('\n[2] Tệp Excel có mục tiêu và mức');
  const t = await tai('/api/xuatbaocao/baocao-hoctap?loai=cambridge&pham=be&studentId=s1&tu=2026-10-01&den=2026-12-31', QL);
  const hang = (t.bang?.[0]?.hang || []).slice(1).filter(h => h[0] && h[4] === 'Cambridge theo block (thử)');
  check('tải được', t.status === 200 && hang.length > 0, [t.status, t.chu]);
  const dongMt = hang.filter(h => h[5] === 'Maths');
  check('mỗi mục tiêu của bản một dòng, Phần = môn "Maths"',
    dongMt.length === cam.length && cam.every(x => dongMt.some(h => String(h[7]).startsWith(x.cau))),
    [dongMt.length, cam.length, hang.map(h => h.slice(5, 8))]);
  const dA = dongMt.find(h => String(h[7]).startsWith(TOAN(6))) || [];
  check('mục tiêu đã nhìn lại: Mục = nhóm › mảng, Nội dung = câu — Đạt yêu cầu (S)',
    dA[6] === `${NHOM(6)} › ${MANG(6)}` && dA[7] === `${TOAN(6)} — Đạt yêu cầu (S)`, dA);
  const dB = dongMt.find(h => String(h[7]).startsWith(TOAN(7))) || [];
  check('mục tiêu chưa nhìn lại: chỉ có câu, không mức nào', dB[7] === TOAN(7), dB);
  check('dòng mục tiêu mang đúng tình trạng bản (Nháp)', dongMt.length > 0 && dongMt.every(h => h[8] === 'Nháp'), dongMt.map(h => h[8]));

  // =========================================================================
  console.log('\n[3] Những chỗ phải giữ nguyên');
  check('vẫn có dòng nhận xét chung', hang.some(h => h[6] === 'Nhận xét chung' && h[7] === 'NHAN-XET-CHUNG (thử)'),
    hang.map(h => h.slice(5, 8)));
  const ky = await req('POST', '/api/baocaohoctap/ban', { cookie: GVNN, body: {
    studentId: 's2', mauId: MAU, tuNgay: '2026-10-01', denNgay: '2026-10-31' } });
  const t2 = await tai('/api/xuatbaocao/baocao-hoctap?loai=cambridge&pham=be&studentId=s2&tu=2026-10-01&den=2026-12-31', QL);
  const h2 = (t2.bang?.[0]?.hang || []).slice(1).filter(h => h[4] === 'Cambridge theo block (thử)');
  check('bản Cambridge theo kỳ ngày: chỉ dòng của mẫu, không dòng mục tiêu',
    ky.status === 201 && t2.status === 200 && h2.length === 1 && h2[0][6] === 'Nhận xét chung', [ky.status, ky.data?.error, h2]);
} finally {
  await sv.dung();
  donThuMucTam(DIR);
}
tongKet();
