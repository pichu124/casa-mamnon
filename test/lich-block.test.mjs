// Bài canh SỔ ĐĂNG KÝ LỊCH BLOCK (`lib/lich-block.js`, góp ý 09/12 mục 14).
//
// Chạy bằng:  node test/lich-block.test.mjs   (không dựng máy chủ)
//
// Phân hệ Cambridge hỏi "ngày này là Block mấy · Tuần mấy của nhóm" qua sổ này,
// còn lịch thì do "Kế hoạch của bé" (`kehoachbe`) giữ. Bài canh hai điều:
//
//   • ĐẾM TUẦN ĐÚNG LỊCH: tuần 1 là tuần thứ Hai → Chủ nhật chứa ngày bắt đầu
//     block (block có thể bắt đầu giữa tuần); block bị rút ngắn không có tuần 7;
//     ngày rơi vào khoảng nghỉ giữa hai block → null.
//   • KHÔNG BAO GIỜ NÉM (Nguyên tắc số 1): chưa ai đăng ký, `kehoachbe` đang tắt
//     hoặc đang lỗi, hàm đọc ném lỗi → null; và lỗi chỉ ghi log một lần.
//
// Công tắc bật/tắt là công tắc THẬT của `lib/modules.js` trên cơ sở dữ liệu tạm,
// không phải hàm giả.
import path from 'node:path';
import { createRequire } from 'node:module';
import { GOC, taoBoDem, thuMucTam, donThuMucTam } from './_chung.mjs';

const DIR = thuMucTam('lich-block');
process.env.DATA_DIR = DIR;   // nạp lib/modules.js là mở cơ sở dữ liệu — trỏ ra thư mục tạm TRƯỚC
const require = createRequire(import.meta.url);
const modules = require(path.join(GOC, 'lib', 'modules.js'));
const lichBlock = require(path.join(GOC, 'lib', 'lich-block.js'));
const { check, tongKet } = taoBoDem();

// Ghi lại console.error để đếm số lần báo lỗi.
const loiDaGhi = [];
const errGoc = console.error;
console.error = (...a) => { loiDaGhi.push(a.join(' ')); };
const xong = () => { console.error = errGoc; };

// Lịch mẫu của nhóm 'n1' (2026–2027):
//   Block 1: thứ Tư 02/09 → Chủ nhật 18/10 (đủ 7 tuần lịch, bắt đầu giữa tuần)
//   Block 2: thứ Hai 26/10 → thứ Sáu 04/12 (rút ngắn: 6 tuần, không có tuần 7)
//   19/10 → 25/10: nghỉ giữa hai block
const LICH = {
  n1: [
    { soBlock: 2, tuNgay: '2026-10-26', denNgay: '2026-12-04' },
    { soBlock: 1, tuNgay: '2026-09-02', denNgay: '2026-10-18' },
    { soBlock: 3, tuNgay: '2026-13-01', denNgay: '2027-01-30' },   // ngày sai → bị bỏ
    { soBlock: 0, tuNgay: '2027-02-01', denNgay: '2027-02-20' },   // số block sai → bị bỏ
  ],
};
const BE = { b1: '4-5', b2: '', b3: 'lá' };
const nguonChuan = {
  lichNhom: (classId) => LICH[classId] || [],
  luaCuaBe: (studentId) => BE[studentId],
};

console.log('\n[1] Chưa ai đăng ký → null, không ném');
{
  check('lichNhom → null', lichBlock.lichNhom('n1') === null);
  check('tuanCua → null', lichBlock.tuanCua('n1', '2026-09-02') === null);
  check('luaCuaBe → null', lichBlock.luaCuaBe('b1') === null);
}

console.log('\n[2] Đăng ký sai hình dạng thì bị từ chối');
{
  check('thiếu mã phân hệ', lichBlock.dangKy('', nguonChuan) === false);
  check('thiếu luaCuaBe', lichBlock.dangKy('kehoachbe', { lichNhom: () => [] }) === false);
  check('vẫn chưa có nguồn', lichBlock.lichNhom('n1') === null);
}

console.log('\n[3] Phân hệ đăng ký chưa nạp (đã gỡ khỏi máy) → null');
{
  check('đăng ký được', lichBlock.dangKy('kehoachbe', nguonChuan) === true);
  check('kehoachbe chưa có trong sổ phân hệ → lichNhom null', lichBlock.lichNhom('n1') === null);
  check('… tuanCua null', lichBlock.tuanCua('n1', '2026-09-02') === null);
  check('… luaCuaBe null', lichBlock.luaCuaBe('b1') === null);
}

modules.napMoRong();
const kehoachbe = modules.timTheoKey('kehoachbe');
check('sổ phân hệ có kehoachbe sau khi nạp module.json', !!kehoachbe);
modules.datTrangThai('kehoachbe', true);

console.log('\n[4] kehoachbe đang bật → lịch đã làm sạch, sắp theo ngày');
{
  const ds = lichBlock.lichNhom('n1');
  check('bỏ dòng ngày sai và số block sai, sắp theo ngày bắt đầu',
    JSON.stringify(ds) === JSON.stringify([
      { soBlock: 1, tuNgay: '2026-09-02', denNgay: '2026-10-18' },
      { soBlock: 2, tuNgay: '2026-10-26', denNgay: '2026-12-04' },
    ]), ds);
  check('nhóm không có lịch → mảng rỗng', JSON.stringify(lichBlock.lichNhom('khac')) === '[]');
}

console.log('\n[5] Đếm tuần theo tuần lịch thứ Hai → Chủ nhật');
{
  const t = (d) => JSON.stringify(lichBlock.tuanCua('n1', d));
  check('ngày bắt đầu block (thứ Tư) → Block 1 · Tuần 1', t('2026-09-02') === '{"soBlock":1,"soTuan":1}', t('2026-09-02'));
  check('Chủ nhật cùng tuần → vẫn Tuần 1', t('2026-09-06') === '{"soBlock":1,"soTuan":1}', t('2026-09-06'));
  check('thứ Hai kế tiếp → Tuần 2', t('2026-09-07') === '{"soBlock":1,"soTuan":2}', t('2026-09-07'));
  check('thứ Hai 12/10 → Tuần 7', t('2026-10-12') === '{"soBlock":1,"soTuan":7}', t('2026-10-12'));
  check('ngày kết thúc block 1 (Chủ nhật 18/10) → Tuần 7', t('2026-10-18') === '{"soBlock":1,"soTuan":7}', t('2026-10-18'));
  check('trước block 1 → null', lichBlock.tuanCua('n1', '2026-09-01') === null);
  check('khoảng nghỉ giữa hai block → null', lichBlock.tuanCua('n1', '2026-10-21') === null);
  check('block 2 ngày đầu → Block 2 · Tuần 1', t('2026-10-26') === '{"soBlock":2,"soTuan":1}', t('2026-10-26'));
  check('block 2 rút ngắn: ngày cuối (thứ Sáu 04/12) → Tuần 6', t('2026-12-04') === '{"soBlock":2,"soTuan":6}', t('2026-12-04'));
  check('block 2 rút ngắn: không có Tuần 7 (thứ Hai 07/12 → null)', lichBlock.tuanCua('n1', '2026-12-07') === null);
  check('ngày nhập sai → null, không ném', lichBlock.tuanCua('n1', '07/12/2026') === null
    && lichBlock.tuanCua('n1', '2026-02-30') === null && lichBlock.tuanCua('n1', undefined) === null);
}

console.log('\n[6] Lứa của bé');
{
  check('bé có lứa → trả đúng lứa', lichBlock.luaCuaBe('b1') === '4-5');
  check('bé chưa có lứa → chuỗi rỗng', lichBlock.luaCuaBe('b2') === '');
  check('nguồn trả giá trị lạ → chuỗi rỗng, không lọt ra ngoài', lichBlock.luaCuaBe('b3') === '');
}

console.log('\n[7] kehoachbe bị TẮT → null; bật lại → chạy lại');
{
  modules.datTrangThai('kehoachbe', false);
  check('tắt → lichNhom null', lichBlock.lichNhom('n1') === null);
  check('tắt → tuanCua null', lichBlock.tuanCua('n1', '2026-09-02') === null);
  check('tắt → luaCuaBe null', lichBlock.luaCuaBe('b1') === null);
  modules.datTrangThai('kehoachbe', true);
  check('bật lại → tuanCua chạy lại',
    JSON.stringify(lichBlock.tuanCua('n1', '2026-09-02')) === '{"soBlock":1,"soTuan":1}');
}

console.log('\n[8] kehoachbe nạp lỗi lúc khởi động → coi như tắt');
{
  kehoachbe.loi = 'giả lập lỗi nạp';
  check('phân hệ lỗi → tuanCua null', lichBlock.tuanCua('n1', '2026-09-02') === null);
  delete kehoachbe.loi;
}

console.log('\n[9] Hàm đọc ném lỗi → null, chỉ ghi log MỘT lần');
{
  loiDaGhi.length = 0;
  lichBlock.dangKy('kehoachbe', {
    lichNhom: () => { throw new Error('câu SQL hỏng'); },
    luaCuaBe: () => { throw new Error('câu SQL hỏng'); },
  });
  let nem = false;
  let kq = [];
  try {
    kq = [lichBlock.lichNhom('n1'), lichBlock.tuanCua('n1', '2026-09-02'),
      lichBlock.luaCuaBe('b1'), lichBlock.tuanCua('n1', '2026-09-03')];
  } catch (_) { nem = true; }
  check('không ném ra ngoài', !nem);
  check('cả bốn lượt gọi đều trả null', kq.length === 4 && kq.every(x => x === null), kq);
  check('log đúng một dòng dù gọi bốn lần', loiDaGhi.length === 1, loiDaGhi);
  check('dòng log nêu tên phân hệ', /kehoachbe/.test(loiDaGhi[0] || ''), loiDaGhi[0]);
  check('nguồn trả không phải mảng → lichNhom null',
    lichBlock.dangKy('kehoachbe', { lichNhom: () => 'x', luaCuaBe: () => '' }) && lichBlock.lichNhom('n1') === null);
}

xong();
donThuMucTam(DIR);
tongKet();
