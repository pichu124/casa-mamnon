// Bài canh BÁO CÁO THÁNG GẮN VỚI THÁNG (Đ289, lỗi baocao-xuat-2 — review 17/12).
//
// Chạy bằng:  node test/bao-cao-thang-ky-truot-1712.test.mjs
//
// Kỳ mặc định ở sổ nhóm là "ngày 1 tới hôm nay", nên mỗi ngày cô mở sổ lại là
// một kỳ khác. Máy chủ tra bản theo đúng (từ ngày, đến ngày): ngày 17/12 cô
// soạn bản 01/12–17/12, ngày 20/12 sổ (01/12–20/12) hiện bé như chưa có bản,
// cô bấm Soạn là đẻ bản thứ hai trống trơn, phần đã viết bị bỏ lại.
//
//   [1] Cô soạn bản tháng 12 ngày 17/12, gõ một ô.
//   [2] Ngày 20/12, sổ nhóm kỳ 01/12–20/12 thấy đúng bản ấy.
//   [3] Bấm Soạn ngày 20/12 → mở lại bản ấy (chữ cũ còn), không đẻ bản thứ hai.
//   [4] Giữ nguyên: tháng khác là bản khác; mẫu khác là bản khác; sổ loại
//       khác (định kỳ) không lẫn bản tháng.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const CONG = Number(process.env.TEST_PORT || 8409);
const GIO_THU = '2026-12-17T10:00';
process.env.CASA_GIO_THU = GIO_THU;

const DIR = thuMucTam('bao-cao-thang-ky-truot-1712');
sinhDuLieu(DIR);
batPhanHe(DIR, ['baocaohoctap']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'bckt1712_ht');
daDoiMatKhau(DIR, 'bckt1712_ht');

const sv = await dungMayChu({ port: CONG, dir: DIR, env: { CASA_GIO_THU: GIO_THU } });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
try {
  const QL = (await login('bckt1712_ht', mk)).cookie;
  const GV = (await login('giaovien', '123456')).cookie;   // cô phụ trách nhóm c1 (có bé s1)

  const taoMau = (loai, ten) => req('POST', '/api/baocaohoctap/mau', { cookie: QL, body: {
    loai, ten, tuThang: 0, denThang: 72, dong: [{ nhom: 'NHẬN XÉT', tieuDe: 'Cô viết', kieu: 'chu' }] } });
  const mA = await taoMau('thang', 'Tháng A (thử)');
  const mB = await taoMau('thang', 'Tháng B (thử)');
  const mK = await taoMau('hocky', 'Định kỳ (thử)');
  const MAU = mA.data?.mau?.id;
  check('chuẩn bị: hai mẫu tháng và một mẫu định kỳ',
    mA.status === 200 && mB.status === 200 && mK.status === 200, [mA.data, mB.data, mK.data]);

  const moBan = (mauId, tu, den) => req('POST', '/api/baocaohoctap/ban', { cookie: GV, body: {
    studentId: 's1', mauId, tuNgay: tu, denNgay: den } });
  const so = (tu, den, loai = 'thang') => req('GET',
    `/api/baocaohoctap/nhom?classId=c1&tuNgay=${tu}&denNgay=${den}&loai=${loai}`, { cookie: GV });
  const s1Cua = (r) => (r.data?.danhSach || []).find(x => x.studentId === 's1') || {};

  // =========================================================================
  console.log('\n[1] Ngày 17/12: cô soạn bản tháng 12 (kỳ mặc định 01/12–17/12)');
  const a = await moBan(MAU, '2026-12-01', '2026-12-17');
  const BAN = a.data?.ban?.id;
  const dong = (a.data?.ban?.dong || []).find(d => d.kieu === 'chu') || {};
  const luu = await req('PUT', `/api/baocaohoctap/ban/${BAN}`, { cookie: GV, body: { o: [{ dongId: dong.id, chu: 'CHU-CO-VIET-NGAY-17' }] } });
  check('mở bản → 201, gõ một ô → 200', a.status === 201 && luu.status === 200, [a.status, a.data?.error, luu.data]);

  // =========================================================================
  console.log('\n[2] Ngày 20/12: sổ nhóm kỳ 01/12–20/12');
  const so20 = await so('2026-12-01', '2026-12-20');
  const x20 = s1Cua(so20);
  check('sổ thấy đúng bản cô đã soạn (banId, cacBan có bản ấy, đang soạn)',
    so20.status === 200 && x20.banId === BAN && (x20.cacBan || []).length === 1
      && x20.cacBan[0].banId === BAN && x20.cacBan[0].buoc === 'nhap', [so20.status, x20]);
  const soCaThang = s1Cua(await so('2026-12-01', '2026-12-31'));
  check('sổ trọn tháng 01/12–31/12 cũng thấy đúng bản ấy', soCaThang.banId === BAN, soCaThang);

  // =========================================================================
  console.log('\n[3] Ngày 20/12: cô bấm Soạn');
  const b = await moBan(MAU, '2026-12-01', '2026-12-20');
  const oCu = ((b.data?.ban?.dong || []).find(d => d.id === dong.id) || {}).chu;
  check('mở lại đúng bản đã có (200, daCoSan), chữ cô viết ngày 17 còn nguyên',
    b.status === 200 && b.data.daCoSan === true && b.data.ban?.id === BAN && oCu === 'CHU-CO-VIET-NGAY-17',
    [b.status, b.data?.daCoSan, b.data?.ban?.id, oCu]);
  const cuaBe = await req('GET', '/api/baocaohoctap/cua-be?studentId=s1', { cookie: GV });
  const thang12 = (cuaBe.data?.ban || []).filter(x => x.loai === 'thang' && x.denNgay.startsWith('2026-12'));
  check('bé chỉ có MỘT bản tháng 12 của mẫu này', thang12.length === 1 && thang12[0].id === BAN,
    thang12.map(x => `${x.id} ${x.tuNgay}..${x.denNgay}`));

  // =========================================================================
  console.log('\n[4] Những chỗ phải giữ nguyên');
  const so11 = s1Cua(await so('2026-11-01', '2026-11-30'));
  check('sổ tháng 11 không lẫn bản tháng 12', so11.banId === null && (so11.cacBan || []).length === 0, so11);
  const t11 = await moBan(MAU, '2026-11-01', '2026-11-30');
  check('soạn tháng 11 → bản mới (201), khác bản tháng 12',
    t11.status === 201 && t11.data.ban?.id && t11.data.ban.id !== BAN, [t11.status, t11.data?.ban?.id]);
  const khacMau = await moBan(mB.data?.mau?.id, '2026-12-01', '2026-12-20');
  check('mẫu tháng khác cùng tháng 12 → bản mới (201)',
    khacMau.status === 201 && khacMau.data.ban?.id !== BAN, [khacMau.status, khacMau.data?.ban?.id]);
  const soK = s1Cua(await so('2026-12-01', '2026-12-20', 'hocky'));
  check('sổ loại định kỳ cùng kỳ không lẫn bản tháng', soK.banId === null && (soK.cacBan || []).length === 0, soK);
} finally {
  await sv.dung();
  donThuMucTam(DIR);
}
tongKet();
