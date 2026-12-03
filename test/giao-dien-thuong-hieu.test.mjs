// Bài canh bộ nhận diện Casa trong giao diện app (Đ274). Không cần trình duyệt.
//
// Chạy bằng:  node test/giao-dien-thuong-hieu.test.mjs
//
// VÌ SAO CÓ BÀI NÀY
//
// Đ274 đổi màu app sang bộ nhận diện của website trường (navy #23265A, nền kem,
// chữ Barlow tự lưu). Màu đặt hết ở token trong `:root` của public/css/app.css,
// nên một lần chỉnh token sau này có thể lặng lẽ làm chữ phụ nhạt dưới mức đọc
// được, hay chữ trên nút chính chìm vào nền — ở nền tối càng dễ sót vì ít ai mở.
// Bài này đọc thẳng token của cả nền sáng lẫn nền tối và tính tỉ lệ tương phản
// theo WCAG 2.x cho các cặp chữ/nền chính: ≥ 4.5 cho chữ, ≥ 3 cho viền ô nhập.
//
// Thêm nữa: phông phải nằm trong app (không gọi Google Fonts — cô dùng ở chỗ
// mạng yếu, và mỗi lần gọi là lộ địa chỉ máy ra dịch vụ ngoài), và tên app
// không đổi theo giao diện.
import fs from 'fs';
import path from 'path';
import { GOC, taoBoDem } from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const doc = (t) => fs.readFileSync(path.join(GOC, t), 'utf8');
const css = doc('public/css/app.css');

// --- Đọc token -------------------------------------------------------------
function khoiSau(chuoi, batDau) {
  // Trả về nội dung giữa cặp ngoặc nhọn bắt đầu ở vị trí `batDau` (là '{').
  let sau = 0;
  for (let i = batDau; i < chuoi.length; i++) {
    if (chuoi[i] === '{') sau++;
    else if (chuoi[i] === '}' && --sau === 0) return chuoi.slice(batDau + 1, i);
  }
  return '';
}
function docToken(khoi) {
  const m = {};
  for (const [, ten, gt] of khoi.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) m[ten] = gt.trim();
  return m;
}
const viTriRoot = css.search(/^:root\s*\{/m);
const sang = docToken(khoiSau(css, css.indexOf('{', viTriRoot)));
const viTriToi = css.search(/@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{/);
const toiRieng = viTriToi >= 0 ? docToken(khoiSau(css, css.indexOf(':root', viTriToi) + css.slice(css.indexOf(':root', viTriToi)).indexOf('{'))) : {};
const toi = { ...sang, ...toiRieng };

function giaTri(bang, ten, sauToiDa = 5) {
  let v = bang[ten];
  for (let i = 0; v && i < sauToiDa; i++) {
    const m = v.match(/^var\(--([\w-]+)\)$/);
    if (!m) break;
    v = bang[m[1]];
  }
  return v;
}
function rgb(hex) {
  const m = String(hex || '').match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].replace(/./g, c => c + c) : m[1];
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
}
function doSang([r, g, b]) {
  const k = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * k(r) + 0.7152 * k(g) + 0.0722 * k(b);
}
function tiLe(a, b) {
  const [x, y] = [doSang(a), doSang(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
const mau = (bang, tenHoacHex) => rgb(tenHoacHex.startsWith('#') ? tenHoacHex : giaTri(bang, tenHoacHex));

// ===========================================================================
console.log('\n[1] Đọc được token của cả hai nền');
{
  check('tìm thấy :root của nền sáng với các token chính',
    ['primary', 'on-primary', 'bg', 'surface', 'text', 'muted', 'vien-o-nhap'].every(t => rgb(giaTri(sang, t))),
    Object.keys(sang).length);
  check('tìm thấy khối :root của nền tối (app giữ chế độ nền tối)',
    ['bg', 'surface', 'text', 'muted', 'primary', 'on-primary'].every(t => toiRieng[t]), Object.keys(toiRieng));
  check('màu chính nền sáng là navy của thương hiệu #23265a', giaTri(sang, 'primary') === '#23265a', giaTri(sang, 'primary'));
  check('nền trang là kem ấm #fbf8f3 như website', giaTri(sang, 'bg') === '#fbf8f3', giaTri(sang, 'bg'));
  check('không còn tím cũ #4f46e5 trong app.css', !/#4f46e5/i.test(css));
}

// ===========================================================================
// [chữ, nền, ngưỡng, ghi chú]
const CAP = [
  ['text', 'bg', 4.5], ['text', 'surface', 4.5], ['text', 'bg-2', 4.5], ['text', 'surface-2', 4.5],
  ['text-2', 'bg', 4.5], ['text-2', 'surface', 4.5], ['text-2', 'bg-2', 4.5],
  ['muted', 'bg', 4.5], ['muted', 'surface', 4.5], ['muted', 'bg-2', 4.5], ['muted', 'surface-2', 4.5],
  ['tieu-de', 'bg', 4.5], ['tieu-de', 'surface', 4.5],
  // liên kết, chữ nút viền, tab đang chọn
  ['primary', 'surface', 4.5], ['primary', 'bg', 4.5], ['primary', 'bg-2', 4.5],
  ['primary-600', 'primary-tint', 4.5], ['primary', 'primary-tint', 4.5],
  // chữ trên nút chính (thường và khi rê chuột)
  ['on-primary', 'primary', 4.5], ['on-primary', 'primary-600', 4.5],
  // viền ô nhập phải nhìn thấy được trên thẻ và trên nền trang
  ['vien-o-nhap', 'surface', 3], ['vien-o-nhap', 'bg', 3], ['vien-o-nhap', 'bg-2', 3],
  // chữ trạng thái trên nền nhạt của nó (huy hiệu, nút mềm) và trên thẻ
  ['success', 'success-tint', 4.5], ['danger', 'danger-tint', 4.5],
  ['warning', 'warning-tint', 4.5], ['info', 'info-tint', 4.5],
  ['success', 'surface', 4.5], ['danger', 'surface', 4.5], ['warning', 'surface', 4.5], ['info', 'surface', 4.5],
  // phần đầu navy: chữ trắng và chữ phụ
  ['#ffffff', 'nen-dau', 4.5], ['chu-tren-dau-phu', 'nen-dau', 4.5],
  ['#ffffff', 'mau-dem', 4.5],
];
const bangTuongPhan = [];
for (const [ten, bang] of [['sáng', sang], ['tối', toi]]) {
  console.log(`\n[2-${ten}] Tương phản WCAG AA — nền ${ten}`);
  for (const [chu, nen, nguong] of CAP) {
    const a = mau(bang, chu), b = mau(bang, nen);
    const r = a && b ? tiLe(a, b) : 0;
    bangTuongPhan.push(`${ten}\t${chu} / ${nen}\t${r.toFixed(2)}`);
    check(`${chu} trên ${nen} ≥ ${nguong}:1 (đo được ${r.toFixed(2)})`, a && b && r >= nguong,
      { chu: giaTri(bang, chu) || chu, nen: giaTri(bang, nen) || nen });
  }
}
console.log('\n[2b] Viền nút phụ (.btn.outline) pha từ màu chính và màu thẻ');
{
  const m = css.match(/\.btn\.outline\s*\{[^}]*border-color:\s*color-mix\(in srgb, var\(--primary\) (\d+)%, var\(--surface\)\)/);
  check('đọc được tỉ lệ pha của viền nút phụ', !!m);
  const t = m ? Number(m[1]) / 100 : 0;
  for (const [ten, bang] of [['sáng', sang], ['tối', toi]]) {
    const p = mau(bang, 'primary'), s = mau(bang, 'surface');
    const pha = p && s ? p.map((c, i) => Math.round(c * t + s[i] * (1 - t))) : null;
    const r = pha ? tiLe(pha, s) : 0;
    bangTuongPhan.push(`${ten}\tviền nút phụ / surface\t${r.toFixed(2)}`);
    check(`nền ${ten}: viền nút phụ trên thẻ ≥ 3:1 (đo được ${r.toFixed(2)})`, r >= 3, pha);
  }
}
if (process.env.IN_BANG) console.log('\n' + bangTuongPhan.join('\n'));

// ===========================================================================
console.log('\n[3] Hộp báo nổi: chữ trắng trên nền màu viết cứng');
for (const lop of ['success', 'error']) {
  const m = css.match(new RegExp(`\\.toast\\.${lop}\\s*\\{\\s*background:\\s*(#[0-9a-f]{6})`, 'i'));
  const r = m ? tiLe([255, 255, 255], rgb(m[1])) : 0;
  check(`.toast.${lop}: chữ trắng ≥ 4.5:1 (đo được ${r.toFixed(2)})`, r >= 4.5, m && m[1]);
}

// ===========================================================================
console.log('\n[4] Phông Barlow nằm trong app, không gọi dịch vụ ngoài');
{
  const html = doc('public/index.html');
  check('app.css không có @import', !/@import/i.test(css));
  const urlNgoai = [...css.matchAll(/url\(\s*['"]?(https?:)?\/\/[^)]*\)/gi)].map(m => m[0]);
  check('app.css không có url() tới máy chủ ngoài', urlNgoai.length === 0, urlNgoai);
  check('index.html không gọi fonts.googleapis.com / fonts.gstatic.com', !/fonts\.(googleapis|gstatic)\.com/i.test(html));
  check('index.html không nạp stylesheet nào từ máy chủ ngoài',
    !/<link[^>]+rel="stylesheet"[^>]+href="(https?:)?\/\//i.test(html));

  const mat = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(m => m[1]);
  const barlow = mat.filter(k => /font-family:\s*'Barlow'/.test(k));
  check('có đủ 6 @font-face Barlow (400/600/700 × tiếng Việt, Latin)', barlow.length === 6, barlow.length);
  check('mọi @font-face đều font-display: swap', barlow.length > 0 && barlow.every(k => /font-display:\s*swap/.test(k)));
  for (const w of [400, 600, 700]) {
    for (const tap of ['vietnamese', 'latin']) {
      const tep = `public/fonts/barlow-${tap}-${w}-normal.woff2`;
      const co = fs.existsSync(path.join(GOC, tep));
      const dau = co ? fs.readFileSync(path.join(GOC, tep)).subarray(0, 4).toString('latin1') : '';
      check(`${tep} có thật và là woff2`, co && dau === 'wOF2', dau);
      check(`app.css trỏ tới /fonts/barlow-${tap}-${w}-normal.woff2`,
        barlow.some(k => k.includes(`/fonts/barlow-${tap}-${w}-normal.woff2`) && new RegExp(`font-weight:\\s*${w}`).test(k)));
    }
  }
  const ofl = path.join(GOC, 'public/fonts/OFL.txt');
  check('kèm giấy phép SIL Open Font License', fs.existsSync(ofl) && /SIL Open Font License/.test(fs.readFileSync(ofl, 'utf8')));
  check('chữ thân dùng Barlow, dự phòng system-ui', /body\s*\{[^}]*font-family:\s*"Barlow",\s*system-ui/.test(css));
}

// ===========================================================================
console.log('\n[5] Logo và tên app');
{
  const m = JSON.parse(doc('public/manifest.json'));
  check('tên app KHÔNG đổi theo giao diện', m.name === 'My Casa – Sổ liên lạc điện tử' && m.short_name === 'My Casa', [m.name, m.short_name]);
  check('theme_color của manifest là navy', m.theme_color === '#23265a', m.theme_color);
  for (const tep of ['public/thuong-hieu/logo-logomark.svg', 'public/thuong-hieu/logo-logomark-2.svg']) {
    const co = fs.existsSync(path.join(GOC, tep));
    const nd = co ? doc(tep) : '';
    check(`${tep} có thật, là SVG và không chứa mã chạy`,
      co && /^<svg[\s>]/.test(nd) && !/<script|on\w+\s*=|<foreignObject|href\s*=\s*["']?(https?:|javascript:)/i.test(nd));
  }
  const html = doc('public/index.html');
  check('favicon SVG là logomark của trường', /<link rel="icon" href="\/thuong-hieu\/logo-logomark\.svg" type="image\/svg\+xml">/.test(html));
  // Logo vẽ bằng nền CSS: thẻ <img src="/..."> tĩnh bị test/anh-qua-canh-quyen chặn (ảnh trên màn phải qua /api).
  check('màn đăng nhập dùng logo của trường (bản trắng ở nền tối)',
    /class="login-logo co-anh"/.test(doc('public/js/views/login.js'))
    && /\.login-logo\.co-anh\s*\{[^}]*url\(\/thuong-hieu\/logo-logomark\.svg\)/.test(css)
    && /\.login-logo\.co-anh\s*\{\s*background-image:\s*url\(\/thuong-hieu\/logo-logomark-2\.svg\)/.test(css));
  check('đầu trang chủ dùng logo của trường',
    /class="hero-logo"/.test(doc('public/js/views/dashboard.js'))
    && /\.hero-logo\s*\{[^}]*url\(\/thuong-hieu\/logo-logomark\.svg\)/.test(css));
  const sw = doc('public/sw.js');
  check('service worker tải trước logo và phông (dùng được khi mất mạng)',
    sw.includes("'/thuong-hieu/logo-logomark.svg'") && sw.includes("'/fonts/barlow-vietnamese-400-normal.woff2'"));
}

tongKet();
