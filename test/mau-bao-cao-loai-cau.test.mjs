// Bài canh Đ266 — mẫu báo cáo học tập kiểu Google Form (chủ dự án 01/12).
//
// Chạy bằng:  node test/mau-bao-cao-loai-cau.test.mjs
//
//   [1] Bốn loại câu hỏi: Trả lời ngắn (`ngan`), Trả lời dài (`chu`), Lựa chọn
//       (`chon`, người soạn tự đặt lựa chọn), Thang mức độ (`muc`).
//   [2] Lựa chọn mang chữ kiểu thất bại bị MÁY CHỦ từ chối — cả khi gõ không
//       dấu — kèm lời gợi ý chữ khác. Chữ bình thường không bị bắt nhầm.
//   [3] Cô trả lời: ô ngắn một dòng, ô lựa chọn chỉ nhận chữ trong danh sách.
//   [4] QUY TẮC 5: ô lựa chọn đã chọn là một nhận định — gửi phải kèm việc làm tiếp.
//   [5] Gia đình đọc chữ đã chọn; tệp xuất báo cáo ra đúng chữ.
//   [6] Quyền: hiệu trưởng + quản lý cơ sở soạn được (mẫu dùng chung cả trường),
//       cô / văn phòng cơ sở / kế toán thì không.
//   [7] Mẫu đã có báo cáo dùng mà đổi câu hỏi → lưu thành bản mới; báo cáo cũ
//       giữ nguyên câu hỏi và câu trả lời. Đổi tên thì sửa tại chỗ.
//   [8] Excel: tải tệp mẫu, xem trước, lưu; tệp hỏng báo lỗi tiếng Việt.
//   [9] App vẫn đăng nhập được.
import path from 'node:path';
import { createRequire } from 'node:module';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, datChucVu, khoaVaoCoSo, GOC,
} from './_chung.mjs';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('mau-bao-cao-loai-cau');
sinhDuLieu(DIR);
batPhanHe(DIR, ['baocaohoctap', 'xuatbaocao']);

const TAI_KHOAN = {
  mbc_qt: [null, null],
  mbc_ht: ['hieu-truong', null],
  mbc_ql1: ['quanly-coso', 'cs1'],
  mbc_vp1: ['vanphong-coso', 'cs1'],
  mbc_kt: ['ketoan', null],
};
const MK = {};
for (const [u, [cv, cs]] of Object.entries(TAI_KHOAN)) {
  MK[u] = taoQuanTri(DIR, `Quản trị ${u}`, u);
  if (cv) datChucVu(DIR, u, cv);
  if (cs) khoaVaoCoSo(DIR, u, cs);
}

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 9466), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

async function vao(u, m) {
  const d = await login(u, m);
  await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
  return (await login(u, 'quantri2026')).cookie;
}
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const dataUrl = (buf) => `data:${XLSX_MIME};base64,${Buffer.from(buf).toString('base64')}`;
async function taiTep(duong, cookie) {
  const r = await fetch(sv.BASE + duong, { headers: { Cookie: cookie } });
  const buf = Buffer.from(await r.arrayBuffer());
  let bang = null;
  try { bang = xlsx.doc(buf); } catch { /* không phải xlsx */ }
  return { status: r.status, type: r.headers.get('content-type') || '', bang };
}

const LUA_CHON_GOI_Y = ['Đã làm được', 'Đang tập', 'Cần thực hành thêm'];
const DONG_BON_LOAI = [
  { nhom: 'I. TỰ PHỤC VỤ', tieuDe: 'Một điều con thích nhất', kieu: 'ngan' },
  { nhom: 'I. TỰ PHỤC VỤ', tieuDe: 'Cô kể về bữa ăn', kieu: 'chu' },
  { nhom: 'II. VẬN ĐỘNG', tieuDe: 'Tự xúc cơm', kieu: 'chon', luaChon: LUA_CHON_GOI_Y },
  { nhom: 'II. VẬN ĐỘNG', tieuDe: 'Giác quan', kieu: 'muc', gocLinhVuc: 'giac-quan' },
];

try {
  const C = {};
  for (const u of Object.keys(TAI_KHOAN)) C[u] = await vao(u, MK[u]);
  const GV = (await login('giaovien', '123456')).cookie;     // cô nhóm c1, có bé s1
  const PH = (await login('phuhuynh', '123456')).cookie;     // mẹ bé s1

  // =========================================================================
  console.log('\n[1] Bốn loại câu hỏi');
  const tao = await req('POST', '/api/baocaohoctap/mau', { cookie: C.mbc_ht, body: {
    loai: 'hocky', ten: 'Mẫu bốn loại câu', tuThang: 0, denThang: 240, dong: DONG_BON_LOAI } });
  check('hiệu trưởng tạo được mẫu có đủ bốn loại câu hỏi', tao.status === 200, [tao.status, tao.data]);
  const MAU = tao.data?.mau?.id;
  const doc = (await req('GET', `/api/baocaohoctap/mau/${MAU}`, { cookie: GV })).data || {};
  const kieu = (doc.dong || []).map(d => d.kieu);
  check('đọc lại đúng bốn loại theo thứ tự', JSON.stringify(kieu) === JSON.stringify(['ngan', 'chu', 'chon', 'muc']), kieu);
  const dongChon = (doc.dong || []).find(d => d.kieu === 'chon');
  check('dòng Lựa chọn trả về đúng danh sách lựa chọn người soạn đặt',
    JSON.stringify(dongChon?.luaChon) === JSON.stringify(LUA_CHON_GOI_Y), dongChon);
  check('dòng không phải Lựa chọn thì danh sách lựa chọn rỗng',
    (doc.dong || []).filter(d => d.kieu !== 'chon').every(d => Array.isArray(d.luaChon) && d.luaChon.length === 0), doc.dong);
  const ds = (await req('GET', '/api/baocaohoctap/mau', { cookie: C.mbc_ht })).data || {};
  check('danh sách mẫu kèm bốn loại câu hỏi bằng tiếng Việt cho màn soạn',
    JSON.stringify((ds.kieuCau || []).map(k => k.ten)) === JSON.stringify(['Trả lời ngắn', 'Trả lời dài', 'Lựa chọn', 'Thang mức độ']), ds.kieuCau);

  // =========================================================================
  console.log('\n[2] Lựa chọn mang chữ kiểu thất bại bị chặn');
  const thuLuaChon = (luaChon) => req('POST', '/api/baocaohoctap/mau', { cookie: C.mbc_ht, body: {
    loai: 'thang', ten: 'Mẫu thử lựa chọn', tuThang: 0, denThang: 72,
    dong: [{ nhom: 'I', tieuDe: 'Tự cất giày', kieu: 'chon', luaChon }] } });
  for (const chu of ['Chưa đạt', 'chua dat', 'KHÔNG ĐẠT', 'Yếu', 'kém', 'Chưa hoàn thành', 'Không hoàn thành',
    'Chưa thực hiện được', 'Không thực hiện được', 'Chưa tốt', 'Giỏi', 'Khá', 'Trung bình']) {
    const r = await thuLuaChon(['Đã làm được', chu]);
    check(`lựa chọn "${chu}" bị từ chối (400) kèm gợi ý "Đang tập"`,
      r.status === 400 && /Đang tập/.test(r.data?.error || '') && /Cần thực hành thêm/.test(r.data?.error || ''), [r.status, r.data]);
  }
  const yeuThich = await thuLuaChon(['Rất yêu thích', 'Thích', 'Đang làm quen']);
  check('chữ bình thường có "yêu" (Rất yêu thích) KHÔNG bị bắt nhầm', yeuThich.status === 200, [yeuThich.status, yeuThich.data]);
  const khaTuTin = await thuLuaChon(['Khá tự tin', 'Tốt hơn hôm qua', 'Đang làm quen']);
  check('chữ "Khá", "Tốt" nằm trong một câu tả việc (Khá tự tin) KHÔNG bị bắt nhầm', khaTuTin.status === 200, [khaTuTin.status, khaTuTin.data]);
  const mot = await thuLuaChon(['Đã làm được']);
  check('chỉ một lựa chọn → 400', mot.status === 400 && /ít nhất 2/.test(mot.data?.error || ''), [mot.status, mot.data]);
  const trung = await thuLuaChon(['Đang tập', 'đang tập']);
  check('hai lựa chọn trùng nhau → 400', trung.status === 400 && /trùng/.test(trung.data?.error || ''), [trung.status, trung.data]);
  const nhieu = await thuLuaChon(Array.from({ length: 11 }, (_, i) => `Lựa chọn số ${i + 1}`));
  check('quá 10 lựa chọn → 400', nhieu.status === 400, [nhieu.status, nhieu.data]);
  const dai = await thuLuaChon(['Đang tập', 'x'.repeat(61)]);
  check('lựa chọn dài quá 60 ký tự → 400', dai.status === 400, [dai.status, dai.data]);
  const boTrong = await thuLuaChon(['Đang tập', '', '  ', 'Đã làm được']);
  check('ô lựa chọn để trống được bỏ qua, còn hai lựa chọn thật thì lưu được',
    boTrong.status === 200 && JSON.stringify(boTrong.data?.dong?.[0]?.luaChon) === JSON.stringify(['Đang tập', 'Đã làm được']), boTrong.data);

  // =========================================================================
  console.log('\n[3] Cô trả lời ô ngắn và ô lựa chọn');
  const moBan = async (tuNgay, denNgay, mauId = MAU) => (await req('POST', '/api/baocaohoctap/ban', { cookie: GV, body: {
    studentId: 's1', mauId, tuNgay, denNgay } })).data?.ban;
  const ban = await moBan('2026-01-01', '2026-06-30');
  check('cô mở được bản báo cáo theo mẫu bốn loại', !!ban?.id, ban);
  const id = (k) => (ban?.dong || []).find(d => d.kieu === k)?.id;
  const ngoai = await req('PUT', `/api/baocaohoctap/ban/${ban.id}`, { cookie: GV, body: { o: [{ dongId: id('chon'), chu: 'Giỏi nhất nhóm' }] } });
  check('chọn một chữ NGOÀI danh sách lựa chọn → 400', ngoai.status === 400 && /lựa chọn/.test(ngoai.data?.error || ''), [ngoai.status, ngoai.data]);
  const luu = await req('PUT', `/api/baocaohoctap/ban/${ban.id}`, { cookie: GV, body: { o: [
    { dongId: id('ngan'), chu: `Con thích tô màu\nvà hát ${'a'.repeat(300)}` },
    { dongId: id('chu'), chu: 'Con tự xúc hết bát cơm.\nRồi tự lau tay.' },
    { dongId: id('chon'), chu: 'Đang tập' },
  ] } });
  check('lưu được ô ngắn, ô trả lời dài và ô lựa chọn', luu.status === 200, [luu.status, luu.data]);
  const doc2 = (await req('GET', `/api/baocaohoctap/ban/${ban.id}`, { cookie: GV })).data?.ban;
  const o = (k) => (doc2?.dong || []).find(d => d.kieu === k);
  check('ô lựa chọn đọc lại đúng chữ đã chọn', o('chon')?.chu === 'Đang tập', o('chon'));
  check('ô lựa chọn kèm danh sách lựa chọn cho màn soạn', JSON.stringify(o('chon')?.luaChon) === JSON.stringify(LUA_CHON_GOI_Y), o('chon'));
  check('ô ngắn là MỘT dòng, tối đa 200 ký tự',
    !!o('ngan')?.chu && !o('ngan').chu.includes('\n') && o('ngan').chu.length <= 200 && o('ngan').chu.startsWith('Con thích tô màu và hát'), o('ngan')?.chu);
  check('ô trả lời dài giữ xuống dòng như cũ', o('chu')?.chu === 'Con tự xúc hết bát cơm.\nRồi tự lau tay.', o('chu')?.chu);
  const boChon = await req('PUT', `/api/baocaohoctap/ban/${ban.id}`, { cookie: GV, body: { o: [{ dongId: id('chon'), chu: '' }] } });
  const doc3 = (await req('GET', `/api/baocaohoctap/ban/${ban.id}`, { cookie: GV })).data?.ban;
  check('bỏ chọn (chữ rỗng) thì ô về trống', boChon.status === 200 && (doc3?.dong || []).find(d => d.kieu === 'chon')?.chu === '', doc3?.dong);

  // =========================================================================
  console.log('\n[4] QUY TẮC 5 — ô lựa chọn đã chọn là một nhận định');
  {
    const b = await moBan('2025-07-01', '2025-12-31');
    const idc = (b?.dong || []).find(d => d.kieu === 'chon')?.id;
    await req('PUT', `/api/baocaohoctap/ban/${b.id}`, { cookie: GV, body: { o: [{ dongId: idc, chu: 'Đã làm được' }] } });
    const gui = await req('POST', `/api/baocaohoctap/ban/${b.id}/gui`, { cookie: GV, body: {} });
    check('bản chỉ có ô lựa chọn, chưa có việc làm tiếp → không gửi được (400)',
      gui.status === 400 && /ở nhà gia đình chơi gì cùng con/.test(gui.data?.error || ''), [gui.status, gui.data]);
    await req('PUT', `/api/baocaohoctap/ban/${b.id}`, { cookie: GV, body: { oNhaChoiGi: 'Cho con tự xúc cơm bữa tối.' } });
    const gui2 = await req('POST', `/api/baocaohoctap/ban/${b.id}/gui`, { cookie: GV, body: {} });
    check('ghi thêm việc ở nhà thì gửi được', gui2.status === 200 && gui2.data?.choDuyet === true, [gui2.status, gui2.data]);

    const b2 = await moBan('2025-01-01', '2025-06-30');
    const idn = (b2?.dong || []).find(d => d.kieu === 'ngan')?.id;
    await req('PUT', `/api/baocaohoctap/ban/${b2.id}`, { cookie: GV, body: { o: [{ dongId: idn, chu: 'Con thích tô màu' }] } });
    const gui3 = await req('POST', `/api/baocaohoctap/ban/${b2.id}/gui`, { cookie: GV, body: {} });
    check('đối chứng — bản chỉ có ô trả lời ngắn (kể lại) thì gửi được như ô chữ', gui3.status === 200, [gui3.status, gui3.data]);

    // [5] Gia đình đọc được chữ đã chọn khi quản lý duyệt.
    console.log('\n[5] Gia đình đọc chữ đã chọn; tệp xuất ra đúng chữ');
    const duyet = await req('POST', `/api/baocaohoctap/ban/${b.id}/duyet`, { cookie: C.mbc_ht, body: { quyetDinh: 'da-duyet' } });
    check('hiệu trưởng duyệt bản', duyet.status === 200, [duyet.status, duyet.data]);
    const phDoc = await req('GET', `/api/baocaohoctap/ban/${b.id}`, { cookie: PH });
    const phChon = (phDoc.data?.ban?.dong || []).find(d => d.kieu === 'chon');
    check('gia đình đọc được chữ đã chọn "Đã làm được"', phDoc.status === 200 && phChon?.chu === 'Đã làm được', [phDoc.status, phChon]);
    const xuat = await taiTep('/api/xuatbaocao/baocao-hoctap?pham=be&studentId=s1&loai=hocky&tu=2025-01-01&den=2025-12-31', C.mbc_ht);
    const hang = (xuat.bang?.[0]?.hang || []).flat().map(String);
    check('tệp xuất báo cáo ra đúng chữ ô lựa chọn', xuat.status === 200 && hang.includes('Đã làm được'), [xuat.status, hang.slice(0, 30)]);
    check('và đúng chữ ô trả lời ngắn', hang.includes('Con thích tô màu'), hang.slice(0, 40));
  }

  // =========================================================================
  console.log('\n[6] Quyền soạn mẫu — mẫu dùng chung cả trường');
  const mauNho = (ten) => ({ loai: 'thang', ten, tuThang: 0, denThang: 72, dong: [{ nhom: 'I', tieuDe: 'Lưu ý', kieu: 'chu' }] });
  const ql = await req('POST', '/api/baocaohoctap/mau', { cookie: C.mbc_ql1, body: mauNho('Mẫu của quản lý cơ sở') });
  check('quản lý cơ sở tạo được mẫu', ql.status === 200, [ql.status, ql.data]);
  const qlSua = await req('PUT', `/api/baocaohoctap/mau/${MAU}`, { cookie: C.mbc_ql1, body: { ten: 'Mẫu bốn loại câu (quản lý sửa tên)' } });
  check('quản lý cơ sở sửa được mẫu hiệu trưởng tạo (mẫu chung)', qlSua.status === 200 && qlSua.data?.mau?.id === MAU, [qlSua.status, qlSua.data]);
  const coXemQl = (await req('GET', '/api/baocaohoctap/mau', { cookie: GV })).data?.mau || [];
  check('mẫu quản lý cơ sở tạo là mẫu chung — cô thấy trong danh sách', coXemQl.some(m => m.id === ql.data?.mau?.id), coXemQl.map(m => m.ten));
  check('quản trị chưa đặt chức vụ vẫn tạo được (như hôm nay)',
    (await req('POST', '/api/baocaohoctap/mau', { cookie: C.mbc_qt, body: mauNho('Mẫu của quản trị') })).status === 200);
  const co = await req('POST', '/api/baocaohoctap/mau', { cookie: GV, body: mauNho('Cô tạo') });
  check('cô KHÔNG tạo được mẫu (403)', co.status === 403, co.status);
  const coSua = await req('PUT', `/api/baocaohoctap/mau/${MAU}`, { cookie: GV, body: { ten: 'Cô sửa' } });
  check('cô KHÔNG sửa được mẫu (403)', coSua.status === 403, coSua.status);
  const vp = await req('POST', '/api/baocaohoctap/mau', { cookie: C.mbc_vp1, body: mauNho('Văn phòng tạo') });
  check('văn phòng cơ sở KHÔNG tạo được mẫu (403)', vp.status === 403, vp.status);
  check('văn phòng cơ sở KHÔNG vào được phân hệ (403)',
    (await req('GET', '/api/baocaohoctap/mau', { cookie: C.mbc_vp1 })).status === 403);
  check('kế toán KHÔNG tạo được mẫu (403)',
    (await req('POST', '/api/baocaohoctap/mau', { cookie: C.mbc_kt, body: mauNho('Kế toán tạo') })).status === 403);
  check('cô KHÔNG tải được tệp Excel mẫu (403)', (await taiTep('/api/baocaohoctap/mau-excel', GV)).status === 403);
  check('văn phòng cơ sở KHÔNG tải được tệp Excel mẫu (403)', (await taiTep('/api/baocaohoctap/mau-excel', C.mbc_vp1)).status === 403);
  check('cô KHÔNG nạp được Excel (403)',
    (await req('POST', '/api/baocaohoctap/mau/nap-excel', { cookie: GV, body: { tep: 'x' } })).status === 403);
  check('văn phòng cơ sở KHÔNG nạp được Excel (403)',
    (await req('POST', '/api/baocaohoctap/mau/nap-excel', { cookie: C.mbc_vp1, body: { tep: 'x' } })).status === 403);

  // =========================================================================
  console.log('\n[7] Mẫu đã có báo cáo dùng: đổi câu hỏi thì lưu thành bản mới');
  const DUNG = MAU;   // đã có bản báo cáo ở [3], [4]
  const banCu = (await req('GET', `/api/baocaohoctap/ban/${ban.id}`, { cookie: GV })).data?.ban;
  const doiTen = await req('PUT', `/api/baocaohoctap/mau/${DUNG}`, { cookie: C.mbc_ht, body: { ten: 'Mẫu bốn loại câu' } });
  check('đổi TÊN mẫu đã dùng thì sửa tại chỗ (cùng mã, không bản mới)',
    doiTen.status === 200 && doiTen.data?.mau?.id === DUNG && !doiTen.data?.banMoi && doiTen.data?.dong?.length === 4, doiTen.data);
  const giongHet = await req('PUT', `/api/baocaohoctap/mau/${DUNG}`, { cookie: C.mbc_ht, body: {
    dong: DONG_BON_LOAI.map(d => ({ ...d, gocLinhVuc: d.gocLinhVuc || '' })) } });
  check('gửi lại y nguyên danh sách câu hỏi thì cũng sửa tại chỗ, giữ mã dòng',
    giongHet.status === 200 && !giongHet.data?.banMoi
      && JSON.stringify((giongHet.data?.dong || []).map(d => d.id)) === JSON.stringify((banCu?.dong || []).map(d => d.id)), giongHet.data);

  const dongMoi = [...DONG_BON_LOAI.slice(0, 2),
    { ...DONG_BON_LOAI[2], luaChon: ['Đã làm được', 'Đang tập', 'Đang làm quen'] },
    DONG_BON_LOAI[3],
    { nhom: 'III. NGÔN NGỮ', tieuDe: 'Con kể chuyện', kieu: 'chu' }];
  const doi = await req('PUT', `/api/baocaohoctap/mau/${DUNG}`, { cookie: C.mbc_ql1, body: { ten: 'Mẫu bốn loại câu (2027)', dong: dongMoi } });
  const MOI = doi.data?.mau?.id;
  check('đổi câu hỏi của mẫu đã dùng → trả banMoi: true và một mẫu MỚI',
    doi.status === 200 && doi.data?.banMoi === true && !!MOI && MOI !== DUNG, doi.data);
  check('mẫu mới mang danh sách câu hỏi mới, tên mới, cùng loại và lứa tuổi',
    doi.data?.dong?.length === 5 && doi.data?.mau?.ten === 'Mẫu bốn loại câu (2027)'
      && doi.data?.mau?.loai === 'hocky' && doi.data?.mau?.tuThang === 0 && doi.data?.mau?.denThang === 240, doi.data?.mau);
  check('mẫu mới có dòng mới (mã dòng khác bản cũ)',
    !(doi.data?.dong || []).some(d => (banCu?.dong || []).some(x => x.id === d.id)), doi.data?.dong?.map(d => d.id));
  const cu = (await req('GET', `/api/baocaohoctap/mau/${DUNG}`, { cookie: C.mbc_ht })).data;
  check('mẫu cũ bị tắt, vẫn còn đủ bốn câu hỏi cũ, và chỉ sang bản mới',
    cu?.mau?.active === false && cu?.dong?.length === 4 && cu?.mau?.thayBang === MOI, cu?.mau);
  const banSau = (await req('GET', `/api/baocaohoctap/ban/${ban.id}`, { cookie: GV })).data?.ban;
  check('báo cáo đã viết vẫn theo mẫu cũ', banSau?.mauId === DUNG, banSau?.mauId);
  check('báo cáo đã viết giữ nguyên câu hỏi và câu trả lời cũ',
    JSON.stringify((banSau?.dong || []).map(d => [d.tieuDe, d.chu])) === JSON.stringify((banCu?.dong || []).map(d => [d.tieuDe, d.chu])),
    (banSau?.dong || []).map(d => [d.tieuDe, d.chu]));
  check('ô lựa chọn của báo cáo cũ giữ danh sách lựa chọn cũ',
    JSON.stringify((banSau?.dong || []).find(d => d.kieu === 'chon')?.luaChon) === JSON.stringify(LUA_CHON_GOI_Y));
  const dsMac = (await req('GET', '/api/baocaohoctap/mau', { cookie: GV })).data?.mau || [];
  check('cô chỉ thấy bản mới trong danh sách chọn mẫu', dsMac.some(m => m.id === MOI) && !dsMac.some(m => m.id === DUNG), dsMac.map(m => m.ten));
  const dsHet = (await req('GET', '/api/baocaohoctap/mau?tatCa=1', { cookie: C.mbc_ht })).data?.mau || [];
  check('danh sách đầy đủ của quản trị vẫn còn bản cũ, ghi rõ đã có bản mới',
    dsHet.find(m => m.id === DUNG)?.thayBang === MOI, dsHet.find(m => m.id === DUNG));
  const suaCu = await req('PUT', `/api/baocaohoctap/mau/${DUNG}`, { cookie: C.mbc_ht, body: { dong: dongMoi.slice(0, 2) } });
  check('đổi câu hỏi của bản cũ đã có bản mới → 400, chỉ sang bản mới', suaCu.status === 400 && /bản mới/.test(suaCu.data?.error || ''), [suaCu.status, suaCu.data]);

  const chuaDung = await req('POST', '/api/baocaohoctap/mau', { cookie: C.mbc_ht, body: mauNho('Mẫu chưa ai dùng') });
  const CHUA = chuaDung.data?.mau?.id;
  const suaThang = await req('PUT', `/api/baocaohoctap/mau/${CHUA}`, { cookie: C.mbc_ht, body: {
    dong: [{ nhom: 'I', tieuDe: 'Lưu ý', kieu: 'chu' }, { nhom: 'I', tieuDe: 'Tự cất giày', kieu: 'chon', luaChon: LUA_CHON_GOI_Y }] } });
  check('mẫu chưa ai dùng thì sửa thẳng (cùng mã, không bản mới)',
    suaThang.status === 200 && suaThang.data?.mau?.id === CHUA && !suaThang.data?.banMoi && suaThang.data?.dong?.length === 2, suaThang.data);

  // =========================================================================
  console.log('\n[8] Excel: tải tệp mẫu, xem trước, lưu');
  const trong = await taiTep('/api/baocaohoctap/mau-excel', C.mbc_ql1);
  const trang = (t, ten) => (t.bang || []).find(b => b.ten === ten);
  check('quản lý cơ sở tải được tệp mẫu trống (.xlsx)', trong.status === 200 && /spreadsheetml/.test(trong.type), [trong.status, trong.type]);
  check('tệp có trang "Mẫu báo cáo" đúng năm cột',
    JSON.stringify(trang(trong, 'Mẫu báo cáo')?.hang?.[0]) === JSON.stringify(
      ['Phần', 'Câu hỏi', 'Loại câu hỏi', 'Các lựa chọn (cách nhau bằng dấu ;)', 'Góc kế hoạch (để trống được)']), trang(trong, 'Mẫu báo cáo')?.hang?.[0]);
  check('tệp trống có ví dụ đủ bốn loại câu hỏi',
    ['Trả lời ngắn', 'Trả lời dài', 'Lựa chọn', 'Thang mức độ'].every(k => (trang(trong, 'Mẫu báo cáo')?.hang || []).some(h => h[2] === k)),
    trang(trong, 'Mẫu báo cáo')?.hang);
  check('tệp có trang "Hướng dẫn"', (trang(trong, 'Hướng dẫn')?.hang || []).length > 3);
  const cuaMau = await taiTep(`/api/baocaohoctap/mau-excel?id=${MOI}`, C.mbc_ht);
  const hMoi = trang(cuaMau, 'Mẫu báo cáo')?.hang || [];
  check('tải tệp của một mẫu đang có: đủ câu hỏi, lựa chọn nối bằng dấu ;',
    hMoi.length === 6 && hMoi.some(h => h[1] === 'Tự xúc cơm' && h[2] === 'Lựa chọn' && h[3] === 'Đã làm được; Đang tập; Đang làm quen'), hMoi);
  check('góc kế hoạch ra bằng tên tiếng Việt, không lộ mã', hMoi.some(h => h[1] === 'Giác quan' && h[4] === 'Giác quan'), hMoi);
  check('mẫu không có → 404', (await taiTep('/api/baocaohoctap/mau-excel?id=khong-co', C.mbc_ht)).status === 404);

  const DAU = ['Phần', 'Câu hỏi', 'Loại câu hỏi', 'Các lựa chọn (cách nhau bằng dấu ;)', 'Góc kế hoạch (để trống được)'];
  const tepLoi = xlsx.ghi([{ ten: 'Mẫu báo cáo', dongTieuDe: true, hang: [DAU,
    ['I. TỰ PHỤC VỤ', 'Con thích gì', 'Trả lời ngắn', '', ''],
    ['I. TỰ PHỤC VỤ', 'Cô kể về bữa ăn', 'Đoạn văn', '', ''],   // tên kiểu Google Form vẫn được nhận
    ['II. VẬN ĐỘNG', 'Tự xúc cơm', 'Lựa chọn', 'Đã làm được; Đang tập; Cần thực hành thêm', ''],
    ['II. VẬN ĐỘNG', 'Giác quan', 'Thang mức độ', '', 'Giác quan'],
    ['II. VẬN ĐỘNG', 'Câu loại lạ', 'Trắc nghiệm', '', ''],
    ['II. VẬN ĐỘNG', 'Câu chữ chê', 'Lựa chọn', 'Đang tập; chua dat', ''],
    ['II. VẬN ĐỘNG', 'Câu một lựa chọn', 'Lựa chọn', 'Đang tập', ''],
  ] }]);
  const goi = { ten: 'Mẫu từ Excel', loai: 'thang', tuThang: 0, denThang: 72 };
  const xem = await req('POST', '/api/baocaohoctap/mau/nap-excel', { cookie: C.mbc_ql1, body: { ...goi, tep: dataUrl(tepLoi) } });
  check('xem trước: đọc được 4 câu hỏi hợp lệ', xem.status === 200 && xem.data?.cauHoi?.length === 4, [xem.status, xem.data]);
  check('xem trước: đúng bốn loại', JSON.stringify((xem.data?.cauHoi || []).map(c => c.kieu)) === JSON.stringify(['ngan', 'chu', 'chon', 'muc']), xem.data?.cauHoi);
  check('xem trước: góc kế hoạch gõ bằng tên được đổi đúng mã', (xem.data?.cauHoi || [])[3]?.gocLinhVuc === 'giac-quan', (xem.data?.cauHoi || [])[3]);
  const cb = xem.data?.canhBao || [];
  check('xem trước: cảnh báo ba hàng lỗi, ghi đúng số hàng', JSON.stringify(cb.map(c => c.hang)) === JSON.stringify([6, 7, 8]), cb);
  check('cảnh báo loại lạ nói rõ bốn loại app hiểu', /Trắc nghiệm/.test(cb[0]?.loi || '') && /Trả lời ngắn/.test(cb[0]?.loi || ''), cb[0]);
  check('cảnh báo chữ kiểu thất bại gợi ý chữ khác', /Đang tập/.test(cb[1]?.loi || '') && /Cần thực hành thêm/.test(cb[1]?.loi || ''), cb[1]);
  check('xem trước KHÔNG ghi gì',
    !((await req('GET', '/api/baocaohoctap/mau?tatCa=1', { cookie: C.mbc_ht })).data?.mau || []).some(m => m.ten === 'Mẫu từ Excel'));
  const luuLoi = await req('POST', '/api/baocaohoctap/mau/nap-excel', { cookie: C.mbc_ql1, body: { ...goi, tep: dataUrl(tepLoi), luu: true } });
  check('tệp còn hàng lỗi thì không lưu (400), nói số hàng cần sửa', luuLoi.status === 400 && /3 hàng/.test(luuLoi.data?.error || ''), [luuLoi.status, luuLoi.data]);

  const tepTot = xlsx.ghi([{ ten: 'Mẫu báo cáo', dongTieuDe: true, hang: [DAU,
    ['I. TỰ PHỤC VỤ', 'Con thích gì', 'Trả lời ngắn', '', ''],
    ['I. TỰ PHỤC VỤ', 'Cô kể về bữa ăn', 'Trả lời dài', '', ''],
    ['II. VẬN ĐỘNG', 'Tự xúc cơm', 'Lựa chọn', 'Đã làm được; Đang tập; Cần thực hành thêm', ''],
    ['II. VẬN ĐỘNG', 'Giác quan', 'thang muc do', '', 'giac-quan'],
  ] }]);
  const luuTot = await req('POST', '/api/baocaohoctap/mau/nap-excel', { cookie: C.mbc_ql1, body: { ...goi, tep: dataUrl(tepTot), luu: true } });
  check('quản lý cơ sở nạp Excel tạo được mẫu mới', luuTot.status === 200 && luuTot.data?.mau?.ten === 'Mẫu từ Excel', [luuTot.status, luuTot.data]);
  check('mẫu từ Excel có đủ bốn loại và lựa chọn',
    JSON.stringify((luuTot.data?.dong || []).map(d => d.kieu)) === JSON.stringify(['ngan', 'chu', 'chon', 'muc'])
      && JSON.stringify((luuTot.data?.dong || [])[2]?.luaChon) === JSON.stringify(LUA_CHON_GOI_Y), luuTot.data?.dong);

  // Nạp vào một mẫu ĐÃ DÙNG → đi qua đúng luật "lưu thành bản mới".
  const banMoiTep = xlsx.ghi([{ ten: 'Mẫu báo cáo', dongTieuDe: true, hang: [DAU,
    ['I', 'Một câu khác hẳn', 'Đoạn văn', '', ''],
  ] }]);
  await moBan('2027-01-01', '2027-06-30', MOI);
  const napDung = await req('POST', '/api/baocaohoctap/mau/nap-excel', { cookie: C.mbc_ht, body: { mauId: MOI, tep: dataUrl(banMoiTep), luu: true } });
  check('nạp Excel vào mẫu đã dùng → lưu thành bản mới, giữ tên/loại của mẫu',
    napDung.status === 200 && napDung.data?.banMoi === true && napDung.data?.mau?.id !== MOI
      && napDung.data?.mau?.ten === 'Mẫu bốn loại câu (2027)' && napDung.data?.mau?.loai === 'hocky', [napDung.status, napDung.data]);

  const hong = await req('POST', '/api/baocaohoctap/mau/nap-excel', { cookie: C.mbc_ht, body: { ...goi, tep: dataUrl(Buffer.from('đây không phải tệp excel')) } });
  check('tệp hỏng → 400 kèm câu tiếng Việt dễ hiểu', hong.status === 400 && /Không đọc được tệp/.test(hong.data?.error || ''), [hong.status, hong.data]);
  const thieu = await req('POST', '/api/baocaohoctap/mau/nap-excel', { cookie: C.mbc_ht, body: { ...goi } });
  check('không gửi tệp → 400', thieu.status === 400 && /Chưa nhận được tệp/.test(thieu.data?.error || ''), [thieu.status, thieu.data]);
  const khongCot = xlsx.ghi([{ ten: 'Trang 1', hang: [['Tên', 'Tuổi'], ['An', 3]] }]);
  const sai = await req('POST', '/api/baocaohoctap/mau/nap-excel', { cookie: C.mbc_ht, body: { ...goi, tep: dataUrl(khongCot) } });
  check('tệp không có cột "Câu hỏi" → 400, nhắc dùng tệp mẫu', sai.status === 400 && /Câu hỏi/.test(sai.data?.error || ''), [sai.status, sai.data]);
  const khongTen = await req('POST', '/api/baocaohoctap/mau/nap-excel', { cookie: C.mbc_ht, body: { loai: 'thang', tuThang: 0, denThang: 72, tep: dataUrl(tepTot), luu: true } });
  check('tạo mẫu mới từ Excel mà chưa đặt tên → 400', khongTen.status === 400, [khongTen.status, khongTen.data]);

  // =========================================================================
  console.log('\n[9] App vẫn đăng nhập được');
  const lai = await login('phuhuynh', '123456');
  check('gia đình đăng nhập được', lai.status === 200 && !!lai.cookie, lai.status);
  check('và mở được danh sách báo cáo của con', (await req('GET', '/api/baocaohoctap/cua-be?studentId=s1', { cookie: lai.cookie })).status === 200);
} catch (err) {
  check(`bài chạy hết không lỗi: ${err.message}`, false, err.stack);
} finally {
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
