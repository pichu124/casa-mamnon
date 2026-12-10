#!/usr/bin/env node
// Xoá Letter for Parent + Weekly Plan làm từ một ngày trở đi, để văn phòng
// làm lại từ đầu (chủ dự án yêu cầu 10/12/2026, sau khi bản đọc tệp Word cũ
// nạp thiếu tuần và dồn thư — xem Đ283 trong docs/TIEN-DO.md).
//
//   DATA_DIR=/var/lib/casa-mamnon npm run xoa-cambridge-mau            # chỉ xem, không xoá
//   DATA_DIR=/var/lib/casa-mamnon npm run xoa-cambridge-mau -- --xoa   # tự sao lưu rồi xoá thật
//   … -- --tu 2026-12-07                                              # mốc ngày (mặc định 07/12/2026)
//
// XOÁ GÌ
//
//   1. Bài Letter for Parent ('thu-phu-huynh') và Weekly Plan ('cambridge') TẠO
//      TỪ MỐC NGÀY trở đi (giờ Việt Nam) — gồm cả bài đã gửi gia đình — cùng mọi
//      dòng phụ của bài (khung, hoạt động, story, khoảng ngày, bản chụp mẫu, ảnh,
//      tệp kèm) và tệp ảnh / tài liệu của bài trên đĩa.
//   2. TOÀN BỘ Kho mẫu (mẫu, các môn, đoạn mở đầu) — mọi mẫu đều nạp sau mốc.
//   3. Lịch gửi theo tuần của các tuần từ mốc trở đi (giờ hẹn, "bỏ qua", dấu đã
//      gửi). Phải xoá cùng bài: còn dấu "đã gửi" thì việc hẹn giờ không gửi
//      lại tuần ấy sau khi nạp mẫu mới.
//
// GIỮ NGUYÊN
//
//   • Bài làm TRƯỚC mốc; bài không ghi giờ tạo (không đoán, nghiêng về giữ).
//   • Home Connection ('ket-noi'), lộ trình Cambridge trong Kho bài học, lịch
//     block và kế hoạch block của cô — thuộc phân hệ khác, script không chạm.
//   • Cài đặt giờ tự gửi (`cambridge_cai_dat`).
//
// AN TOÀN
//
//   Mặc định CHỈ XEM. Có --xoa thì chạy `scripts/backup.js` trước; sao lưu hỏng
//   là DỪNG, không xoá gì. Mọi câu xoá chạy trong MỘT giao dịch: hỏng giữa
//   chừng là không xoá gì. Tệp trên đĩa chỉ xoá sau khi giao dịch xong, và chỉ
//   xoá tệp không còn bài nào giữ lại dùng chung.
'use strict';

// Dòng đầu tiên: thiếu DATA_DIR trên máy chủ thật thì dừng ngay (Đ234b).
require('./canh-thu-muc-du-lieu')();

const path = require('path');
const { execFileSync } = require('child_process');

const args = process.argv.slice(2);
const XOA = args.includes('--xoa');
const iTu = args.indexOf('--tu');
const TU = iTu >= 0 ? String(args[iTu + 1] || '') : '2026-12-07';
if (!/^\d{4}-\d{2}-\d{2}$/.test(TU) || Number.isNaN(Date.parse(`${TU}T00:00:00Z`))) {
  console.error(`Mốc ngày "${TU}" không đúng dạng NĂM-THÁNG-NGÀY, ví dụ --tu 2026-12-07`);
  process.exit(2);
}
// 00:00 giờ Việt Nam (UTC+7, không có giờ mùa hè) của ngày mốc.
const MOC_MS = Date.parse(`${TU}T00:00:00+07:00`);
// Thứ Hai của tuần chứa ngày mốc — lịch gửi khoá theo thứ Hai.
const thuHaiCua = (s) => {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};
const THU_HAI_MOC = thuHaiCua(TU);
const tuMoc = (iso) => {
  const t = Date.parse(String(iso || ''));
  return !Number.isNaN(t) && t >= MOC_MS;
};

const db = require('../lib/db');
const uploads = require('../lib/uploads');

const coBang = (ten) => !!db.first('sqlite_master', "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?", [ten]);
if (!coBang('cambridge_bai')) {
  console.log('Máy chủ chưa từng bật phân hệ Cambridge — không có gì để xoá.');
  process.exit(0);
}

const LOAI_XOA = ['thu-phu-huynh', 'cambridge'];
const TEN_LOAI = { 'thu-phu-huynh': 'Letter for Parent', cambridge: 'Weekly Plan' };
const BANG_PHU_BAI = [
  'cambridge_anh_be', 'cambridge_bai_khung', 'cambridge_bai_hoat_dong', 'cambridge_bai_them',
  'cambridge_bai_khoang', 'cambridge_bai_tu_mau', 'cambridge_anh', 'cambridge_tep',
].filter(coBang);
const tenAnh = (chu) => String(chu || '').split('\n').map(s => s.trim()).filter(Boolean);

// Chọn những gì sẽ xoá. Gọi HAI lần: một lần để báo cáo, một lần nữa NGAY
// TRONG giao dịch xoá — trong lúc sao lưu, đồng hồ hẹn giờ của máy chủ đang
// chạy có thể vừa gửi thêm bài; xoá theo danh sách cũ thì bài ấy sống sót cùng
// dấu "đã gửi" và tuần ấy không bao giờ được gửi lại từ mẫu mới.
function chon() {
  // 1. Bài
  const moiBai = db.all('cambridge_bai', `SELECT id, loai, tieuDe, classId, tuan, congBoLuc, taoLuc, anh
    FROM cambridge_bai WHERE loai IN (${LOAI_XOA.map(() => '?').join(',')})`, LOAI_XOA);
  const baiXoa = moiBai.filter(b => tuMoc(b.taoLuc));
  const idXoa = new Set(baiXoa.map(b => b.id));
  const tepXoa = coBang('cambridge_tep')
    ? db.all('cambridge_tep', 'SELECT id, baiId, file FROM cambridge_tep').filter(t => idXoa.has(t.baiId))
    : [];
  // Ảnh: chỉ xoá tệp không còn bài nào khác (của mọi loại) nhắc tới.
  const anhConDung = new Set();
  for (const b of db.all('cambridge_bai', 'SELECT id, anh FROM cambridge_bai')) {
    if (!idXoa.has(b.id)) tenAnh(b.anh).forEach(f => anhConDung.add(f));
  }
  const anhXoa = [...new Set(baiXoa.flatMap(b => tenAnh(b.anh)))].filter(f => !anhConDung.has(f));
  // 2. Kho mẫu — toàn bộ
  const mau = coBang('cambridge_mau')
    ? db.all('cambridge_mau', 'SELECT id, loai FROM cambridge_mau')
    : [];
  // 3. Lịch gửi
  const lich = coBang('cambridge_lich_cong_bo')
    ? db.all('cambridge_lich_cong_bo', 'SELECT classId, thuHai, henLuc, boQua, congBoLuc, ghiLuc FROM cambridge_lich_cong_bo')
      .filter(r => r.thuHai >= THU_HAI_MOC || tuMoc(r.ghiLuc))
    : [];
  return { baiXoa, baiGiu: moiBai.length - baiXoa.length, idXoa, tepXoa, anhXoa, mau, lich };
}
const { baiXoa, baiGiu, tepXoa, anhXoa, mau, lich } = chon();

// ---------- Báo cáo ----------
const tenNhom = new Map(db.classes().map(c => [c.id, c.name]));
console.log(`Thư mục dữ liệu: ${process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : '(mặc định trong kho mã)'}`);
console.log(`Mốc: từ 00:00 ngày ${TU} (giờ Việt Nam) trở đi.\n`);
console.log(`1. Bài Letter for Parent / Weekly Plan sẽ xoá: ${baiXoa.length} (giữ lại ${baiGiu} bài làm trước mốc)`);
for (const loai of LOAI_XOA) {
  const cua = baiXoa.filter(b => b.loai === loai);
  if (!cua.length) continue;
  const daGui = cua.filter(b => b.congBoLuc).length;
  console.log(`   • ${TEN_LOAI[loai]}: ${cua.length} bài (${daGui} bài đã gửi gia đình)`);
  const theoNhom = new Map();
  for (const b of cua) {
    const ten = b.classId ? (tenNhom.get(b.classId) || 'nhóm đã đóng') : 'cả trường / cả cơ sở';
    theoNhom.set(ten, (theoNhom.get(ten) || 0) + 1);
  }
  for (const [ten, so] of theoNhom) console.log(`       ${ten}: ${so}`);
}
console.log(`   Kèm theo: ${tepXoa.length} tệp tài liệu, ${anhXoa.length} ảnh trên đĩa.`);
console.log(`2. Mẫu trong Kho mẫu sẽ xoá: ${mau.length} (toàn bộ)`);
for (const loai of LOAI_XOA) {
  const cua = mau.filter(m => m.loai === loai);
  if (cua.length) console.log(`   • ${TEN_LOAI[loai]}: ${cua.length} mẫu`);
}
console.log(`3. Lịch gửi theo tuần sẽ xoá: ${lich.length} dòng (tuần từ ${THU_HAI_MOC} trở đi)`);
const boQua = lich.filter(r => r.boQua);
const henRieng = lich.filter(r => r.henLuc && !r.congBoLuc && !r.boQua);
if (boQua.length || henRieng.length) {
  console.log(`   ⚠ Trong đó ${boQua.length} tuần đã đánh dấu "bỏ qua" và ${henRieng.length} giờ hẹn riêng chưa tới — xoá xong`);
  console.log('     văn phòng phải đặt lại ở Lịch dự kiến, nếu không các tuần ấy gửi theo giờ tự gửi chung:');
  for (const r of [...boQua, ...henRieng]) {
    console.log(`       ${tenNhom.get(r.classId) || r.classId} · tuần ${r.thuHai}: ${r.boQua ? 'bỏ qua' : `hẹn ${r.henLuc}`}`);
  }
}
console.log('\nGiữ nguyên: Home Connection, lộ trình Cambridge trong Kho bài học, lịch block, kế hoạch block của cô, giờ tự gửi.');

if (!baiXoa.length && !mau.length && !lich.length) {
  console.log('\nKhông có gì để xoá.');
  process.exit(0);
}
if (!XOA) {
  console.log('\nĐây mới là XEM TRƯỚC — chưa xoá gì. Xoá thật thì chạy lại, thêm:  -- --xoa');
  process.exit(0);
}

// ---------- Sao lưu trước, hỏng là dừng ----------
console.log('\nĐang sao lưu trước khi xoá…');
try {
  execFileSync(process.execPath, [path.join(__dirname, 'backup.js')], { stdio: 'inherit', env: process.env });
} catch (err) {
  console.error(`\nSao lưu KHÔNG thành công — dừng lại, chưa xoá gì. (${err.message})`);
  process.exit(1);
}

// ---------- Xoá trong một giao dịch ----------
// Chọn lại TRONG giao dịch (xem `chon()`). Giao dịch IMMEDIATE giành khoá ghi
// ngay từ đầu (chờ tối đa thời gian chờ khoá của kết nối nếu máy chủ đang ghi),
// nên đồng hồ hẹn giờ không chen vào được giữa lúc chọn và lúc xoá.
const LO = 400;
const da = db.sqlite.transaction(() => {
  const c = chon();
  const ids = [...c.idXoa];
  for (let i = 0; i < ids.length; i += LO) {
    const lo = ids.slice(i, i + LO);
    const dau = lo.map(() => '?').join(',');
    for (const bang of BANG_PHU_BAI) db.run(`DELETE FROM ${bang} WHERE baiId IN (${dau})`, lo);
    db.run(`DELETE FROM cambridge_bai WHERE id IN (${dau})`, lo);
  }
  for (const bang of ['cambridge_mau_loi_mo', 'cambridge_mau_mon', 'cambridge_mau'].filter(coBang)) {
    db.run(`DELETE FROM ${bang}`);
  }
  for (const r of c.lich) {
    db.run('DELETE FROM cambridge_lich_cong_bo WHERE classId = ? AND thuHai = ?', [r.classId, r.thuHai]);
  }
  db.audit(null, 'cambridge-xoa-lam-lai', TU, { bai: ids.length, mau: c.mau.length, lich: c.lich.length });
  return c;
}).immediate();

let tepDaXoa = 0;
for (const t of da.tepXoa) if (uploads.removeTaiLieu(t.file)) tepDaXoa++;
let anhDaXoa = 0;
for (const f of da.anhXoa) if (uploads.remove(f)) anhDaXoa++;

console.log(`\nĐã xoá: ${da.idXoa.size} bài, ${da.mau.length} mẫu, ${da.lich.length} dòng lịch gửi, ${tepDaXoa} tệp tài liệu, ${anhDaXoa} ảnh.`);
console.log('Không cần khởi động lại máy chủ.');
console.log('Kiểm lại: chạy lệnh này một lần nữa (không có --xoa) — phải thấy "Không có gì để xoá".');
console.log('Bản sao lưu vừa tạo chỉ dùng khi lỡ tay: khôi phục nó (scripts/restore.js) là đưa CẢ cơ sở dữ liệu');
console.log('về lúc này — mọi điểm danh, tin nhắn… ghi sau lúc này sẽ mất.');
