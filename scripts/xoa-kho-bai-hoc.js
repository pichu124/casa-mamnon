#!/usr/bin/env node
// Dọn Kho bài học về trắng — MỌI MÔN TRỪ CAMBRIDGE — để văn phòng nạp bài mới
// từ đầu (chủ dự án yêu cầu 11/12/2026).
//
//   DATA_DIR=/var/lib/casa-mamnon npm run xoa-kho-bai-hoc            # chỉ xem, không đổi gì
//   DATA_DIR=/var/lib/casa-mamnon npm run xoa-kho-bai-hoc -- --xoa   # tự sao lưu rồi làm thật
//
// LÀM GÌ, VỚI TỪNG BÀI CỦA CÁC MÔN KHÔNG PHẢI CAMBRIDGE
//
//   • Bài CHƯA được dùng ở đâu → XOÁ HẲN (cùng dòng lứa tuổi và mục con của bài).
//   • Bài ĐÃ được dùng — đã tích trong kế hoạch tháng của bé, nằm trong đề xuất
//     sửa, lộ trình, kế hoạch block hay báo cáo học tập → chỉ ẨN (active = 0).
//     Xoá những bài này là kế hoạch cũ mất tên bài: cùng lý do kho chỉ có "ẩn",
//     không có "xoá" (xem modules/kehoachbe/routes.js, PUT /bai-hoc/:id).
//
// GIỮ NGUYÊN
//
//   • Toàn bộ môn Cambridge: bài, mục tiêu và lộ trình theo tuần.
//   • Kế hoạch tháng, kế hoạch block, báo cáo — script không xoá dòng nào ở đó.
//
// VÌ SAO KHÔNG BAO GIỜ ĐỂ BẢNG BÀI HỌC TRỐNG
//
//   Máy chủ nạp bộ bài mẫu ban đầu khi bảng `kehoachbe_baihoc` TRỐNG
//   (`napDanhMuc`). Xoá sạch thì lần khởi động lại kế tiếp bài mẫu cũ hiện lại
//   nguyên vẹn. Nếu xoá hết sẽ làm bảng trống (máy chưa có bài Cambridge nào),
//   script ẨN tất cả thay vì xoá.
//
// AN TOÀN
//
//   Mặc định CHỈ XEM. Có --xoa thì chạy `scripts/backup.js` trước; sao lưu hỏng
//   là DỪNG, không đổi gì. Chọn lại và làm trong MỘT giao dịch IMMEDIATE: hỏng
//   giữa chừng là không đổi gì, và văn phòng đang nạp bài cùng lúc không chen
//   vào được giữa lúc chọn và lúc xoá. Không cần khởi động lại máy chủ.
'use strict';

// Dòng đầu tiên: thiếu DATA_DIR trên máy chủ thật thì dừng ngay (Đ234b).
require('./canh-thu-muc-du-lieu')();

const path = require('path');
const { execFileSync } = require('child_process');

const XOA = process.argv.slice(2).includes('--xoa');

const db = require('../lib/db');
const { TEN_GOC } = require('../lib/goc-linh-vuc');

const coBang = (ten) => !!db.first('sqlite_master', "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?", [ten]);
if (!coBang('kehoachbe_baihoc')) {
  console.log('Máy chủ chưa từng bật phân hệ Kế hoạch của bé — Kho bài học chưa có gì.');
  process.exit(0);
}

const GIU_GOC = 'cambridge';
// Bảng có cột baiHocId trỏ vào bài học (ngoài hai bảng phụ của chính bài).
const BANG_DUNG_BAI = [
  'kehoachbe_muc_bai', 'kehoachbe_lotrinh_muctieu', 'kehoachbe_lotrinh_tuan_muc',
  'kehoachbe_block_ban', 'kehoachbe_block_nhin_lai', 'baocaohoctap_cam_muc',
];
const BANG_PHU_BAI = ['kehoachbe_baihoc_lua', 'kehoachbe_baihoc_con'];

// Chọn trong một lần đọc. Gọi lại TRONG giao dịch trước khi làm thật.
function chon() {
  const daDung = new Set();
  for (const bang of BANG_DUNG_BAI.filter(coBang)) {
    for (const r of db.all(bang, `SELECT DISTINCT baiHocId FROM ${bang}`)) daDung.add(r.baiHocId);
  }
  // Bản đề xuất sửa (góp ý 18/11) lưu danh sách bài dạng JSON.
  if (coBang('kehoachbe_de_xuat_ban')) {
    for (const r of db.all('kehoachbe_de_xuat_ban', 'SELECT banJSON, banCuJSON FROM kehoachbe_de_xuat_ban')) {
      for (const s of [r.banJSON, r.banCuJSON]) {
        if (!s) continue;
        for (const m of String(s).matchAll(/"baiHocId"\s*:\s*"([^"]+)"/g)) daDung.add(m[1]);
      }
    }
  }
  const tatCa = db.all('kehoachbe_baihoc', 'SELECT id, gocLinhVuc, ten, active FROM kehoachbe_baihoc');
  const giu = tatCa.filter(b => b.gocLinhVuc === GIU_GOC);
  const khac = tatCa.filter(b => b.gocLinhVuc !== GIU_GOC);
  let xoa = khac.filter(b => !daDung.has(b.id));
  let an = khac.filter(b => daDung.has(b.id) && b.active !== 0);
  const daAnSan = khac.filter(b => daDung.has(b.id) && b.active === 0);
  let tatCaThanhAn = false;
  if (xoa.length && xoa.length === tatCa.length) {
    // Xoá hết là bảng trống → máy chủ nạp lại bài mẫu cũ. Ẩn thay vì xoá.
    tatCaThanhAn = true;
    an = an.concat(xoa.filter(b => b.active !== 0));
    xoa = [];
  }
  return { giu, xoa, an, daAnSan, tatCaThanhAn };
}

const c0 = chon();

// ---------- Báo cáo xem trước ----------
const theoMon = new Map();
const dem = (b, cot) => {
  const ten = TEN_GOC[b.gocLinhVuc] || b.gocLinhVuc;
  if (!theoMon.has(ten)) theoMon.set(ten, { xoa: 0, an: 0, daAn: 0 });
  theoMon.get(ten)[cot] += 1;
};
for (const b of c0.xoa) dem(b, 'xoa');
for (const b of c0.an) dem(b, 'an');
for (const b of c0.daAnSan) dem(b, 'daAn');

console.log('KHO BÀI HỌC — dọn mọi môn trừ Cambridge\n');
if (!theoMon.size) {
  console.log('Không có gì để xoá — các môn ngoài Cambridge đã trống.');
} else {
  for (const [ten, d] of theoMon) {
    const phan = [];
    if (d.xoa) phan.push(`xoá hẳn ${d.xoa} bài`);
    if (d.an) phan.push(`ẩn ${d.an} bài đã dùng trong kế hoạch`);
    if (d.daAn) phan.push(`${d.daAn} bài đã ẩn sẵn, đã dùng — để nguyên`);
    console.log(`  • ${ten}: ${phan.join(' · ')}`);
  }
}
console.log(`\nGiữ nguyên Cambridge: ${c0.giu.length} bài (kể cả mục tiêu lộ trình).`);
if (c0.an.length || c0.daAnSan.length) {
  console.log('\nBài đã dùng trong kế hoạch chỉ ẨN, không xoá: kế hoạch tháng cũ của bé vẫn hiện đúng tên bài.');
  console.log('Màn Kho bài học của văn phòng vẫn liệt kê chúng, ghi "· đang ẩn"; cô không thấy chúng khi tích bài.');
}
if (c0.tatCaThanhAn) {
  console.log('\n⚠ Máy chưa có bài Cambridge nào: xoá hết sẽ làm kho trống, và lần khởi động lại sau máy chủ');
  console.log('  tự nạp lại bộ bài mẫu cũ. Vì vậy lần này mọi bài chỉ được ẨN, không xoá.');
}

if (!c0.xoa.length && !c0.an.length) {
  if (theoMon.size) console.log('\nKhông còn bài nào để xoá hay ẩn.');
  process.exit(0);
}
if (!XOA) {
  console.log('\nĐây mới là XEM TRƯỚC — chưa đổi gì. Làm thật thì chạy lại, thêm:  -- --xoa');
  process.exit(0);
}

// ---------- Sao lưu trước, hỏng là dừng ----------
console.log('\nĐang sao lưu trước khi xoá…');
try {
  execFileSync(process.execPath, [path.join(__dirname, 'backup.js')], { stdio: 'inherit', env: process.env });
} catch (err) {
  console.error(`\nSao lưu KHÔNG thành công — dừng lại, chưa đổi gì. (${err.message})`);
  process.exit(1);
}

// ---------- Làm trong một giao dịch ----------
const LO = 400;
const da = db.sqlite.transaction(() => {
  const c = chon();
  const ids = c.xoa.map(b => b.id);
  for (let i = 0; i < ids.length; i += LO) {
    const lo = ids.slice(i, i + LO);
    const dau = lo.map(() => '?').join(',');
    for (const bang of BANG_PHU_BAI.filter(coBang)) db.run(`DELETE FROM ${bang} WHERE baiHocId IN (${dau})`, lo);
    db.run(`DELETE FROM kehoachbe_baihoc WHERE id IN (${dau})`, lo);
  }
  for (const b of c.an) db.run('UPDATE kehoachbe_baihoc SET active = 0 WHERE id = ?', [b.id]);
  db.audit(null, 'kehoachbe-xoa-kho-lam-lai', null, { xoa: ids.length, an: c.an.length, giuCambridge: c.giu.length });
  return c;
}).immediate();

console.log(`\nĐã xoá hẳn ${da.xoa.length} bài, ẩn ${da.an.length} bài. Cambridge giữ nguyên ${da.giu.length} bài.`);
console.log('Không cần khởi động lại máy chủ — mở lại Kho bài học là thấy.');
console.log('Kiểm lại: chạy lệnh này một lần nữa (không có --xoa) — phải thấy không còn bài nào để xoá hay ẩn.');
console.log('Bản sao lưu vừa tạo chỉ dùng khi lỡ tay: khôi phục nó (scripts/restore.js) là đưa CẢ cơ sở dữ liệu');
console.log('về lúc này — mọi điểm danh, tin nhắn… ghi sau lúc này sẽ mất.');
