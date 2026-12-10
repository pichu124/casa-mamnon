// ĐỌC TỆP WORD MẪU CỦA TRƯỜNG CHO KHO MẪU CAMBRIDGE (góp ý 09/12, mục 14).
//
// Chỉ có hàm thuần — không đường dẫn API, không đọc ghi cơ sở dữ liệu. Bên gọi
// (routes.js) tự kiểm quyền rồi mới đưa bộ đệm tệp vào đây.
//
// Hai mẫu trường đang dùng (EY1 → 3–4, EY2 → 4–5, EY3 → 5–6):
//
//   • "Weekly Plan for Families" (loai 'cambridge'): mỗi tuần một tiêu đề
//     "Block n: <chủ đề> – Week m" (tuần ôn có "(Review)") rồi một bảng: hàng
//     đầu là tên môn, các hàng Topic / What We Are Learning / Key Vocabulary /
//     Home Links & Family Activities.
//   • "Letter for Parent" (loai 'thu-phu-huynh'): mỗi thư mở bằng "Block n,
//     Week m", rồi từng môn: đoạn "This week …" (học gì), câu "You can support
//     your child's learning by:" và các gạch đầu dòng (ở nhà), cuối thư
//     "Coming up! Block n, Week m" và có thể "A special request …".
//
// Nhận dạng theo CHỮ trước, kiểu đoạn (EarlyYearsBoldText, EarlyYearsbulletedtext…)
// chỉ là gợi ý thêm — trường mở tệp ra sửa rồi lưu lại là kiểu đoạn có thể mất.
//
// Mọi lỗi trả `{ loi }` bằng câu tiếng Việt cho văn phòng đọc, không bao giờ ném.
const { docZip } = require('../../lib/xlsx');

const TOI_DA_TEP = 10 * 1024 * 1024;   // tệp mẫu thật ~60 KB
const TOI_DA_MUC = 120;                // 5 block × 7 tuần = 35; thư tối đa vài chục
const TOI_DA_MON = 8;
const TOI_DA_CHU = 4000;               // mỗi ô chữ

const LUA_THEO_EY = { 1: '3-4', 2: '4-5', 3: '5-6' };

const LOI_HONG = 'Không mở được tệp này. Tệp có thể bị hỏng hoặc chưa tải xong — mở bằng Word, lưu lại dạng .docx rồi nạp lại.';
const LOI_MAU = 'Tệp không theo mẫu Weekly Plan for Families hay Letter for Parent của Cambridge. Kiểm tra lại tệp rồi nạp lại.';
const LOI_LUA = 'Không biết tệp này của lứa nào. Đặt tên tệp có EY1, EY2 hoặc EY3 (EY1 là 3–4 tuổi, EY2 là 4–5 tuổi, EY3 là 5–6 tuổi) rồi nạp lại.';

// ---------------------------------------------------------------------------
// Đọc XML của Word
// ---------------------------------------------------------------------------
// Mã ký tự ngoài bảng Unicode (tệp bị sửa tay) thì bỏ, không để fromCodePoint ném.
const kyTu = (n) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '');
const giaiMa = (s) => s
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&#(\d{1,8});/g, (_, n) => kyTu(Number(n)))
  .replace(/&#x([0-9a-f]{1,6});/gi, (_, n) => kyTu(parseInt(n, 16)))
  .replace(/&amp;/g, '&');

function chuDoan(xml) {
  let s = '';
  for (const m of xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:tab\/>|<w:br\/>|<w:cr\/>/g)) {
    if (m[1] !== undefined) s += giaiMa(m[1]);
    else s += m[0] === '<w:tab/>' ? ' ' : '\n';
  }
  return s.replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').trim();
}

function doan(xml) {
  return {
    loai: 'p',
    kieu: (xml.match(/<w:pStyle w:val="([^"]*)"/) || [])[1] || '',
    dauDong: xml.includes('<w:numPr>'),
    chu: chuDoan(xml),
  };
}

// Vị trí thẻ đóng </w:tbl> khớp với <w:tbl> ở `tu` (bảng lồng trong ô).
function cuoiBang(xml, tu) {
  const re = /<w:tbl>|<\/w:tbl>/g;
  re.lastIndex = tu;
  let sau = 0;
  for (let m = re.exec(xml); m; m = re.exec(xml)) {
    sau += m[0] === '<w:tbl>' ? 1 : -1;
    if (sau === 0) return re.lastIndex;
  }
  return xml.length;
}

// Một ô: các đoạn nối bằng xuống dòng; đoạn đánh số tự động thành "• ".
function chuO(xml) {
  return (xml.match(/<w:p\b[^>]*>[\s\S]*?<\/w:p>/g) || [])
    .map(doan)
    .filter(d => d.chu)
    .map(d => (d.dauDong ? dauDong(d.chu) : d.chu))
    .join('\n');
}

function bang(xml) {
  const hang = (xml.match(/<w:tr\b[^>]*>[\s\S]*?<\/w:tr>/g) || [])
    .map(tr => (tr.match(/<w:tc>[\s\S]*?<\/w:tc>/g) || []).map(chuO));
  return { loai: 'bang', hang };
}

// Thân tài liệu thành dãy đoạn và bảng ở tầng ngoài cùng, theo thứ tự.
function thanTaiLieu(xml) {
  const ra = [];
  const re = /<w:tbl>|<w:p\b[^>]*\/>|<w:p\b[^>]*>/g;
  for (let m = re.exec(xml); m; m = re.exec(xml)) {
    if (m[0] === '<w:tbl>') {
      const cuoi = cuoiBang(xml, m.index);
      ra.push(bang(xml.slice(m.index, cuoi)));
      re.lastIndex = cuoi;
    } else if (!m[0].endsWith('/>')) {
      const cuoi = xml.indexOf('</w:p>', re.lastIndex);
      if (cuoi < 0) break;
      ra.push(doan(xml.slice(m.index, cuoi)));
      re.lastIndex = cuoi + 6;
    }
  }
  return ra;
}

// ---------------------------------------------------------------------------
// Tiện ích chữ
// ---------------------------------------------------------------------------
const cat = (s) => (s.length > TOI_DA_CHU ? `${s.slice(0, TOI_DA_CHU - 1)}…` : s);
const dauDong = (s) => `• ${s.replace(/^[•●◦▪\-–]\s*/, '')}`;
const noi = (a, b) => (a ? (b ? `${a}\n${b}` : a) : b);
// "Coming up!" của thư là của CẢ THƯ, không của môn nào — nằm ở `muc[].sapToi`.
// `mon[].sapToi` giữ rỗng cho đủ khung, để màn sửa từng tuần thêm sau nếu cần.
const monRong = (ten) => ({ ten, chuDe: '', hocGi: '', tuVung: '', oNha: '', sapToi: '' });

function luaTu(chu, tenTep) {
  const trongChu = chu.match(/Early\s+Years\s+([123])\b/i);
  const theoTen = String(tenTep || '').match(/(?:^|[^a-z0-9])EY[\s_-]*([123])(?![0-9])|Early[\s_-]*Years[\s_-]*([123])(?![0-9])/i);
  const a = trongChu ? LUA_THEO_EY[trongChu[1]] : '';
  const b = theoTen ? LUA_THEO_EY[theoTen[1] || theoTen[2]] : '';
  return { lua: a || b, lech: !!(a && b && a !== b) };
}

// ---------------------------------------------------------------------------
// Mẫu 1 — Weekly Plan for Families
// ---------------------------------------------------------------------------
const TIEU_DE_TUAN = /^Block\s+(\d{1,2})\s*[:.]\s*(.*?)\s*[–—-]\s*Week\s+(\d{1,2})\b\s*(\(\s*Review\s*\))?/i;

function hangSang(nhan) {
  const n = nhan.toLowerCase();
  if (/^topic/.test(n)) return 'chuDe';
  if (/learning/.test(n)) return 'hocGi';
  if (/vocabulary/.test(n)) return 'tuVung';
  if (/home|family/.test(n)) return 'oNha';
  return '';
}

function docKeHoachTuan(than, canhBao) {
  const muc = [];
  let hienTai = null;
  for (const k of than) {
    if (k.loai === 'p') {
      const m = k.chu.match(TIEU_DE_TUAN);
      if (m) {
        hienTai = {
          soBlock: Number(m[1]), soTuan: Number(m[3]), chuDeBlock: cat(m[2]),
          laOnTap: !!m[4], mon: [], sapToi: '',
        };
        muc.push(hienTai);
      }
      continue;
    }
    if (!hienTai || hienTai.mon.length) continue;
    const [dau, ...cacHang] = k.hang;
    if (!dau || dau.length < 2) continue;
    const mon = dau.slice(1).map(t => monRong(cat(t.replace(/\s+/g, ' '))));
    for (const h of cacHang) {
      const truong = hangSang(h[0] || '');
      if (!truong) continue;
      mon.forEach((x, i) => { x[truong] = cat(h[i + 1] || ''); });
    }
    hienTai.mon = mon.filter(x => x.ten).slice(0, TOI_DA_MON);
    if (mon.filter(x => x.ten).length > TOI_DA_MON) {
      canhBao.push(`Block ${hienTai.soBlock} · Tuần ${hienTai.soTuan}: chỉ lấy ${TOI_DA_MON} môn đầu.`);
    }
  }
  for (const x of muc) {
    if (!x.mon.length) canhBao.push(`Block ${x.soBlock} · Tuần ${x.soTuan}: không thấy bảng các môn.`);
  }
  return muc;
}

// ---------------------------------------------------------------------------
// Mẫu 2 — Letter for Parent
// ---------------------------------------------------------------------------
// Tiêu đề một thư. Tệp thật của trường có ba kiểu (phản hồi 10/12):
//   "Block 1, Week 1" · "Block 1, Week 6 – Review week" · "Block 1, Week 6 (Review week)"
// và có chỗ quên dấu phẩy: "Block 2 Week 5". Nhận cả bốn; đuôi "Review" → tuần ôn.
// Nhận hẹp hơn là thư ấy lặng lẽ dồn vào thư liền trước (một thư 8 môn).
const DAU_THU = /^Block\s+(\d{1,2})\s*,?\s*Week\s+(\d{1,2})\s*([–—-]\s*Review(?:\s+week)?|\(\s*Review(?:\s+week)?\s*\))?\s*$/i;
const SAP_TOI = /^Coming\s+up!?\s*(.*)$/i;
const NHO_THEM = /^A\s+special\s+request\b/i;
// Có thư lỡ đặt kiểu gạch đầu dòng cho cả đoạn "This week …" — đoạn ấy vẫn là phần học gì.
const THIS_WEEK = /^This\s+week\b/i;
const O_NHA = /^You\s+can\s+support\s+your\s+child.?s\s+learning/i;
const BO_QUA = /^(Dear\s+parents|Many\s+thanks)/i;
const TEN_MON = /^((ESL|FLE)\s+)?Communication\s+(and|&)\s+Language(\s*\(ESL\))?$|^Mathematics$|^Maths$|^Let.?s\s+Explore$|^Personal,?\s+Social|^Physical\s+Development$|^Creative\b|^Wellbeing$/i;

function laTenMon(k) {
  if (k.chu.length > 60 || /[:.!?]$/.test(k.chu)) return false;
  return TEN_MON.test(k.chu) || /BoldText/i.test(k.kieu);
}
const laDauDong = (k) => k.dauDong || /bullet/i.test(k.kieu) || /^[•●◦▪]\s/.test(k.chu);

function docThu(than, canhBao) {
  const muc = [];
  let thu = null;
  let mon = null;
  let che = '';   // 'hocGi' | 'oNha' | 'sapToi' | ''
  for (const k of than) {
    if (k.loai !== 'p' || !k.chu) continue;
    const chu = k.chu.split('\n').join(' ');
    const dau = chu.match(DAU_THU);
    if (dau) {
      thu = { soBlock: Number(dau[1]), soTuan: Number(dau[2]), chuDeBlock: '', laOnTap: !!dau[3], loiMo: '', mon: [], sapToi: '' };
      muc.push(thu);
      mon = null; che = '';
      continue;
    }
    if (!thu) continue;
    if (BO_QUA.test(chu)) { che = ''; continue; }
    const sap = chu.match(SAP_TOI);
    if (sap) { thu.sapToi = cat(noi(thu.sapToi, sap[1].trim())); che = 'sapToi'; continue; }
    if (NHO_THEM.test(chu)) { thu.sapToi = cat(noi(thu.sapToi, chu)); che = 'sapToi'; continue; }
    if (che !== 'sapToi' && laTenMon(k)) {
      if (thu.mon.length >= TOI_DA_MON) { thu.quaMon = true; che = ''; mon = null; continue; }
      mon = monRong(cat(chu));
      thu.mon.push(mon);
      che = 'hocGi';
      continue;
    }
    const dong = laDauDong(k) && !THIS_WEEK.test(chu) ? dauDong(chu) : chu;
    if (che === 'sapToi') { thu.sapToi = cat(noi(thu.sapToi, dong)); continue; }
    // Đoạn mở đầu thư — sau tiêu đề, TRƯỚC MÔN ĐẦU TIÊN (tuần đầu năm, tuần ôn).
    // Hỏi `thu.mon.length`, không hỏi `mon`: quá 8 môn thì `mon` cũng về null,
    // và chữ thừa (thường là thư sau bị dồn vào) không được hiện ở đầu thư.
    if (!thu.mon.length) { thu.loiMo = cat(noi(thu.loiMo, dong)); continue; }
    if (!mon) continue;
    if (O_NHA.test(chu)) { che = 'oNha'; continue; }
    if (che === 'oNha') mon.oNha = cat(noi(mon.oNha, dong));
    else if (che === 'hocGi') mon.hocGi = cat(noi(mon.hocGi, dong));
  }
  for (const x of muc) {
    if (!x.mon.length) canhBao.push(`Block ${x.soBlock} · Tuần ${x.soTuan}: thư không có phần nào theo môn.`);
    if (x.quaMon) {
      canhBao.push(`Block ${x.soBlock} · Tuần ${x.soTuan}: thư có hơn ${TOI_DA_MON} môn — chỉ lấy ${TOI_DA_MON} môn đầu. `
        + 'Thường là thư tuần sau bị dồn vào vì tiêu đề tuần viết khác mẫu; mở tệp kiểm tra dòng "Block …, Week …".');
    }
    delete x.quaMon;
  }
  return muc;
}

// ---------------------------------------------------------------------------
// docTepMau(buffer, tenTep)
//   → { loai: 'cambridge'|'thu-phu-huynh', lua, muc: [...], canhBao: [...] }
//   → { loi: '<câu tiếng Việt>' }
// ---------------------------------------------------------------------------
function docTepMau(buffer, tenTep) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return { loi: LOI_HONG };
  if (buffer.length > TOI_DA_TEP) return { loi: 'Tệp quá lớn. Tệp mẫu Cambridge thường chỉ vài trăm KB — kiểm tra lại tệp rồi nạp lại.' };
  let xml;
  try {
    const xmlTep = docZip(buffer).doc('word/document.xml');
    if (!xmlTep) return { loi: LOI_HONG };
    xml = xmlTep.toString('utf8');
  } catch (_) {
    return { loi: LOI_HONG };
  }
  const i = xml.indexOf('<w:body');
  const than = thanTaiLieu(i < 0 ? xml : xml.slice(i));
  const canhBao = [];
  const tatCaChu = than.filter(k => k.loai === 'p').slice(0, 20).map(k => k.chu).join('\n');

  let loai = '';
  let muc = [];
  if (than.some(k => k.loai === 'p' && TIEU_DE_TUAN.test(k.chu)) && than.some(k => k.loai === 'bang')) {
    loai = 'cambridge';
    muc = docKeHoachTuan(than, canhBao);
  } else if (than.some(k => k.loai === 'p' && DAU_THU.test(k.chu.split('\n').join(' ')))) {
    loai = 'thu-phu-huynh';
    muc = docThu(than, canhBao);
  }
  muc = muc.filter(x => x.mon.length);
  if (!loai || !muc.length) return { loi: LOI_MAU };

  const { lua, lech } = luaTu(tatCaChu, tenTep);
  if (!lua) return { loi: LOI_LUA };
  if (lech) canhBao.push('Tên tệp và tiêu đề trong tệp ghi hai lứa khác nhau — đã lấy theo tiêu đề trong tệp.');

  const daCo = new Set();
  muc = muc.filter((x) => {
    const k = `${x.soBlock}|${x.soTuan}`;
    if (daCo.has(k)) { canhBao.push(`Block ${x.soBlock} · Tuần ${x.soTuan} xuất hiện hai lần — giữ bản đầu.`); return false; }
    daCo.add(k);
    return true;
  });
  if (muc.length > TOI_DA_MUC) {
    canhBao.push(`Tệp có ${muc.length} tuần — chỉ lấy ${TOI_DA_MUC} tuần đầu.`);
    muc = muc.slice(0, TOI_DA_MUC);
  }
  return { loai, lua, muc, canhBao };
}

module.exports = { docTepMau };
