// MÃ BỘ DỮ LIỆU — "dữ liệu đang chạy có phải đúng bộ lúc điện thoại ghi bài
// này không" (Đ289 U19).
//
// VÌ SAO CẦN
//
// Mã tài khoản, mã bé, mã nhóm của trường không phải thứ duy nhất trên đời:
// dữ liệu mẫu đánh tuần tự (t1, s6, c1…), và nhà trường xoá dữ liệu làm lại
// từ đầu thì mã được đánh lại từ đầu. Cùng `t1` giờ là một người khác, cùng
// `s6` là một bé khác.
//
// Trong khi đó điện thoại vẫn giữ những thứ mang các mã ấy: hàng chờ Ghi nhanh
// (bài chưa gửi, kèm `nguoiGhi`) và nháp Nhật ký. Máy còn bài chưa gửi lúc làm
// lại dữ liệu thì người được cấp lại đúng mã `t1` đăng nhập trên máy ấy là bài
// tự bay lên DƯỚI TÊN NGƯỜI ĐÓ, GẮN VÀO BÉ MỚI cùng mã — ghi chú thô và ảnh
// mặt của một đứa trẻ nằm trong hồ sơ của một đứa trẻ khác.
//
// Mã bộ dữ liệu là một chuỗi ngẫu nhiên nằm NGAY TRONG cơ sở dữ liệu (bảng
// `settings`), nên nó tự đi đúng theo nghĩa "cùng một bộ dữ liệu":
//
//   - Cơ sở dữ liệu mới tinh (xoá tệp, dựng lại) → chưa có khoá → sinh mã mới.
//   - `npm run seed -- --force` (lib/importer.js xoá sạch bảng `settings` cùng
//     users/students) → khoá mất theo → mã mới.
//   - Khôi phục bản sao lưu (scripts/restore.js thay nguyên tệp) → mã của bản
//     sao lưu quay về cùng dữ liệu của nó. Bản sao lưu đời cũ chưa có khoá thì
//     sinh mã mới — bài trong máy lúc đó bị giữ lại chứ không gửi, là phía an
//     toàn.
//
// SINH LƯỜI, KHÔNG NHỚ TRONG BỘ NHỚ TIẾN TRÌNH. Hỏi bảng mỗi lần (một dòng theo
// khoá chính) vì `seed --force` hay khôi phục có thể chạy ở tiến trình khác:
// một bản nhớ trong máy chủ đang chạy là mã CŨ trả cho bộ dữ liệu MỚI — đúng
// thứ cả tệp này dựng lên để chặn.
//
// `INSERT OR IGNORE` rồi đọc lại: hai lời gọi đầu tiên chạy cùng lúc (hai tiến
// trình) vẫn chỉ ra một mã.
const crypto = require('crypto');

const KHOA = 'boDuLieu';

function maBoDuLieu(db) {
  const doc = () => {
    const r = db.first('settings', 'SELECT value FROM settings WHERE key = ?', [KHOA]);
    return r && typeof r.value === 'string' && r.value ? r.value : null;
  };
  const co = doc();
  if (co) return co;
  db.run('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)',
    [KHOA, JSON.stringify(crypto.randomBytes(12).toString('hex'))]);
  return doc();
}

module.exports = { maBoDuLieu, KHOA };
