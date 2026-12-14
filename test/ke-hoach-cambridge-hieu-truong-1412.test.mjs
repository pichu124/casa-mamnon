// Bài canh Đ288 (chủ dự án 14/12): phần Cambridge của kho bài chỉ HIỆU
// TRƯỞNG tải lên; nút nạp chung chặn hàng Cambridge.
//
// Chạy bằng:  node test/ke-hoach-cambridge-hieu-truong-1412.test.mjs   (nằm trong npm test)
//
//   [1] Nạp lộ trình Cambridge (`lo-trinh/nap-excel`): ban giám hiệu (quản trị
//       chưa gán chức vụ, chức vụ hiệu trưởng) nạp được; quản lý cơ sở → 403,
//       không ghi gì (văn phòng cơ sở vốn không mở được phân hệ này — vẫn 403).
//       Cờ `duocNap` / `duocNapCambridge` đúng vai. Quản lý cơ sở vẫn sửa tuần
//       lộ trình như trước (chỉ việc NẠP bị khoá).
//   [2] Khối Cambridge của kho (`bai-hoc/nap-excel {goc: 'cambridge'}`, máy
//       chưa có lộ trình): chỉ ban giám hiệu.
//   [3] Nút nạp chung: hàng Cambridge bị chặn với lời báo, kể cả với hiệu
//       trưởng; lưu → 400, kho không đổi; hàng môn khác vẫn nạp được.
//
// Phần giao diện có ở test/ke-hoach-cambridge-hieu-truong-giao-dien.test.mjs.
import path from 'path';
import { createRequire } from 'module';
import Database from 'better-sqlite3';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, datChucVu, daDoiMatKhau, GOC,
} from './_chung.mjs';

const require = createRequire(import.meta.url);
const xlsx = require(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();

const DIR = thuMucTam('ke-hoach-cam-ht-1412');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe']);
const mk = {
  bgh: taoQuanTri(DIR, 'Ban Giám Hiệu', 'camht_bgh'),
  ht: taoQuanTri(DIR, 'Hiệu Trưởng', 'camht_ht'),
  ql: taoQuanTri(DIR, 'Quản Lý Cơ Sở', 'camht_ql'),
  vp: taoQuanTri(DIR, 'Văn Phòng', 'camht_vp'),
};
daDoiMatKhau(DIR, 'camht_bgh', 'camht_ht', 'camht_ql', 'camht_vp');
datChucVu(DIR, 'camht_ht', 'hieu-truong');
datChucVu(DIR, 'camht_ql', 'quanly-coso');
datChucVu(DIR, 'camht_vp', 'vanphong-coso');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8346), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const csdl = (fn) => { const c = new Database(path.join(DIR, 'school.db')); try { return fn(c); } finally { c.close(); } };
const dem = (bang) => csdl(c => c.prepare(`SELECT COUNT(*) AS n FROM ${bang}`).get().n);
const du = (buf) => 'data:application/octet-stream;base64,' + buf.toString('base64');

// Tệp lộ trình Maths tổng hợp (cùng dạng tệp thật, nội dung giả).
function tepMaths() {
  const hang = [['Block', 'Tuần', 'Tuần chung (1–30)', 'Nhóm chính', 'Mảng', 'Mã', 'Learning statement', 'Loại']];
  for (let w = 1; w <= 30; w++) {
    const b = Math.ceil(w / 5); const t = ((w - 1) % 5) + 1;
    for (const i of [w % 6, (w + 1) % 6]) hang.push([`Block ${b}`, `Tuần ${t}`, String(w), 'Number', 'Counting', `2Mn.0${i + 1}`, `Count objects in group ${i + 1} (synthetic)`, ['Focus', 'Ongoing', 'Partial'][(w + i) % 3]]);
  }
  return xlsx.ghi([
    { ten: 'Đọc trước', hang: [['CAMBRIDGE EARLY YEARS 2 – Mathematics: Kế hoạch học theo tuần'], ['Nguồn: tổng hợp']] },
    { ten: 'Kế hoạch theo tuần', dongTieuDe: true, hang },
  ]);
}
const LO_TRINH = [{ ten: 'EY2_Maths_Ke_hoach_theo_tuan.xlsx', du: du(tepMaths()) }];
const COT = ['Lĩnh vực', 'Môn / lĩnh vực con', 'Lứa tuổi', 'Tên bài', 'Mô tả / mục tiêu'];
const tepBai = (hang) => du(xlsx.ghi([{ ten: 'Bài học', dongTieuDe: true, hang: [COT, ...hang] }]));

try {
  const vao = async (u) => (await login(u, mk[u.replace('camht_', '')])).cookie;
  const C = { bgh: await vao('camht_bgh'), ht: await vao('camht_ht'), ql: await vao('camht_ql'), vp: await vao('camht_vp') };
  const GV = (await login('giaovien', '123456')).cookie;
  await req('GET', '/api/kehoachbe/bai-hoc?tatCa=1', { cookie: C.bgh });   // kho nạp lười

  // =========================================================================
  console.log('\n[1] Nạp lộ trình Cambridge: chỉ ban giám hiệu');
  {
    const bon = () => `${dem('kehoachbe_lotrinh_muctieu')},${dem('kehoachbe_lotrinh_tuan')}`;
    const truoc = bon();
    {
      const xem = await req('POST', '/api/kehoachbe/lo-trinh/nap-excel', { cookie: C.ql, body: { tep: LO_TRINH } });
      const luu = await req('POST', '/api/kehoachbe/lo-trinh/nap-excel', { cookie: C.ql, body: { tep: LO_TRINH, luu: true } });
      check('quản lý cơ sở: xem trước và lưu lộ trình → 403 "chỉ hiệu trưởng"',
        xem.status === 403 && luu.status === 403 && /chỉ hiệu trưởng/.test(luu.data?.error || ''), [xem.status, luu.status, luu.data]);
      const vp = await req('POST', '/api/kehoachbe/lo-trinh/nap-excel', { cookie: C.vp, body: { tep: LO_TRINH, luu: true } });
      check('văn phòng cơ sở → 403 (như cũ, không mở được phân hệ)', vp.status === 403, vp.status);
    }
    check('sau các lần bị chặn: chưa ghi gì vào lộ trình', bon() === truoc, bon());
    const gv = await req('POST', '/api/kehoachbe/lo-trinh/nap-excel', { cookie: GV, body: { tep: LO_TRINH } });
    check('cô → 403 (như cũ)', gv.status === 403, gv.status);
    const xemHt = await req('POST', '/api/kehoachbe/lo-trinh/nap-excel', { cookie: C.ht, body: { tep: LO_TRINH } });
    check('chức vụ hiệu trưởng: xem trước → 200', xemHt.status === 200, xemHt.data);
    const luuBgh = await req('POST', '/api/kehoachbe/lo-trinh/nap-excel', { cookie: C.bgh, body: { tep: LO_TRINH, luu: true } });
    check('quản trị chưa gán chức vụ (ban giám hiệu): lưu → 200, có tuần mới', luuBgh.status === 200 && luuBgh.data?.soTuanMoi === 30, luuBgh.data);

    const co = async (ck) => (await req('GET', '/api/kehoachbe/lo-trinh?tatCa=1', { cookie: ck })).data?.duocNap;
    const coKho = async (ck) => (await req('GET', '/api/kehoachbe/bai-hoc?tatCa=1', { cookie: ck })).data?.duocNapCambridge;
    check('cờ duocNap: ban giám hiệu, hiệu trưởng = true; quản lý, văn phòng = false',
      await co(C.bgh) === true && await co(C.ht) === true && await co(C.ql) === false);
    check('cờ duocNapCambridge của kho: đúng như trên',
      await coKho(C.bgh) === true && await coKho(C.ht) === true && await coKho(C.ql) === false);

    const tuan = csdl(c => c.prepare('SELECT id FROM kehoachbe_lotrinh_tuan LIMIT 1').get());
    const sua = await req('PUT', `/api/kehoachbe/lo-trinh/tuan/${tuan.id}`, { cookie: C.ql, body: { ten: 'Tuần đổi tên Đ288' } });
    check('quản lý cơ sở vẫn đổi tên tuần lộ trình được (chỉ việc nạp bị khoá)', sua.status === 200, sua.data);
  }

  // =========================================================================
  console.log('\n[2] Khối Cambridge của kho (nạp theo góc): chỉ ban giám hiệu');
  {
    const tep = tepBai([['Cambridge', 'Maths', '4–5 tuổi', 'Counting Đ288', '']]);
    const truoc = dem('kehoachbe_baihoc');
    const r = await req('POST', '/api/kehoachbe/bai-hoc/nap-excel', { cookie: C.ql, body: { tep, goc: 'cambridge', luu: true } });
    check('quản lý cơ sở: nạp vào khối Cambridge → 403', r.status === 403 && /chỉ hiệu trưởng/.test(r.data?.error || ''), r.data);
    check('kho không đổi', dem('kehoachbe_baihoc') === truoc);
    const ht = await req('POST', '/api/kehoachbe/bai-hoc/nap-excel', { cookie: C.ht, body: { tep, goc: 'cambridge' } });
    check('hiệu trưởng: xem trước khối Cambridge → 200, một bài thêm mới', ht.status === 200 && ht.data?.soThem === 1, ht.data);
    const vpToan = await req('POST', '/api/kehoachbe/bai-hoc/nap-excel', { cookie: C.ql,
      body: { tep: tepBai([['', '', '4–5 tuổi', 'Đếm hạt Đ288', '']]), goc: 'toan' } });
    check('đối chứng: quản lý cơ sở vẫn nạp khối Toán được', vpToan.status === 200 && vpToan.data?.soThem === 1, vpToan.data);
  }

  // =========================================================================
  console.log('\n[3] Nút nạp chung: hàng Cambridge bị chặn');
  {
    const tep = tepBai([
      ['Toán', '', '4–5 tuổi', 'Đếm que Đ288', ''],
      ['Cambridge', 'Maths', '4–5 tuổi', 'Counting nhầm Đ288', ''],
      ['Tiếng Anh (Cambridge)', 'Communication and Language', '5–6 tuổi', 'Phonics nhầm Đ288', ''],
    ]);
    for (const [vai, ck] of [['quản lý cơ sở', C.ql], ['hiệu trưởng', C.ht], ['ban giám hiệu', C.bgh]]) {
      const xem = await req('POST', '/api/kehoachbe/bai-hoc/nap-excel', { cookie: ck, body: { tep } });
      const chan = (xem.data?.canhBao || []).filter(c => c.chan);
      check(`${vai}: xem trước báo 2 hàng Cambridge "không nạp ở đây", hàng Toán vẫn thêm`,
        xem.status === 200 && chan.map(c => c.hang).join(',') === '3,4'
          && chan.every(c => /bài Cambridge không nạp ở đây — Cambridge do hiệu trưởng nạp ở phần Cambridge/.test(c.loi))
          && xem.data.soThem === 1 && xem.data.soLoi === 2, xem.data);
    }
    const truoc = dem('kehoachbe_baihoc');
    const luu = await req('POST', '/api/kehoachbe/bai-hoc/nap-excel', { cookie: C.ql, body: { tep, luu: true } });
    check('lưu tệp còn hàng Cambridge → 400, kể số hàng', luu.status === 400 && /hàng 3, 4/.test(luu.data?.error || ''), luu.data);
    check('kho không đổi (không bài Cambridge "lạc" nào)', dem('kehoachbe_baihoc') === truoc
      && !csdl(c => c.prepare("SELECT 1 FROM kehoachbe_baihoc WHERE ten LIKE '%nhầm Đ288'").get()));
    const sach = await req('POST', '/api/kehoachbe/bai-hoc/nap-excel', { cookie: C.ql,
      body: { tep: tepBai([['Toán', '', '4–5 tuổi', 'Đếm que Đ288', '']]), luu: true } });
    check('xoá hàng Cambridge rồi nạp lại → 200', sach.status === 200 && sach.data?.soThem === 1, sach.data);
  }
} finally {
  await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
