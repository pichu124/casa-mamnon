// Tiện ích dùng chung cho các bộ kiểm thử.
//
// Mỗi bộ tự dựng một máy chủ riêng, trên một cổng riêng, với một cơ sở dữ liệu
// tạm trong thư mục tạm của hệ điều hành. Nhờ vậy:
//   - chạy được trên bất kỳ máy nào, không cần khởi động sẵn `npm start`;
//   - KHÔNG bao giờ đụng tới dữ liệu thật của trường trong `data/school.db`;
//   - các bộ không giẫm chân nhau, chạy lại bao nhiêu lần cũng cho kết quả như nhau.
import fs from 'fs';
import crypto from 'crypto';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { spawn, execSync, execFileSync } from 'child_process';

export const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// HÌNH DÁNG CỦA DỮ LIỆU MẪU — khai ở ĐÚNG MỘT CHỖ.
//
// Trước đây mỗi bài canh tự ghi cứng "8 bé", "9 tài khoản", "5 bé nhóm này".
// Thêm một nhóm nhà trẻ vào dữ liệu mẫu (N20) làm 17 chỗ như vậy báo đỏ cùng
// lúc, ở 7 bộ khác nhau — mà không chỗ nào sai về ý, tất cả chỉ là con số cũ.
//
// Đổi dữ liệu mẫu lần sau thì sửa ở đây, một chỗ. Và `test/quan-tri.test.mjs`
// canh để mấy con số này KHÔNG được nói dối: nó đối chiếu từng số với dữ liệu
// mẫu thật, nên hằng số lệch khỏi dữ liệu là đúng MỘT bài đỏ, kèm cả hai bên
// để so — thay vì 17 bài đỏ rải rác chẳng bài nào nói được chuyện gì.
export const MAU = {
  soBe: 11,           // tổng số bé đang học
  soNhom: 4,          // Chồi 2, Lá 1, Mầm 1 (cơ sở 2, chưa có bé), Nhà trẻ 1
  soCo: 6,            // 4 cô phụ trách + 2 cô nước ngoài (Đ242F — F6b)
  soPhuHuynh: 9,
  soTaiKhoan: 15,     // cô + phụ huynh, chưa tính tài khoản quản trị tạo thêm
  soBeNhomChoi2: 5,   // nhóm c1 — nhóm cô `giaovien` phụ trách
  soBeNhomLa1: 3,     // nhóm c2
  soBeNhaTre: 3,      // nhóm c4 — lứa 12–36 tháng
  soBeCoSo1: 11,      // cả ba nhóm có bé đều ở cơ sở 1
};

// "HÔM NAY" CỦA BÀI TEST PHẢI GIỐNG "HÔM NAY" CỦA MÁY CHỦ.
//
// Máy chủ hỏi `lib/ngay.js` — ngày theo giờ Việt Nam (Đ2). Bài test mà tự tính
// bằng `new Date().toISOString()` là hỏi giờ UTC, và hai bên lệch nhau suốt từ
// 17 giờ chiều tới nửa đêm giờ UTC. Bài test đỏ vào buổi tối, xanh vào buổi
// sáng — kiểu đỏ ngẫu nhiên tệ nhất, vì người ta sẽ chạy lại cho tới khi xanh.
//
// Nạp thẳng chính tệp mà máy chủ dùng, không chép lại phép tính. Chép lại là
// đẻ ra định nghĩa thứ hai, đúng thứ Đ2 vừa dọn đi.
export const ngay = createRequire(import.meta.url)(path.join(GOC, 'lib', 'ngay.js'));
export const HOM_NAY = () => ngay.homNay();

// Bộ đếm kết quả kèm hàm kiểm tra, dùng chung một kiểu in ra màn hình.
export function taoBoDem() {
  const trangThai = { pass: 0, fail: 0, errs: [] };
  const check = (ten, dung, them) => {
    if (dung) { trangThai.pass++; console.log('  ✓', ten); }
    else {
      trangThai.fail++;
      trangThai.errs.push(`${ten} ${them != null ? JSON.stringify(them).slice(0, 250) : ''}`);
      console.log('  ✗', ten, them ?? '');
    }
  };
  const tongKet = () => {
    console.log(`\n===== PASS: ${trangThai.pass}  FAIL: ${trangThai.fail} =====`);
    if (trangThai.errs.length) {
      console.log('\nLỖI:');
      trangThai.errs.forEach(e => console.log(' ✗', e));
      process.exit(1);
    }
  };
  return { check, tongKet, trangThai };
}

// Thư mục dữ liệu tạm riêng của một bộ kiểm thử, xóa sạch trước khi dùng.
// Có retry vì trên Windows tệp của lần chạy trước có thể còn bị giữ thêm một nhịp.
export function thuMucTam(ten) {
  const dir = path.join(os.tmpdir(), `schoolconnect-test-${ten}`);
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  return dir;
}

// Dọn thư mục tạm ở CUỐI bài. Trên Windows, máy chủ thử vừa bị tắt có thể còn
// giữ tệp .db thêm một lát và hệ điều hành sẽ từ chối xóa (EBUSY) — khác Linux.
// Xóa không được thì bỏ qua: thuMucTam() của lần chạy sau sẽ dọn nốt. Đừng để
// việc đổ rác làm đỏ một bài kiểm thử đã đạt.
export function donThuMucTam(dir) {
  try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
  catch { /* Windows còn giữ tệp — lần chạy sau dọn */ }
}

// Sinh dữ liệu mẫu vào cơ sở dữ liệu tạm.
export function sinhDuLieu(dir, { phanHe = false } = {}) {
  // DỮ LIỆU MẪU CỦA PHÂN HỆ TẮT SẴN TRONG KIỂM THỬ.
  //
  // Mọi bộ test phân hệ đều dựng trên nền "phân hệ này chưa có dòng nào": tự
  // ghi rồi tự đếm. Đổ dữ liệu mẫu vào là hỏng hàng loạt phép kiểm — mà đó
  // đúng là những phép kiểm về ranh giới nháp ↔ đã công bố và nhà mình ↔ nhà
  // khác, tức chỗ đáng canh nhất.
  //
  // Bài nào muốn nhìn đúng thứ người của trường sẽ thấy thì gọi
  // `sinhDuLieu(dir, { phanHe: true })`.
  //
  // Truyền DATA_DIR qua tham số env, KHÔNG viết vào chuỗi lệnh: cú pháp
  // `TEN_BIEN=... lệnh` chỉ shell của Linux/Mac hiểu, trên Windows sẽ lỗi ngay.
  execSync('node data/seed.js --force', {
    cwd: GOC,
    stdio: 'ignore',
    env: { ...process.env, DATA_DIR: dir, CASA_SEED_PHAN_HE: phanHe ? '1' : '0' },
  });
}

// Bật sẵn một vài phân hệ trong cơ sở dữ liệu tạm, TRƯỚC khi dựng máy chủ.
//
// VÌ SAO CẦN
//
// "Nề nếp" và "Báo cáo" nay TẮT SẴN (nhà trường quyết ở N3 — chúng xếp hạng
// trẻ, đi ngược QUY TẮC 4). Nhưng vài bộ kiểm thử vẫn phải soi đúng hai phân hệ
// đó: chúng canh những lỗ hổng đã vá bên trong, và những lỗ hổng ấy không biến
// mất chỉ vì phân hệ đang tắt — nhà trường bật lại là chúng quay về.
//
// Nên các bộ đó BẬT TƯỜNG MINH phân hệ mình cần, thay vì dựa vào mặc định. Viết
// thẳng vào bảng cài đặt trước khi máy chủ chạy: không cần tài khoản quản trị,
// và bài kiểm thử nói rõ nó đang dựng tình huống gì.
export function batPhanHe(dir, cacKhoa) {
  chayTrenCsdl(dir, `
    const bat = db.prepare('INSERT OR REPLACE INTO module_settings (moduleKey, enabled, updatedAt) VALUES (?, 1, ?)');
    for (const k of process.argv.slice(2)) bat.run(k, new Date().toISOString());
  `, cacKhoa);
}

// TẮT một phân hệ — bản đối xứng của `batPhanHe`.
//
// Từ Đ146 cả chín phân hệ mầm non `defaultEnabled: true`, nên bài nào muốn thử
// cảnh "phân hệ đang tắt" KHÔNG mượn được giá trị mặc định nữa mà phải tự dựng
// lấy trạng thái đó. Không có hàm này thì mỗi bài tự viết một câu SQL, và câu
// nào viết sai thì bài xanh vì phân hệ vẫn bật chứ không vì mã đúng.
export function tatPhanHe(dir, cacKhoa) {
  chayTrenCsdl(dir, `
    const tat = db.prepare('INSERT OR REPLACE INTO module_settings (moduleKey, enabled, updatedAt) VALUES (?, 0, ?)');
    for (const k of process.argv.slice(2)) tat.run(k, new Date().toISOString());
  `, cacKhoa);
}

// Khoá một tài khoản vào một cơ sở (biến quản trị Cấp 1 thành Cấp 3).
//
// Nhận TÊN ĐĂNG NHẬP chứ không nhận mã: `taoQuanTri` sinh mã ngẫu nhiên, còn
// tên đăng nhập là thứ bài kiểm thử tự đặt và biết chắc.
//
// Viết thẳng vào bảng, TRƯỚC khi dựng máy chủ. Màn hình để nhà trường làm việc
// này chưa có — nó thuộc đợt sau — nhưng đường quyền thì đã phải đúng ngay từ
// bây giờ, và bài kiểm thử không được chờ màn hình mới canh được đường quyền.
export function khoaVaoCoSo(dir, tenDangNhap, campusId) {
  chayTrenCsdl(dir, `
    const u = db.prepare('SELECT id FROM users WHERE username = ?').get(process.argv[2]);
    if (!u) throw new Error('Không có tài khoản ' + process.argv[2]);
    db.prepare('INSERT OR REPLACE INTO user_campus (userId, campusId, ganLuc) VALUES (?, ?, ?)')
      .run(u.id, process.argv[3], new Date().toISOString());
  `, [tenDangNhap, campusId]);
}

// Gán chức vụ cho một tài khoản quản trị (Nhân sự, Marketing, Kế toán, Văn phòng
// cơ sở…). Nhận TÊN ĐĂNG NHẬP, cùng lý do như `khoaVaoCoSo`.
//
// Viết thẳng vào bảng, TRƯỚC khi dựng máy chủ. Có màn hình cho việc này rồi,
// nhưng đi qua màn hình thì mỗi bài kiểm thử phải đăng nhập thêm một tài khoản
// ban giám hiệu chỉ để dựng bối cảnh — dài, chậm, và làm mờ mất thứ đang kiểm.
export function datChucVu(dir, tenDangNhap, ma) {
  chayTrenCsdl(dir, `
    const u = db.prepare('SELECT id FROM users WHERE username = ?').get(process.argv[2]);
    if (!u) throw new Error('Không có tài khoản ' + process.argv[2]);
    db.prepare('INSERT OR REPLACE INTO user_chucvu (userId, chucVu, ganLuc) VALUES (?, ?, ?)')
      .run(u.id, process.argv[3], new Date().toISOString());
  `, [tenDangNhap, ma]);
}

// Gắn thêm một phụ huynh nữa cho một bé.
//
// Dữ liệu mẫu cho mỗi bé đúng MỘT phụ huynh, nên tình huống "bé có cả bố lẫn
// mẹ" không tự có. Mà đó lại đúng là tình huống nhà trường yêu cầu (*bắt buộc
// có cả bố/mẹ*) và là chỗ ranh giới dữ liệu dễ rò nhất: hai người cùng mở được
// một hồ sơ, nên thứ gì của riêng một người phải được cắt ra khỏi hồ sơ chung.
//
// Viết thẳng vào bảng, TRƯỚC khi dựng máy chủ — chưa có màn hình nào làm việc
// này, và bài kiểm thử không được chờ màn hình mới canh được ranh giới.
export function ganPhuHuynh(dir, studentId, parentId) {
  chayTrenCsdl(dir, `
    db.prepare('INSERT OR IGNORE INTO student_parents (studentId, parentId) VALUES (?, ?)')
      .run(process.argv[2], process.argv[3]);
  `, [studentId, parentId]);
}

// Đóng một nhóm lớp (giả lập trạng thái sau khi chuyển năm học).
//
// Chưa có đường API nào đóng nhóm — việc đó chỉ xảy ra bên trong
// POST /api/schoolyear/promote, và gọi cả quy trình chuyển năm chỉ để có một
// nhóm đã đóng là kéo theo hàng chục thay đổi khác vào bài kiểm thử.
//
// Nhóm ĐÃ ĐÓNG là trạng thái đáng canh nhất của album: sau mỗi lần chuyển năm
// học, MỌI nhóm của năm cũ ở CẢ BA CƠ SỞ đều rơi vào diện này.
export function dongNhom(dir, classId) {
  chayTrenCsdl(dir, `
    db.prepare('UPDATE classes SET active = 0 WHERE id = ?').run(process.argv[2]);
  `, [classId]);
}

// Dựng thật nhiều bé ĐÃ RA TRƯỜNG cho một nhóm.
//
// Danh sách bé ra trường bị cắt ở 500 dòng. Muốn canh xem chỗ cắt đó đứng
// TRƯỚC hay SAU bộ lọc cơ sở thì phải có nhiều hơn 500 bé ra trường ở một cơ
// sở khác — không có cách nào dựng tình huống đó bằng màn hình.
//
// `leftAt` nhận vào để bên gọi tự quyết bé của cơ sở nào ra trường trước: thứ
// tự đó chính là thứ quyết định ai bị cắt.
export function taoBeRaTruong(dir, classId, soLuong, leftAt, tienTo = 'cu') {
  chayTrenCsdl(dir, `
    const lop = process.argv[2];
    const n = Number(process.argv[3]);
    const ngay = process.argv[4];
    const tienTo = process.argv[5];
    const them = db.prepare(
      'INSERT INTO students (id, name, classId, active, leftAt, createdAt) VALUES (?, ?, ?, 0, ?, ?)');
    const nhieu = db.transaction(() => {
      for (let i = 0; i < n; i++) {
        them.run(tienTo + '-' + String(i).padStart(4, '0'),
          'Bé cũ ' + i, lop, ngay, ngay);
      }
    });
    nhieu();
  `, [classId, String(soLuong), leftAt, tienTo]);
}

// Khai một NGÀY HỌC BÙ (Đ263) cho cả trường (`campusId` rỗng) hoặc một cơ sở.
//
// Từ Đ263 chốt sổ vắng và rà soát chỉ áp cho bé CÓ NGÀY HỌC hôm đó. Bài nào
// dựng trên "hôm nay" mà hôm nay rơi vào thứ Bảy, Chủ nhật — chạy thật vào
// cuối tuần, hoặc chạy với đồng hồ thử `CASA_GIO_THU` — thì gọi hàm này để
// hôm nay thành ngày học, đúng bối cảnh bài ấy vốn giả định.
//
// Viết thẳng vào bảng, TRƯỚC khi dựng máy chủ, cùng lý do như `datChucVu`:
// đi qua `/api/ngayhoc/hoc-bu` thì bài nào cũng phải đăng nhập thêm một tài
// khoản ban giám hiệu chỉ để dựng bối cảnh. Đường API có bài canh riêng
// (`test/ngay-hoc.test.mjs`). Gọi hai lần cùng ngày, cùng cơ sở thì lần sau
// không làm gì.
//
// Dữ liệu mẫu không kèm phân hệ (`sinhDuLieu(dir)`) chưa có bảng của phân hệ
// nào — máy chủ dựng chúng lúc khởi động. Nên chạy trước đúng `schema.sql` của
// phân hệ (toàn `CREATE ... IF NOT EXISTS`), không chép định nghĩa bảng ra đây.
export function khaiHocBu(dir, ngay, campusId = '') {
  chayTrenCsdl(dir, `
    db.exec(require('fs').readFileSync('modules/ngayhoc/schema.sql', 'utf8'));
    const [ngay, cs] = process.argv.slice(2);
    const luc = new Date().toISOString();
    db.prepare(\`INSERT OR IGNORE INTO ngayhoc_bu (id, ngay, campusId, ten, ghiChu, nguoiTao, taoLuc, capNhatLuc)
                VALUES (?, ?, ?, 'Học bù (bài kiểm thử)', '', NULL, ?, ?)\`)
      .run('nhb-thu-' + ngay + '-' + (cs || 'ca-truong'), ngay, cs, luc, luc);
  `, [ngay, campusId]);
}

// Chạy một đoạn mã ngắn trên cơ sở dữ liệu tạm, ngoài tiến trình bài kiểm thử.
//
// Dùng `execFileSync` chứ KHÔNG dựng chuỗi lệnh cho shell: đoạn mã nhiều dòng đi
// qua shell sẽ bị nuốt mất xuống dòng và Node báo "Invalid or unexpected token"
// — một lỗi khó đọc, xảy ra ở chỗ chẳng liên quan gì tới thứ đang kiểm.
//
// Chạy ngoài tiến trình vì `lib/db.js` giữ một kết nối mở suốt vòng đời tiến
// trình; mở thêm một kết nối ghi trong cùng tiến trình là tự chuốc SQLITE_BUSY.
function chayTrenCsdl(dir, ma, doiSo = []) {
  // Với `node -e`, `process.argv[1]` là THAM SỐ ĐẦU TIÊN (không phải tên tệp).
  // Đếm lệch một chỗ ở đây là mở nhầm một tệp không tồn tại rồi TẠO MỚI nó —
  // SQLite không báo lỗi khi mở, chỉ báo "no such table" ở câu sau, và để lại
  // một tệp cơ sở dữ liệu lạc ngay giữa kho mã.
  execFileSync('node', ['-e', `const D = require('better-sqlite3');
    const db = new D(process.argv[1]);
    ${ma}
    db.close();`, path.join(dir, 'school.db'), ...doiSo], { cwd: GOC, stdio: 'inherit' });
}

// NHÌN LẠI CUỐI THÁNG MANG MÃ CỦA BỘ CHUNG (Đ281, phản hồi 09/12 mục 9).
//
// Từ 09/12 đường `PUT /api/kehoachbe/nhin-lai` kiểm mức theo THANG CỦA CHƯƠNG
// TRÌNH: thang Montessori không còn S "Đã vững" và "Chưa quan sát thấy", nên
// hai mã ấy không chọn MỚI được nữa — chỉ ô đang mang sẵn đúng mã mới lưu lại
// được. Nhưng bản đã lưu trước ngày đổi thang vẫn mang chúng, và báo cáo tháng,
// Excel… phải đọc ra đúng chữ. Bài nào canh chỗ ĐỌC ấy dựng bản cũ bằng hàm
// này: mức trong `ngoaiThang` ghi thẳng vào bảng y như đường nhìn lại từng ghi
// (kèm kết luận hai mức suy ra cùng luật), phần còn lại đi qua đường thật.
// Trả về `{ status, data }` của lượt gọi đường thật (200 khi không còn gì gửi).
export async function nhinLaiKemBanCu(req, cookie, dir, keId, baiHoc, ngoaiThang = ['da-vung', 'chua-quan-sat-thay']) {
  const cu = baiHoc.filter(b => ngoaiThang.includes(b.mucDo));
  const moi = baiHoc.filter(b => !ngoaiThang.includes(b.mucDo));
  if (cu.length) {
    chayTrenCsdl(dir, `
      const luc = new Date().toISOString();
      for (const b of JSON.parse(process.argv[2])) {
        const kl = b.tiepTuc ? 'tiep-tuc' : (['da-vung', 'vuot-troi'].includes(b.mucDo) ? 'da-thay' : '');
        db.prepare(\`INSERT INTO kehoachbe_bai_muc_do (mucBaiId, mucDo, tiepTuc, nguoiGhi, capNhatLuc) VALUES (?, ?, ?, 't1', ?)
                    ON CONFLICT(mucBaiId) DO UPDATE SET mucDo = excluded.mucDo, tiepTuc = excluded.tiepTuc\`)
          .run(b.id, b.mucDo, b.tiepTuc || '', luc);
        db.prepare('UPDATE kehoachbe_muc_bai SET ketQua = ?, tiepTucThangSau = ?, nhanXet = COALESCE(?, nhanXet) WHERE id = ?')
          .run(kl, kl === 'tiep-tuc' ? 1 : 0, b.nhanXet == null ? null : b.nhanXet, b.id);
      }
    `, [JSON.stringify(cu)]);
  }
  if (!moi.length) return { status: 200, data: { ok: true } };
  return req('PUT', '/api/kehoachbe/nhin-lai', { cookie, body: { id: keId, baiHoc: moi } });
}

// GỠ CÔ NƯỚC NGOÀI CỦA DỮ LIỆU MẪU khỏi các nhóm (Đ242F — F6b).
//
// Từ F6b dữ liệu mẫu cho MỖI nhóm một cô nước ngoài (t5 ở cơ sở 1, t6 ở Mầm 1)
// — chủ dự án 26/10: "lớp nào cũng có cô nước ngoài". Nhóm có cô khai vai thì
// cô phụ trách thôi soạn phần Cambridge. Bài nào canh ca "trường CHƯA khai vai"
// (cô phụ trách soạn cả ba phần, hoặc đầu mối cô nước ngoài chưa có ai nhận)
// gọi hàm này để dựng lại đúng ca ấy, thay vì dựa vào dữ liệu mẫu.
export function goCoNuocNgoaiMau(dir, cacNhom = ['c1', 'c2', 'c3', 'c4']) {
  chayTrenCsdl(dir, `
    for (const cid of process.argv.slice(2)) {
      db.prepare("DELETE FROM class_teacher_nhom WHERE classId = ? AND teacherId IN ('t5', 't6')").run(cid);
      db.prepare("DELETE FROM class_teachers WHERE classId = ? AND teacherId IN ('t5', 't6')").run(cid);
    }
  `, cacNhom);
}

// BẬT CÔNG TẮC "CHO GIA ĐÌNH XIN RÚT CHIA SẺ ẢNH" (Đ264e).
//
// Chủ dự án 01/12 bỏ tuỳ chọn rút ② — công tắc cấp trường mặc định TẮT, và khi
// tắt thì luật ảnh nhóm coi mọi bé là đồng ý. Luật rút đồng ý cũ vẫn còn
// nguyên phía sau công tắc, nên các bài canh luật ấy BẬT công tắc ở đầu bài
// rồi canh y như trước: không nới một phép kiểm nào.
//
// Viết thẳng vào bảng, TRƯỚC khi dựng máy chủ — cùng khoá với `db.choRutChiaSeAnh`.
export function batChoRutChiaSeAnh(dir) {
  chayTrenCsdl(dir, `
    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('chia-se-anh', ?)")
      .run(JSON.stringify({ choRutChiaSeAnh: true }));
  `);
}

// MÃ NGUỒN MÀN QUẢN TRỊ, GỘP ĐỦ MỌI TỆP.
//
// 02/11 (chủ dự án duyệt): màn Quản trị tách nhiều tệp — `admin.js` là lõi,
// từng tab nằm ở `admin-<phần>.js`. Bài nào soi mã của màn này mà chỉ đọc
// `admin.js` thì hàm dời sang tệp khác là phép kiểm KHÔNG còn thấy gì: phép
// "có X" đỏ oan, còn phép "KHÔNG có X" xanh lặng lẽ mà chẳng kiểm gì cả.
//
// Thứ tự cố định: lõi trước, rồi các tệp phần xếp theo tên. Thiếu lõi hoặc
// không có tệp phần nào thì NÉM LỖI — đọc phải chuỗi rỗng mà vẫn chạy tiếp là
// đúng kiểu xanh giả mà hàm này sinh ra để chặn.
export function docMaQuanTri() {
  const thuMuc = path.join(GOC, 'public/js/views');
  const loi = path.join(thuMuc, 'admin.js');
  if (!fs.existsSync(loi)) throw new Error('docMaQuanTri: không thấy public/js/views/admin.js');
  const phan = fs.readdirSync(thuMuc).filter(f => /^admin-.+\.js$/.test(f)).sort();
  if (!phan.length) throw new Error('docMaQuanTri: không thấy tệp public/js/views/admin-*.js nào');
  return [loi, ...phan.map(f => path.join(thuMuc, f))]
    .map(t => fs.readFileSync(t, 'utf8')).join('\n');
}

// Tạo một tài khoản quản trị và trả về mật khẩu tạm mà script in ra.
export function taoQuanTri(dir, hoTen, tenDangNhap) {
  const out = execSync(
    `node scripts/create-admin.js ${JSON.stringify(hoTen)} ${tenDangNhap}`,
    { cwd: GOC, env: { ...process.env, DATA_DIR: dir } }).toString();
  const mk = (out.match(/Mật khẩu:\s+(\S+)/) || [])[1];
  if (!mk) throw new Error('Không đọc được mật khẩu tạm từ scripts/create-admin.js');
  return mk;
}

// Đánh dấu các tài khoản là ĐÃ tự đặt mật khẩu riêng, giữ nguyên mật khẩu.
//
// Từ Đ261b (lỗi O5) tài khoản còn mật khẩu tạm chỉ gọi được /api/auth/* và
// GET /api/modules. Bài nào chỉ cần một quản trị dùng được ngay — không phải
// bài về chính bước đặt mật khẩu — gọi hàm này ngay sau `taoQuanTri`: đúng
// trạng thái của tài khoản thật sau khi chủ nhân đã đổi mật khẩu tạm.
export function daDoiMatKhau(dir, ...tenDangNhap) {
  chayTrenCsdl(dir, `
    const dat = db.prepare('UPDATE users SET mustChangePassword = 0 WHERE username = ?');
    for (const t of process.argv.slice(2)) {
      if (dat.run(t).changes !== 1) throw new Error('daDoiMatKhau: không có tài khoản ' + t);
    }
  `, tenDangNhap);
}

// Dựng máy chủ và chờ tới khi nó trả lời được. Trả về đối tượng có hàm `dung()`
// và `khoiDongLai()` để thử các tình huống khởi động lại.
export async function dungMayChu({ port, dir, env = {} }) {
  let proc = null;

  // Cổng đã có người trả lời TRƯỚC khi ta dựng gì cả thì phải dừng ngay.
  //
  // ĐÂY LÀ CHỖ MỘT BÀI KIỂM THỬ CÓ THỂ NÓI DỐI MÀ KHÔNG AI BIẾT
  //
  // Hai bộ kiểm thử cùng đặt một số cổng, hoặc một máy chủ thử của lần chạy
  // trước còn sót lại: tiến trình `node server.js` mới sinh ra sẽ chết lặng lẽ
  // vì cổng đã bị chiếm (stdio bị nuốt, không ai thấy lỗi), rồi vòng chờ bên
  // dưới hỏi /healthz và NGƯỜI CŨ trả lời "ổn". Từ giây đó trở đi cả bài kiểm
  // thử chạy trên một cơ sở dữ liệu khác — có khi là tệp đã bị xóa mà tiến
  // trình cũ còn giữ. Kết quả xanh hay đỏ đều vô nghĩa, và mất rất lâu mới lần
  // ra vì mọi thứ trông như đang chạy bình thường.
  //
  // Chết to còn hơn xanh giả.
  try {
    const cu = await fetch(`http://localhost:${port}/healthz`, { signal: AbortSignal.timeout(2000) });
    if (cu.ok) {
      throw new Error(
        `Cổng ${port} đã có máy chủ khác đang trả lời.\n` +
        '  Bài kiểm thử này sẽ chạy nhầm trên dữ liệu của máy chủ đó.\n' +
        '  Thường là do hai bộ kiểm thử dùng chung một số cổng, hoặc một lần\n' +
        '  chạy trước chưa tắt hẳn. Đặt TEST_PORT khác rồi chạy lại.');
    }
  } catch (err) {
    // Không ai trả lời là đúng như mong đợi — chỉ ném lại lời cảnh báo của ta.
    if (/đã có máy chủ khác/.test(err.message)) throw err;
  }

  async function batDau() {
    proc = spawn('node', ['server.js'], {
      cwd: GOC, stdio: 'ignore',
      env: { ...process.env, PORT: String(port), DATA_DIR: dir, ...env },
    });
    // Không để tiến trình máy chủ giữ bài kiểm thử sống mãi sau khi chạy xong;
    // móc 'exit' bên dưới vẫn tắt nó khi bài kiểm thử kết thúc.
    proc.unref();
    for (let i = 0; i < 80; i++) {
      await new Promise(r => setTimeout(r, 250));
      try { if ((await fetch(`http://localhost:${port}/healthz`)).ok) return; } catch { /* chưa sẵn sàng */ }
    }
    throw new Error(`Máy chủ không khởi động được trên cổng ${port}`);
  }

  function dung() { try { proc?.kill('SIGKILL'); } catch { /* đã tắt */ } }

  // Tắt VÀ CHỜ tiến trình thoát hẳn. `dung()` chỉ gửi tín hiệu rồi đi tiếp; trên
  // Windows tiến trình vừa bị giết còn giữ school.db / tệp -wal thêm một nhịp, bài
  // nào mở thẳng CSDL ngay sau đó gặp SQLITE_IOERR_TRUNCATE ("disk I/O error") —
  // đỏ lúc có lúc không (CI Windows, PR Đ265). Bài nào đọc / ghi tệp CSDL ngay sau
  // khi tắt máy chủ thì dùng `await sv.dungHan()`.
  function dungHan() {
    const p = proc;
    if (!p || p.exitCode !== null || p.signalCode !== null) return Promise.resolve();
    return new Promise((xong) => {
      const het = setTimeout(xong, 10000);
      p.once('exit', () => { clearTimeout(het); xong(); });
      dung();
    });
  }

  await batDau();
  process.on('exit', dung);
  process.on('SIGINT', () => { dung(); process.exit(1); });

  return {
    BASE: `http://localhost:${port}`,
    dung,
    dungHan,
    async khoiDongLai() {
      try { proc?.kill('SIGTERM'); } catch { /* đã tắt */ }
      await new Promise(r => setTimeout(r, 1500));
      await batDau();
    },
  };
}

// Giá trị nằm trong cột `sessions.token` cho một token phiên (cookie `session=`).
// Từ Đ261b (lỗi O4) bảng chỉ giữ mã băm của token, không giữ token thô — bài
// nào lùi `createdAt` hay đếm dòng phiên theo cookie thì tra bằng giá trị này.
export function maPhienTrongBang(token) {
  return 'sha256$' + crypto.createHash('sha256').update(String(token)).digest('hex');
}

// Gọi API kèm cookie, trả về { status, data, setCookie }.
export function taoReq(BASE) {
  return async function req(method, duongDan, { body, cookie } = {}) {
    const res = await fetch(BASE + duongDan, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = null;
    try { data = await res.json(); } catch { /* không phải JSON */ }
    return { status: res.status, data, setCookie: res.headers.get('set-cookie') };
  };
}

// Đăng nhập, trả về kết quả kèm cookie phiên đã tách sẵn.
export function taoLogin(req) {
  return async function login(username, password) {
    const r = await req('POST', '/api/auth/login', { body: { username, password } });
    return { ...r, cookie: r.setCookie ? r.setCookie.split(';')[0] : null };
  };
}

// Trình duyệt cho các bài kiểm thử giao diện. Thứ tự tìm:
//   1. CHROMIUM_PATH nếu người chạy chỉ định;
//   2. bản cài sẵn của môi trường CI (chỉ tồn tại trên Linux);
//   3. undefined — để Playwright tự dùng trình duyệt nó tải về lúc npm install,
//      đây là đường đi trên máy Windows của trường.
export const CHROMIUM = process.env.CHROMIUM_PATH
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

// Banner mời cài app vào màn hình chính là một lớp phủ cố định ở đáy màn hình.
// Nó che mất nút mà bài kiểm thử định bấm, và che chỗ nào thì tùy kích thước cửa
// sổ — chạy trên máy này qua, chạy trên máy khác lại đỏ. Tắt nó đi ngay từ đầu
// để bài kiểm thử chỉ đo đúng thứ nó định đo.
//
// Đặt CẢ HAI khoá: khoá cũ `pushBannerDismissed` của banner "bật thông báo" đã
// gỡ ở Đ14, và khoá mới của banner mời cài. Giữ khoá cũ vì máy nào còn giữ bản
// giao diện đời trước thì vẫn cần nó — bỏ đi là bài test đỏ tuỳ lúc.
export async function tatBannerMoiCai(ctx) {
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('casa.moi-cai-app-da-tat', '1');
      localStorage.setItem('pushBannerDismissed', '1');
    } catch { /* chưa có localStorage */ }
  });
  return ctx;
}
