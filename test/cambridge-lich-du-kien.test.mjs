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
//   • tắt Cambridge → việc hẹn giờ không làm gì;
//   • (phần sau, cơ sở dữ liệu riêng, ngày cố định) tuần giáp ranh hai block
//     đi theo đúng `lichBlock.tuanCua`; giờ hẹn của tuần xa vẫn chạy đúng giờ;
//     thu hồi → sửa mẫu → "Gửi ngay" làm lại đúng bài cũ; "Gửi ngay" phần
//     thiếu chỉ báo gia đình của phần mới.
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
const LUA = JSON.parse(process.env.LDK_LUA || '{}');
require(G + '/lib/lich-block.js').dangKy('kehoachbe', { lichNhom: (id) => LICH[id] || [], luaCuaBe: (id) => LUA[id] });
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
  tay.get(goi.khoa)({ user: db.findUser(u.id), query: goi.query || {}, params: goi.params || {}, body: goi.body || {} }, res);
  ra = { ma, data };
} else ra = henGio.chay();
process.stdout.write('\\n' + JSON.stringify(ra));
`;
function chay(gio, goi = null, { dir = DIR, lich = LICH, lua = {} } = {}) {
  const out = execFileSync('node', ['-e', MA_CON], {
    cwd: GOC, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    env: { ...process.env, DATA_DIR: dir, CASA_GIO_THU: gio, HEN_GIO_PHUT: '0',
      LDK_LICH: JSON.stringify(lich), LDK_LUA: JSON.stringify(lua), LDK_GOI: JSON.stringify(goi) },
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
          // Đoạn mở đầu thư (phản hồi 10/12) phải đi theo bản chụp tới gia đình.
          ...(loai === 'thu-phu-huynh' ? { loiMo: `Lời mở đầu ${lua}.` } : {}),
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
    check('bản chụp Letter mang đoạn mở đầu thư; bản chữ trơn cho app cũ cũng mở bằng đoạn ấy',
      b?.tuMau?.loiMo === 'Lời mở đầu 4-5.' && /^Lời mở đầu 4-5\./.test(b?.noiDung || ''), { loiMo: b?.tuMau?.loiMo, noiDung: b?.noiDung });
    const wp = tuMau.find(x => x.loai === 'cambridge');
    check('Weekly Plan không có đoạn mở đầu', wp?.tuMau?.loiMo === '', wp?.tuMau?.loiMo);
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

  // =========================================================================
  // PHẦN SAU: cơ sở dữ liệu riêng, NGÀY CỐ ĐỊNH (mọi lời gọi chạy trong tiến
  // trình con với đồng hồ thử, không qua máy chủ giờ thật). Lứa của bé do
  // nguồn giả trả, để bài không phụ thuộc ngày chạy thật.
  const DIR2 = thuMucTam('cambridge-lich-du-kien-2');
  sinhDuLieu(DIR2);
  batPhanHe(DIR2, ['cambridge', 'kehoachbe']);
  taoQuanTri(DIR2, 'Hiệu Trưởng L2', 'l2_qt');
  datChucVu(DIR2, 'l2_qt', 'hieu-truong');
  // Bật máy chủ một lần để phân hệ dựng bảng của nó trên cơ sở dữ liệu này.
  await (await dungMayChu({ port: Number(process.env.TEST_PORT || 8353) + 1, dir: DIR2, env: { HEN_GIO_PHUT: '0' } })).dung();
  const LICH2 = {
    // Block 2 rút về thứ Sáu 04/12, Block 3 mặc định bắt đầu thứ Bảy 05/12.
    c1: [{ soBlock: 2, tuNgay: '2026-10-26', denNgay: '2026-12-04' }, { soBlock: 3, tuNgay: '2026-12-05', denNgay: '2027-01-29' }],
    // Block 4 hết thứ Tư 09/12, Block 5 từ thứ Năm 10/12.
    c2: [{ soBlock: 4, tuNgay: '2026-11-02', denNgay: '2026-12-09' }, { soBlock: 5, tuNgay: '2026-12-10', denNgay: '2027-01-29' }],
    // Nghỉ lễ thứ Hai–thứ Ba 14–15/12, Block 6 bắt đầu thứ Tư 16/12.
    c3: [{ soBlock: 5, tuNgay: '2026-11-02', denNgay: '2026-12-11' }, { soBlock: 6, tuNgay: '2026-12-16', denNgay: '2027-01-29' }],
  };
  const LUA2 = { s1: '4-5', s3: '4-5', s4: '4-5', s6: '4-5', s5: '3-4', s2: '5-6', s7: '5-6', s8: '4-5' };
  const chay2 = (gio, goi = null) => chay(gio, goi, { dir: DIR2, lich: LICH2, lua: LUA2 });
  const goi2 = (khoa, x = {}) => ({ ten: 'l2_qt', khoa, ...x });
  const themMau = (gio, loai, lua, soBlock, soTuan, hocGi = `Học ${soBlock}.${soTuan}`) => chay2(gio, goi2('POST /api/cambridge/kho-mau', { body: {
    loai, lua, soBlock, soTuan, mon: [{ ten: 'Talk Time', chuDe: `Chủ đề ${soBlock}.${soTuan}`, hocGi, oNha: '• Chơi cùng con.' }],
  } }));
  const csdl2 = () => new Database(path.join(DIR2, 'school.db'), { readonly: true, fileMustExist: true });
  const doc2 = (sql, ...a) => { const c = csdl2(); try { return c.prepare(sql).all(...a); } finally { c.close(); } };
  const tuMau2 = (classId, thuHai) => doc2(
    'SELECT loai, lua, soBlock, soTuan, banJSON, baiId FROM cambridge_bai_tu_mau WHERE classId = ? AND thuHai = ? ORDER BY loai, lua', classId, thuHai);
  const soTin2 = (studentId) => doc2(
    "SELECT COUNT(*) AS n FROM thongbao_be WHERE studentId = ? AND loai = 'cambridge' AND tieuDe LIKE 'Cambridge tuần từ%'", studentId)[0].n;

  try {
    const G0 = '2026-12-01T09:00';
    let du = 0;
    for (const loai of ['thu-phu-huynh', 'cambridge']) {
      for (const lua of ['3-4', '4-5']) {
        for (const [b, t] of [[2, 6], [3, 1], [3, 2], [3, 3], [3, 4]]) du += themMau(G0, loai, lua, b, t).ma === 201 ? 1 : 0;
      }
      for (const [b, t] of [[4, 6], [5, 1]]) du += themMau(G0, loai, '4-5', b, t).ma === 201 ? 1 : 0;
    }
    du += themMau(G0, 'cambridge', '5-6', 4, 6).ma === 201 ? 1 : 0;
    du += themMau(G0, 'cambridge', '5-6', 5, 1).ma === 201 ? 1 : 0;   // cố ý chưa có Letter 5–6 Block 5 Tuần 1
    check('đối chứng phần sau — đủ 26 mẫu', du === 26, du);

    // =======================================================================
    console.log('\n[11] Tuần giáp ranh hai block đi theo đúng luật chung của sổ lịch block');
    chay2('2026-12-04T17:31');   // thứ Sáu: gửi tuần 07/12
    const w0712 = tuMau2('c1', '2026-12-07');
    check('block cũ hết thứ Sáu, block mới từ thứ Bảy: tuần 07/12 của Chồi 2 nhận mẫu Block 3 · TUẦN 1 (không bị bỏ)',
      w0712.length === 4 && w0712.every(r => r.soBlock === 3 && r.soTuan === 1), w0712.map(r => `${r.loai}/${r.lua} B${r.soBlock}T${r.soTuan}`));
    const c2w = tuMau2('c2', '2026-12-07');
    check('block cũ hết thứ Tư, block mới từ thứ Năm: tuần 07/12 của Lá 1 vẫn là Block 4 · Tuần 6',
      c2w.length === 3 && c2w.every(r => r.soBlock === 4 && r.soTuan === 6), c2w.map(r => `${r.loai}/${r.lua} B${r.soBlock}T${r.soTuan}`));
    const xem = chay2('2026-12-04T17:40', goi2('GET /api/cambridge/lich-du-kien', { query: { tu: '2026-11-30', den: '2026-12-21' } }));
    const nhan = (c) => (xem.data?.nhom?.find(n => n.classId === c)?.tuan || []).map(o => (o.block ? `${o.thuHai} B${o.block.soBlock}T${o.block.soTuan}` : `${o.thuHai} -`));
    check('màn Lịch dự kiến ghi đúng Block · Tuần cho cả ba kiểu ranh giới',
      JSON.stringify(nhan('c1')) === JSON.stringify(['2026-11-30 B2T6', '2026-12-07 B3T1', '2026-12-14 B3T2', '2026-12-21 B3T3'])
        && JSON.stringify(nhan('c2')) === JSON.stringify(['2026-11-30 B4T5', '2026-12-07 B4T6', '2026-12-14 B5T1', '2026-12-21 B5T2'])
        && JSON.stringify(nhan('c3')) === JSON.stringify(['2026-11-30 B5T5', '2026-12-07 B5T6', '2026-12-14 B6T1', '2026-12-21 B6T2']),
      { c1: nhan('c1'), c2: nhan('c2'), c3: nhan('c3') });

    // =======================================================================
    console.log('\n[12] Giờ hẹn riêng của một tuần xa vẫn chạy đúng giờ');
    const hen = chay2('2026-12-09T10:00', goi2('PUT /api/cambridge/lich-du-kien/hen', {
      body: { classIds: ['c1'], thuHai: '2026-12-28', henLuc: '2026-12-11T17:30' } }));
    check('hôm nay 09/12 hẹn tuần 28/12 lúc 17:30 thứ Sáu 11/12 — lưu được', hen.ma === 200 && hen.data?.daLuu === 1, hen);
    chay2('2026-12-11T17:29');
    check('17:29 thứ Sáu 11/12: tuần 28/12 chưa có bài', tuMau2('c1', '2026-12-28').length === 0);
    chay2('2026-12-11T17:31');
    const w2812 = tuMau2('c1', '2026-12-28');
    check('17:31 thứ Sáu 11/12: tuần 28/12 có đủ bài Block 3 · Tuần 4',
      w2812.length === 4 && w2812.every(r => r.soBlock === 3 && r.soTuan === 4), w2812.map(r => `${r.loai}/${r.lua} B${r.soBlock}T${r.soTuan}`));
    chay2('2026-12-11T17:45');
    check('chạy lại không tạo trùng', tuMau2('c1', '2026-12-28').length === 4);

    // =======================================================================
    console.log('\n[13] Thu hồi → sửa mẫu → "Gửi ngay" làm lại đúng bài cũ');
    const letter = w0712.find(r => r.loai === 'thu-phu-huynh' && r.lua === '4-5');
    const tinTruoc = { s1: soTin2('s1'), s5: soTin2('s5') };
    const thuHoi = chay2('2026-12-07T08:00', goi2('POST /api/cambridge/:id/thu-hoi', { params: { id: letter.baiId } }));
    const mau = chay2('2026-12-07T08:01', goi2('GET /api/cambridge/kho-mau', { query: { loai: 'thu-phu-huynh', lua: '4-5', soBlock: '3' } }))
      .data?.mau?.find(m => m.soTuan === 1);
    const sua = chay2('2026-12-07T08:02', goi2('PUT /api/cambridge/kho-mau/:id', { params: { id: mau?.id }, body: {
      mon: [{ ten: 'Talk Time', chuDe: 'Chủ đề 3.1', hocGi: 'Đã sửa lỗi chính tả.', oNha: '• Chơi cùng con.' }] } }));
    const lai = chay2('2026-12-07T08:05', goi2('POST /api/cambridge/lich-du-kien/gui-ngay', { body: { classIds: ['c1'], thuHai: '2026-12-07' } }));
    const sau = tuMau2('c1', '2026-12-07');
    const letterSau = sau.find(r => r.loai === 'thu-phu-huynh' && r.lua === '4-5');
    const bai = doc2('SELECT congBoLuc, noiDung FROM cambridge_bai WHERE id = ?', letter.baiId)[0];
    check('đối chứng — thu hồi được, sửa mẫu được', thuHoi.ma === 200 && sua.ma === 200, { thuHoi: thuHoi.ma, sua: sua.ma });
    check('"Gửi ngay" làm lại bài đã thu hồi: vẫn đúng một dòng, đúng mã bài cũ',
      sau.length === 4 && letterSau?.baiId === letter.baiId, sau.map(r => `${r.loai}/${r.lua} ${r.baiId}`));
    check('… bản chụp mang chữ của mẫu đã sửa, bài được công bố lại',
      /Đã sửa lỗi chính tả\./.test(letterSau?.banJSON || '') && !!bai?.congBoLuc && /Đã sửa lỗi chính tả\./.test(bai?.noiDung || ''),
      { ban: letterSau?.banJSON, bai });
    check('… câu trả lời đếm một bài làm lại', lai.data?.nhom?.[0]?.lamLai === 1, lai.data?.nhom?.[0]);
    check('… chỉ gia đình lứa 4–5 nhận một tin mới; bé lứa 3–4 không nhận tin trùng',
      soTin2('s1') === tinTruoc.s1 + 1 && soTin2('s5') === tinTruoc.s5, { s1: [tinTruoc.s1, soTin2('s1')], s5: [tinTruoc.s5, soTin2('s5')] });
    const nua = chay2('2026-12-07T08:06', goi2('POST /api/cambridge/lich-du-kien/gui-ngay', { body: { classIds: ['c1'], thuHai: '2026-12-07' } }));
    check('bấm "Gửi ngay" lần nữa: không làm gì, không báo ai', nua.data?.nhom?.[0]?.taoMoi === 0 && nua.data?.nhom?.[0]?.lamLai === 0
      && soTin2('s1') === tinTruoc.s1 + 1, nua.data?.nhom?.[0]);

    // =======================================================================
    console.log('\n[13b] Bài đã thu hồi văn phòng SỬA TAY tiêu đề / khoảng áp dụng: "Gửi ngay" giữ nguyên phần sửa tay');
    {
      const wp = w0712.find(r => r.loai !== 'thu-phu-huynh' && r.lua === '4-5') || w0712.find(r => r.baiId !== letter.baiId);
      const wpLetter = w0712.find(r => r.loai === 'thu-phu-huynh' && r.lua === '3-4');
      chay2('2026-12-07T09:00', goi2('POST /api/cambridge/:id/thu-hoi', { params: { id: wp.baiId } }));
      chay2('2026-12-07T09:00', goi2('POST /api/cambridge/:id/thu-hoi', { params: { id: wpLetter.baiId } }));
      // Văn phòng sửa tay bài thứ nhất (như qua ô Tiêu đề / Áp dụng của màn sửa bài).
      const ghi = new Database(path.join(DIR2, 'school.db'));
      ghi.prepare('UPDATE cambridge_bai SET tieuDe = ? WHERE id = ?').run('[TEST] Tiêu đề văn phòng tự đặt', wp.baiId);
      ghi.prepare('UPDATE cambridge_bai_khoang SET tuNgay = ?, denNgay = ? WHERE baiId = ?').run('2026-12-14', '2026-12-27', wp.baiId);
      ghi.close();
      const khoangLetterTruoc = doc2('SELECT tuNgay, denNgay FROM cambridge_bai_khoang WHERE baiId = ?', wpLetter.baiId)[0];
      const tieuDeLetterTruoc = doc2('SELECT tieuDe FROM cambridge_bai WHERE id = ?', wpLetter.baiId)[0]?.tieuDe;
      const lai2 = chay2('2026-12-07T09:05', goi2('POST /api/cambridge/lich-du-kien/gui-ngay', { body: { classIds: ['c1'], thuHai: '2026-12-07' } }));
      const b1 = doc2('SELECT tieuDe, congBoLuc FROM cambridge_bai WHERE id = ?', wp.baiId)[0];
      const k1 = doc2('SELECT tuNgay, denNgay FROM cambridge_bai_khoang WHERE baiId = ?', wp.baiId)[0];
      const b2 = doc2('SELECT tieuDe, congBoLuc FROM cambridge_bai WHERE id = ?', wpLetter.baiId)[0];
      const k2 = doc2('SELECT tuNgay, denNgay FROM cambridge_bai_khoang WHERE baiId = ?', wpLetter.baiId)[0];
      check('đối chứng — hai bài được làm lại và công bố lại', lai2.data?.nhom?.[0]?.lamLai === 2 && !!b1?.congBoLuc && !!b2?.congBoLuc, lai2.data?.nhom?.[0]);
      check('bài sửa tay: tiêu đề văn phòng đặt được GIỮ', b1?.tieuDe === '[TEST] Tiêu đề văn phòng tự đặt', b1);
      check('bài sửa tay: khoảng áp dụng 14/12–27/12 được GIỮ', k1?.tuNgay === '2026-12-14' && k1?.denNgay === '2026-12-27', k1);
      check('bài không sửa tay: tiêu đề vẫn là tiêu đề máy sinh, khoảng vẫn đến Chủ nhật 13/12',
        b2?.tieuDe === tieuDeLetterTruoc && k2?.denNgay === '2026-12-13' && k2?.denNgay === khoangLetterTruoc?.denNgay, { b2, k2 });
    }

    // =======================================================================
    console.log('\n[14] "Gửi ngay" phần còn thiếu chỉ báo gia đình của phần mới');
    chay2('2026-12-11T17:31');   // đã chạy ở [12]; tuần 14/12 của Lá 1 đã gửi, thiếu Letter 5–6
    const c2Truoc = tuMau2('c2', '2026-12-14');
    const tin2 = { s2: soTin2('s2'), s7: soTin2('s7'), s8: soTin2('s8') };
    check('đối chứng — tuần 14/12 của Lá 1 đã có 3 bài Block 5 · Tuần 1 (thiếu Letter 5–6)',
      c2Truoc.length === 3 && c2Truoc.every(r => r.soBlock === 5 && r.soTuan === 1)
        && !c2Truoc.some(r => r.loai === 'thu-phu-huynh' && r.lua === '5-6'), c2Truoc.map(r => `${r.loai}/${r.lua}`));
    themMau('2026-12-12T08:00', 'thu-phu-huynh', '5-6', 5, 1);
    const not = chay2('2026-12-12T08:05', goi2('POST /api/cambridge/lich-du-kien/gui-ngay', { body: { classIds: ['c2'], thuHai: '2026-12-14' } }));
    check('"Gửi ngay" tạo đúng phần thiếu', not.data?.nhom?.[0]?.taoMoi === 1 && tuMau2('c2', '2026-12-14').length === 4, not.data?.nhom?.[0]);
    check('… bé lứa 5–6 nhận một tin mới, bé lứa 4–5 (đã nhận bài trước) không nhận tin trùng',
      soTin2('s2') === tin2.s2 + 1 && soTin2('s7') === tin2.s7 + 1 && soTin2('s8') === tin2.s8,
      { s2: [tin2.s2, soTin2('s2')], s7: [tin2.s7, soTin2('s7')], s8: [tin2.s8, soTin2('s8')] });
    const tieuDe = doc2("SELECT tieuDe FROM thongbao_be WHERE studentId = 's2' AND tieuDe LIKE 'Cambridge tuần từ 14/12%' ORDER BY rowid DESC LIMIT 1")[0];
    check('… tin ấy chỉ nói Letter for Parent (phần vừa gửi)', tieuDe?.tieuDe === 'Cambridge tuần từ 14/12: Letter for Parent', tieuDe);
  } finally {
    donThuMucTam(DIR2);
  }
} finally {
  csdl.close();
  await sv.dung();
  donThuMucTam(DIR);
}

tongKet('Lịch dự kiến Cambridge');
