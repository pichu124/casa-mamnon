// Bài canh KHO BÀI THEO LỨA + NẠP DANH SÁCH BÀI (phiếu thử 02/12, chủ dự án
// quyết 03/12).
//
// Chạy bằng:  node test/ke-hoach-kho-lua-0312.test.mjs
//
// Chủ dự án (nguyên văn): "với lứa tuổi nhà trẻ thì chỉ còn 2 lĩnh vực là
// Montessori và kỹ năng sống (sẽ gộp tiếng anh vào trong này. Góc Ngôn ngữ sẽ
// có Tiếng Việt và Tiếng Anh), và PE. Với lứa tuổi 3-6 thì có 3 là thêm
// Cambridge".
//
//   [A] Nhà trẻ không có phần Cambridge (tab, lập mới, đặt cả nhóm, chép tháng
//       trước, kho); mẫu giáo vẫn đủ ba phần; Cambridge ba môn; Ngôn ngữ ›
//       Tiếng Việt / Tiếng Anh; Thể chất không chia mục.
//   [B] Kế hoạch Cambridge ĐÃ LƯU của bé nhà trẻ vẫn đọc được — cô và gia đình.
//   [C] CSDL đang chạy theo bố cục cũ: đợt chuyển Ngôn ngữ chạy đúng một lần,
//       bài cũ được ẩn chứ không xoá, kế hoạch cũ vẫn trỏ đúng bài.
//   [D] Nạp danh sách bài từ Excel: xem trước, lưu, trùng, lỗi, ẩn cũ, phân quyền.
//   [D2] (review Đ273) Ô lứa "3-4" Excel tự đổi thành NGÀY (ô số sê-ri) vẫn
//        đọc đúng lứa; "ẩn bài cũ" chỉ ẩn bài có lứa giao với lứa của tệp.
//   [B2] (review Đ273) Gửi duyệt bỏ qua phần Cambridge nháp của bé nhà trẻ.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, HOM_NAY, GOC,
} from './_chung.mjs';
import Database from 'better-sqlite3';
import path from 'path';
import zlib from 'zlib';
import { createRequire } from 'module';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const THANG = HOM_NAY().slice(0, 7);
const THANG_TRUOC = (() => {
  const [n, t] = THANG.split('-').map(Number);
  return new Date(Date.UTC(n, t - 2, 1)).toISOString().slice(0, 7);
})();
const CONG = Number(process.env.TEST_PORT || 9811);

function csdl(dir, viec) {
  const c = new Database(path.join(dir, 'school.db'));
  try { return viec(c); } finally { c.close(); }
}
async function vaoQuanTri(req, login, u, m) {
  const d = await login(u, m);
  await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
  return (await login(u, 'quantri2026')).cookie;
}
const tepExcel = (hang, ten = 'Bài học') => `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${
  xlsx.ghi([{ ten, dongTieuDe: true, hang }]).toString('base64')}`;
const COT = ['Lĩnh vực', 'Môn / lĩnh vực con', 'Lứa tuổi', 'Tên bài', 'Mô tả / mục tiêu'];

// Tệp .xlsx có Ô SỐ THẬT (`<v>` không kiểu) — đúng thứ Excel / Google Sheets
// lưu khi văn phòng gõ "3-4" vào ô General: nó thành ngày, ô giữ số sê-ri.
// `xlsx.ghi` chỉ ghi ô chữ nên dựng tay: zip không nén (cách 0).
function zipTho(tep) {
  const dau = []; const muc = []; let viTri = 0;
  for (const [ten, noiDung] of tep) {
    const tenB = Buffer.from(ten); const b = Buffer.from(noiDung); const crc = zlib.crc32(b) >>> 0;
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt32LE(crc, 14);
    h.writeUInt32LE(b.length, 18); h.writeUInt32LE(b.length, 22); h.writeUInt16LE(tenB.length, 26);
    dau.push(h, tenB, b);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(b.length, 20); c.writeUInt32LE(b.length, 24); c.writeUInt16LE(tenB.length, 28);
    c.writeUInt32LE(viTri, 42);
    muc.push(c, tenB);
    viTri += 30 + tenB.length + b.length;
  }
  const cd = Buffer.concat(muc);
  const e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(tep.length, 8); e.writeUInt16LE(tep.length, 10);
  e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(viTri, 16);
  return Buffer.concat([...dau, cd, e]);
}
// Hàng: mảng ô; ô là số → ghi ô số, còn lại ô chữ.
function tepExcelCoSo(hang) {
  const cot = 'ABCDE';
  const o = (r, c, v) => (typeof v === 'number'
    ? `<c r="${cot[c]}${r}"><v>${v}</v></c>`
    : (v ? `<c r="${cot[c]}${r}" t="inlineStr"><is><t>${v}</t></is></c>` : ''));
  const sheet = '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'
    + hang.map((h, i) => `<row r="${i + 1}">${h.map((v, c) => o(i + 1, c, v)).join('')}</row>`).join('')
    + '</sheetData></worksheet>';
  const buf = zipTho([
    ['[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>'],
    ['xl/workbook.xml', '<?xml version="1.0"?><workbook xmlns:r="r"><sheets><sheet name="Bài học" sheetId="1" r:id="rId1"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0"?><Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>'],
    ['xl/worksheets/sheet1.xml', sheet],
  ]);
  return `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${buf.toString('base64')}`;
}
// Số sê-ri ngày của Excel cho ngày `ngay` tháng `thang` năm 2026.
const soNgay = (thang, ngay) => (Date.UTC(2026, thang - 1, ngay) - Date.UTC(1899, 11, 30)) / 86400000;

// ===========================================================================
// [A] [B] [D] CSDL MỚI
// ===========================================================================
{
  const DIR = thuMucTam('ke-hoach-kho-lua-0312');
  sinhDuLieu(DIR);
  batPhanHe(DIR, ['kehoachbe', 'hanhtrinh']);
  const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'kl0312_ht');
  const sv = await dungMayChu({ port: CONG, dir: DIR });
  const req = taoReq(sv.BASE);
  const login = taoLogin(req);
  try {
    const QL = await vaoQuanTri(req, login, 'kl0312_ht', mk);
    const GV4 = (await login('giaovien4', '123456')).cookie;
    const GV = (await login('giaovien', '123456')).cookie;
    const PH = (await login('phuhuynh', '123456')).cookie;
    const PH10 = (await login('ph.duy', '123456')).cookie;
    const nhom = async (classId, cookie = QL) => (await req('GET', `/api/kehoachbe?classId=${classId}&thang=${THANG}`, { cookie })).data || {};
    const kho = async () => ((await req('GET', '/api/kehoachbe/bai-hoc?tatCa=1', { cookie: QL })).data || {}).baiHoc || [];
    const bai = (ds, goc, ten) => ds.find(b => b.gocLinhVuc === goc && b.ten === ten);
    const tab = (d) => (d.chuongTrinhTab || []).map(t => t.ma).join(',');
    const be = (d, id) => (d.danhSach || []).find(x => x.studentId === id) || {};

    console.log('\n[A] Nhà trẻ không có Cambridge; mẫu giáo đủ ba phần');
    let c4 = await nhom('c4');
    check('nhóm c4 chưa khai lứa, có bé 38 tháng: còn tab Cambridge cho bé mẫu giáo', tab(c4) === 'chu-nhiem,nuoc-ngoai,the-chat', tab(c4));
    check('bé 34 tháng (s10) chỉ học Montessori & Kỹ năng sống và Thể chất',
      (be(c4, 's10').ctCuaBe || []).join(',') === 'chu-nhiem,the-chat', be(c4, 's10').ctCuaBe);
    check('bé 38 tháng (s11) học đủ ba phần', (be(c4, 's11').ctCuaBe || []).join(',') === 'chu-nhiem,nuoc-ngoai,the-chat', be(c4, 's11').ctCuaBe);
    check('khai c4 là nhóm nhà trẻ',
      (await req('PUT', '/api/admin/classes/c4/lua-tuoi', { cookie: QL, body: { lua: 'nha-tre' } })).status === 200);
    c4 = await nhom('c4');
    check('nhóm nhà trẻ: KHÔNG có tab Cambridge', tab(c4) === 'chu-nhiem,the-chat', tab(c4));
    check('mọi bé của nhóm nhà trẻ đều không có phần Cambridge',
      (c4.danhSach || []).length === 3 && c4.danhSach.every(x => !x.ctCuaBe.includes('nuoc-ngoai')), (c4.danhSach || []).map(x => x.ctCuaBe));
    const c1 = await nhom('c1');
    check('nhóm mẫu giáo c1 vẫn đủ ba tab', tab(c1) === 'chu-nhiem,nuoc-ngoai,the-chat', tab(c1));
    check('góc tieng-viet hiện tên "Ngôn ngữ", mã giữ nguyên',
      (c1.gocLinhVuc || []).find(g => g.ma === 'tieng-viet')?.ten === 'Ngôn ngữ', c1.gocLinhVuc);
    check('lĩnh vực con: Cambridge ba môn, Ngôn ngữ hai mục, không còn tieng-anh / vận động',
      (c1.linhVucCon || []).map(x => `${x.ma}:${x.gocLinhVuc}`).join(',')
        === 'cam-giao-tiep:cambridge,cam-toan:cambridge,cam-kham-pha:cambridge,ngon-ngu-viet:tieng-viet,ngon-ngu-anh:tieng-viet',
      c1.linhVucCon);

    const ds = await kho();
    const camBai = ds.filter(b => b.gocLinhVuc === 'cambridge');
    check('mọi bài Cambridge thuộc một trong ba môn, chỉ cho lứa 3–6',
      camBai.length >= 10 && camBai.every(b => ['cam-giao-tiep', 'cam-toan', 'cam-kham-pha'].includes(b.linhVucCon)
        && !b.luaApDung.includes('0-3')), camBai.map(b => `${b.ten}:${b.linhVucCon}:${b.luaApDung}`));
    const hello = bai(ds, 'tieng-viet', 'Hello song');
    check('tiếng Anh nhà trẻ ở Ngôn ngữ › Tiếng Anh, lứa nhà trẻ',
      hello && hello.linhVucCon === 'ngon-ngu-anh' && hello.luaApDung.join(',') === '0-3', hello);
    check('bài Tiếng Việt của góc Ngôn ngữ ở mục "Tiếng Việt"',
      ds.filter(b => b.gocLinhVuc === 'tieng-viet' && b.linhVucCon !== 'ngon-ngu-anh').every(b => b.linhVucCon === 'ngon-ngu-viet')
        && bai(ds, 'tieng-viet', 'Chữ nhám')?.linhVucCon === 'ngon-ngu-viet', bai(ds, 'tieng-viet', 'Chữ nhám'));
    check('Thể chất không chia mục con', ds.filter(b => b.gocLinhVuc === 'the-chat').every(b => b.linhVucCon === ''));
    const khoKhai = (await req('GET', '/api/kehoachbe/bai-hoc', { cookie: QL })).data || {};
    check('kho báo chương trình chỉ cho mẫu giáo (màn ẩn khi lọc nhà trẻ)', (khoKhai.ctChiMauGiao || []).join(',') === 'nuoc-ngoai', khoKhai.ctChiMauGiao);
    const camNhaTre = await req('POST', '/api/kehoachbe/bai-hoc', { cookie: QL, body: { gocLinhVuc: 'cambridge', linhVucCon: 'cam-toan', ten: 'Bài lạ', lua: ['0-3'] } });
    check('thêm bài Cambridge cho lứa nhà trẻ → 400', camNhaTre.status === 400 && /3–6/.test(camNhaTre.data.error), camNhaTre.data);

    const colours = bai(ds, 'cambridge', 'Colours');
    const animals = bai(ds, 'cambridge', 'Animals');
    const thapHong = bai(ds, 'giac-quan', 'Tháp hồng');

    console.log('\n[B] Kế hoạch Cambridge đã lưu của bé nhà trẻ vẫn đọc được');
    csdl(DIR, c => {
      c.prepare(`INSERT INTO kehoachbe_ke (id, studentId, classId, thang, trangThai, coLap, lapLuc, duyetLuc, nguoiDuyet, yKienDuyet, capNhatLuc)
                 VALUES ('kb_nt1', 's10', 'c4', ?, 'da-duyet', 't5', ?, ?, 'x', '', ?)`).run(THANG, new Date().toISOString(), new Date().toISOString(), new Date().toISOString());
      c.prepare(`INSERT INTO kehoachbe_ke_ct (keId, chuongTrinh, trangThai, coLap, duyetLuc, yKienDuyet, capNhatLuc)
                 VALUES ('kb_nt1', 'nuoc-ngoai', 'da-duyet', 't5', ?, '', ?)`).run(new Date().toISOString(), new Date().toISOString());
      c.prepare("INSERT INTO kehoachbe_muc_bai (id, keId, baiHocId, nhan) VALUES ('kmb_nt1', 'kb_nt1', ?, 'hoc-moi')").run(colours.id);
    });
    c4 = await nhom('c4');
    check('còn bản Cambridge cũ: tab Cambridge hiện lại để đọc', tab(c4) === 'chu-nhiem,nuoc-ngoai,the-chat', tab(c4));
    const s10 = be(c4, 's10');
    check('bản cũ của bé vẫn có bài Colours, phần Cambridge đã duyệt',
      (s10.ke?.baiHoc || []).some(b => b.baiHocId === colours.id && b.ten === 'Colours')
        && s10.ke?.chuongTrinh?.['nuoc-ngoai']?.trangThai === 'da-duyet', s10.ke);
    check('nhưng bé vẫn không học Cambridge từ nay (ctCuaBe)', !s10.ctCuaBe.includes('nuoc-ngoai'));
    const ht = (await req('GET', '/api/hanhtrinh?studentId=s10', { cookie: PH10 })).data || {};
    check('gia đình bé vẫn đọc được bài Cambridge đã duyệt', (ht.baiThangNay || []).some(b => b.ten === 'Colours'), ht.baiThangNay);
    csdl(DIR, c => c.prepare("UPDATE kehoachbe_ke_ct SET trangThai = 'nhap' WHERE keId = 'kb_nt1'").run());
    const giu = await req('PUT', '/api/kehoachbe', { cookie: QL, body: { classId: 'c4', thang: THANG, chuongTrinh: 'nuoc-ngoai',
      danhSach: [{ studentId: 's10', muc: [], baiHoc: [{ baiHocId: colours.id, nhan: 'on-tap' }] }] } });
    check('giữ bài Cambridge đã tích từ trước (đổi nhãn) → 200', giu.status === 200, giu.data);
    const them = await req('PUT', '/api/kehoachbe', { cookie: QL, body: { classId: 'c4', thang: THANG, chuongTrinh: 'nuoc-ngoai',
      danhSach: [{ studentId: 's10', muc: [], baiHoc: [{ baiHocId: colours.id, nhan: 'on-tap' }, { baiHocId: animals.id, nhan: 'hoc-moi' }] }] } });
    check('thêm bài Cambridge MỚI cho bé nhà trẻ → 400, lời báo nói rõ', them.status === 400 && /nhà trẻ/i.test(them.data.error), them.data);
    const mucMoi = await req('PUT', '/api/kehoachbe', { cookie: QL, body: { classId: 'c4', thang: THANG,
      danhSach: [{ studentId: 's10', muc: [{ gocLinhVuc: 'cambridge', noiDung: 'Hát tiếng Anh' }] }] } });
    check('app đời cũ (cả bản) thêm việc Cambridge mới cho bé nhà trẻ → 400', mucMoi.status === 400, mucMoi.data);
    const sau = be(await nhom('c4'), 's10').ke?.baiHoc || [];
    check('sau hai lần bị chặn: bản của bé vẫn đúng một bài Colours (ôn tập)',
      sau.length === 1 && sau[0].baiHocId === colours.id && sau[0].nhan === 'on-tap', sau);

    console.log('\n[B2] Gửi duyệt bỏ qua phần Cambridge nháp của bé nhà trẻ');
    const tenS10 = be(await nhom('c4'), 's10').hoTen;
    const ttCam = async () => be(await nhom('c4'), 's10').ke?.chuongTrinh?.['nuoc-ngoai']?.trangThai;
    const guiMot = await req('POST', '/api/kehoachbe/gui-duyet', { cookie: QL, body: { classId: 'c4', thang: THANG, chuongTrinh: 'nuoc-ngoai', studentId: 's10' } });
    check('gửi duyệt riêng bé nhà trẻ phần Cambridge: không gửi, kể tên bé bị bỏ qua',
      guiMot.status === 200 && guiMot.data.daGui === 0 && (guiMot.data.boQuaKhongHoc || []).includes(tenS10), guiMot.data);
    check('phần Cambridge của bé vẫn là nháp', (await ttCam()) === 'nhap', await ttCam());
    const guiNhom = await req('POST', '/api/kehoachbe/gui-duyet', { cookie: QL, body: { classId: 'c4', thang: THANG, chuongTrinh: 'nuoc-ngoai' } });
    check('"Gửi quản lý duyệt cả nhóm" tab Cambridge: bé nhà trẻ bị bỏ qua, kể tên',
      guiNhom.status === 200 && guiNhom.data.daGui === 0 && (guiNhom.data.boQuaKhongHoc || []).includes(tenS10), guiNhom.data);
    const guiCu = await req('POST', '/api/kehoachbe/gui-duyet', { cookie: QL, body: { classId: 'c4', thang: THANG, studentId: 's10' } });
    check('app đời cũ (gửi cả bản) cũng không gửi phần Cambridge của bé nhà trẻ', guiCu.status === 200 && (await ttCam()) === 'nhap', guiCu.data);
    check('dữ liệu nháp giữ nguyên: vẫn bài Colours',
      (be(await nhom('c4'), 's10').ke?.baiHoc || []).some(b => b.baiHocId === colours.id));

    console.log('\n[A2] Lập, đặt cả nhóm, chép tháng trước cho nhóm nhà trẻ');
    const nn = await req('PUT', '/api/kehoachbe', { cookie: GV4, body: { classId: 'c4', thang: THANG, chuongTrinh: 'chu-nhiem',
      danhSach: [{ studentId: 's10', muc: [], baiHoc: [{ baiHocId: hello.id, nhan: 'hoc-moi' }] }] } });
    check('cô nhà trẻ tích bài Ngôn ngữ › Tiếng Anh ở phần Montessori → 200', nn.status === 200 && nn.data.daLuu === 1, nn.data);
    check('đọc lại: bài mang mục con "ngon-ngu-anh"',
      (be(await nhom('c4'), 's10').ke?.baiHoc || []).some(b => b.baiHocId === hello.id && b.linhVucCon === 'ngon-ngu-anh'));
    const dat = await req('POST', '/api/kehoachbe/dat-ca-nhom', { cookie: QL, body: { classId: 'c4', thang: THANG, chuongTrinh: 'nuoc-ngoai',
      baiHoc: [{ baiHocId: animals.id, nhan: 'hoc-moi' }] } });
    check('đặt cả nhóm phần Cambridge cho nhóm nhà trẻ: không bé nào nhận, kể tên bé bỏ qua',
      dat.status === 200 && dat.data.daDat === 0 && (dat.data.boQuaNhaTre || []).length === 2, dat.data);
    check('đối chứng: s11 không có bản Cambridge nào được tạo', !be(await nhom('c4'), 's11').ke);
    csdl(DIR, c => {
      c.prepare(`INSERT INTO kehoachbe_ke (id, studentId, classId, thang, trangThai, coLap, yKienDuyet, capNhatLuc)
                 VALUES ('kb_cu11', 's11', 'c4', ?, 'da-duyet', 't4', '', ?)`).run(THANG_TRUOC, new Date().toISOString());
      c.prepare("INSERT INTO kehoachbe_muc_bai (id, keId, baiHocId, nhan) VALUES ('kmb_cu11a', 'kb_cu11', ?, 'hoc-moi')").run(colours.id);
      c.prepare("INSERT INTO kehoachbe_muc_bai (id, keId, baiHocId, nhan) VALUES ('kmb_cu11b', 'kb_cu11', ?, 'hoc-moi')").run(thapHong.id);
    });
    const chep = await req('POST', '/api/kehoachbe/chep-thang-truoc', { cookie: QL, body: { classId: 'c4', thang: THANG } });
    const s11Bai = (be(await nhom('c4'), 's11').ke?.baiHoc || []).map(b => b.ten);
    check('chép tháng trước: bé nhà trẻ nhận phần Montessori, KHÔNG nhận bài Cambridge',
      chep.status === 200 && s11Bai.includes('Tháp hồng') && !s11Bai.includes('Colours'), { chep: chep.data, s11Bai });
    check('bản tháng trước của bé vẫn nguyên hai bài',
      csdl(DIR, c => c.prepare("SELECT COUNT(*) AS n FROM kehoachbe_muc_bai WHERE keId = 'kb_cu11'").get().n) === 2);
    const mg = await req('PUT', '/api/kehoachbe', { cookie: QL, body: { classId: 'c1', thang: THANG, chuongTrinh: 'nuoc-ngoai',
      danhSach: [{ studentId: 's1', muc: [], baiHoc: [{ baiHocId: animals.id, nhan: 'hoc-moi' }] }] } });
    check('đối chứng: bé mẫu giáo vẫn lập phần Cambridge bình thường', mg.status === 200 && mg.data.daLuu === 1, mg.data);

    console.log('\n[D] Nạp danh sách bài từ Excel');
    const nap = (cookie, body) => req('POST', '/api/kehoachbe/bai-hoc/nap-excel', { cookie, body });
    const tepLoi = tepExcel([COT,
      ['Cambridge', 'Maths', '4–5, 5–6', 'Counting to 20', 'Đếm và nhận biết số đến 20'],
      ['Cambridge', 'Maths', '3-4', 'Shapes', ''],
      ['Ngôn ngữ', 'Tiếng Anh', 'Nhà trẻ', 'Peekaboo song', ''],
      ['Thể chất', '', '3–4 tuổi', 'Nhảy dây', ''],
      ['Cambridge', 'Maths', 'Nhà trẻ', 'Bài sai lứa', ''],
      ['Vũ trụ', '', '', 'Bài lạ góc', ''],
      ['Cambridge', '', '', 'Thiếu môn', ''],
      ['Toán', '', '7-8', 'Sai lứa', ''],
      ['', '', '', '', 'chỉ có mô tả'],
      ['cambridge', 'maths', '4-5', 'counting to 20', ''],
    ]);
    // Nút nạp chung (Đ288, chủ dự án 14/12): mọi hàng Cambridge bị chặn —
    // bài Cambridge chỉ nạp ở khối Cambridge, do hiệu trưởng. Hàng khác đọc
    // như cũ.
    const xem = await nap(QL, { tep: tepLoi });
    const viec = (ten) => ((xem.data?.dong || []).find(d => d.ten === ten) || {}).viec;
    check('xem trước → 200, KHÔNG ghi gì', xem.status === 200 && !bai(await kho(), 'cambridge', 'Counting to 20'), xem.data);
    const camChan = (xem.data.canhBao || []).filter(c => c.chan && /bài Cambridge không nạp ở đây/.test(c.loi)).map(c => c.hang);
    check('nút chung: mọi hàng Cambridge bị chặn, kể cả hàng viết thường (Đ288)', camChan.join(',') === '2,3,6,8,11', xem.data.canhBao);
    check('hàng không phải Cambridge vẫn đọc như cũ: hai hàng thêm mới',
      xem.data.soThem === 2 && xem.data.soTrung === 0 && viec('Peekaboo song') === 'them' && viec('Nhảy dây') === 'them', xem.data.dong);
    const loi = (xem.data.canhBao || []).filter(c => c.chan).map(c => c.hang);
    check('chặn đúng các hàng: Cambridge + lĩnh vực lạ + lứa lạ', loi.join(',') === '2,3,6,7,8,9,11', xem.data.canhBao);
    const chu = (xem.data.canhBao || []).map(c => c.loi).join(' | ');
    check('lời báo tiếng Việt nói rõ lý do (Cambridge do hiệu trưởng nạp, lĩnh vực lạ, lứa lạ)',
      /Cambridge do hiệu trưởng nạp/.test(chu) && /lĩnh vực "Vũ trụ"/.test(chu) && /lứa tuổi "7-8"/.test(chu), chu);
    check('lĩnh vực lạ: danh sách gợi ý không còn Cambridge', !/ghi một trong:[^|]*Cambridge/.test(chu), chu);
    check('hàng chỉ có mô tả: chỉ nhắc, không chặn',
      (xem.data.canhBao || []).filter(c => !c.chan).map(c => c.hang).join(',') === '10', xem.data.canhBao);
    const luuLoi = await nap(QL, { tep: tepLoi, luu: true, anCu: true });
    check('lưu tệp còn hàng lỗi → 400, kể số hàng', luuLoi.status === 400 && /hàng 2, 3, 6, 7, 8, 9, 11/.test(luuLoi.data.error), luuLoi.data);

    // Khối Cambridge (`goc: 'cambridge'`, ban giám hiệu): luật đọc bài Cambridge
    // như trước.
    const tepCam = tepExcel([COT,
      ['Cambridge', 'Maths', '4–5, 5–6', 'Counting to 20', 'Đếm và nhận biết số đến 20'],
      ['Cambridge', 'Maths', '3-4', 'Shapes', ''],
      ['Cambridge', 'Maths', 'Nhà trẻ', 'Bài sai lứa', ''],
      ['Cambridge', '', '', 'Thiếu môn', ''],
      ['', '', '', '', 'chỉ có mô tả'],
      ['cambridge', 'maths', '4-5', 'counting to 20', ''],
    ]);
    const xemCam = await nap(QL, { tep: tepCam, goc: 'cambridge' });
    const viecCam = (ten) => ((xemCam.data?.dong || []).find(d => d.ten === ten) || {}).viec;
    check('khối Cambridge: một hàng thêm mới, một hàng trùng bài đang có (Shapes)',
      xemCam.status === 200 && xemCam.data.soThem === 1 && xemCam.data.soTrung === 1
        && viecCam('Counting to 20') === 'them' && viecCam('Shapes') === 'trung', xemCam.data);
    check('khối Cambridge: hai hàng cần sửa (nhà trẻ, thiếu môn)',
      (xemCam.data.canhBao || []).filter(c => c.chan).map(c => c.hang).join(',') === '4,5', xemCam.data.canhBao);
    const chuCam = (xemCam.data.canhBao || []).map(c => c.loi).join(' | ');
    check('khối Cambridge: lời báo nói rõ lý do (Cambridge 3–6, thiếu môn)',
      /Cambridge chỉ dành cho lứa 3–6/.test(chuCam) && /cần ghi môn/.test(chuCam), chuCam);
    check('khối Cambridge: hàng chỉ có mô tả và hàng lặp trong tệp: chỉ nhắc, không chặn',
      (xemCam.data.canhBao || []).filter(c => !c.chan).map(c => c.hang).join(',') === '6,7', xemCam.data.canhBao);
    check('lứa đọc được cả "4–5, 5–6"', (xemCam.data.dong.find(d => d.ten === 'Counting to 20') || {}).lua?.join(',') === '4-5,5-6');
    const seAn = (xemCam.data.seAn || []).map(b => b.ten);
    check('danh sách sẽ ẩn: bài Maths khác, KHÔNG có Shapes, KHÔNG đụng môn khác',
      seAn.includes('Numbers 1–10') && !seAn.includes('Shapes') && !seAn.includes('Colours') && !seAn.includes('Hello song'), seAn);
    const luuLoiCam = await nap(QL, { tep: tepCam, goc: 'cambridge', luu: true, anCu: true });
    check('khối Cambridge: lưu tệp còn hàng lỗi → 400, kể số hàng', luuLoiCam.status === 400 && /hàng 4, 5/.test(luuLoiCam.data.error), luuLoiCam.data);
    check('sau 400: kho không đổi', !bai(await kho(), 'cambridge', 'Counting to 20') && bai(await kho(), 'cambridge', 'Numbers 1–10').active);

    const coXem = await nap(GV, { tep: tepLoi });
    check('cô nạp danh sách bài → 403', coXem.status === 403, coXem.status);
    const phXem = await nap(PH, { tep: tepLoi });
    check('phụ huynh nạp danh sách bài → 403', phXem.status === 403, phXem.status);
    const coMau = await fetch(`${sv.BASE}/api/kehoachbe/bai-hoc/mau-excel`, { headers: { Cookie: GV } });
    check('cô tải tệp mẫu → 403', coMau.status === 403, coMau.status);
    const mau = await fetch(`${sv.BASE}/api/kehoachbe/bai-hoc/mau-excel`, { headers: { Cookie: QL } });
    const bangMau = xlsx.doc(Buffer.from(await mau.arrayBuffer()));
    check('văn phòng tải tệp mẫu: đúng năm cột, có trang hướng dẫn',
      mau.status === 200 && (bangMau[0].hang[0] || []).join('|') === COT.join('|') && bangMau.some(b => b.ten === 'Hướng dẫn'),
      bangMau.map(b => b.ten));
    const hdMau = (bangMau.find(b => b.ten === 'Hướng dẫn')?.hang || []).map(h => h.join(' ')).join('\n');
    check('tệp mẫu chung (Đ288): không còn ví dụ / danh mục Cambridge, nói rõ Cambridge do hiệu trưởng nạp',
      !/Cambridge \|/.test(hdMau) && !/• Cambridge/.test(hdMau) && /Cambridge KHÔNG nạp ở tệp này/.test(hdMau), hdMau);

    // Một kế hoạch đã tích bài sắp bị ẩn — tên bài phải còn nguyên.
    const numbers = bai(await kho(), 'cambridge', 'Numbers 1–10');
    await req('PUT', '/api/kehoachbe', { cookie: QL, body: { classId: 'c1', thang: THANG, chuongTrinh: 'nuoc-ngoai',
      danhSach: [{ studentId: 's3', muc: [], baiHoc: [{ baiHocId: numbers.id, nhan: 'hoc-moi' }] }] } });
    const truocSo = csdl(DIR, c => c.prepare('SELECT COUNT(*) AS n FROM kehoachbe_baihoc').get().n);
    const tepSachCam = tepExcel([COT,
      ['Cambridge', 'Maths', '4–5, 5–6', 'Counting to 20', 'Đếm và nhận biết số đến 20'],
      ['Cambridge', 'Maths', '3-4', 'Shapes', ''],
    ]);
    const tepSachTa = tepExcel([COT, ['Ngôn ngữ', 'Tiếng Anh', 'Nhà trẻ', 'Peekaboo song', '']]);
    const xem2 = await nap(QL, { tep: tepSachCam, goc: 'cambridge' });
    const xem2Ta = await nap(QL, { tep: tepSachTa });
    const soAnDuKien = (xem2.data.seAn || []).length + (xem2Ta.data.seAn || []).length;
    const luu = await nap(QL, { tep: tepSachCam, goc: 'cambridge', luu: true, anCu: true });
    const luuTa = await nap(QL, { tep: tepSachTa, luu: true, anCu: true });
    check('lưu tệp sạch kèm "ẩn bài cũ" (khối Cambridge + nút chung) → 200, thêm 2, ẩn đúng số bài đã kể',
      luu.status === 200 && luuTa.status === 200 && luu.data.soThem + luuTa.data.soThem === 2 && luu.data.soTrung === 1
        && luu.data.soAn + luuTa.data.soAn === soAnDuKien && soAnDuKien >= 8, [luu.data, luuTa.data]);
    const khoSau = await kho();
    const ct20 = bai(khoSau, 'cambridge', 'Counting to 20');
    check('bài mới đúng môn, lứa, mô tả',
      ct20 && ct20.active && ct20.linhVucCon === 'cam-toan' && ct20.lua.join(',') === '4-5,5-6' && ct20.moTa === 'Đếm và nhận biết số đến 20', ct20);
    check('Shapes (trùng tên) giữ nguyên, vẫn đang dùng', bai(khoSau, 'cambridge', 'Shapes')?.active === true);
    check('Numbers 1–10 bị ẨN, không xoá', bai(khoSau, 'cambridge', 'Numbers 1–10')?.active === false);
    check('Colours (môn khác) không bị đụng', bai(khoSau, 'cambridge', 'Colours')?.active === true);
    check('không dòng nào bị xoá: số bài = trước + 2',
      csdl(DIR, c => c.prepare('SELECT COUNT(*) AS n FROM kehoachbe_baihoc').get().n) === truocSo + 2);
    check('kế hoạch đã tích Numbers 1–10 vẫn hiện đúng tên',
      (be(await nhom('c1', GV), 's3').ke?.baiHoc || []).some(b => b.baiHocId === numbers.id && b.ten === 'Numbers 1–10'));
    const nk = csdl(DIR, c => c.prepare("SELECT userId, detail FROM audit_log WHERE action = 'kehoachbe-nap-bai'").all());
    check('nhật ký thao tác ghi mỗi lần nạp một dòng', nk.length === 2 && nk.every(x => /"soThem":1/.test(x.detail)), nk);
    const lai = await nap(QL, { tep: tepSachCam, goc: 'cambridge', luu: true });
    check('nạp lại đúng tệp đó (không ẩn cũ) → 400 "không có bài mới"', lai.status === 400 && /không có bài mới/.test(lai.data.error), lai.data);

    const hong = await nap(QL, { tep: 'data:application/octet-stream;base64,' + Buffer.from('không phải excel').toString('base64') });
    check('tệp không phải Excel → 400 tiếng Việt', hong.status === 400 && /Không đọc được tệp/.test(hong.data.error), hong.data);
    const to = await nap(QL, { tep: 'data:application/octet-stream;base64,' + Buffer.alloc(2 * 1024 * 1024 + 10).toString('base64') });
    check('tệp quá 2 MB → 400', to.status === 400 && /quá lớn/.test(to.data.error), to.data);
    const nhieu = await nap(QL, { tep: tepExcel([COT, ...Array.from({ length: 501 }, (_, i) => ['Toán', '', '', `Bài ${i}`, ''])]) });
    check('quá 500 bài một lần → 400', nhieu.status === 400 && /500/.test(nhieu.data.error), nhieu.data);
    const khongCot = await nap(QL, { tep: tepExcel([['A', 'B'], ['x', 'y']]) });
    check('tệp không có cột Tên bài → 400 bảo tải tệp mẫu', khongCot.status === 400 && /tệp mẫu/.test(khongCot.data.error), khongCot.data);

    console.log('\n[D2] Ô lứa thành ngày (ô số) vẫn đọc đúng; ẩn bài cũ theo lứa');
    const xemSo = await nap(QL, { tep: tepExcelCoSo([COT,
      ['Toán', '', soNgay(3, 4), 'Đếm hạt Đ273 a', ''],   // "3-4" kiểu Mỹ → 4 tháng 3
      ['Toán', '', soNgay(4, 3), 'Đếm hạt Đ273 b', ''],   // "3-4" kiểu Việt → 3 tháng 4
      ['Toán', '', soNgay(5, 4), 'Đếm hạt Đ273 c', ''],   // "4-5" kiểu Việt → 4 tháng 5
      ['Toán', '', soNgay(5, 6), 'Đếm hạt Đ273 d', ''],   // "5-6" kiểu Mỹ → 6 tháng 5
      ['Toán', '', soNgay(7, 8), 'Sai ngày Đ273', ''],
    ]) });
    const luaCua = (ten) => ((xemSo.data?.dong || []).find(d => d.ten === ten) || {}).lua?.join(',');
    check('ô lứa là số sê-ri ngày: đọc ra đúng lứa 3–4 / 3–4 / 4–5 / 5–6',
      xemSo.status === 200 && luaCua('Đếm hạt Đ273 a') === '3-4' && luaCua('Đếm hạt Đ273 b') === '3-4'
        && luaCua('Đếm hạt Đ273 c') === '4-5' && luaCua('Đếm hạt Đ273 d') === '5-6', xemSo.data);
    const loiSo = (xemSo.data?.canhBao || []).filter(c => c.chan);
    check('ô số không ra lứa nào: chặn đúng hàng 6, nói Excel đổi thành ngày, không lộ số sê-ri',
      loiSo.length === 1 && loiSo[0].hang === 6 && /ngày/.test(loiSo[0].loi) && !/\d{5}/.test(loiSo[0].loi), loiSo);

    const themLua = await nap(QL, { tep: tepExcel([COT,
      ['Cambridge', 'Maths', '3–4', 'Maths ba bốn Đ273', ''],
      ['Cambridge', 'Maths', '4–5', 'Maths bốn năm Đ273', ''],
    ]), goc: 'cambridge', luu: true });
    check('đối chứng — thêm hai bài Maths lứa 3–4 và 4–5', themLua.status === 200 && themLua.data.soThem === 2, themLua.data);
    const xemAn = await nap(QL, { tep: tepExcel([COT, ['Cambridge', 'Maths', '4–5', 'Maths mới Đ273', '']]), goc: 'cambridge' });
    const seAn2 = (xemAn.data?.seAn || []).map(b => b.ten);
    check('nạp Maths 4–5: sẽ ẩn bài Maths 4–5 và bài không gắn lứa (mẫu giáo), KHÔNG ẩn bài chỉ 3–4',
      seAn2.includes('Maths bốn năm Đ273') && seAn2.includes('Shapes') && !seAn2.includes('Maths ba bốn Đ273'), seAn2);
    const xemNt = await nap(QL, { tep: tepExcel([COT, ['Ngôn ngữ', 'Tiếng Việt', '4–5', 'Kể chuyện Đ273', '']]) });
    const seAn3 = (xemNt.data?.seAn || []).map(b => b.ten);
    check('nạp Tiếng Việt cho mẫu giáo: KHÔNG ẩn bài nhà trẻ, vẫn ẩn bài mẫu giáo của môn đó',
      !seAn3.includes('Gọi tên đồ vật thật') && seAn3.includes('Chữ nhám'), seAn3);
  } finally {
    sv.dung();
    donThuMucTam(DIR);
  }
}

// ===========================================================================
// [C] CSDL ĐANG CHẠY THEO BỐ CỤC CŨ
// ===========================================================================
{
  const DIR = thuMucTam('ke-hoach-kho-lua-0312-cu');
  sinhDuLieu(DIR);
  batPhanHe(DIR, ['kehoachbe']);
  const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'kl0312_ht2');
  const luc = '2026-10-01T00:00:00.000Z';
  csdl(DIR, c => {
    c.exec(`
      CREATE TABLE IF NOT EXISTS kehoachbe_ke (id TEXT PRIMARY KEY, studentId TEXT NOT NULL, classId TEXT NOT NULL,
        thang TEXT NOT NULL, trangThai TEXT NOT NULL DEFAULT 'nhap', coLap TEXT, lapLuc TEXT, guiLuc TEXT,
        nguoiDuyet TEXT, duyetLuc TEXT, yKienDuyet TEXT NOT NULL DEFAULT '', capNhatLuc TEXT);
      CREATE TABLE IF NOT EXISTS kehoachbe_baihoc (id TEXT PRIMARY KEY, gocLinhVuc TEXT NOT NULL, ten TEXT NOT NULL,
        moTa TEXT NOT NULL DEFAULT '', thuTu INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1,
        nguoiTao TEXT, taoLuc TEXT);
      CREATE TABLE IF NOT EXISTS kehoachbe_muc_bai (id TEXT PRIMARY KEY, keId TEXT NOT NULL, baiHocId TEXT NOT NULL,
        nhan TEXT NOT NULL DEFAULT 'hoc-moi', ketQua TEXT NOT NULL DEFAULT '', nhanXet TEXT NOT NULL DEFAULT '',
        tiepTucThangSau INTEGER NOT NULL DEFAULT 0, capNhatLuc TEXT);
      CREATE TABLE IF NOT EXISTS kehoachbe_baihoc_lua (baiHocId TEXT NOT NULL, lua TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS kehoachbe_baihoc_con (baiHocId TEXT PRIMARY KEY, linhVucCon TEXT NOT NULL, capNhatLuc TEXT);
      CREATE TABLE IF NOT EXISTS kehoachbe_dot_nap (dot TEXT PRIMARY KEY, luc TEXT);`);
    const ins = c.prepare("INSERT INTO kehoachbe_baihoc (id, gocLinhVuc, ten, moTa, thuTu, active, taoLuc) VALUES (?, ?, ?, ?, ?, 1, ?)");
    const con = c.prepare('INSERT INTO kehoachbe_baihoc_con (baiHocId, linhVucCon, capNhatLuc) VALUES (?, ?, ?)');
    ins.run('khbh_o1', 'cambridge', 'Hello song', 'Hát chào', 0, luc); con.run('khbh_o1', 'tieng-anh', luc);
    c.prepare("INSERT INTO kehoachbe_baihoc_lua (baiHocId, lua) VALUES ('khbh_o1', '0-3')").run();
    ins.run('khbh_o2', 'cambridge', 'Văn phòng tự thêm', '', 1, luc); con.run('khbh_o2', 'tieng-anh', luc);
    ins.run('khbh_o3', 'tieng-viet', 'Chữ nhám', '', 0, luc);
    ins.run('khbh_o4', 'the-chat', 'Xé giấy', '', 0, luc); con.run('khbh_o4', 'van-dong-tinh', luc);
    ins.run('khbh_o5', 'cambridge', 'Colours', '', 2, luc); con.run('khbh_o5', 'cam-giao-tiep', luc);
    // Văn phòng tự gắn lứa mẫu giáo cho một bài mục 'tieng-anh': không phải
    // bài nhà trẻ, đợt chuyển để nguyên ở Cambridge (review Đ273).
    ins.run('khbh_o6', 'cambridge', 'Phonics mẫu giáo', '', 3, luc); con.run('khbh_o6', 'tieng-anh', luc);
    c.prepare("INSERT INTO kehoachbe_baihoc_lua (baiHocId, lua) VALUES ('khbh_o6', '4-5')").run();
    c.prepare("INSERT INTO kehoachbe_dot_nap (dot, luc) VALUES ('bai-nha-tre', ?)").run(luc);
    c.prepare(`INSERT INTO kehoachbe_ke (id, studentId, classId, thang, trangThai, coLap, yKienDuyet)
               VALUES ('kb_o1', 's10', 'c4', ?, 'da-duyet', 't4', '')`).run(THANG);
    c.prepare("INSERT INTO kehoachbe_muc_bai (id, keId, baiHocId, nhan) VALUES ('kmb_o1', 'kb_o1', 'khbh_o1', 'hoc-moi')").run();
  });
  const dem = (sql, ...a) => csdl(DIR, c => c.prepare(sql).get(...a).n);
  const sv = await dungMayChu({ port: CONG, dir: DIR });
  const req = taoReq(sv.BASE);
  const login = taoLogin(req);
  try {
    const QL = await vaoQuanTri(req, login, 'kl0312_ht2', mk);
    console.log('\n[C] CSDL đang chạy — đợt chuyển Ngôn ngữ');
    const ds = ((await req('GET', '/api/kehoachbe/bai-hoc?tatCa=1', { cookie: QL })).data || {}).baiHoc || [];
    const id = (x) => ds.find(b => b.id === x) || {};
    const moi = ds.filter(b => b.gocLinhVuc === 'tieng-viet' && b.linhVucCon === 'ngon-ngu-anh');
    check('bài tiếng Anh cũ (Cambridge) có bản mới ở Ngôn ngữ › Tiếng Anh, cùng tên, mô tả, lứa',
      moi.some(b => b.ten === 'Hello song' && b.moTa === 'Hát chào' && b.lua.join(',') === '0-3' && b.active), moi);
    check('bài văn phòng tự thêm (chưa gắn lứa) sang Ngôn ngữ với lứa nhà trẻ',
      moi.some(b => b.ten === 'Văn phòng tự thêm' && b.lua.join(',') === '0-3'), moi);
    check('bài cũ được ẨN, vẫn ở góc Cambridge, không xoá',
      id('khbh_o1').active === false && id('khbh_o1').gocLinhVuc === 'cambridge' && id('khbh_o2').active === false, [id('khbh_o1'), id('khbh_o2')]);
    check('dòng mục con cũ "tieng-anh" vẫn nằm trong bảng',
      dem("SELECT COUNT(*) AS n FROM kehoachbe_baihoc_con WHERE linhVucCon = 'tieng-anh'") === 3);
    check('bài "tieng-anh" văn phòng gắn lứa mẫu giáo: giữ ở Cambridge, vẫn đang dùng, không có bản ở Ngôn ngữ',
      id('khbh_o6').active === true && id('khbh_o6').gocLinhVuc === 'cambridge' && !moi.some(b => b.ten === 'Phonics mẫu giáo'), id('khbh_o6'));
    check('bài Tiếng Việt chưa xếp mục → Ngôn ngữ › Tiếng Việt', id('khbh_o3').linhVucCon === 'ngon-ngu-viet', id('khbh_o3'));
    check('Thể chất: màn thôi đọc mục con, bảng vẫn giữ "van-dong-tinh"',
      id('khbh_o4').linhVucCon === '' && dem("SELECT COUNT(*) AS n FROM kehoachbe_baihoc_con WHERE baiHocId = 'khbh_o4' AND linhVucCon = 'van-dong-tinh'") === 1);
    check('Colours (Cambridge, môn khác) không bị đụng', id('khbh_o5').active === true && id('khbh_o5').linhVucCon === 'cam-giao-tiep');
    const k = ((((await req('GET', `/api/kehoachbe?classId=c4&thang=${THANG}`, { cookie: QL })).data || {}).danhSach || [])
      .find(x => x.studentId === 's10') || {}).ke;
    check('kế hoạch cũ vẫn trỏ bài cũ, đúng tên, đúng góc Cambridge',
      (k?.baiHoc || []).some(b => b.baiHocId === 'khbh_o1' && b.ten === 'Hello song' && b.gocLinhVuc === 'cambridge'), k);
    const sua = await req('PUT', '/api/kehoachbe/bai-hoc/khbh_o4', { cookie: QL, body: { ten: 'Xé giấy vụn', linhVucCon: '' } });
    check('sửa bài Thể chất (màn gửi mục con rỗng): dòng "van-dong-tinh" vẫn giữ',
      sua.status === 200 && dem("SELECT COUNT(*) AS n FROM kehoachbe_baihoc_con WHERE baiHocId = 'khbh_o4'") === 1, sua.data);
    const soBai = dem('SELECT COUNT(*) AS n FROM kehoachbe_baihoc');
    await sv.khoiDongLai();
    const QL2 = (await login('kl0312_ht2', 'quantri2026')).cookie;
    await req('GET', '/api/kehoachbe/bai-hoc', { cookie: QL2 });
    check('khởi động lại: đợt chuyển không chạy lần hai (không nhân đôi)', dem('SELECT COUNT(*) AS n FROM kehoachbe_baihoc') === soBai, soBai);
    check('dấu đợt chuyển ghi đúng một dòng', dem("SELECT COUNT(*) AS n FROM kehoachbe_dot_nap WHERE dot = 'ngon-ngu-0312'") === 1);
  } finally {
    sv.dung();
    donThuMucTam(DIR);
  }
}

tongKet();
