// Bài canh SỔ ĐĂNG KÝ LỊCH BLOCK (`lib/lich-block.js`, góp ý 09/12 mục 14).
//
// Chạy bằng:  node test/lich-block.test.mjs   (không dựng máy chủ)
//
// Phân hệ Cambridge hỏi "ngày này là Block mấy · Tuần mấy của nhóm" qua sổ này,
// còn lịch thì do "Kế hoạch của bé" (`kehoachbe`) giữ. Bài canh hai điều:
//
//   • ĐẾM TUẦN ĐÚNG LỊCH, MỘT LUẬT CHUNG (Đ281): một tuần thứ Hai → Chủ nhật
//     thuộc block có NHIỀU ngày thứ Hai–thứ Sáu nằm trong block nhất; bằng
//     nhau thì block bắt đầu trước; tuần không có ngày thứ Hai–thứ Sáu nào
//     trong block nào → null. Số tuần = thứ tự tuần được gán cho block ấy.
//     Block bắt đầu thứ Bảy thì Tuần 1 là tuần kế tiếp; block bị rút ngắn
//     không có tuần 7.
//   • KHÔNG BAO GIỜ NÉM (Nguyên tắc số 1): chưa ai đăng ký, `kehoachbe` đang tắt
//     hoặc đang lỗi, hàm đọc ném lỗi → null; và lỗi chỉ ghi log một lần.
//   • MỘT NGUỒN DUY NHẤT: phân hệ thứ hai xin giữ lịch thì bị từ chối, nguồn cũ
//     không bị đè lặng lẽ.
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
  check('thứ Ba 01/09, cùng tuần với ngày bắt đầu (thứ Tư) → vẫn Block 1 · Tuần 1 (luật theo tuần)',
    t('2026-09-01') === '{"soBlock":1,"soTuan":1}', t('2026-09-01'));
  check('tuần trước đó (Chủ nhật 30/08) → null', lichBlock.tuanCua('n1', '2026-08-30') === null);
  check('khoảng nghỉ giữa hai block → null', lichBlock.tuanCua('n1', '2026-10-21') === null);
  check('block 2 ngày đầu → Block 2 · Tuần 1', t('2026-10-26') === '{"soBlock":2,"soTuan":1}', t('2026-10-26'));
  check('block 2 rút ngắn: ngày cuối (thứ Sáu 04/12) → Tuần 6', t('2026-12-04') === '{"soBlock":2,"soTuan":6}', t('2026-12-04'));
  check('block 2 rút ngắn: không có Tuần 7 (thứ Hai 07/12 → null)', lichBlock.tuanCua('n1', '2026-12-07') === null);
  check('ngày nhập sai → null, không ném', lichBlock.tuanCua('n1', '07/12/2026') === null
    && lichBlock.tuanCua('n1', '2026-02-30') === null && lichBlock.tuanCua('n1', undefined) === null);
}

// Các kịch bản ranh giới giữa hai block (góp ý của reviewer Đ281).
LICH.ranh = [
  // Block 2 rút về thứ Sáu 04/12, Block 3 mặc định bắt đầu thứ Bảy 05/12.
  { soBlock: 2, tuNgay: '2026-10-26', denNgay: '2026-12-04' },
  { soBlock: 3, tuNgay: '2026-12-05', denNgay: '2027-01-29' },
];
LICH.giuaTuan = [
  // Block 4 hết thứ Tư 09/12, Block 5 từ thứ Năm 10/12.
  { soBlock: 4, tuNgay: '2026-11-02', denNgay: '2026-12-09' },
  { soBlock: 5, tuNgay: '2026-12-10', denNgay: '2027-01-29' },
];
LICH.nghiLe = [
  // Block 5 hết thứ Sáu 11/12; nghỉ lễ thứ Hai–thứ Ba 14–15/12; Block 6 từ thứ Tư 16/12.
  { soBlock: 5, tuNgay: '2026-11-02', denNgay: '2026-12-11' },
  { soBlock: 6, tuNgay: '2026-12-16', denNgay: '2027-01-29' },
];
LICH.bangNhau = [
  // Block 1 hết thứ Ba 09/03, Block 2 từ thứ Năm 11/03: tuần 08/03 mỗi block hai ngày.
  { soBlock: 1, tuNgay: '2027-03-01', denNgay: '2027-03-09' },
  { soBlock: 2, tuNgay: '2027-03-11', denNgay: '2027-04-30' },
];
LICH.chiThuBay = [
  // Block bắt đầu thứ Bảy, không có block nào trước nó.
  { soBlock: 1, tuNgay: '2026-12-05', denNgay: '2027-01-29' },
];

console.log('\n[5b] Tuần nằm giữa hai block thuộc block có nhiều ngày thứ Hai–thứ Sáu hơn');
{
  const t = (n, d) => JSON.stringify(lichBlock.tuanCua(n, d));
  check('block cũ hết thứ Sáu, block mới bắt đầu thứ Bảy: tuần 30/11 vẫn là Block 2 · Tuần 6',
    t('ranh', '2026-11-30') === '{"soBlock":2,"soTuan":6}' && t('ranh', '2026-12-05') === '{"soBlock":2,"soTuan":6}',
    [t('ranh', '2026-11-30'), t('ranh', '2026-12-05')]);
  check('… và tuần kế tiếp (07/12) là Block 3 · Tuần 1 — Tuần 1 không bị bỏ',
    t('ranh', '2026-12-07') === '{"soBlock":3,"soTuan":1}', t('ranh', '2026-12-07'));
  check('… tuần 14/12 là Block 3 · Tuần 2', t('ranh', '2026-12-14') === '{"soBlock":3,"soTuan":2}', t('ranh', '2026-12-14'));
  check('block cũ hết thứ Tư, block mới từ thứ Năm: tuần ấy thuộc block cũ (Block 4 · Tuần 6)',
    t('giuaTuan', '2026-12-07') === '{"soBlock":4,"soTuan":6}' && t('giuaTuan', '2026-12-11') === '{"soBlock":4,"soTuan":6}',
    [t('giuaTuan', '2026-12-07'), t('giuaTuan', '2026-12-11')]);
  check('… tuần sau đó là Block 5 · Tuần 1', t('giuaTuan', '2026-12-14') === '{"soBlock":5,"soTuan":1}', t('giuaTuan', '2026-12-14'));
  check('nghỉ lễ thứ Hai–thứ Ba rồi block bắt đầu thứ Tư: tuần ấy là Block 6 · Tuần 1 (kể cả thứ Hai nghỉ lễ)',
    t('nghiLe', '2026-12-14') === '{"soBlock":6,"soTuan":1}' && t('nghiLe', '2026-12-21') === '{"soBlock":6,"soTuan":2}',
    [t('nghiLe', '2026-12-14'), t('nghiLe', '2026-12-21')]);
  check('bằng nhau (hai ngày mỗi bên) → block bắt đầu trước: Block 1 · Tuần 2',
    t('bangNhau', '2027-03-10') === '{"soBlock":1,"soTuan":2}', t('bangNhau', '2027-03-10'));
  check('… tuần sau là Block 2 · Tuần 1', t('bangNhau', '2027-03-15') === '{"soBlock":2,"soTuan":1}', t('bangNhau', '2027-03-15'));
  check('block bắt đầu thứ Bảy, trước đó không có block: tuần chứa thứ Bảy → null, tuần kế tiếp là Tuần 1',
    lichBlock.tuanCua('chiThuBay', '2026-12-05') === null && t('chiThuBay', '2026-12-07') === '{"soBlock":1,"soTuan":1}',
    [t('chiThuBay', '2026-12-05'), t('chiThuBay', '2026-12-07')]);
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

console.log('\n[10] Chỉ MỘT nguồn: phân hệ thứ hai xin giữ lịch thì bị từ chối, không đè nguồn cũ');
{
  check('nguồn đang có (kehoachbe) đăng ký lại được', lichBlock.dangKy('kehoachbe', nguonChuan) === true);
  const truoc = JSON.stringify([lichBlock.lichNhom('n1'), lichBlock.tuanCua('n1', '2026-09-02'), lichBlock.luaCuaBe('b1')]);
  check('đối chứng — nguồn cũ đang trả lịch thật', /"soBlock":1/.test(truoc), truoc);
  loiDaGhi.length = 0;
  const lichLa = {
    lichNhom: () => [{ soBlock: 9, tuNgay: '2026-09-01', denNgay: '2026-12-31' }],
    luaCuaBe: () => '5-6',
  };
  check('phân hệ khác tên xin đăng ký → bị từ chối', lichBlock.dangKy('phan-he-khac', lichLa) === false);
  const sau = JSON.stringify([lichBlock.lichNhom('n1'), lichBlock.tuanCua('n1', '2026-09-02'), lichBlock.luaCuaBe('b1')]);
  check('lịch, tuần block và lứa vẫn đọc từ nguồn cũ — không bị đè', sau === truoc, [truoc, sau]);
  check('có đúng một dòng log nêu tên cả hai phân hệ',
    loiDaGhi.length === 1 && /phan-he-khac/.test(loiDaGhi[0]) && /kehoachbe/.test(loiDaGhi[0]), loiDaGhi);
  check('xin lại lần nữa vẫn bị từ chối, và không ghi log thêm',
    lichBlock.dangKy('phan-he-khac', lichLa) === false && loiDaGhi.length === 1, loiDaGhi);
  check('chính kehoachbe đăng ký lại (nạp lại mã) vẫn được', lichBlock.dangKy('kehoachbe', nguonChuan) === true);
}

xong();
donThuMucTam(DIR);
tongKet();
