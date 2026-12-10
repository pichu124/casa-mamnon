// Bài canh KHO MẪU CAMBRIDGE (góp ý 09/12 mục 14 — Đ281, U5).
//
// Chạy bằng:  node test/cambridge-kho-mau.test.mjs
//
// Văn phòng nạp tệp Word Letter for Parent / Weekly Plan của trường vào kho,
// sửa lại được từng tuần. Bài canh:
//   • chỉ văn phòng / quản lý cơ sở / ban giám hiệu mở được kho — Marketing, cô,
//     gia đình thì không;
//   • nạp nhiều tệp: XEM TRƯỚC không ghi gì, LƯU ghi cả lô; tệp hỏng không làm
//     hỏng các tệp còn lại;
//   • nạp lại cùng tệp KHÔNG nhân đôi; tuần văn phòng đã sửa tay được giữ
//     nguyên, trừ khi chọn "ghi đè";
//   • không có đường xoá: ẩn rồi hiện lại được.
//
// TỆP TỰ DỰNG, CHỮ TỰ VIẾT (như test/cambridge-doc-word.test.mjs). Chữ trong tệp
// thật của trường là của Cambridge — không chép vào kho mã.
import { createRequire } from 'node:module';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu,
  taoBoDem, taoReq, taoLogin, khoaVaoCoSo, datChucVu, batPhanHe,
} from './_chung.mjs';

const require = createRequire(import.meta.url);
const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell } = require('docx');
const { check, tongKet } = taoBoDem();

const p = (text, opt = {}) => new Paragraph({ ...opt, children: [new TextRun(text)] });
const o = (dong) => new TableCell({ children: (Array.isArray(dong) ? dong : [dong]).map(t => p(t)) });
const hang = (cacO) => new TableRow({ children: cacO.map(o) });
const dongGoi = async (children) => Packer.toBuffer(new Document({ sections: [{ children }] }));
const dataUrl = (buf) => `data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,${buf.toString('base64')}`;

// Weekly Plan: mỗi tuần một tiêu đề "Block n: … – Week m" + bảng môn.
async function keHoachTuan(ey, tuan, doi = {}) {
  const than = [p(`Cambridge Early Years ${ey} – Weekly Plan for Families`, { heading: HeadingLevel.TITLE })];
  for (const [b, w] of tuan) {
    const k = `${b}.${w}`;
    than.push(p(`Block ${b}: Pebble path – Week ${w}`, { heading: HeadingLevel.HEADING_1 }));
    than.push(new Table({
      rows: [
        hang(['', 'Talk Time', 'Number Fun']),
        hang(['Topic', `Pebbles ${k}`, `Count ${k}`]),
        hang(['What We Are Learning', doi[k] || `We roll pebbles ${k}.`, `We stack cups ${k}.`]),
        hang(['Key Vocabulary', 'roll, stop', 'one, two']),
        hang(['Home Links & Family Activities', ['• Roll a ball together.'], ['• Count stairs.']]),
      ],
    }));
  }
  return dongGoi(than);
}

// Letter: mỗi thư mở bằng "Block n, Week m" rồi từng môn.
async function thu(tuan) {
  const than = [];
  for (const [b, w] of tuan) {
    than.push(p('Dear parents and carers,'));
    than.push(p(`Block ${b}, Week ${w}`));
    than.push(p('Mathematics'));
    than.push(p(`This week we sorted leaves ${b}.${w}.`));
    than.push(p("You can support your child's learning by:"));
    than.push(p('• collecting three leaves.'));
    than.push(p(`Coming up! Block ${b}, Week ${w + 1}`));
    than.push(p('Many thanks!'));
  }
  return dongGoi(than);
}

const DIR = thuMucTam('cambridge-kho-mau');
sinhDuLieu(DIR);
batPhanHe(DIR, ['cambridge']);
const mk = {
  qt: taoQuanTri(DIR, 'Hiệu Trưởng KM', 'km_qt'),
  vp: taoQuanTri(DIR, 'Văn phòng KM', 'km_vp'),
  ql: taoQuanTri(DIR, 'Quản lý KM', 'km_ql'),
  mkt: taoQuanTri(DIR, 'Marketing KM', 'km_mkt'),
};
daDoiMatKhau(DIR, 'km_qt', 'km_vp', 'km_ql', 'km_mkt');
datChucVu(DIR, 'km_qt', 'hieu-truong');
datChucVu(DIR, 'km_vp', 'vanphong-coso');
khoaVaoCoSo(DIR, 'km_vp', 'cs1');
datChucVu(DIR, 'km_ql', 'quanly-coso');
khoaVaoCoSo(DIR, 'km_ql', 'cs2');
datChucVu(DIR, 'km_mkt', 'marketing');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8351), dir: DIR, env: { HEN_GIO_PHUT: '0' } });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

try {
  const QT = (await login('km_qt', mk.qt)).cookie;
  const VP = (await login('km_vp', mk.vp)).cookie;
  const QL = (await login('km_ql', mk.ql)).cookie;
  const MKT = (await login('km_mkt', mk.mkt)).cookie;
  const CO = (await login('giaovien', '123456')).cookie;
  const PH = (await login('phuhuynh', '123456')).cookie;
  check('đối chứng — đăng nhập đủ sáu vai', [QT, VP, QL, MKT, CO, PH].every(Boolean));

  const TUAN_WP = [[1, 1], [1, 2], [2, 1], [2, 2]];
  const tep = {
    wp1: { ten: 'EY1_Weekly_Plan.docx', buf: await keHoachTuan(1, TUAN_WP) },
    wp2: { ten: 'EY2_Weekly_Plan.docx', buf: await keHoachTuan(2, TUAN_WP) },
    wp3: { ten: 'EY3_Weekly_Plan.docx', buf: await keHoachTuan(3, TUAN_WP) },
    l1a: { ten: 'EY1_letters_block1.docx', buf: await thu([[1, 1], [1, 2]]) },
    l1b: { ten: 'EY1_letters_block2.docx', buf: await thu([[2, 1]]) },
    l2a: { ten: 'EY2_letters_block1.docx', buf: await thu([[1, 1], [1, 2]]) },
    l2b: { ten: 'EY2_letters_block2.docx', buf: await thu([[2, 1]]) },
    l3: { ten: 'EY3_letters.docx', buf: await thu([[1, 1]]) },
  };
  const SO_WP = 3 * TUAN_WP.length;     // 12
  const SO_THU = 2 + 1 + 2 + 1 + 1;     // 7
  const lo = Object.values(tep).map(t => ({ ten: t.ten, dataUrl: dataUrl(t.buf) }));
  const hong = { ten: 'EY2_letters_hong.docx', dataUrl: dataUrl(Buffer.alloc(0)) };
  const nap = (cookie, body) => req('POST', '/api/cambridge/kho-mau/nap-word', { cookie, body });
  const dem = async (loai) => (await req('GET', `/api/cambridge/kho-mau?loai=${loai}&an=1`, { cookie: QT })).data?.mau?.length;

  // =========================================================================
  console.log('\n[1] Ai mở được Kho mẫu');
  {
    for (const [ten, ck, ma] of [['ban giám hiệu', QT, 200], ['văn phòng cơ sở (khoá cơ sở 1)', VP, 200],
      ['quản lý cơ sở (khoá cơ sở 2)', QL, 200], ['Marketing', MKT, 403], ['cô', CO, 403], ['gia đình', PH, 403]]) {
      const r = await req('GET', '/api/cambridge/kho-mau', { cookie: ck });
      check(`${ten} → ${ma}`, r.status === ma, `${r.status} ${JSON.stringify(r.data).slice(0, 120)}`);
    }
    const mktNap = await nap(MKT, { tep: lo.slice(0, 1) });
    check('Marketing không nạp được tệp', mktNap.status === 403, mktNap.status);
    check('câu từ chối nói rõ kho dành cho ai', /văn phòng, quản lý cơ sở và ban giám hiệu/.test(mktNap.data?.error || ''), mktNap.data);
    const coSua = await req('POST', '/api/cambridge/kho-mau', { cookie: CO, body: { loai: 'cambridge' } });
    check('cô không thêm được mẫu', coSua.status === 403, coSua.status);
    const ds = async (ck) => (await req('GET', '/api/cambridge', { cookie: ck })).data?.quanLyMau;
    check('GET /api/cambridge: văn phòng có quanLyMau', (await ds(VP)) === true);
    check('Marketing, cô, gia đình thì không', (await ds(MKT)) === false && (await ds(CO)) === false && (await ds(PH)) === false);
  }

  // =========================================================================
  console.log('\n[2] Nạp 3 Weekly Plan + 5 Letter — XEM TRƯỚC không ghi gì');
  {
    const r = await nap(VP, { tep: [...lo, hong], luu: false });
    check('xem trước 200', r.status === 200, `${r.status} ${JSON.stringify(r.data).slice(0, 200)}`);
    check('chưa lưu', r.data?.luu === false);
    check(`đủ ${SO_WP + SO_THU} tuần mới`, r.data?.tong?.moi === SO_WP + SO_THU, r.data?.tong);
    const f = r.data?.tep || [];
    check('mỗi tệp một dòng kết quả', f.length === lo.length + 1, f.length);
    check('Weekly Plan EY1 → Cambridge Weekly Plan, lứa 3–4, 4 tuần',
      f[0]?.loai === 'cambridge' && f[0]?.lua === '3-4' && f[0]?.muc?.length === 4, f[0] && { ...f[0], muc: f[0].muc?.length });
    check('Letter EY3 → Letter for Parent, lứa 5–6', f[7]?.loai === 'thu-phu-huynh' && f[7]?.lua === '5-6', f[7]?.loai);
    check('tệp 0 byte: báo lỗi tiếng Việt cho riêng tệp ấy', typeof f[8]?.loi === 'string' && /Không mở được tệp/.test(f[8].loi), f[8]);
    check('mọi tuần đều ở trạng thái "moi"', f.slice(0, 8).every(x => x.muc.every(m => m.trangThai === 'moi')));
    check('xem trước KHÔNG ghi mẫu nào', (await dem('cambridge')) === 0 && (await dem('thu-phu-huynh')) === 0);
  }

  // =========================================================================
  console.log('\n[3] Lưu cả lô');
  let idB1T1 = '';
  {
    const r = await nap(VP, { tep: [...lo, hong], luu: true });
    check('lưu 200, luu = true', r.status === 200 && r.data?.luu === true, r.data?.tong);
    check(`${SO_WP} mẫu Weekly Plan`, (await dem('cambridge')) === SO_WP, await dem('cambridge'));
    check(`${SO_THU} mẫu Letter — tệp hỏng không làm hỏng tệp khác`, (await dem('thu-phu-huynh')) === SO_THU, await dem('thu-phu-huynh'));
    const ds = (await req('GET', '/api/cambridge/kho-mau?loai=cambridge&lua=3-4&soBlock=1', { cookie: VP })).data;
    check('lọc theo loại / lứa / block ra đúng 2 tuần', ds?.mau?.length === 2
      && ds.mau.every(m => m.lua === '3-4' && m.soBlock === 1 && m.loai === 'cambridge'), ds?.mau?.map(m => `${m.lua}/${m.soBlock}/${m.soTuan}`));
    const m = ds?.mau?.find(x => x.soTuan === 1);
    idB1T1 = m?.id || '';
    check('dòng danh sách: EY1, chủ đề block, tên các môn, nguồn Word, chưa sửa tay',
      m?.ey === 'EY1' && m?.chuDeBlock === 'Pebble path' && m?.monTen?.join('|') === 'Talk Time|Number Fun'
        && m?.nguon === 'word' && m?.daSuaTay === false && m?.tenTep === 'EY1_Weekly_Plan.docx', m);
    const ct = (await req('GET', `/api/cambridge/kho-mau/${idB1T1}`, { cookie: QL })).data;
    check('chi tiết mẫu: đủ chữ từng môn', ct?.mon?.[0]?.chuDe === 'Pebbles 1.1' && ct?.mon?.[0]?.hocGi === 'We roll pebbles 1.1.'
      && ct?.mon?.[0]?.tuVung === 'roll, stop' && ct?.mon?.[1]?.oNha === '• Count stairs.', ct?.mon);
    const thuDs = (await req('GET', '/api/cambridge/kho-mau?loai=thu-phu-huynh&lua=3-4&soBlock=1', { cookie: VP })).data?.mau || [];
    const thuCt = (await req('GET', `/api/cambridge/kho-mau/${thuDs[0]?.id}`, { cookie: VP })).data;
    check('Letter: học gì, ở nhà, và "Coming up" của cả thư',
      thuCt?.mon?.[0]?.hocGi === 'This week we sorted leaves 1.1.' && thuCt?.mon?.[0]?.oNha === '• collecting three leaves.'
        && thuCt?.sapToi === 'Block 1, Week 2', thuCt);
  }

  // =========================================================================
  console.log('\n[4] Nạp lại cùng tệp KHÔNG nhân đôi');
  {
    const r = await nap(QT, { tep: lo, luu: true });
    check('không mẫu mới, không cập nhật — mọi tuần "không đổi"',
      r.data?.tong?.moi === 0 && r.data?.tong?.capNhat === 0 && r.data?.tong?.giong === SO_WP + SO_THU, r.data?.tong);
    check('số mẫu giữ nguyên', (await dem('cambridge')) === SO_WP && (await dem('thu-phu-huynh')) === SO_THU);
    const trung = await nap(QT, { tep: [lo[0], lo[0]], luu: false });
    check('cùng một tệp hai lần trong một lượt → lần sau "trùng", bỏ qua', trung.data?.tong?.trung === TUAN_WP.length, trung.data?.tong);
  }

  // =========================================================================
  console.log('\n[5] Tuần đã sửa tay được giữ nguyên khi nạp lại, trừ khi chọn ghi đè');
  {
    const ct = (await req('GET', `/api/cambridge/kho-mau/${idB1T1}`, { cookie: VP })).data;
    const mon = ct.mon.map((x, i) => (i === 0 ? { ...x, hocGi: 'Văn phòng sửa lại câu này.' } : x));
    const sua = await req('PUT', `/api/cambridge/kho-mau/${idB1T1}`, { cookie: VP, body: { mon, chuDeBlock: 'Pebble path' } });
    check('sửa được một tuần', sua.status === 200 && sua.data?.daSuaTay === true && sua.data?.mon?.[0]?.hocGi === 'Văn phòng sửa lại câu này.', sua.data);
    check('sửa không đổi khoá của mẫu', sua.data?.soBlock === 1 && sua.data?.soTuan === 1 && sua.data?.lua === '3-4');

    // Trường gửi bản mới của tệp EY1: đổi chữ tuần 1.1 và 1.2.
    const moi = { ten: 'EY1_Weekly_Plan.docx', dataUrl: dataUrl(await keHoachTuan(1, TUAN_WP, { 1.1: 'New text 1.1.', 1.2: 'New text 1.2.' })) };
    const r = await nap(VP, { tep: [moi], luu: true });
    const tt = Object.fromEntries((r.data?.tep?.[0]?.muc || []).map(x => [`${x.soBlock}.${x.soTuan}`, x.trangThai]));
    check('tuần đã sửa tay → "giữ bản đã sửa tay"; tuần khác → "cập nhật"; còn lại "không đổi"',
      tt['1.1'] === 'giu-sua-tay' && tt['1.2'] === 'cap-nhat' && tt['2.1'] === 'giong', tt);
    const sau = (await req('GET', `/api/cambridge/kho-mau/${idB1T1}`, { cookie: VP })).data;
    check('chữ văn phòng sửa vẫn còn', sau?.mon?.[0]?.hocGi === 'Văn phòng sửa lại câu này.' && sau?.daSuaTay === true, sau?.mon?.[0]);

    const de = await nap(VP, { tep: [moi], luu: true, ghiDe: true });
    const tt2 = Object.fromEntries((de.data?.tep?.[0]?.muc || []).map(x => [`${x.soBlock}.${x.soTuan}`, x.trangThai]));
    check('chọn ghi đè → tuần đã sửa tay được cập nhật theo tệp', tt2['1.1'] === 'cap-nhat', tt2);
    const sau2 = (await req('GET', `/api/cambridge/kho-mau/${idB1T1}`, { cookie: VP })).data;
    check('và chữ là chữ của tệp, hết dấu "đã sửa tay"', sau2?.mon?.[0]?.hocGi === 'New text 1.1.' && sau2?.daSuaTay === false, sau2?.mon?.[0]);
    check('vẫn không nhân đôi', (await dem('cambridge')) === SO_WP);
  }

  // =========================================================================
  console.log('\n[6] Thêm mẫu bằng tay');
  let idTay = '';
  {
    const body = { loai: 'cambridge', lua: '5-6', soBlock: 5, soTuan: 1, chuDeBlock: 'Gió', mon: [{ ten: 'Talk Time', hocGi: 'Thổi chong chóng.' }] };
    const r = await req('POST', '/api/cambridge/kho-mau', { cookie: QL, body });
    idTay = r.data?.id || '';
    check('quản lý cơ sở thêm được mẫu', r.status === 201 && r.data?.nguon === 'tay' && r.data?.daSuaTay === true, r.data);
    const trung = await req('POST', '/api/cambridge/kho-mau', { cookie: QL, body });
    check('trùng khoá → 409, chỉ ra mẫu đã có', trung.status === 409 && trung.data?.id === idTay, trung.data);
    for (const [ten, sai] of [['không môn nào', { ...body, soTuan: 2, mon: [] }], ['lứa lạ', { ...body, lua: 'x' }],
      ['môn thiếu tên', { ...body, soTuan: 3, mon: [{ hocGi: 'a' }] }], ['tuần ngoài khoảng', { ...body, soTuan: 99 }]]) {
      const s = await req('POST', '/api/cambridge/kho-mau', { cookie: QL, body: sai });
      check(`${ten} → 400 tiếng Việt`, s.status === 400 && /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(s.data?.error || ''), s.data);
    }
  }

  // =========================================================================
  console.log('\n[7] Không có đường xoá — ẩn rồi hiện lại');
  {
    const an = await req('POST', `/api/cambridge/kho-mau/${idTay}/an`, { cookie: VP, body: {} });
    check('ẩn được', an.status === 200 && an.data?.active === false, an.data);
    const ds = (await req('GET', '/api/cambridge/kho-mau?loai=cambridge&lua=5-6', { cookie: VP })).data;
    check('mặc định không liệt kê mẫu ẩn, nhưng đếm được', !ds?.mau?.some(m => m.id === idTay) && ds?.soAn === 1, ds?.soAn);
    const ca = (await req('GET', '/api/cambridge/kho-mau?loai=cambridge&lua=5-6&an=1', { cookie: VP })).data;
    check('hỏi kèm mẫu ẩn thì thấy, đánh dấu đang ẩn', ca?.mau?.some(m => m.id === idTay && m.active === false));
    const hien = await req('POST', `/api/cambridge/kho-mau/${idTay}/an`, { cookie: VP, body: { an: false } });
    check('hiện lại được', hien.status === 200 && hien.data?.active === true);
    const xoa = await req('DELETE', `/api/cambridge/kho-mau/${idTay}`, { cookie: QT });
    check('không có đường DELETE', xoa.status === 404 || xoa.status === 405, xoa.status);
    check('mẫu vẫn còn', (await req('GET', `/api/cambridge/kho-mau/${idTay}`, { cookie: QT })).status === 200);
  }

  // =========================================================================
  // Phản hồi 10/12: Letter tuần ôn tập bị dồn vào thư trước, đoạn mở đầu thư
  // bị bỏ. Đoạn mở đầu nằm ở bảng phụ `cambridge_mau_loi_mo`.
  console.log('\n[8] Letter: tuần ôn tập thành mẫu riêng, đoạn mở đầu được giữ, sửa được');
  {
    const tepOn = async (moDau) => dongGoi([
      p('Dear parents and carers,'), p('Block 4, Week 5'),
      p('Mathematics'), p('This week we hopped 4.5.'), p("You can support your child's learning by:"), p('• hopping.'),
      p('Coming up! Block 4, Week 6 – Review week'), p('Many thanks!'),
      p('Dear parents and carers,'), p('Block 4, Week 6 – Review week'), p(moDau),
      p('Mathematics'), p('This week we looked back 4.6.'), p("You can support your child's learning by:"), p('• looking back.'),
      p('Many thanks!'),
      p('Dear parents and carers,'), p('Block 4 Week 7 (Review week)'),
      p('Mathematics'), p('This week we looked back again 4.7.'), p("You can support your child's learning by:"), p('• again.'),
      p('Many thanks!'),
    ]);
    const t = { ten: 'EY2_letters_block4.docx', dataUrl: dataUrl(await tepOn('Invented review intro 4.6.')) };
    const r = await nap(VP, { tep: [t], luu: true });
    const muc = r.data?.tep?.[0]?.muc || [];
    check('ba thư → ba mẫu mới (tuần ôn không bị dồn)',
      muc.map(x => `${x.soBlock}.${x.soTuan}:${x.trangThai}:${x.soMon}`).join(' ') === '4.5:moi:1 4.6:moi:1 4.7:moi:1', muc);
    check('tuần 6 và 7 là tuần ôn', muc.filter(x => x.laOnTap).map(x => x.soTuan).join(',') === '6,7', muc.map(x => x.laOnTap));
    const ds = (await req('GET', '/api/cambridge/kho-mau?loai=thu-phu-huynh&lua=4-5&soBlock=4', { cookie: VP })).data?.mau || [];
    const id6 = ds.find(x => x.soTuan === 6)?.id;
    const id5 = ds.find(x => x.soTuan === 5)?.id;
    const ct6 = (await req('GET', `/api/cambridge/kho-mau/${id6}`, { cookie: VP })).data;
    check('chi tiết mẫu tuần 6: có đoạn mở đầu, đoạn ấy không lọt vào môn',
      ct6?.loiMo === 'Invented review intro 4.6.' && ct6?.laOnTap === true && ct6?.mon?.[0]?.hocGi === 'This week we looked back 4.6.', ct6);
    const ct5 = (await req('GET', `/api/cambridge/kho-mau/${id5}`, { cookie: VP })).data;
    check('thư không có đoạn mở đầu → loiMo rỗng', ct5?.loiMo === '', ct5?.loiMo);
    check('"Coming up" giữ chữ Review week', ct5?.sapToi === 'Block 4, Week 6 – Review week', ct5?.sapToi);

    const lai = await nap(VP, { tep: [t], luu: true });
    check('nạp lại y nguyên → cả ba "không đổi"', lai.data?.tong?.giong === 3 && lai.data?.tong?.capNhat === 0, lai.data?.tong);
    const doi = { ten: t.ten, dataUrl: dataUrl(await tepOn('Changed intro 4.6.')) };
    const lai2 = await nap(VP, { tep: [doi], luu: true });
    const tt = Object.fromEntries((lai2.data?.tep?.[0]?.muc || []).map(x => [x.soTuan, x.trangThai]));
    check('chỉ đổi đoạn mở đầu → tuần ấy "cập nhật", tuần khác "không đổi"',
      tt[6] === 'cap-nhat' && tt[5] === 'giong' && tt[7] === 'giong', tt);
    check('đoạn mở đầu mới được ghi',
      (await req('GET', `/api/cambridge/kho-mau/${id6}`, { cookie: VP })).data?.loiMo === 'Changed intro 4.6.');

    const sua = await req('PUT', `/api/cambridge/kho-mau/${id6}`, { cookie: VP, body: { mon: ct6.mon } });
    check('sửa mẫu mà không gửi loiMo → đoạn mở đầu giữ nguyên', sua.status === 200 && sua.data?.loiMo === 'Changed intro 4.6.', sua.data?.loiMo);
    const sua2 = await req('PUT', `/api/cambridge/kho-mau/${id6}`, { cookie: VP, body: { mon: ct6.mon, loiMo: 'Văn phòng viết lại đoạn mở đầu.' } });
    check('sửa đoạn mở đầu từ màn hình', sua2.data?.loiMo === 'Văn phòng viết lại đoạn mở đầu.', sua2.data?.loiMo);
    const sua3 = await req('PUT', `/api/cambridge/kho-mau/${id6}`, { cookie: VP, body: { mon: ct6.mon, loiMo: '' } });
    check('xoá trắng đoạn mở đầu được', sua3.data?.loiMo === '', sua3.data?.loiMo);
    const tay = await req('POST', '/api/cambridge/kho-mau', {
      cookie: QL, body: { loai: 'thu-phu-huynh', lua: '5-6', soBlock: 6, soTuan: 1, loiMo: 'Lời chào đầu năm.', mon: [{ ten: 'Mathematics', hocGi: 'a' }] },
    });
    check('thêm mẫu Letter bằng tay kèm đoạn mở đầu', tay.status === 201 && tay.data?.loiMo === 'Lời chào đầu năm.', tay.data);
  }
} finally {
  await sv.dung();
  donThuMucTam(DIR);
}

tongKet('Kho mẫu Cambridge');
