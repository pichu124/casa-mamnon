// Bài canh ĐỒNG HỒ THỬ `CASA_GIO_THU` (Đ263) trong lib/ngay.js.
//
// Chạy bằng:  node test/dong-ho-thu.test.mjs
//
// Đồng hồ thử cho phép chạy bài test "như thể hôm nay là thứ Bảy". Nó cũng là
// đường nguy hiểm duy nhất của đợt này: lệch "hôm nay" trên máy thật là đè số
// chốt báo ăn của một ngày khác. Bài này canh hai cái chốt an toàn:
//
//   (a) không đặt biến  → giờ thật, theo UTC+7;
//   (b) đặt biến, DATA_DIR trong thư mục tạm → đúng mốc đã đặt, báo một lần;
//   (c) NODE_ENV=production → bỏ qua;
//   (d) DATA_DIR ngoài thư mục tạm (dữ liệu thật) → bỏ qua.
//
// Mỗi ca chạy trong một tiến trình riêng: độ lệch tính MỘT lần lúc nạp tệp.
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { GOC, taoBoDem } from './_chung.mjs';

const { check, tongKet } = taoBoDem();

// Nạp lib/ngay.js trong tiến trình con, gọi homNay()/bayGio() nhiều lần (để
// đếm số dòng cảnh báo), trả về kết quả kèm toàn bộ stderr.
function chayDu(env) {
  const sach = { ...process.env };
  delete sach.CASA_GIO_THU;
  delete sach.NODE_ENV;
  delete sach.DATA_DIR;
  const r = spawnSync('node', ['-e', `
    const n = require(${JSON.stringify(path.join(GOC, 'lib', 'ngay.js'))});
    n.homNay(); n.bayGio();
    process.stdout.write(JSON.stringify({ homNay: n.homNay(), bayGio: n.bayGio(), thang: n.thangNay() }));`],
  { cwd: GOC, env: { ...sach, ...env }, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`tiến trình con lỗi: ${r.stderr}`);
  return { ...JSON.parse(r.stdout), stderr: r.stderr || '' };
}

// Ngày/giờ Việt Nam thật, tính độc lập với lib/ngay.js. Lấy trước và sau để
// không đỏ oan khi bài chạy đúng lúc nửa đêm.
const vn = (t) => new Date(t + 7 * 3600000).toISOString();
const THU_MUC_TAM = path.join(os.tmpdir(), 'schoolconnect-test-dong-ho-thu');
const DONG_BAO = /ĐỒNG HỒ THỬ/g;

console.log('\n[a] Không đặt CASA_GIO_THU → giờ thật, theo giờ Việt Nam');
{
  const truoc = vn(Date.now());
  const r = chayDu({ DATA_DIR: THU_MUC_TAM });
  const sau = vn(Date.now());
  check('homNay() là ngày Việt Nam thật', [truoc.slice(0, 10), sau.slice(0, 10)].includes(r.homNay),
    { r: r.homNay, truoc, sau });
  const [a, b] = [truoc.slice(11, 16), sau.slice(11, 16)];
  check('bayGio() là giờ Việt Nam thật',
    a <= b ? (r.bayGio >= a && r.bayGio <= b) : (r.bayGio >= a || r.bayGio <= b), { r: r.bayGio, truoc, sau });
  check('không in cảnh báo đồng hồ thử', !/ĐỒNG HỒ THỬ/.test(r.stderr), r.stderr);
}

console.log('\n[b] CASA_GIO_THU + DATA_DIR trong thư mục tạm → đúng mốc đã đặt');
{
  const r = chayDu({ CASA_GIO_THU: '2026-12-05T10:30', DATA_DIR: THU_MUC_TAM });
  check('homNay() = 2026-12-05 (thứ Bảy)', r.homNay === '2026-12-05', r.homNay);
  check('bayGio() = 10:3x', /^10:3\d$/.test(r.bayGio), r.bayGio);
  check('thangNay() đi theo homNay()', r.thang === '2026-12', r.thang);
  const soDong = (r.stderr.match(DONG_BAO) || []).length;
  check('in cảnh báo đúng MỘT lần dù gọi nhiều lần', soDong === 1, r.stderr);

  const r2 = chayDu({ CASA_GIO_THU: '2026-12-06T07:05' });
  check('DATA_DIR để trống cũng có hiệu lực (máy làm việc)', r2.homNay === '2026-12-06' && /^07:0\d$/.test(r2.bayGio), r2);

  // Năm 1999 để phép "bỏ qua" không trùng ngày thật đang chạy bài (05/12/2026 từng làm bài đỏ đúng hôm ấy).
  const r3 = chayDu({ CASA_GIO_THU: '05/12/1999', DATA_DIR: THU_MUC_TAM });
  check('sai dạng thì bỏ qua, có báo', r3.homNay !== '1999-12-05' && /Bỏ qua CASA_GIO_THU/.test(r3.stderr), r3);
}

console.log('\n[c] NODE_ENV=production → bỏ qua');
{
  const truoc = vn(Date.now()).slice(0, 10);
  const r = chayDu({ CASA_GIO_THU: '2026-12-05T10:30', DATA_DIR: THU_MUC_TAM, NODE_ENV: 'production' });
  const sau = vn(Date.now()).slice(0, 10);
  check('homNay() vẫn là ngày thật', [truoc, sau].includes(r.homNay), r.homNay);
  check('không bật đồng hồ thử', !/ĐỒNG HỒ THỬ/.test(r.stderr), r.stderr);
  check('có báo lý do bỏ qua', /Bỏ qua CASA_GIO_THU/.test(r.stderr), r.stderr);
}

console.log('\n[d] DATA_DIR ngoài thư mục tạm (dữ liệu thật) → bỏ qua');
{
  const truoc = vn(Date.now()).slice(0, 10);
  const r = chayDu({ CASA_GIO_THU: '2026-12-05T10:30', DATA_DIR: '/srv/x' });
  const sau = vn(Date.now()).slice(0, 10);
  check('homNay() vẫn là ngày thật', [truoc, sau].includes(r.homNay), r.homNay);
  check('không bật đồng hồ thử', !/ĐỒNG HỒ THỬ/.test(r.stderr), r.stderr);

  // Tên "giống" thư mục tạm mà không nằm trong nó: /tmp-x không phải /tmp.
  const giaMao = `${path.resolve(os.tmpdir())}-gia/du-lieu`;
  const r2 = chayDu({ CASA_GIO_THU: '2026-12-05T10:30', DATA_DIR: giaMao });
  check('thư mục chỉ trùng tiền tố chữ với thư mục tạm cũng bị bỏ qua', r2.homNay !== '2026-12-05' || truoc === '2026-12-05', { giaMao, r: r2.homNay });
}

tongKet();
