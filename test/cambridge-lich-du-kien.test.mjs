// Bài canh LỊCH DỰ KIẾN CAMBRIDGE (góp ý 09/12 mục 14 — Đ281, U6).
//
// Chạy bằng:  node test/cambridge-lich-du-kien.test.mjs
//
// Letter for Parent / Weekly Plan đi theo LỊCH BLOCK CỦA NHÓM: Block n · Tuần m
// của nhóm rơi vào tuần nào thì mẫu của tuần ấy được chép thành bài cho tuần
// đó. Không đặt giờ thì tự gửi 17:30 thứ Sáu cho tuần sau. Bài canh:
//   • thứ Sáu 17:29 chưa gửi; 17:31 gửi tuần sau; chạy lại KHÔNG gửi trùng;
//   • giờ hẹn riêng và "bỏ qua tuần này" có hiệu lực; nhóm nhà trẻ không nhận;
//   • mỗi bé MỘT tin báo cho cả Letter lẫn Weekly Plan; gia đình chỉ thấy bài
//     đúng lứa của con; thiếu mẫu thì màn ghi "Thiếu mẫu EYx Block n Tuần m";
//   • tắt "Kế hoạch của bé" → lịch block null: màn trả lich:null kèm lời nhắc,
//     GET /api/cambridge vẫn 200, việc hẹn giờ không gửi gì;
//   • tắt Cambridge → việc hẹn giờ không làm gì.
//
// GIẢ GIỜ BẰNG CASA_GIO_THU. Việc hẹn giờ chạy trong tiến trình con riêng cho
// mỗi mốc giờ (đồng hồ thử chỉ đọc một lần lúc nạp lib/ngay.js), trên CÙNG cơ sở
// dữ liệu tạm với máy chủ thử. Tiến trình con nạp đúng `lib/hen-gio.js`, đúng
// công tắc phân hệ của `lib/modules.js`, và đăng ký một nguồn lịch block giả qua
// `lib/lich-block.js` dưới tên phân hệ `kehoachbe` — như "Kế hoạch của bé" sẽ
// làm. Máy chủ thử thì KHÔNG có nguồn lịch: đó là cảnh "lịch block null".
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import Database from 'better-sqlite3';
import {
  GOC, HOM_NAY, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu,
  taoBoDem, taoReq, taoLogin, khoaVaoCoSo, datChucVu, batPhanHe, tatPhanHe,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const cong = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

// Thứ Sáu gần nhất TRƯỚC hôm nay (thật): hôm nay luôn nằm trong khoảng áp dụng
// của bài tuần sau, nên máy chủ thử (giờ thật) cho gia đình đọc được bài ấy.
const HOM = HOM_NAY();
const lechThuSau = ((new Date(`${HOM}T00:00:00Z`).getUTCDay() - 5 + 7) % 7) || 7;
const F = cong(HOM, -lechThuSau);   // thứ Sáu
const T1 = cong(F, 3);              // thứ Hai tuần sau — Block 2 · Tuần 3
const T2 = cong(T1, 7);             // Block 2 · Tuần 4
const F2 = cong(F, 7);
const LICH = Object.fromEntries(['c1', 'c2', 'c3', 'c4'].map(c => [c, [{ soBlock: 2, tuNgay: cong(T1, -14), denNgay: cong(T1, 30) }]]));

const DIR = thuMucTam('cambridge-lich-du-kien');
sinhDuLieu(DIR);
batPhanHe(DIR, ['cambridge', 'kehoachbe']);
const mk = {
  qt: taoQuanTri(DIR, 'Hiệu Trưởng LDK', 'ldk_qt'),
  vp: taoQuanTri(DIR, 'Văn phòng LDK', 'ldk_vp'),
  mkt: taoQuanTri(DIR, 'Marketing LDK', 'ldk_mkt'),
};
daDoiMatKhau(DIR, 'ldk_qt', 'ldk_vp', 'ldk_mkt');
datChucVu(DIR, 'ldk_qt', 'hieu-truong');
datChucVu(DIR, 'ldk_vp', 'vanphong-coso');
khoaVaoCoSo(DIR, 'ldk_vp', 'cs1');
datChucVu(DIR, 'ldk_mkt', 'marketing');

// Chạy việc hẹn giờ (hoặc gọi thẳng một đường) ở mốc giờ `gio` (giờ Việt Nam).
const MA_CON = `
const G = process.cwd();
const db = require(G + '/lib/db.js');
const modules = require(G + '/lib/modules.js');
modules.napMoRong();
const LICH = JSON.parse(process.env.LDK_LICH);
require(G + '/lib/lich-block.js').dangKy('kehoachbe', { lichNhom: (id) => LICH[id] || [], luaCuaBe: () => undefined });
const henGio = require(G + '/lib/hen-gio.js');
const tay = new Map();
const app = {};
for (const m of ['get', 'post', 'put', 'delete']) app[m] = (d, ...f) => tay.set(m.toUpperCase() + ' ' + d, f[f.length - 1]);
require(G + '/modules/cambridge/routes.js')(app, { db, modules });
const goi = JSON.parse(process.env.LDK_GOI || 'null');
let ra;
if (goi) {
  let ma = 200; let data = null;
  const res = { status(n) { ma = n; return res; }, json(o) { data = o; return res; } };
  const u = db.first('users', 'SELECT id FROM users WHERE username = ?', [goi.ten]);
  tay.get(goi.khoa)({ user: db.findUser(u.id), query: goi.query || {}, params: {}, body: goi.body || {} }, res);
  ra = { ma, data };
} else ra = henGio.chay();
process.stdout.write('\\n' + JSON.stringify(ra));
`;
function chay(gio, goi = null) {
  const out = execFileSync('node', ['-e', MA_CON], {
    cwd: GOC, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    env: { ...process.env, DATA_DIR: DIR, CASA_GIO_THU: gio, HEN_GIO_PHUT: '0', LDK_LICH: JSON.stringify(LICH), LDK_GOI: JSON.stringify(goi) },
  });
  return JSON.parse(out.trim().split('\n').pop());
}

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8353), dir: DIR, env: { HEN_GIO_PHUT: '0' } });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const csdl = new Database(path.join(DIR, 'school.db'), { readonly: true, fileMustExist: true });
const baiTuMau = (classId, thuHai) => csdl.prepare(
  'SELECT loai, lua FROM cambridge_bai_tu_mau WHERE classId = ? AND thuHai = ? ORDER BY loai, lua').all(classId, thuHai)
  .map(r => `${r.loai}/${r.lua}`);
const tinCua = (studentId) => csdl.prepare(
  "SELECT tieuDe, hash FROM thongbao_be WHERE studentId = ? AND loai = 'cambridge' AND tieuDe LIKE 'Cambridge tuần từ%'").all(studentId);
const lichCua = (classId, thuHai) => csdl.prepare(
  'SELECT * FROM cambridge_lich_cong_bo WHERE classId = ? AND thuHai = ?').get(classId, thuHai);
const BE_C1 = ['s1', 's3', 's4', 's5', 's6'];   // 3–4: s5 · 4–5: s1, s3, s4, s6
const BE_C2 = ['s2', 's7', 's8'];               // 5–6: s2, s7 · 4–5: s8

try {
  const QT = (await login('ldk_qt', mk.qt)).cookie;
  const VP = (await login('ldk_vp', mk.vp)).cookie;
  const MKT = (await login('ldk_mkt', mk.mkt)).cookie;
  const CO = (await login('giaovien', '123456')).cookie;
  const PH = (await login('phuhuynh', '123456')).cookie;   // mẹ của s1 (Chồi 2, 4–5) và s2 (Lá 1, 5–6)

  // ---- Dựng bối cảnh ----
  const khai = await req('PUT', '/api/admin/classes/c4/lua-tuoi', { cookie: QT, body: { lua: 'nha-tre' } });
  let soMau = 0;
  for (const lua of ['3-4', '4-5', '5-6']) {
    for (const loai of ['thu-phu-huynh', 'cambridge']) {
      if (lua === '5-6' && loai === 'thu-phu-huynh') continue;   // cố ý thiếu Letter 5–6
      for (const soTuan of [3, 4]) {
        const r = await req('POST', '/api/cambridge/kho-mau', { cookie: VP, body: {
          loai, lua, soBlock: 2, soTuan, chuDeBlock: 'Gió và mây',
          mon: [{ ten: 'Talk Time', chuDe: `Mây ${soTuan}`, hocGi: `Thổi bong bóng ${lua}.`, tuVung: 'cloud', oNha: '• Ngắm mây.' },
            { ten: 'Number Fun', hocGi: 'Đếm mây.' }],
          sapToi: loai === 'thu-phu-huynh' ? `Block 2, Week ${soTuan + 1}` : '',
        } });
        if (r.status === 201) soMau += 1;
      }
    }
  }
  const hen = await req('PUT', '/api/cambridge/lich-du-kien/hen', { cookie: VP, body: { classIds: ['c2'], thuHai: T1, henLuc: `${cong(F, 1)}T09:00` } });
  const boQua = await req('PUT', '/api/cambridge/lich-du-kien/hen', { cookie: VP, body: { classIds: ['c1'], thuHai: T2, boQua: true } });
  check('đối chứng — nhóm Nhà trẻ 1 khai là nhà trẻ, đủ 10 mẫu, hẹn c2 và bỏ qua c1 lưu được',
    khai.data?.lua === 'nha-tre' && soMau === 10 && hen.data?.daLuu === 1 && boQua.data?.daLuu === 1,
    { khai: khai.data?.lua, soMau, hen: hen.data, boQua: boQua.data });

  // =========================================================================
  console.log('\n[1] Chưa có nguồn lịch block → lich:null kèm lời nhắc, Cambridge vẫn mở được');
  {
    const r = await req('GET', '/api/cambridge/lich-du-kien', { cookie: VP });
    check('văn phòng mở được Lịch dự kiến', r.status === 200, `${r.status} ${JSON.stringify(r.data).slice(0, 160)}`);
    check('lich: null', r.data?.lich === null, r.data?.lich);
    check('kèm lời nhắc dễ hiểu chỉ chỗ đặt lịch block', /Kế hoạch của bé/.test(r.data?.nhac || '') && !/null|undefined|lỗi/i.test(r.data?.nhac || ''), r.data?.nhac);
    const ten = (r.data?.nhom || []).map(n => n.classId).sort();
    check('văn phòng cơ sở 1 chỉ thấy nhóm cơ sở 1', ten.join(',') === 'c1,c2,c4', ten);
    check('nhóm nhà trẻ được đánh dấu riêng', (r.data?.nhom || []).find(n => n.classId === 'c4')?.nhaTre === true);
    check('giờ tự gửi mặc định 17:30 thứ Sáu', r.data?.caiDat?.gio === '17:30' && r.data?.caiDat?.thu === 6 && r.data?.caiDat?.tuDong === true, r.data?.caiDat);
    for (const [ten2, ck] of [['văn phòng', VP], ['gia đình', PH], ['cô', CO]]) {
      const g = await req('GET', '/api/cambridge', { cookie: ck });
      check(`GET /api/cambridge vẫn 200 với ${ten2}`, g.status === 200, g.status);
    }
    for (const [ten2, ck] of [['Marketing', MKT], ['cô', CO], ['gia đình', PH]]) {
      const g = await req('GET', '/api/cambridge/lich-du-kien', { cookie: ck });
      check(`${ten2} không mở được Lịch dự kiến`, g.status === 403, g.status);
    }
  }

  // =========================================================================
  console.log(`\n[2] Thứ Sáu ${F} 17:29 — chưa gửi`);
  {
    chay(`${F}T17:29`);
    check('chưa có bài nào của tuần sau', baiTuMau('c1', T1).length === 0 && baiTuMau('c2', T1).length === 0, baiTuMau('c1', T1));
    check('tuần đang chạy (Block 2 · Tuần 2) chưa có mẫu → không gửi gì',
      csdl.prepare('SELECT COUNT(*) AS n FROM cambridge_bai_tu_mau').get().n === 0);
  }

  // =========================================================================
  console.log(`\n[3] Thứ Sáu ${F} 17:31 — tự gửi tuần sau theo lịch block`);
  {
    chay(`${F}T17:31`);
    check('Chồi 2: Letter + Weekly Plan cho cả hai lứa 3–4 và 4–5',
      baiTuMau('c1', T1).join(',') === 'cambridge/3-4,cambridge/4-5,thu-phu-huynh/3-4,thu-phu-huynh/4-5', baiTuMau('c1', T1));
    check('Lá 1 hẹn riêng 09:00 thứ Bảy → chưa gửi', baiTuMau('c2', T1).length === 0, baiTuMau('c2', T1));
    check('nhóm nhà trẻ không nhận', baiTuMau('c4', T1).length === 0);
    const l = lichCua('c1', T1);
    check('dấu đã gửi + đã báo gia đình, cách "tự động"', !!l?.congBoLuc && !!l?.baoLuc && l?.cach === 'tu-dong', l);
    const bai = csdl.prepare(`SELECT b.*, k.tuNgay, k.denNgay, kh.luaTuoi, kh.tuanSo FROM cambridge_bai b
      JOIN cambridge_bai_tu_mau t ON t.baiId = b.id JOIN cambridge_bai_khoang k ON k.baiId = b.id
      JOIN cambridge_bai_khung kh ON kh.baiId = b.id WHERE t.classId = 'c1' AND t.thuHai = ?`).all(T1);
    check('bài là bài thường: phạm vi nhóm Chồi 2, đã công bố, khung theo lứa, tuần trong block',
      bai.length === 4 && bai.every(b => b.phamVi === 'nhom' && b.classId === 'c1' && b.congBoLuc && b.luaTuoi && b.tuanSo === 3),
      bai.map(b => ({ pv: b.phamVi, c: b.classId, lua: b.luaTuoi, t: b.tuanSo })));
    check(`khoảng áp dụng [${F} (hôm gửi), Chủ nhật ${cong(T1, 6)}]`, bai.every(b => b.tuNgay === F && b.denNgay === cong(T1, 6)),
      bai.map(b => `${b.tuNgay}→${b.denNgay}`));
    check('tiêu đề nói loại, lứa, Block · Tuần', bai.some(b => b.tieuDe.startsWith('Letter for Parent · EY1 · Block 2 · Tuần 3')), bai.map(b => b.tieuDe));
    const tin = BE_C1.map(tinCua);
    check('MỖI BÉ ĐÚNG MỘT TIN cho cả Letter lẫn Weekly Plan', tin.every(t => t.length === 1), tin.map(t => t.length));
    check('tin nói cả hai loại và mở tab Letter', tin.every(t => /Letter for Parent và Weekly Plan/.test(t[0]?.tieuDe) && t[0]?.hash === '#/cambridge/thu-phu-huynh'),
      tin.map(t => t[0]));
    check('bé nhóm nhà trẻ không nhận tin', ['s9', 's10', 's11'].every(s => tinCua(s).length === 0));
  }

  // =========================================================================
  console.log('\n[4] Chạy lại cùng mốc — KHÔNG gửi trùng');
  {
    chay(`${F}T17:31`);
    chay(`${F}T17:45`);
    check('vẫn đúng 4 bài của Chồi 2', baiTuMau('c1', T1).length === 4, baiTuMau('c1', T1));
    check('vẫn đúng một tin mỗi bé', BE_C1.every(s => tinCua(s).length === 1), BE_C1.map(s => tinCua(s).length));
  }

  // =========================================================================
  console.log(`\n[5] Thứ Bảy ${cong(F, 1)} 09:01 — giờ hẹn riêng của Lá 1; mẫu thiếu thì ghi "Thiếu mẫu"`);
  {
    chay(`${cong(F, 1)}T08:59`);
    check('08:59 Lá 1 vẫn chờ', baiTuMau('c2', T1).length === 0);
    chay(`${cong(F, 1)}T09:01`);
    check('09:01 Lá 1: Letter + Weekly 4–5, Weekly 5–6 (thiếu Letter 5–6)',
      baiTuMau('c2', T1).join(',') === 'cambridge/4-5,cambridge/5-6,thu-phu-huynh/4-5', baiTuMau('c2', T1));
    check('cách gửi ghi "hẹn"', lichCua('c2', T1)?.cach === 'hen', lichCua('c2', T1));
    const t2 = tinCua('s2'); const t8 = tinCua('s8');
    check('bé 5–6 (thiếu Letter): một tin, chỉ nói Weekly Plan, mở tab Weekly Plan',
      t2.length === 1 && /: Weekly Plan$/.test(t2[0].tieuDe) && t2[0].hash === '#/cambridge/cambridge', t2);
    check('bé 4–5 của Lá 1: một tin cho cả hai', t8.length === 1 && /Letter for Parent và Weekly Plan/.test(t8[0].tieuDe), t8);
    check('mẹ có hai con ở hai nhóm: mỗi con một tin, không hơn', tinCua('s1').length === 1 && tinCua('s2').length === 1);

    const r = chay(`${cong(F, 1)}T09:05`, { ten: 'ldk_qt', khoa: 'GET /api/cambridge/lich-du-kien', query: { tu: T1, den: T2 } });
    check('màn Lịch dự kiến (có nguồn lịch): 200, lich không null', r.ma === 200 && r.data?.lich === true, `${r.ma} ${r.data?.lich}`);
    const o = (c, w) => (r.data?.nhom || []).find(n => n.classId === c)?.tuan?.find(x => x.thuHai === w);
    check('ô Lá 1 tuần sau: Block 2 · Tuần 3, đã gửi', o('c2', T1)?.block?.soBlock === 2 && o('c2', T1)?.block?.soTuan === 3
      && o('c2', T1)?.trangThai === 'da-gui', o('c2', T1));
    check('và ghi "Thiếu mẫu EY3 Block 2 Tuần 3 · Letter for Parent"',
      (o('c2', T1)?.thieu || []).includes('Thiếu mẫu EY3 Block 2 Tuần 3 · Letter for Parent'), o('c2', T1)?.thieu);
    check('ô Chồi 2 tuần sau nữa: bỏ qua; Lá 1: tự gửi 17:30 thứ Sáu',
      o('c1', T2)?.trangThai === 'bo-qua' && o('c2', T2)?.trangThai === 'mac-dinh'
        && o('c2', T2)?.guiLuc === new Date(Date.parse(`${F2}T17:30:00Z`) - 7 * 3600000).toISOString(), [o('c1', T2), o('c2', T2)]);
    check('màn nói lứa của nhóm, không con số nào về từng bé',
      JSON.stringify((r.data?.nhom || []).find(n => n.classId === 'c2')?.lua) === JSON.stringify([
        { ma: '4-5', ey: 'EY2', ten: '4–5 tuổi' }, { ma: '5-6', ey: 'EY3', ten: '5–6 tuổi' }]));
  }

  // =========================================================================
  console.log('\n[6] Gia đình chỉ thấy bài đúng lứa của con; cô thấy đủ');
  {
    const thu = (await req('GET', '/api/cambridge?loai=thu-phu-huynh', { cookie: PH })).data?.bai || [];
    const tuan = (await req('GET', '/api/cambridge?loai=cambridge', { cookie: PH })).data?.bai || [];
    const tuMau = [...thu, ...tuan].filter(b => b.tuMau);
    const nhan = tuMau.map(b => `${b.classId}/${b.loai}/${b.tuMau.lua}`).sort();
    check('mẹ của s1 (Chồi 2, 4–5) và s2 (Lá 1, 5–6) thấy đúng 3 bài: Letter + Weekly 4–5 Chồi 2, Weekly 5–6 Lá 1',
      nhan.join(',') === 'c1/cambridge/4-5,c1/thu-phu-huynh/4-5,c2/cambridge/5-6', nhan);
    const b = tuMau.find(x => x.loai === 'thu-phu-huynh');
    check('bài từ mẫu mang bản chụp từng môn và "Sắp tới"',
      b?.tuMau?.mon?.map(m => m.ten).join('|') === 'Talk Time|Number Fun' && b?.tuMau?.mon?.[0]?.hocGi === 'Thổi bong bóng 4-5.'
        && b?.tuMau?.sapToi === 'Block 2, Week 4' && b?.tuMau?.soBlock === 2 && b?.tuMau?.soTuan === 3, b?.tuMau);
    const co = (await req('GET', '/api/cambridge?loai=thu-phu-huynh', { cookie: CO })).data?.bai || [];
    check('cô Chồi 2 thấy Letter của cả hai lứa trong nhóm', co.filter(x => x.tuMau && x.classId === 'c1').length === 2,
      co.filter(x => x.tuMau).map(x => `${x.classId}/${x.tuMau.lua}`));
  }

  // =========================================================================
  console.log(`\n[7] Thứ Sáu ${F2} 17:31 — tắt "Kế hoạch của bé", tắt Cambridge, rồi bật lại`);
  {
    tatPhanHe(DIR, ['kehoachbe']);
    chay(`${F2}T17:31`);
    check('tắt Kế hoạch của bé → lịch block null → không gửi gì', baiTuMau('c2', T2).length === 0, baiTuMau('c2', T2));
    const r = chay(`${F2}T17:32`, { ten: 'ldk_qt', khoa: 'GET /api/cambridge/lich-du-kien', query: {} });
    check('và màn trả lich:null kèm lời nhắc', r.ma === 200 && r.data?.lich === null && !!r.data?.nhac, `${r.ma} ${r.data?.lich}`);
    batPhanHe(DIR, ['kehoachbe']);
    tatPhanHe(DIR, ['cambridge']);
    chay(`${F2}T17:33`);
    check('tắt Cambridge → việc hẹn giờ không làm gì', baiTuMau('c2', T2).length === 0, baiTuMau('c2', T2));
    batPhanHe(DIR, ['cambridge']);
    chay(`${F2}T17:34`);
    check('bật lại cả hai → Lá 1 nhận tuần 4', baiTuMau('c2', T2).length === 3, baiTuMau('c2', T2));
    check('Chồi 2 đã chọn bỏ qua tuần 4 → không nhận', baiTuMau('c1', T2).length === 0, baiTuMau('c1', T2));
    check('tuần đang chạy không bị gửi lại', baiTuMau('c1', T1).length === 4 && baiTuMau('c2', T1).length === 3);
  }

  // =========================================================================
  console.log('\n[8] Gửi ngay — chỉ chép phần chưa có, bấm lại không sinh bài trùng');
  {
    const g = chay(`${F2}T18:00`, { ten: 'ldk_qt', khoa: 'POST /api/cambridge/lich-du-kien/gui-ngay', body: { classIds: ['c1'], thuHai: T2 } });
    check('gửi ngay Chồi 2 tuần 4 (dù đã chọn bỏ qua): 4 bài', g.ma === 200 && g.data?.nhom?.[0]?.taoMoi === 4, g.data);
    check('và báo đủ 5 bé', g.data?.nhom?.[0]?.soBeDuocBao === 5, g.data?.nhom?.[0]);
    const g2 = chay(`${F2}T18:01`, { ten: 'ldk_qt', khoa: 'POST /api/cambridge/lich-du-kien/gui-ngay', body: { classIds: ['c1', 'c2'], thuHai: T2 } });
    check('bấm lại: không bài mới nào', g2.data?.nhom?.every(n => n.taoMoi === 0), g2.data?.nhom);
    check('Lá 1 vẫn nói phần còn thiếu', (g2.data?.nhom?.find(n => n.classId === 'c2')?.thieu || [])
      .includes('Thiếu mẫu EY3 Block 2 Tuần 4 · Letter for Parent'));
    check('mỗi bé Chồi 2 đúng hai tin (tuần 3, tuần 4)', BE_C1.every(s => tinCua(s).length === 2), BE_C1.map(s => tinCua(s).length));
  }

  // =========================================================================
  console.log('\n[9] Hẹn giờ: đúng phạm vi cơ sở, đúng tuần');
  {
    const ngoai = await req('PUT', '/api/cambridge/lich-du-kien/hen', { cookie: VP, body: { classIds: ['c3'], thuHai: T2, boQua: true } });
    check('văn phòng cơ sở 1 không hẹn được nhóm cơ sở 2', ngoai.status === 403, ngoai.status);
    const coSo = await req('PUT', '/api/cambridge/lich-du-kien/hen', { cookie: VP, body: { campusId: 'cs2', thuHai: T2, boQua: true } });
    check('và không hẹn được cả cơ sở 2', coSo.status === 403, coSo.status);
    const muon = await req('PUT', '/api/cambridge/lich-du-kien/hen', { cookie: VP, body: { classIds: ['c2'], thuHai: cong(T2, 7), henLuc: `${cong(T2, 14)}T08:00` } });
    check('giờ hẹn sau khi tuần kết thúc → 400', muon.status === 400 && /Chủ nhật/.test(muon.data?.error || ''), muon.data);
    const daGui = await req('PUT', '/api/cambridge/lich-du-kien/hen', { cookie: VP, body: { classIds: ['c1'], thuHai: T1, boQua: true } });
    check('nhóm đã gửi tuần ấy → không đổi, báo lại tên nhóm', daGui.status === 200 && daGui.data?.daLuu === 0
      && (daGui.data?.daGuiTruoc || []).includes('Chồi 2'), daGui.data);
    const mkt = await req('PUT', '/api/cambridge/lich-du-kien/hen', { cookie: MKT, body: { classIds: ['c1'], thuHai: T2, boQua: true } });
    check('Marketing không hẹn được', mkt.status === 403, mkt.status);
  }

  // =========================================================================
  console.log('\n[10] Giờ tự gửi chung — chỉ ban giám hiệu đổi');
  {
    const vp = await req('PUT', '/api/cambridge/lich-du-kien/cai-dat', { cookie: VP, body: { gio: '09:00' } });
    check('văn phòng bị khoá cơ sở không đổi được', vp.status === 403, vp.status);
    const sai = await req('PUT', '/api/cambridge/lich-du-kien/cai-dat', { cookie: QT, body: { gio: '25:00' } });
    check('giờ sai → 400', sai.status === 400, sai.status);
    const qt = await req('PUT', '/api/cambridge/lich-du-kien/cai-dat', { cookie: QT, body: { thu: 7, gio: '09:00' } });
    check('ban giám hiệu đổi sang 09:00 thứ Bảy', qt.status === 200 && qt.data?.thu === 7 && qt.data?.gio === '09:00', qt.data);
    const r = chay(`${F2}T18:05`, { ten: 'ldk_qt', khoa: 'GET /api/cambridge/lich-du-kien', query: { tu: cong(T2, 7), den: cong(T2, 7) } });
    const o = r.data?.nhom?.find(n => n.classId === 'c2')?.tuan?.[0];
    check('giờ dự kiến của tuần chưa gửi đi theo giờ mới',
      o?.guiLuc === new Date(Date.parse(`${cong(T2, 5)}T09:00:00Z`) - 7 * 3600000).toISOString(), o);
  }
} finally {
  csdl.close();
  await sv.dung();
  donThuMucTam(DIR);
}

tongKet('Lịch dự kiến Cambridge');
