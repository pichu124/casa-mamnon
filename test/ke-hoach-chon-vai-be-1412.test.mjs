// Bài canh PHẢN HỒI 14/12 (Đ287) ở máy chủ.
//
// Chạy bằng:  node test/ke-hoach-chon-vai-be-1412.test.mjs
//
//   [1] Đặt một kế hoạch cho VÀI BÉ (`dat-ca-nhom {studentIds}`): chỉ các bé đã
//       chọn có kế hoạch; bé khác nhóm, danh sách rỗng / sai kiểu → 400 và
//       không ghi gì; không gửi `studentIds` thì vẫn cả nhóm như cũ.
//   [2] Chép tháng trước cho vài bé (`chep-thang-truoc {studentIds}`).
//   [3] Gửi duyệt vài bé (`gui-duyet {studentIds}`): bé không chọn vẫn nháp.
//   [4] Xuất Excel vài bé (`xuat-excel?studentIds=`); bé nhóm khác → 400.
//   [5] Tiếng Anh của Montessori chỉ cho nhà trẻ: `luaApDung` luôn là 0–3 (kể
//       cả bài cũ lỡ gắn 3–4), màn nhận `chiLua`, thêm / sửa bài gắn lứa mẫu
//       giáo → 400 tiếng Việt.
//   [6] Nạp Excel: "Tiếng Việt" / "Tiếng Anh" ghi ở cột Lĩnh vực hiểu đúng
//       môn; Tiếng Anh gắn lứa mẫu giáo bị chặn; nạp theo MÔN (`con`) và tệp
//       mẫu của môn; mã môn lạ / Cambridge → 400.
import path from 'path';
import Database from 'better-sqlite3';
import { createRequire } from 'module';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, GOC, HOM_NAY,
} from './_chung.mjs';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('ke-hoach-chon-vai-be-1412');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'cvb_ht');
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8343), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const csdl = (fn) => { const c = new Database(path.join(DIR, 'school.db')); try { return fn(c); } finally { c.close(); } };
const dem = (sql, ...p) => csdl(c => c.prepare(sql).get(...p).n);

const THANG = HOM_NAY().slice(0, 7);
const thangLui = (n) => {
  const [y, m] = THANG.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 - n, 1)).toISOString().slice(0, 7);
};
const COT = ['Lĩnh vực', 'Môn / lĩnh vực con', 'Lứa tuổi', 'Tên bài', 'Mô tả / mục tiêu'];
const du = (buf) => `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${buf.toString('base64')}`;
const tepExcel = (hang) => du(xlsx.ghi([{ ten: 'Bài học', dongTieuDe: true, hang }]));

try {
  const d0 = await login('cvb_ht', mk);
  await req('POST', '/api/auth/set-new-password', { cookie: d0.cookie, body: { newPassword: 'quantri2026' } });
  const QL = (await login('cvb_ht', 'quantri2026')).cookie;
  const GV = (await login('giaovien', '123456')).cookie;   // cô nhóm c1
  const nhom = async (classId, thang = THANG, cookie = QL) =>
    (await req('GET', `/api/kehoachbe?classId=${classId}&thang=${thang}`, { cookie })).data;
  const keCua = (sid, thang = THANG) => csdl(c => c.prepare('SELECT * FROM kehoachbe_ke WHERE studentId = ? AND thang = ?').get(sid, thang));

  const ds1 = (await nhom('c1')).danhSach || [];
  const ds2 = (await nhom('c2')).danhSach || [];
  check('dữ liệu mẫu: nhóm c1 có ít nhất 3 bé, nhóm c2 có bé', ds1.length >= 3 && ds2.length >= 1, [ds1.length, ds2.length]);
  const [a, b, c] = ds1.map(x => x.studentId);
  const beKhac = ds2[0].studentId;

  // =========================================================================
  console.log('\n[1] Đặt một kế hoạch cho vài bé');
  {
    const truoc = dem('SELECT COUNT(*) AS n FROM kehoachbe_ke');
    const datVai = (body, cookie = GV) => req('POST', '/api/kehoachbe/dat-ca-nhom', { cookie, body: {
      classId: 'c1', thang: THANG, muc: [{ gocLinhVuc: 'toan', noiDung: 'VÀI BÉ: đếm hạt' }], ...body } });
    const lac = await datVai({ studentIds: [a, beKhac] });
    check('có bé nhóm khác trong danh sách → 400 tiếng Việt', lac.status === 400 && /không thuộc nhóm lớp/.test(lac.data?.error || ''), lac.data);
    const rong = await datVai({ studentIds: [] });
    check('danh sách rỗng → 400', rong.status === 400, rong.data);
    const saiKieu = await datVai({ studentIds: a });
    check('studentIds không phải mảng → 400', saiKieu.status === 400, saiKieu.data);
    check('ba lần 400: không ghi dòng nào', dem('SELECT COUNT(*) AS n FROM kehoachbe_ke') === truoc);

    const r = await datVai({ studentIds: [a, b] });
    check('chọn 2 bé → 200, đặt cho đúng 2 bé', r.status === 200 && r.data?.daDat === 2, r.data);
    check('bé thứ ba (không chọn) chưa có kế hoạch', !keCua(c) && !!keCua(a) && !!keCua(b));
    const nk = csdl(x => x.prepare("SELECT detail FROM audit_log WHERE action = 'kehoachbe-dat-ca-nhom' ORDER BY rowid DESC LIMIT 1").get());
    check('nhật ký ghi số bé đã chọn', /"soBeChon":2/.test(nk?.detail || ''), nk);

    const ca = await datVai({});
    check('không gửi studentIds → cả nhóm như cũ (bé thứ ba nay có)', ca.status === 200 && !!keCua(c), ca.data);
    const muc = csdl(x => x.prepare("SELECT COUNT(*) AS n FROM kehoachbe_muc m JOIN kehoachbe_ke k ON k.id = m.keId WHERE k.studentId = ? AND k.thang = ? AND m.gocLinhVuc = 'toan'").get(a, THANG).n);
    check('bé đã có mục Toán không bị nhân đôi', muc === 1, muc);
  }

  // =========================================================================
  console.log('\n[2] Chép tháng trước cho vài bé');
  {
    const dich = thangLui(-1);
    const r = await req('POST', '/api/kehoachbe/chep-thang-truoc', { cookie: GV, body: { classId: 'c1', thang: dich, studentIds: [b] } });
    check('chép cho 1 bé đã chọn → daChep 1', r.status === 200 && r.data?.daChep === 1, r.data);
    check('chỉ bé đã chọn có kế hoạch tháng đích', !!keCua(b, dich) && !keCua(a, dich) && !keCua(c, dich));
    const lac = await req('POST', '/api/kehoachbe/chep-thang-truoc', { cookie: GV, body: { classId: 'c1', thang: dich, studentIds: [beKhac] } });
    check('bé nhóm khác → 400', lac.status === 400, lac.data);
  }

  // =========================================================================
  console.log('\n[3] Gửi duyệt vài bé');
  {
    const r = await req('POST', '/api/kehoachbe/gui-duyet', { cookie: GV, body: { classId: 'c1', thang: THANG, studentIds: [a, c] } });
    check('gửi 2 bé đã chọn → daGui 2', r.status === 200 && r.data?.daGui === 2, r.data);
    check('bé đã chọn chờ duyệt, bé không chọn vẫn nháp',
      keCua(a).trangThai === 'cho-duyet' && keCua(c).trangThai === 'cho-duyet' && keCua(b).trangThai === 'nhap',
      [keCua(a).trangThai, keCua(b).trangThai, keCua(c).trangThai]);
    const lac = await req('POST', '/api/kehoachbe/gui-duyet', { cookie: GV, body: { classId: 'c1', thang: THANG, studentIds: [b, beKhac] } });
    check('có bé nhóm khác → 400, bé trong nhóm cũng không bị gửi', lac.status === 400 && keCua(b).trangThai === 'nhap', lac.data);
  }

  // =========================================================================
  console.log('\n[4] Xuất Excel vài bé');
  {
    const tai = (q) => fetch(`${sv.BASE}/api/kehoachbe/xuat-excel?classId=c1&thang=${THANG}${q}`, { headers: { Cookie: GV } });
    const r = await tai(`&studentIds=${encodeURIComponent([a, b].join(','))}`);
    const bang = r.status === 200 ? xlsx.doc(Buffer.from(await r.arrayBuffer())) : [];
    const chu = JSON.stringify(bang);
    const ten = (id) => ds1.find(x => x.studentId === id).hoTen;
    check('xuất 2 bé → 200, có tên 2 bé, không có bé thứ ba',
      r.status === 200 && chu.includes(ten(a)) && chu.includes(ten(b)) && !chu.includes(ten(c)), r.status);
    check('có bé nhóm khác → 400', (await tai(`&studentIds=${encodeURIComponent([a, beKhac].join(','))}`)).status === 400);
    const ca = await tai('');
    const chuCa = JSON.stringify(xlsx.doc(Buffer.from(await ca.arrayBuffer())));
    check('không gửi studentIds → cả nhóm như cũ', ca.status === 200 && chuCa.includes(ten(c)));
  }

  // =========================================================================
  console.log('\n[5] Tiếng Anh của Montessori chỉ cho nhà trẻ');
  const kho = async () => (await req('GET', '/api/kehoachbe/bai-hoc?tatCa=1', { cookie: QL })).data;
  {
    const d = await kho();
    const anh = (d.linhVucCon || []).find(x => x.ma === 'ngon-ngu-anh');
    const viet = (d.linhVucCon || []).find(x => x.ma === 'ngon-ngu-viet');
    check('màn nhận chiLua ["0-3"] cho Tiếng Anh, Tiếng Việt không có', JSON.stringify(anh?.chiLua) === '["0-3"]' && !viet?.chiLua, [anh, viet]);
    const sai = await req('POST', '/api/kehoachbe/bai-hoc', { cookie: QL, body: { gocLinhVuc: 'tieng-viet', linhVucCon: 'ngon-ngu-anh', ten: 'Colours TA (thử)', lua: ['3-4'] } });
    check('thêm bài Tiếng Anh gắn 3–4 → 400 tiếng Việt', sai.status === 400 && /chỉ dành cho nhóm nhà trẻ/.test(sai.data?.error || ''), sai.data);
    const dung = await req('POST', '/api/kehoachbe/bai-hoc', { cookie: QL, body: { gocLinhVuc: 'tieng-viet', linhVucCon: 'ngon-ngu-anh', ten: 'Colours TA (thử)', lua: [] } });
    check('thêm bài Tiếng Anh không gắn lứa → 200, dùng cho nhà trẻ', dung.status === 200 && dung.data?.baiHoc?.luaApDung?.join(',') === '0-3', dung.data);
    const sua = await req('PUT', `/api/kehoachbe/bai-hoc/${dung.data?.baiHoc?.id}`, { cookie: QL, body: { lua: ['4-5'] } });
    check('sửa bài Tiếng Anh sang 4–5 → 400', sua.status === 400, sua.data);
    const tv = await req('POST', '/api/kehoachbe/bai-hoc', { cookie: QL, body: { gocLinhVuc: 'tieng-viet', linhVucCon: 'ngon-ngu-viet', ten: 'Kể chuyện (thử)', lua: ['4-5'] } });
    check('đối chứng: bài Tiếng Việt gắn 4–5 vẫn 200, đúng lứa', tv.status === 200 && tv.data?.baiHoc?.luaApDung?.join(',') === '4-5', tv.data);

    // Bài cũ lỡ gắn lứa mẫu giáo (dữ liệu có trước Đ287): vẫn chỉ cho nhà trẻ.
    csdl(x => {
      x.prepare("INSERT INTO kehoachbe_baihoc (id, gocLinhVuc, ten, moTa, thuTu, active, nguoiTao, taoLuc) VALUES ('khbh_cu_anh', 'tieng-viet', 'Bài TA cũ 3–4 (thử)', '', 999, 1, NULL, '2026-01-01')").run();
      x.prepare("INSERT INTO kehoachbe_baihoc_con (baiHocId, linhVucCon, capNhatLuc) VALUES ('khbh_cu_anh', 'ngon-ngu-anh', '2026-01-01')").run();
      x.prepare("INSERT INTO kehoachbe_baihoc_lua (baiHocId, lua) VALUES ('khbh_cu_anh', '3-4')").run();
    });
    const cu = ((await kho()).baiHoc || []).find(x => x.id === 'khbh_cu_anh');
    check('bài Tiếng Anh cũ gắn 3–4: luaApDung = 0–3, lứa đã gắn giữ nguyên trong dữ liệu',
      cu?.luaApDung?.join(',') === '0-3' && cu?.lua?.join(',') === '3-4', cu);
  }

  // =========================================================================
  console.log('\n[6] Nạp Excel Tiếng Việt / Tiếng Anh');
  {
    const nap = (body) => req('POST', '/api/kehoachbe/bai-hoc/nap-excel', { cookie: QL, body });
    const xem = await nap({ tep: tepExcel([COT,
      ['Tiếng Anh', '', '', 'Hello song (thử)', ''],
      ['Tiếng Việt', '', '', 'Đồng dao con cò (thử)', ''],
      ['Tiếng Anh', '', '4–5 tuổi', 'Sai lứa TA (thử)', ''],
      ['Ngôn ngữ', 'Tiếng Anh', 'Nhà trẻ', 'Peekaboo (thử)', ''],
      ['Ngôn ngữ', '', '', 'Thiếu môn (thử)', ''],
    ]) });
    const dong = (ten) => (xem.data?.dong || []).find(x => x.ten === ten) || {};
    check('"Tiếng Anh" ở cột Lĩnh vực → Ngôn ngữ › Tiếng Anh', dong('Hello song (thử)').linhVucCon === 'ngon-ngu-anh' && dong('Hello song (thử)').gocLinhVuc === 'tieng-viet', dong('Hello song (thử)'));
    check('"Tiếng Việt" ở cột Lĩnh vực → Ngôn ngữ › Tiếng Việt', dong('Đồng dao con cò (thử)').linhVucCon === 'ngon-ngu-viet', dong('Đồng dao con cò (thử)'));
    check('Ngôn ngữ + Môn Tiếng Anh như cũ', dong('Peekaboo (thử)').linhVucCon === 'ngon-ngu-anh');
    const chan = (xem.data?.canhBao || []).filter(x => x.chan);
    check('Tiếng Anh gắn 4–5 bị chặn, lời báo nói rõ nhà trẻ; Ngôn ngữ thiếu môn vẫn bị chặn',
      chan.map(x => x.hang).join(',') === '4,6' && /Tiếng Anh chỉ dành cho nhóm nhà trẻ/.test(chan[0]?.loi || '') && /cần ghi môn/.test(chan[1]?.loi || ''), xem.data?.canhBao);

    // Tệp mẫu của MÔN Tiếng Anh: hai cột đầu điền sẵn; nạp lại kèm một bài.
    const r = await fetch(`${sv.BASE}/api/kehoachbe/bai-hoc/mau-excel?goc=tieng-viet&con=ngon-ngu-anh`, { headers: { Cookie: QL } });
    const bang = r.status === 200 ? xlsx.doc(Buffer.from(await r.arrayBuffer())) : [];
    const hang = bang[0]?.hang || [];
    check('tệp mẫu môn Tiếng Anh → 200, tên tệp mang mã môn, hai cột đầu điền sẵn',
      r.status === 200 && /Danh-sach-bai-hoc-ngon-ngu-anh\.xlsx/.test(r.headers.get('content-disposition') || '')
        && hang.length > 10 && hang.slice(1).every(h => h[0] === 'Ngôn ngữ' && h[1] === 'Tiếng Anh'), [r.status, hang.slice(1, 2)]);
    const hd = (bang.find(x => x.ten === 'Hướng dẫn')?.hang || []).flat().join(' ');
    check('hướng dẫn nói rõ khối Tiếng Anh và chỉ nhà trẻ', /DÀNH CHO KHỐI TIẾNG ANH/.test(hd) && /chỉ dành cho nhóm nhà trẻ/.test(hd), hd.slice(0, 300));
    const hangMau = hang.slice(1).map(h => [...h]);
    hangMau[0] = ['Ngôn ngữ', 'Tiếng Anh', '', 'Bye-bye song (thử)', ''];
    hangMau[1] = ['', '', '', 'Bài để trống hai cột (thử)', ''];
    hangMau[2] = ['Ngôn ngữ', 'Tiếng Việt', '', 'Nhầm môn (thử)', ''];
    const xemMon = await nap({ tep: tepExcel([COT, ...hangMau]), goc: 'tieng-viet', con: 'ngon-ngu-anh' });
    check('nạp vào môn Tiếng Anh: 2 bài đọc được, đều vào Tiếng Anh',
      xemMon.status === 200 && (xemMon.data?.dong || []).length === 2 && xemMon.data.dong.every(x => x.linhVucCon === 'ngon-ngu-anh'), xemMon.data);
    const chanMon = (xemMon.data?.canhBao || []);
    check('hàng ghi môn Tiếng Việt bị chặn (nạp nhầm khối); hàng mẫu trống không bị nhắc',
      chanMon.length === 1 && chanMon[0].chan && chanMon[0].hang === 4 && /đang nạp vào khối Tiếng Anh/.test(chanMon[0].loi), chanMon);
    check('môn Cambridge → 400', (await nap({ tep: tepExcel([COT]), goc: 'cambridge', con: 'cam-toan' })).status === 400);
    check('môn không thuộc lĩnh vực → 400', (await nap({ tep: tepExcel([COT]), goc: 'toan', con: 'ngon-ngu-anh' })).status === 400);
    const luu = await nap({ tep: tepExcel([COT, ['', '', '', 'Bài để trống hai cột (thử)', '']]), goc: 'tieng-viet', con: 'ngon-ngu-anh', luu: true });
    const moi = ((await kho()).baiHoc || []).find(x => x.ten === 'Bài để trống hai cột (thử)');
    check('lưu: bài vào Ngôn ngữ › Tiếng Anh, dùng cho nhà trẻ',
      luu.status === 200 && moi?.gocLinhVuc === 'tieng-viet' && moi?.linhVucCon === 'ngon-ngu-anh' && moi?.luaApDung?.join(',') === '0-3', [luu.data, moi]);
  }
} catch (err) {
  check(`lỗi không mong đợi: ${err.stack || err.message}`, false);
} finally {
  await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
