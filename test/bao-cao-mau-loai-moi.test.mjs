// Bài canh MẪU KHỞI ĐẦU CHO HAI LOẠI BÁO CÁO MỚI (Đ281, phản hồi 09/12 mục 8).
//
// Chạy bằng:  node test/bao-cao-mau-loai-moi.test.mjs
//
// Dữ liệu mẫu có sẵn mẫu "Báo cáo thể chất tháng" và "Báo cáo Cambridge theo
// block", nhưng máy của trường thì không — trường chưa từng có hai loại báo cáo
// này. Lúc khởi động, phân hệ tạo MỘT lần mẫu khởi đầu cho loại nào trường chưa
// có mẫu nào, và không đụng loại đã có mẫu.
//
//   [1] Trường không có mẫu thể chất, có mẫu Cambridge cũ: chỉ tạo mẫu thể chất;
//       mẫu Cambridge cũ giữ nguyên, không thêm mẫu Cambridge thứ hai.
//   [2] Khởi động lại: không tạo thêm (đã có dấu chạy một lần).
//   [3] Trường không có mẫu Cambridge nào: tạo mẫu "Báo cáo Cambridge theo block".
import { thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, batPhanHe } from './_chung.mjs';
import Database from 'better-sqlite3';
import path from 'path';

const { check, tongKet } = taoBoDem();
const CONG = Number(process.env.TEST_PORT || 8291);
const DOT = 'd281-mau-the-chat-va-cambridge-block';

const DIR = thuMucTam('bao-cao-mau-loai-moi');
sinhDuLieu(DIR, { phanHe: true });
batPhanHe(DIR, ['kehoachbe', 'baocaohoctap']);
const CSDL = path.join(DIR, 'school.db');
const csdl = (fn) => { const c = new Database(CSDL, { timeout: 10000 }); try { return fn(c); } finally { c.close(); } };
const mau = (loai) => csdl(c => c.prepare('SELECT id, ten FROM baocaohoctap_mau WHERE loai = ? ORDER BY rowid').all(loai));
const dongCua = (id) => csdl(c => c.prepare('SELECT tieuDe, gocLinhVuc FROM baocaohoctap_dong WHERE mauId = ? ORDER BY thuTu').all(id));
// Bỏ mẫu của một loại cho giống máy của trường (chỉ trên dữ liệu thử).
const boMau = (loai) => csdl(c => {
  const ids = c.prepare('SELECT id FROM baocaohoctap_mau WHERE loai = ?').all(loai).map(r => r.id);
  for (const id of ids) {
    const dong = c.prepare('SELECT id FROM baocaohoctap_dong WHERE mauId = ?').all(id).map(r => r.id);
    for (const d of dong) c.prepare('DELETE FROM baocaohoctap_dong_con WHERE dongId = ?').run(d);
    c.prepare('DELETE FROM baocaohoctap_dong WHERE mauId = ?').run(id);
    c.prepare('DELETE FROM baocaohoctap_mau WHERE id = ?').run(id);
  }
});
const xoaDau = () => csdl(c => { try { c.prepare('DELETE FROM baocaohoctap_dot_nap WHERE dot = ?').run(DOT); } catch (_) { /* bảng chưa có */ } });

async function khoiDong() {
  const sv = await dungMayChu({ port: CONG, dir: DIR });
  await sv.dungHan();
}

try {
  console.log('\n[1] Không có mẫu thể chất, có mẫu Cambridge cũ: chỉ tạo mẫu thể chất');
  boMau('thechat');
  xoaDau();
  const camTruoc = mau('cambridge');
  check('chuẩn bị: không còn mẫu thể chất, còn mẫu Cambridge', mau('thechat').length === 0 && camTruoc.length > 0, camTruoc);
  await khoiDong();
  const tc = mau('thechat');
  check('tạo đúng một mẫu "Báo cáo thể chất tháng"', tc.length === 1 && tc[0].ten === 'Báo cáo thể chất tháng', tc);
  const dTc = tc[0] ? dongCua(tc[0].id) : [];
  check('mẫu thể chất có dòng điền sẵn góc Thể chất và ô nhận xét chung',
    dTc.some(d => d.gocLinhVuc === 'the-chat') && dTc.some(d => d.tieuDe === 'Nhận xét chung'), dTc);
  check('mẫu Cambridge cũ giữ nguyên, không thêm mẫu Cambridge nào',
    JSON.stringify(mau('cambridge')) === JSON.stringify(camTruoc), mau('cambridge'));

  console.log('\n[2] Khởi động lại: không tạo thêm');
  await khoiDong();
  check('vẫn một mẫu thể chất', mau('thechat').length === 1, mau('thechat'));

  console.log('\n[3] Không có mẫu Cambridge nào: tạo mẫu Cambridge theo block');
  boMau('cambridge');
  xoaDau();
  await khoiDong();
  const cam = mau('cambridge');
  check('tạo đúng một mẫu "Báo cáo Cambridge theo block"', cam.length === 1 && cam[0].ten === 'Báo cáo Cambridge theo block', cam);
  check('mẫu thể chất không bị nhân đôi', mau('thechat').length === 1, mau('thechat'));
} finally {
  donThuMucTam(DIR);
}

tongKet();
