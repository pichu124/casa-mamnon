// Bài canh: MỌI ĐƯỜNG API ĐỌC DỮ LIỆU CỦA BÉ PHẢI ĐI QUA MỘT HÀM CANH QUYỀN.
//
// Chạy bằng:  npm run test:quyen-du-lieu-be
//
// VÌ SAO CÓ BÀI NÀY
//
// `CLAUDE.md` quy định: *"Mọi đường dẫn mới đọc dữ liệu của bé phải gọi
// `db.canAccessStudent(req.user, studentId)` hoặc `db.canAccessClass(...)`"*.
//
// Trước bài này, quy định đó chỉ được máy canh cho ĐÚNG MỘT TỆP —
// `test/co-so-quan-tri.test.mjs` mục [7] đọc `routes/admin.js`. Còn 21 tệp
// khác trong `routes/` và 8 tệp `modules/*/routes.js` thì không ai soi. Mà app
// 2 gần như mỗi tuần thêm một phân hệ mới, và hai lỗ quyền đã tìm được
// (đường chống trùng mã của Ghi nhanh; ảnh Cambridge không qua luật ảnh nhóm)
// đều đúng loại này: tìm ra bằng mắt người, và tìm ra muộn.
//
// Dữ liệu ở đây là trẻ 12 tháng – 6 tuổi, ảnh khuôn mặt, hồ sơ sức khoẻ —
// nhóm nhạy cảm theo Nghị định 13/2023. Một đường quên canh là một nhà đọc
// được hồ sơ con nhà khác.
//
// CÁCH NÓ LÀM VIỆC
//
// Bài kiểm thử theo tình huống chỉ bắt được thứ ta nghĩ ra để thử. Bài này đọc
// thẳng mã nguồn, nên nó bắt được cả đường mới thêm ngày mai.
//
//   1. Gom mọi tệp `routes/*.js` và `modules/*/routes.js`.
//   2. Cắt từng tệp thành khối theo `app.get/post/put/delete/patch('/api/...')`.
//   3. Khối nào có nhắc `studentId` hoặc `classId` thì PHẢI GỌI một hàm canh.
//
// HAI KIỂU CANH ĐỀU ĐƯỢC TÍNH
//
//   (a) HỎI QUYỀN cho một mã do trình duyệt gửi lên — `db.canAccessStudent`,
//       `db.canAccessClass`.
//   (b) SUY PHẠM VI TỪ CHÍNH NGƯỜI DÙNG rồi chỉ đọc trong phạm vi đó —
//       `db.studentIdsOf(req.user)`, `lsl.lopCuCuaPhuHuynh(req.user)`,
//       `nl.nhomDangThaoTac(req.user, ...)`. Kiểu (b) còn chặt hơn kiểu (a):
//       không có mã nào của trình duyệt đi vào câu truy vấn cả.
//
// VÀ HÀM CANH GỌI QUA MỘT LỚP BỌC CŨNG ĐƯỢC TÍNH
//
// `routes/albums.js` không gọi thẳng `canAccessClass` trong thân đường dẫn; nó
// gọi `xemDuocAlbum(user, classId, ngay)`, và chính hàm đó mới gọi
// `canAccessClass`. Bắt đỏ chỗ đó là ép người viết bỏ lớp bọc — mà lớp bọc lại
// đang giữ đúng phần khó nhất (ảnh của nhóm đã đóng, ranh giới ngày của bé đã
// chuyển lớp). Nên bài này dò LAN theo tên hàm nội bộ trong cùng tệp cho tới
// khi không lan thêm được nữa.
//
// SIẾT CHẶT (06/12): CHỈ TÍNH LỜI GỌI THẬT, KHÔNG TÍNH GHI CHÚ HAY CHỮ SUÔNG.
//
// Bản trước so CHUỖI THÔ: `than.includes(c)`. Nên tên hàm canh nằm trong GHI
// CHÚ cũng được tính, và vì `hamNoiBo` cắt thân hàm tới mốc kế tiếp, dòng chú
// thích ngay TRÊN hàm sau rơi vào cuối thân hàm trước — hàm trước thành "hàm
// canh" dù không gọi gì. Soát lại thấy còn tệ hơn: biến cục bộ một hai chữ
// (`v`, `so`, `o`) được gán nhãn "hàm canh" rồi khớp bừa mọi thân đường dẫn
// có chữ cái đó; `classIdsOfCampus`, `studentIdsOfRoute` được tính như
// `classIdsOf`, `studentIdsOf`. Ba đường thật đã qua bộ canh chỉ nhờ ghi chú
// hay chữ trùng như vậy (xem lời commit đi kèm).
//
// Nay: (1) bỏ mọi ghi chú `// …` và `/* … */` trước khi quét (`boGhiChu`, đi
// qua đúng chuỗi '…' "…" `…` và regex literal — đã đối chiếu từng ký tự với
// trình phân tích JavaScript thật trên mọi tệp được quét); (2) chỉ tính khi
// có LỜI GỌI `ten(` hoặc `.ten(` (`goiHam`). Phần "có đụng tới bé" vẫn xét
// trên mã THÔ, kể cả ghi chú, nên không đường nào thoát khỏi diện bị soi.
//
// Như đợt 30/08: đây là SIẾT CHẶT, không phải nới. Không phép kiểm nào bị bỏ,
// không tên nào được thêm vào `GOC_CANH`, `MIEN` vẫn rỗng. Mục [6] là phép thử
// ngược cho chính chỗ hở này.
//
// BÀI NÀY BẮT ĐƯỢC GÌ, VÀ KHÔNG BẮT ĐƯỢC GÌ
//
// Bắt được: một đường dẫn MỚI đọc dữ liệu của bé mà quên hẳn phần hỏi quyền —
// đúng loại lỗi mà một phân hệ viết vội hay mắc. Đã thử ngược trên mã thật: bỏ
// dòng `canAccessStudent` khỏi `GET /api/attendance` là mục [2] đỏ ngay.
//
// KHÔNG bắt được: một đường có NHIỀU nhánh mà chỉ MỘT nhánh mất chốt. Bộ canh
// hỏi ở mức "thân đường dẫn này có gọi hàm canh nào không", nên nếu nhánh
// khác trong cùng đường vẫn còn gọi thì nó vẫn xanh. Ví dụ thật: bỏ chốt
// `canAccessStudent` khỏi `GET /api/hanhtrinh` không làm bài này đỏ, vì thân
// đường đó còn một chỗ gọi `canAccessClass` cho việc khác.
//
// Cũng KHÔNG bắt được: "thân" của một đường dẫn hay một hàm nội bộ vẫn cắt tới
// MỐC KẾ TIẾP, không theo ngoặc. Mã nằm giữa hai mốc (hàm phụ viết ngay sau một
// đường dẫn) được tính vào thân của mốc đứng trước nó.
//
// Nói ra chỗ hở này thay vì để người sau tưởng bộ canh kín: phần đó vẫn phải
// dựa vào các bài kiểm thử theo tình huống trong `test/*.test.mjs` — nơi có
// tài khoản thật của nhà khác gọi vào và phải nhận 403.
//
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { GOC, taoBoDem, thuMucTam } from './_chung.mjs';

const require = createRequire(import.meta.url);
process.env.DATA_DIR = thuMucTam('quyen-du-lieu-be');

const { check, tongKet } = taoBoDem();

// --- Danh sách hàm canh gốc -----------------------------------------------
// Mỗi tên ở đây phải là một HÀM CÓ THẬT, được kiểm ngay ở mục [4] bên dưới.
// Thêm tên vào danh sách này là nới lỏng bộ canh, nên phải nới có chủ ý.
const GOC_CANH = [
  // (a) hỏi quyền cho một mã cụ thể
  'canAccessStudent', 'canAccessClass', 'isTeacherOfClass', 'phamViCoSo',
  // (b) suy phạm vi từ chính người dùng
  'classIdsOf', 'studentsOf', 'studentIdsOf',
  'lopCuCuaPhuHuynh', 'xemDuocNoiDungLopCu',
  'nhomDangThaoTac', 'nhomCuaCo',
];

// --- Những đường CỐ Ý không canh, kèm lý do -------------------------------
// Danh sách này là chỗ GIẢI TRÌNH, không phải chỗ giấu đường mới cho khỏi
// phiền. Hiện đang RỖNG, và mục [3] canh cho nó đừng phình ra trong im lặng.
const MIEN = {};

// --- Bộ quét ---------------------------------------------------------------
// Tên tệp trả về LUÔN viết bằng '/': mục [1] soi bằng startsWith('routes/')
// và startsWith('modules/'). Ghép bằng path.join thì trên Windows ra
// 'routes\attendance.js' — bài đỏ oan ở máy của người mới tải mã về.
function tepCoDuongDan() {
  const ds = [];
  for (const t of fs.readdirSync(path.join(GOC, 'routes')).sort()) {
    if (t.endsWith('.js')) ds.push(`routes/${t}`);
  }
  const goc = path.join(GOC, 'modules');
  if (fs.existsSync(goc)) {
    for (const ma of fs.readdirSync(goc).sort()) {
      const p = `modules/${ma}/routes.js`;
      if (fs.existsSync(path.join(GOC, p))) ds.push(p);
    }
  }
  return ds;
}

// Thay mọi ghi chú `// …` và `/* … */` bằng khoảng trắng, GIỮ NGUYÊN độ dài và
// mọi dấu xuống dòng — vị trí trong mã thô và mã đã bỏ ghi chú khớp từng ký tự.
//
// Phải đi qua chuỗi '…' "…" `…` (kể cả `${…}` lồng bên trong) và regex literal
// mà không đụng vào: 'http://x' hay /\/\// không phải ghi chú. Regex literal
// nhận theo ký tự có nghĩa đứng trước dấu '/': sau toán hạng (tên, số, ')' ,
// ']') là phép chia, còn lại là regex. Chuỗi thường và regex không vắt qua dòng,
// nên nếu đoán sai thì hỏng cùng lắm hết một dòng, không lan cả tệp.
const TU_TRUOC_REGEX = /(?:^|[^\w$])(?:return|typeof|instanceof|in|of|new|delete|void|throw|case|do|else|yield|await)$/;
function boGhiChu(ma) {
  const n = ma.length;
  const out = ma.split('');
  const xoa = (a, b) => { for (let j = a; j < b; j++) if (out[j] !== '\n') out[j] = ' '; };
  const ngoac = []; // mỗi ${…} đang mở: số ngoặc { chưa đóng bên trong nó
  let i = 0;
  let truoc = '';   // ký tự có nghĩa gần nhất ngoài ghi chú
  let viTruoc = -1;

  const docMau = () => { // i đứng ngay sau ` hoặc sau } đóng một ${…}
    while (i < n) {
      if (ma[i] === '\\') { i += 2; continue; }
      if (ma[i] === '`') { i++; truoc = '`'; viTruoc = i - 1; return; }
      if (ma[i] === '$' && ma[i + 1] === '{') { i += 2; ngoac.push(0); truoc = '{'; viTruoc = i - 1; return; }
      i++;
    }
  };

  while (i < n) {
    const c = ma[i];
    if (c === '/' && ma[i + 1] === '/') {
      let j = ma.indexOf('\n', i);
      if (j < 0) j = n;
      xoa(i, j); i = j; continue;
    }
    if (c === '/' && ma[i + 1] === '*') {
      let j = ma.indexOf('*/', i + 2);
      j = j < 0 ? n : j + 2;
      xoa(i, j); i = j; continue;
    }
    if (c === '\'' || c === '"') {
      let j = i + 1;
      while (j < n && ma[j] !== c && ma[j] !== '\n') j += ma[j] === '\\' ? 2 : 1;
      i = j + 1; truoc = c; viTruoc = j; continue;
    }
    if (c === '`') { i++; docMau(); continue; }
    if (c === '/') {
      const laRegex = truoc === '' || /[(,=:[!&|?{};+\-*%<>~^}]/.test(truoc)
        || TU_TRUOC_REGEX.test(ma.slice(Math.max(0, viTruoc - 11), viTruoc + 1));
      if (laRegex) {
        let j = i + 1;
        let lop = false;
        while (j < n && ma[j] !== '\n') {
          const ch = ma[j];
          if (ch === '\\') { j += 2; continue; }
          if (lop) { if (ch === ']') lop = false; } else if (ch === '[') lop = true;
          else if (ch === '/') { j++; break; }
          j++;
        }
        while (j < n && /[a-z]/i.test(ma[j])) j++;
        i = j; truoc = '/'; viTruoc = j - 1; continue;
      }
    }
    if (ngoac.length && c === '{') ngoac[ngoac.length - 1]++;
    if (ngoac.length && c === '}') {
      if (ngoac[ngoac.length - 1] === 0) {
        ngoac.pop(); i++; docMau(); continue;
      }
      ngoac[ngoac.length - 1]--;
    }
    if (!/\s/.test(c)) { truoc = c; viTruoc = i; }
    i++;
  }
  return out.join('');
}

// Có LỜI GỌI THẬT tới `ten` không: `ten(` hoặc `.ten(`, có thể cách bằng khoảng
// trắng. Chỉ nhắc tên (trong chuỗi, trong tên biến dài hơn) không tính, và dòng
// khai báo `function ten(` cũng không phải lời gọi.
const _mauGoi = new Map();
function goiHam(ma, ten) {
  if (!_mauGoi.has(ten)) {
    const t = ten.replace(/\$/g, '\\$');
    _mauGoi.set(ten, new RegExp(`(?<![\\w$])(?<!\\bfunction\\s*\\*?\\s*)${t}\\s*\\(`));
  }
  return _mauGoi.get(ten).test(ma);
}

// Cắt tệp thành { tên hàm nội bộ → thân hàm }.
//
// SIẾT CHẶT (đợt soát 30/08): "thân hàm" phải dừng ở MỐC GẦN NHẤT, kể cả khi
// mốc đó là một `app.<verb>(`.
//
// Bản trước chỉ cắt tới khai báo hàm KẾ TIẾP, nên khai báo cuối cùng của tệp
// nuốt trọn phần còn lại — gồm cả mọi khối `app.get(...)` bên dưới. Rồi
// `boCanhCuaTep` lan theo `than.includes(c)`, nên hàm phụ trợ cuối tệp luôn
// "thấy" tên một hàm canh nằm trong một đường dẫn nào đó và được gán nhãn "hàm
// canh". Từ đó một đường dẫn chỉ cần gọi hàm phụ trợ vô can ấy là qua được bộ
// canh, dù nó không canh quyền một lần nào.
//
// Đây là SIẾT CHẶT chứ không nới: bộ canh nay bắt được nhiều hơn, không ít hơn.
// Tệp này thuộc nhóm bài test phân quyền — bất khả xâm phạm — nên phải nói rõ:
// không phép kiểm nào bị bỏ, không ngoại lệ nào được thêm.
function hamNoiBo(ma) {
  const out = {};
  const re = /(?:^|\n)\s*(?:function\s+([A-Za-z_$][\w$]*)\s*\(|const\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\()/g;
  const moc = [];
  let m;
  while ((m = re.exec(ma))) moc.push({ ten: m[1] || m[2], i: m.index });

  // Mọi chỗ mở một khối đường dẫn cũng là một mốc kết thúc thân hàm.
  const mocDuong = [];
  const reD = /app\.(?:get|post|put|delete|patch)\s*\(/g;
  let d;
  while ((d = reD.exec(ma))) mocDuong.push(d.index);

  for (let k = 0; k < moc.length; k++) {
    const sau = k + 1 < moc.length ? moc[k + 1].i : ma.length;
    const duongGanNhat = mocDuong.find(i => i > moc[k].i);
    const het = duongGanNhat === undefined ? sau : Math.min(sau, duongGanNhat);
    out[moc[k].ten] = ma.slice(moc[k].i, het);
  }
  return out;
}

// Lan từ danh sách gốc sang mọi hàm nội bộ GỌI tới chúng, cho tới khi hết lan.
// `ma` phải là mã ĐÃ bỏ ghi chú.
function boCanhCuaTep(ma) {
  const noiBo = hamNoiBo(ma);
  const canh = new Set(GOC_CANH);
  let doi = true;
  while (doi) {
    doi = false;
    for (const [ten, than] of Object.entries(noiBo)) {
      if (canh.has(ten)) continue;
      for (const c of canh) {
        if (goiHam(than, c)) { canh.add(ten); doi = true; break; }
      }
    }
  }
  return canh;
}

function khoiDuongDan(ma) {
  const re = /app\.(get|post|put|delete|patch)\((['"`])(\/api\/[^'"`]+)\2/g;
  const moc = [];
  let m;
  while ((m = re.exec(ma))) moc.push({ i: m.index, method: m[1].toUpperCase(), duong: m[3] });
  return moc.map((x, k) => ({
    ...x,
    than: ma.slice(x.i, k + 1 < moc.length ? moc[k + 1].i : ma.length),
  }));
}

// Trả về { tong, quen[] }. Tách hẳn ra để phép thử ngược gọi lại được trên mã bịa.
function quet(danhSach, docTep) {
  let tong = 0;
  const quen = [];
  for (const tep of danhSach) {
    const tho = docTep(tep);
    const ma = boGhiChu(tho);
    const canh = boCanhCuaTep(ma);
    for (const k of khoiDuongDan(ma)) {
      // "Có đụng tới bé" xét trên mã THÔ (kể cả ghi chú) — chặt hơn, không lỏng
      // hơn bản cũ. Còn "có canh" chỉ xét trên mã đã bỏ ghi chú.
      if (!/studentId|classId/.test(tho.slice(k.i, k.i + k.than.length))) continue;
      tong++;
      const ten = `${k.method} ${k.duong}`;
      if (MIEN[ten]) continue;
      let co = false;
      for (const c of canh) if (goiHam(k.than, c)) { co = true; break; }
      // KIỂU (b) VIẾT THẲNG BẰNG SQL cũng được tính.
      //
      // Phần đầu tệp này đã nêu hai kiểu canh hợp lệ, và kiểu (b) là "suy phạm
      // vi từ chính người dùng". Danh sách `GOC_CANH` chỉ liệt kê được các HÀM
      // làm việc đó; nhưng một đường có thể suy phạm vi ngay trong câu SQL —
      // `WHERE sp.parentId = ?` với tham số `req.user.id`. Khi ấy KHÔNG có mã
      // nào của trình duyệt đi vào truy vấn cả, tức là còn chặt hơn kiểu (a).
      //
      // Chỉ tính khi `req.user.id` (hay `req.user.classId`) THẬT SỰ là tham số
      // truyền vào truy vấn — không tính một lần nhắc tên suông ở đâu đó.
      if (!co && /\breq\.user\.(id|classId)\b/.test(k.than)
        && /\bdb\.(all|first|count|rows)\s*\(/.test(k.than)
        && /\[\s*req\.user\.(id|classId)\b|\(\s*req\.user\.(id|classId)\s*\)/.test(k.than)) {
        co = true;
      }
      if (!co) quen.push(`${tep}  ${ten}`);
    }
  }
  return { tong, quen };
}

// ===========================================================================
console.log('\n[1] Bộ quét có thật sự nhìn thấy mã nguồn');
{
  const ds = tepCoDuongDan();
  check('tìm thấy đủ tệp có đường dẫn API', ds.length >= 25, ds.length);
  check('tên tệp trong danh sách quét viết bằng / trên mọi hệ',
    ds.every(t => !t.includes('\\')), ds.filter(t => t.includes('\\')).slice(0, 3));
  check('có cả tệp lõi lẫn tệp của phân hệ cắm thêm',
    ds.some(t => t.startsWith('routes/')) && ds.some(t => t.startsWith('modules/')),
    ds.filter(t => t.startsWith('modules/')).length);

  const doc = (t) => fs.readFileSync(path.join(GOC, t), 'utf8');
  const { tong } = quet(ds, doc);
  check('tìm thấy nhiều đường có đụng tới mã bé / mã nhóm', tong >= 80, tong);
}

// ===========================================================================
console.log('\n[2] KHÔNG ĐƯỜNG NÀO ĐỌC DỮ LIỆU CỦA BÉ MÀ QUÊN CANH QUYỀN');
{
  const ds = tepCoDuongDan();
  const doc = (t) => fs.readFileSync(path.join(GOC, t), 'utf8');
  const { quen } = quet(ds, doc);
  check('KHÔNG ĐƯỜNG NÀO QUÊN CANH QUYỀN', quen.length === 0,
    quen.length
      ? `${quen.join('\n     ')}\n\n  Đường đọc dữ liệu của bé phải gọi db.canAccessStudent / db.canAccessClass,\n` +
        '  hoặc chỉ đọc trong phạm vi suy ra từ chính req.user (db.studentIdsOf...).'
      : undefined);
}

// ===========================================================================
console.log('\n[3] Danh sách ngoại lệ không được phình ra trong im lặng');
{
  check('danh sách đường được miễn canh đang RỖNG', Object.keys(MIEN).length === 0,
    Object.keys(MIEN));

  // Nếu mai này có đường được miễn thật, nó phải kèm lý do viết ra thành chữ,
  // và phải là một đường CÓ THẬT — để danh sách không mục ruỗng theo thời gian.
  const ds = tepCoDuongDan();
  const doc = (t) => fs.readFileSync(path.join(GOC, t), 'utf8');
  const tenThat = new Set();
  for (const tep of ds) for (const k of khoiDuongDan(boGhiChu(doc(tep)))) tenThat.add(`${k.method} ${k.duong}`);
  check('mọi đường được miễn đều có lý do viết ra thành chữ',
    Object.values(MIEN).every(v => typeof v === 'string' && v.trim().length >= 20), MIEN);
  check('mọi đường được miễn đều còn tồn tại thật',
    Object.keys(MIEN).every(t => tenThat.has(t)),
    Object.keys(MIEN).filter(t => !tenThat.has(t)));
}

// ===========================================================================
console.log('\n[4] Mỗi tên trong danh sách hàm canh là một HÀM CÓ THẬT');
{
  // Một tên viết sai không làm bộ canh xanh oan được (thân đường dẫn phải gọi
  // đúng tên đó mới qua). Nhưng một tên đã bị đổi hoặc bị bỏ thì để lại rác,
  // và người sau đọc danh sách sẽ tưởng nó đang canh thứ gì đó.
  const db = require(path.join(GOC, 'lib', 'db.js'));
  const lsl = require(path.join(GOC, 'lib', 'lich-su-lop.js'));
  const nl = require(path.join(GOC, 'lib', 'nhom-lop.js'));
  const co = (ten) => [db, lsl, nl].some(m => typeof m[ten] === 'function');
  const thieu = GOC_CANH.filter(t => !co(t));
  check('mọi hàm canh trong danh sách đều còn tồn tại', thieu.length === 0, thieu);

  check('danh sách hàm canh vẫn đúng 11 tên — thêm tên là NỚI LỎNG bộ canh',
    GOC_CANH.length === 11, GOC_CANH.length);

  // Một tên quá ngắn hoặc quá phổ thông (ví dụ 'req', 'db') sẽ khớp gần như mọi
  // thân hàm và làm bộ canh xanh hết. Chặn ngay ở đây.
  check('không tên nào ngắn tới mức khớp bừa', GOC_CANH.every(t => t.length >= 9),
    GOC_CANH.filter(t => t.length < 9));
}

// ===========================================================================
console.log('\n[5] PHÉP THỬ NGƯỢC — bộ canh này có bắt được thật không');
{
  // Chạy đúng hàm quét ở trên trên mã BỊA RA, không đụng tới kho mã thật.
  const MA = {
    'gia/quen-canh.js': `
      module.exports = (app, { db }) => {
        app.get('/api/gia/be', (req, res) => {
          const studentId = req.query.studentId;
          res.json(db.findStudent(studentId));
        });
      };`,
    'gia/co-canh-thang.js': `
      module.exports = (app, { db }) => {
        app.get('/api/gia/be2', (req, res) => {
          const studentId = req.query.studentId;
          if (!db.canAccessStudent(req.user, studentId)) return res.status(403).json({});
          res.json(db.findStudent(studentId));
        });
      };`,
    'gia/co-canh-qua-lop-boc.js': `
      module.exports = (app, { db }) => {
        function xemDuoc(user, classId) { return db.canAccessClass(user, classId); }
        app.get('/api/gia/nhom', (req, res) => {
          const classId = req.query.classId;
          if (!xemDuoc(req.user, classId)) return res.status(403).json({});
          res.json([]);
        });
      };`,
    'gia/khong-dung-toi-be.js': `
      module.exports = (app) => {
        app.get('/api/gia/gio', (req, res) => res.json({ gio: 1 }));
      };`,
  };
  const ds = Object.keys(MA);
  const { tong, quen } = quet(ds, (t) => MA[t]);

  check('BẮT ĐƯỢC đường quên canh', quen.length === 1 && quen[0].includes('quen-canh.js'), quen);
  check('KHÔNG bắt nhầm đường gọi thẳng db.canAccessStudent',
    !quen.some(x => x.includes('co-canh-thang')), quen);
  check('KHÔNG bắt nhầm đường canh QUA MỘT LỚP BỌC nội bộ',
    !quen.some(x => x.includes('qua-lop-boc')), quen);
  check('bỏ qua đường không đụng tới bé hay nhóm nào', tong === 3, tong);
}

// ===========================================================================
console.log('\n[6] PHÉP THỬ NGƯỢC — GHI CHÚ và CHỮ SUÔNG không được tính là canh');
{
  const MA = {
    // Hở cũ: dòng ghi chú ngay trên hàm sau rơi vào cuối thân hàm trước.
    'gia/ghi-chu-tren-ham-sau.js': `
      module.exports = (app, { db }) => {
        function layTen(classId) { return 'x' + classId; }
        // xemDuocBe(): bọc db.canAccessStudent cho các đường bên dưới
        function xemDuocBe(user, studentId) { return db.canAccessStudent(user, studentId); }
        app.get('/api/gia/ghichu-tren', (req, res) => {
          const classId = req.query.classId;
          res.json(layTen(classId));
        });
      };`,
    'gia/ham-phu-chi-co-ghi-chu.js': `
      module.exports = (app, { db }) => {
        function hamPhu(studentId) {
          /* nhớ gọi db.canAccessStudent(user, studentId) trước khi trả */
          return db.findStudent(studentId);
        }
        app.get('/api/gia/ham-phu', (req, res) => {
          res.json(hamPhu(req.query.studentId));
        });
      };`,
    'gia/duong-chi-ghi-chu.js': `
      module.exports = (app, { db }) => {
        app.get('/api/gia/chi-ghi-chu', (req, res) => {
          // TODO: db.canAccessClass(req.user, classId) — chưa gọi
          const classId = req.query.classId;
          res.json(db.all('SELECT * FROM students WHERE classId = ?', [classId]));
        });
      };`,
    'gia/duong-chi-nhac-ten.js': `
      module.exports = (app, { db }) => {
        app.get('/api/gia/nhac-ten', (req, res) => {
          const classId = req.query.classId;
          res.json({ canh: 'canAccessClass', ds: db.all('SELECT 1 WHERE ? = ?', [classId, classId]) });
        });
      };`,
    // Chuỗi và regex có '//' hoặc '/*' không được bị hiểu nhầm là ghi chú: nếu
    // bị nhầm, phần còn lại của dòng (có lời gọi canh thật) bị xoá và đường đỏ oan.
    'gia/chuoi-giong-ghi-chu.js': `
      module.exports = (app, { db }) => {
        app.get('/api/gia/chuoi', (req, res) => {
          const studentId = req.query.studentId;
          const u = 'http://x'; if (!db.canAccessStudent(req.user, studentId)) return res.status(403).json({});
          res.json({ u });
        });
        app.get('/api/gia/chuoi-kep', (req, res) => {
          const classId = req.query.classId;
          const g = "/* chưa phải ghi chú"; const ok = db.canAccessClass(req.user, classId);
          res.json({ g, ok });
        });
        app.get('/api/gia/mau-chuoi', (req, res) => {
          const classId = req.query.classId;
          const t = \`http://\${'y'}/z\`; const ok = db.canAccessClass(req.user, classId);
          res.json({ t, ok });
        });
        app.get('/api/gia/regex', (req, res) => {
          const studentId = req.query.studentId;
          const re = /\\/\\/[a-z]+/g; if (!db.canAccessStudent(req.user, studentId)) return res.status(403).json({});
          res.json({ khop: re.test(String(studentId)) });
        });
      };`,
  };
  const ds = Object.keys(MA);
  const { quen } = quet(ds, (t) => MA[t]);
  const do_ = (tep) => quen.some(x => x.includes(tep));

  check('hàm phụ chỉ có GHI CHÚ ngay trên hàm sau nhắc canAccessStudent → đường gọi nó ĐỎ',
    do_('ghi-chu-tren-ham-sau'), quen);
  check('hàm phụ chỉ có ghi chú /* … */ nhắc canAccessStudent → đường gọi nó ĐỎ',
    do_('ham-phu-chi-co-ghi-chu'), quen);
  check('đường có ghi chú nhắc canAccessClass(…) nhưng không gọi → ĐỎ',
    do_('duong-chi-ghi-chu'), quen);
  check('đường chỉ NHẮC TÊN hàm canh trong chuỗi, không gọi → ĐỎ',
    do_('duong-chi-nhac-ten'), quen);
  check("chuỗi 'http://x', \"/* …\", `http://…` và regex /\\/\\// không làm hỏng bộ quét",
    !do_('chuoi-giong-ghi-chu'), quen);

  // Bộ bỏ ghi chú giữ nguyên độ dài và mọi dòng: vị trí trong mã thô và mã đã
  // bỏ ghi chú khớp nhau từng ký tự.
  const tho = "const u = 'http://x'; // bỏ đi\n/* cả\n khối */ const v = `a//b`;";
  const sach = boGhiChu(tho);
  check('bộ bỏ ghi chú giữ nguyên độ dài và số dòng',
    sach.length === tho.length && sach.split('\n').length === tho.split('\n').length, sach);
  check('bộ bỏ ghi chú xoá ghi chú, giữ nguyên chuỗi',
    !sach.includes('bỏ đi') && !sach.includes('cả') && !sach.includes('khối')
      && sach.includes("'http://x'") && sach.includes('`a//b`'), sach);
}

tongKet();
