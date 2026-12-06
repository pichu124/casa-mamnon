// ĐỐI CHIẾU HAI BẢN LUẬT "TUẦN NÀO THUỘC BLOCK NÀO" (Đ277, chủ dự án duyệt 06/12).
//
// Chạy bằng:  node test/doi-chieu-tuan-block.test.mjs   (không cần máy chủ)
//
// Văn phòng chèn tuần "Ôn tập" / "Kiểm tra" vào lộ trình Cambridge; tuần chèn
// không ghi số block (soBlock trống) nên app tự xếp nó vào block của tuần đứng
// trước (đứng trước mọi tuần có số thì theo tuần có số đầu tiên phía sau; cả
// làn không tuần nào có số thì Block 1). Luật ấy có HAI BẢN:
//
//   • modules/kehoachbe/routes.js     `blockHieuLuc(tuan)` — mục tiêu nào vào
//     kế hoạch block của bé;
//   • modules/baocaohoctap/routes.js  `tuanCuaBlock(lua, linhVucCon)` — mục
//     tiêu nào vào ô Cambridge của báo cáo tháng nào.
//
// Hai phân hệ không gọi hàm của nhau (phân hệ phải đứng riêng để lỗi một bên
// không kéo sập bên kia — modules/README.md), nên phải chép. Bài này giữ hai bản
// KHỚP NHAU: sửa một bên mà quên bên kia → đỏ ngay, thay vì để cô / phụ huynh
// đọc thấy báo cáo tháng lệch kế hoạch block.
//
// CÁCH LÀM: đọc nguyên văn hai hàm từ mã nguồn (đếm ngoặc), chạy trong một
// vùng cách ly (`vm`) — bản báo cáo nhận một `db` giả trả đúng các tuần của làn
// — rồi so trên nhiều kiểu làn. Không tìm thấy hàm (đổi tên, dời chỗ) cũng là
// ĐỎ: người đổi phải cập nhật bài này, tức là phải nhớ tới bản còn lại.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { GOC, taoBoDem } from './_chung.mjs';

const { check, tongKet } = taoBoDem();

// Cắt một hàm `function ten(...) { ... }` theo ngoặc nhọn khớp. Bỏ qua ngoặc
// trong chuỗi '…' "…" `…` và ghi chú — hai hàm này đơn giản, nhưng đừng để một
// '{' trong chuỗi làm bài đỏ oan.
function catHam(ma, ten) {
  const dau = ma.search(new RegExp(`(^|\\n)\\s*function\\s+${ten}\\s*\\(`));
  if (dau < 0) return null;
  const mo = ma.indexOf('{', ma.indexOf(')', dau));
  let sau = 0;
  for (let i = mo; i < ma.length; i++) {
    const c = ma[i];
    if (c === '/' && ma[i + 1] === '/') { i = ma.indexOf('\n', i); if (i < 0) return null; continue; }
    if (c === '/' && ma[i + 1] === '*') { i = ma.indexOf('*/', i + 2) + 1; if (i <= 0) return null; continue; }
    if (c === '\'' || c === '"' || c === '`') {
      for (i++; i < ma.length && ma[i] !== c; i++) if (ma[i] === '\\') i++;
      continue;
    }
    if (c === '{') sau++;
    else if (c === '}' && --sau === 0) return ma.slice(ma.indexOf('function', dau), i + 1);
  }
  return null;
}

const maKe = fs.readFileSync(path.join(GOC, 'modules', 'kehoachbe', 'routes.js'), 'utf8');
const maBc = fs.readFileSync(path.join(GOC, 'modules', 'baocaohoctap', 'routes.js'), 'utf8');
const hamKe = catHam(maKe, 'blockHieuLuc');
const hamBc = catHam(maBc, 'tuanCuaBlock');

console.log('\n[1] Tìm thấy hai bản luật trong mã nguồn');
check('modules/kehoachbe/routes.js có function blockHieuLuc(tuan)', !!hamKe);
check('modules/baocaohoctap/routes.js có function tuanCuaBlock(lua, linhVucCon)', !!hamBc);
if (!hamKe || !hamBc) { tongKet(); process.exit(1); }

// Bản kế hoạch: Map tuanId → soBlock, trên MỌI tuần của làn (kể cả tuần ẩn —
// cùng cách boLoTrinh gọi nó).
const blockHieuLuc = vm.runInNewContext(`(${hamKe})`, { Map });
// Bản báo cáo: Map soBlock → [tuanId đang dùng, theo thứ tự], đọc làn qua db.
// `db` giả trả các dòng theo thứ tự thuTu, rowid như câu SQL thật.
const lamTuanCuaBlock = (lan) => vm.runInNewContext(`(${hamBc})`, {
  Map,
  db: { all: () => lan.map(t => ({ id: t.id, soBlock: t.soBlock, active: t.active === false ? 0 : 1 })) },
});

// Kết quả bản kế hoạch quy về cùng hình với bản báo cáo: chỉ tuần đang dùng,
// gom theo block, giữ thứ tự làn.
function theoKeHoach(lan) {
  const block = blockHieuLuc(lan.map(t => ({ id: t.id, soBlock: t.soBlock })));
  const ra = new Map();
  for (const t of lan) {
    if (t.active === false) continue;
    const b = block.get(t.id);
    if (!ra.has(b)) ra.set(b, []);
    ra.get(b).push(t.id);
  }
  return ra;
}
const chuoi = (m) => JSON.stringify([...m.entries()].sort((a, b) => a[0] - b[0]));

// t(id, soBlock, active?) — tuần chèn có soBlock null.
const t = (id, soBlock, active = true) => ({ id, soBlock, active });
const LAN = {
  'làn từ tệp: 2 block × 3 tuần + 2 tuần củng cố (có số)': [
    t('b1t1', 1), t('b1t2', 1), t('b1t3', 1), t('b1c1', 1), t('b1c2', 1),
    t('b2t1', 2), t('b2t2', 2), t('b2t3', 2), t('b2c1', 2), t('b2c2', 2)],
  'tuần chèn GIỮA block (soBlock trống) → thuộc block đứng trước': [
    t('b1t1', 1), t('on1', null), t('b1t2', 1), t('b2t1', 2), t('kt', null), t('b2t2', 2)],
  'tuần chèn ở RANH hai block → thuộc block trước': [
    t('b1t1', 1), t('b1t2', 1), t('on', null), t('kt', null), t('b2t1', 2), t('b2t2', 2)],
  'tuần chèn ĐẦU làn → theo tuần có số đầu tiên phía sau': [
    t('dau1', null), t('dau2', null), t('b1t1', 1), t('b1t2', 1), t('b2t1', 2)],
  'tuần chèn ĐẦU làn khi tuần có số đầu tiên là Block 2': [
    t('dau', null), t('b2t1', 2), t('b2t2', 2)],
  'tuần chèn CUỐI làn → thuộc block cuối': [
    t('b1t1', 1), t('b2t1', 2), t('cuoi1', null), t('cuoi2', null)],
  'cả làn không tuần nào có số → Block 1': [
    t('x1', null), t('x2', null), t('x3', null)],
  'tuần ẩn vẫn tính khi xếp block, chỉ không có trong danh sách': [
    t('b1t1', 1), t('an1', 1, false), t('chen', null), t('b2t1', 2), t('an2', null, false), t('b2t2', 2)],
  'tuần chèn đứng sau một tuần ẩn → vẫn theo block của tuần ẩn ấy': [
    t('b1t1', 1), t('b2an', 2, false), t('chen', null), t('b2t1', 2)],
  'block xếp không theo thứ tự tăng (văn phòng dời tuần)': [
    t('b2t1', 2), t('chen', null), t('b1t1', 1), t('b3t1', 3), t('b1t2', 1)],
  'làn rỗng': [],
};

console.log('\n[2] Hai bản cho cùng kết quả trên mọi kiểu làn');
for (const [ten, lan] of Object.entries(LAN)) {
  const ke = theoKeHoach(lan);
  const bc = lamTuanCuaBlock(lan)('4-5', 'cam-toan');
  check(ten, chuoi(ke) === chuoi(bc), { keHoach: chuoi(ke), baoCao: chuoi(bc) });
}

console.log('\n[3] Đối chứng — bài thật sự bắt được hai bản lệch nhau');
{
  // Bản báo cáo bị sửa giả: tuần chèn thuộc block SAU thay vì block trước.
  const lech = hamBc.replace('block.set(t.id, truoc);', 'block.set(t.id, truoc + 1);');
  check('đối chứng: sửa giả được bản báo cáo', lech !== hamBc);
  const fn = vm.runInNewContext(`(${lech})`, {
    Map,
    db: { all: () => LAN['tuần chèn ở RANH hai block → thuộc block trước'].map(x => ({ ...x, active: 1 })) },
  });
  const lan = LAN['tuần chèn ở RANH hai block → thuộc block trước'];
  check('bản báo cáo sửa giả → khác bản kế hoạch (bài sẽ ĐỎ)',
    chuoi(theoKeHoach(lan)) !== chuoi(fn('4-5', 'cam-toan')));
}

tongKet();
