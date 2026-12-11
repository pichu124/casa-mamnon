#!/usr/bin/env node
// Dọn Kho bài học về trắng — MỌI MÔN TRỪ CAMBRIDGE — để các cô thử lại từ đầu
// (chủ dự án yêu cầu 11/12/2026: "xoá hết mọi bài trừ Cambridge để các cô test
// lại từ đầu. Có thể xoá dữ liệu liên quan nếu cần").
//
//   DATA_DIR=/var/lib/casa-mamnon npm run xoa-kho-bai-hoc            # chỉ xem, không đổi gì
//   DATA_DIR=/var/lib/casa-mamnon npm run xoa-kho-bai-hoc -- --xoa   # tự sao lưu rồi xoá thật
//
// XOÁ GÌ
//
//   1. MỌI bài của các môn không phải Cambridge — đang hiện hay đã ẩn — cùng
//      dòng lứa tuổi và mục con của bài.
//   2. Mọi dòng TRỎ TỚI những bài đó, để không còn dòng nào trỏ vào bài không có:
//      • bài đã tích trong kế hoạch tháng của bé (`kehoachbe_muc_bai`) và mức độ
//        nhìn lại cuối tháng của từng dòng ấy (`kehoachbe_bai_muc_do`);
//      • dòng lộ trình, kế hoạch / nhìn lại block, báo cáo học tập có mã bài ấy
//        (thường chỉ có ở Cambridge — ngoài Cambridge thì gần như không có);
//      • trong bản đề xuất sửa đang chờ / đã duyệt (`banJSON`), bỏ những bài ấy
//        ra khỏi danh sách — không thì duyệt một đề xuất cũ là ghi lại bài đã xoá.
//
// GIỮ NGUYÊN
//
//   • Toàn bộ Cambridge: bài, mục tiêu, lộ trình theo tuần, kế hoạch block.
//   • Bản thân kế hoạch tháng của bé (trạng thái, bài Cambridge đã tích, ô "Việc
//     khác"), đề xuất sửa (lý do, trạng thái), báo cáo đã làm.
//   • Ảnh chụp bản cũ lúc duyệt đề xuất (`banCuJSON`) — nó tự mang tên bài.
//
// KHÔNG BAO GIỜ ĐỂ BẢNG BÀI HỌC TRỐNG
//
//   Máy chủ nạp lại bộ bài mẫu ban đầu khi bảng `kehoachbe_baihoc` trống
//   (`napDanhMuc`). Máy chưa có bài Cambridge nào thì xoá hết là lần khởi động
//   sau bài mẫu cũ hiện lại nguyên vẹn — lệnh DỪNG, không xoá gì.
//
// AN TOÀN
//
//   Mặc định CHỈ XEM. Có --xoa thì chạy `scripts/backup.js` trước; sao lưu hỏng
//   là DỪNG, không xoá gì. Chọn lại và xoá trong MỘT giao dịch IMMEDIATE: hỏng
//   giữa chừng là không xoá gì, và không ai ghi chen vào được giữa lúc chọn và
//   lúc xoá. Không cần khởi động lại máy chủ.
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
// Bảng phụ của chính bài, và bảng có cột baiHocId trỏ vào bài.
const BANG_PHU_BAI = ['kehoachbe_baihoc_lua', 'kehoachbe_baihoc_con'];
const BANG_TRO_BAI = [
  'kehoachbe_lotrinh_muctieu', 'kehoachbe_lotrinh_tuan_muc',
  'kehoachbe_block_ban', 'kehoachbe_block_nhin_lai', 'baocaohoctap_cam_muc',
];
const LO = 400;
const theoLo = (ids, lam) => {
  for (let i = 0; i < ids.length; i += LO) {
    const lo = ids.slice(i, i + LO);
    lam(lo, lo.map(() => '?').join(','));
  }
};
const dem = (sql, a) => db.count(sql, a);

// Đề xuất có bài sẽ xoá trong banJSON → bản banJSON mới (đã bỏ các bài ấy).
function deXuatCanSua(idXoa) {
  if (!coBang('kehoachbe_de_xuat_ban')) return [];
  const ra = [];
  for (const r of db.all('kehoachbe_de_xuat_ban', 'SELECT deXuatId, banJSON FROM kehoachbe_de_xuat_ban')) {
    let ban;
    try { ban = JSON.parse(r.banJSON); } catch (_) { continue; }
    if (!ban || !Array.isArray(ban.baiHoc)) continue;
    const con = ban.baiHoc.filter(b => !idXoa.has(b && b.baiHocId));
    if (con.length !== ban.baiHoc.length) {
      ra.push({ deXuatId: r.deXuatId, bo: ban.baiHoc.length - con.length, banJSON: JSON.stringify({ ...ban, baiHoc: con }) });
    }
  }
  return ra;
}

// Chọn trong một lần đọc. Gọi lại TRONG giao dịch trước khi xoá thật.
function chon() {
  const tatCa = db.all('kehoachbe_baihoc', 'SELECT id, gocLinhVuc, ten, active FROM kehoachbe_baihoc');
  const giu = tatCa.filter(b => b.gocLinhVuc === GIU_GOC);
  const xoa = tatCa.filter(b => b.gocLinhVuc !== GIU_GOC);
  const ids = xoa.map(b => b.id);
  const idXoa = new Set(ids);
  const lienQuan = { mucBai: 0, be: new Set(), mucDo: 0, tro: 0 };
  theoLo(ids, (lo, dau) => {
    for (const r of db.all('kehoachbe_muc_bai',
      `SELECT mb.id, k.studentId FROM kehoachbe_muc_bai mb LEFT JOIN kehoachbe_ke k ON k.id = mb.keId WHERE mb.baiHocId IN (${dau})`, lo)) {
      lienQuan.mucBai += 1;
      if (r.studentId) lienQuan.be.add(r.studentId);
    }
    if (coBang('kehoachbe_bai_muc_do')) {
      lienQuan.mucDo += dem(`SELECT COUNT(*) AS n FROM kehoachbe_bai_muc_do WHERE mucBaiId IN
        (SELECT id FROM kehoachbe_muc_bai WHERE baiHocId IN (${dau}))`, lo);
    }
    for (const bang of BANG_TRO_BAI.filter(coBang)) lienQuan.tro += dem(`SELECT COUNT(*) AS n FROM ${bang} WHERE baiHocId IN (${dau})`, lo);
  });
  return { giu, xoa, ids, lienQuan, deXuat: deXuatCanSua(idXoa) };
}

const c0 = chon();

// ---------- Báo cáo xem trước ----------
console.log('KHO BÀI HỌC — xoá mọi bài trừ Cambridge\n');
if (!c0.xoa.length) {
  console.log('Không có gì để xoá — các môn ngoài Cambridge đã trống.');
  process.exit(0);
}
const theoMon = new Map();
for (const b of c0.xoa) {
  const ten = TEN_GOC[b.gocLinhVuc] || b.gocLinhVuc;
  if (!theoMon.has(ten)) theoMon.set(ten, { hien: 0, an: 0 });
  theoMon.get(ten)[b.active === 0 ? 'an' : 'hien'] += 1;
}
console.log(`Bài sẽ xoá: ${c0.xoa.length}`);
for (const [ten, d] of theoMon) {
  console.log(`  • ${ten}: ${d.hien + d.an} bài${d.an ? ` (trong đó ${d.an} bài đang ẩn)` : ''}`);
}
console.log(`\nGiữ nguyên Cambridge: ${c0.giu.length} bài (kể cả mục tiêu lộ trình).`);

const lq = c0.lienQuan;
console.log('\nDữ liệu liên quan sẽ xoá theo:');
console.log(`  • ${lq.mucBai} dòng bài đã tích trong kế hoạch tháng của ${lq.be.size} bé`
  + `${lq.mucDo ? `, kèm ${lq.mucDo} dòng nhìn lại cuối tháng` : ''}.`);
if (lq.tro) console.log(`  • ${lq.tro} dòng ở lộ trình / kế hoạch block / báo cáo học tập.`);
if (c0.deXuat.length) {
  console.log(`  • ${c0.deXuat.length} đề xuất sửa kế hoạch: bỏ ${c0.deXuat.reduce((s, d) => s + d.bo, 0)} bài ra khỏi danh sách đề xuất.`);
}
if (!lq.mucBai && !lq.tro && !c0.deXuat.length) console.log('  • không có — chưa kế hoạch nào dùng những bài này.');
console.log('  Kế hoạch tháng của bé vẫn còn (bài Cambridge đã tích, ô "Việc khác", trạng thái duyệt);');
console.log('  chỉ phần bài của các môn trên biến mất — kể cả trên màn hình gia đình.');

if (!c0.giu.length) {
  console.log('\n⚠ DỪNG: máy chưa có bài Cambridge nào. Xoá hết là kho trống, và lần khởi động lại sau');
  console.log('  máy chủ tự nạp lại bộ bài mẫu cũ. Nạp lộ trình Cambridge trước rồi chạy lại lệnh này.');
  process.exit(3);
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
const da = db.sqlite.transaction(() => {
  const c = chon();
  if (!c.giu.length) throw new Error('Kho không còn bài Cambridge nào — dừng để kho không bị trống.');
  theoLo(c.ids, (lo, dau) => {
    if (coBang('kehoachbe_bai_muc_do')) {
      db.run(`DELETE FROM kehoachbe_bai_muc_do WHERE mucBaiId IN
        (SELECT id FROM kehoachbe_muc_bai WHERE baiHocId IN (${dau}))`, lo);
    }
    db.run(`DELETE FROM kehoachbe_muc_bai WHERE baiHocId IN (${dau})`, lo);
    for (const bang of BANG_TRO_BAI.filter(coBang)) db.run(`DELETE FROM ${bang} WHERE baiHocId IN (${dau})`, lo);
    for (const bang of BANG_PHU_BAI.filter(coBang)) db.run(`DELETE FROM ${bang} WHERE baiHocId IN (${dau})`, lo);
    db.run(`DELETE FROM kehoachbe_baihoc WHERE id IN (${dau})`, lo);
  });
  for (const d of c.deXuat) db.run('UPDATE kehoachbe_de_xuat_ban SET banJSON = ? WHERE deXuatId = ?', [d.banJSON, d.deXuatId]);
  db.audit(null, 'kehoachbe-xoa-kho-lam-lai', null, {
    bai: c.ids.length, mucBai: c.lienQuan.mucBai, mucDo: c.lienQuan.mucDo, tro: c.lienQuan.tro,
    deXuat: c.deXuat.length, giuCambridge: c.giu.length,
  });
  return c;
}).immediate();

console.log(`\nĐã xoá ${da.ids.length} bài và ${da.lienQuan.mucBai} dòng bài trong kế hoạch tháng`
  + `${da.deXuat.length ? `, sửa ${da.deXuat.length} đề xuất` : ''}. Cambridge giữ nguyên ${da.giu.length} bài.`);
console.log('Không cần khởi động lại máy chủ — mở lại Kho bài học là thấy.');
console.log('Kiểm lại: chạy lệnh này một lần nữa (không có --xoa) — phải thấy "Không có gì để xoá".');
console.log('Bản sao lưu vừa tạo chỉ dùng khi lỡ tay: khôi phục nó (scripts/restore.js) là đưa CẢ cơ sở dữ liệu');
console.log('về lúc này — mọi điểm danh, tin nhắn… ghi sau lúc này sẽ mất.');
