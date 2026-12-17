// Một cookie lạ không giải mã được KHÔNG được làm sập cả app (Đ289, lỗi nen-chung-3).
//
// Chạy bằng:  node test/cookie-la-1712.test.mjs
//
// Trình duyệt gửi kèm MỌI cookie của tên miền, kể cả cookie do trang khác
// cùng tên miền cha đặt (công cụ đo lường, khung chat của website trường...).
// Bản cũ giải mã từng cookie bằng `decodeURIComponent` mà không bắt lỗi, nên
// một giá trị chứa '%' thô như `pref=50%off` làm MỌI yêu cầu trả 500 — kể cả
// trang chủ và đăng nhập — vì `auth.attachUser` đứng trước tệp tĩnh. Người
// dùng chỉ thấy {"error":"Lỗi máy chủ"} và không có cách nào tự gỡ.
//
//   [1] Cookie lạ hỏng, chưa đăng nhập: trang chủ mở được, đăng nhập được.
//   [2] Cookie lạ hỏng đi kèm phiên hợp lệ: vẫn nhận ra đúng người.
//   [3] Cookie phiên có ký tự mã hoá hợp lệ vẫn được giải mã như trước.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoReq, taoLogin, taoBoDem,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('cookie-la-1712');
sinhDuLieu(DIR);
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8431), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

const COOKIE_HONG = ['_ga=GA1.1.100%', 'pref=50%off', 'x=%E0%A4%A'];

async function goi(method, duongDan, cookie, body) {
  const res = await fetch(sv.BASE + duongDan, {
    method,
    headers: { Cookie: cookie, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  const chu = await res.text();
  try { data = JSON.parse(chu); } catch { data = chu; }
  return { status: res.status, data, setCookie: res.headers.get('set-cookie') };
}

try {
  console.log('\n[1] Cookie lạ hỏng, chưa đăng nhập → trang chủ mở được, đăng nhập được');
  for (const la of COOKIE_HONG) {
    const trang = await goi('GET', '/', la);
    check(`"${la}": trang chủ trả 200 và là trang của app`,
      trang.status === 200 && typeof trang.data === 'string' && /<html/i.test(trang.data), trang.status);
    const me = await goi('GET', '/api/auth/me', la);
    check(`"${la}": /api/auth/me trả 401 "Chưa đăng nhập", không phải 500`,
      me.status === 401 && me.data && me.data.error === 'Chưa đăng nhập', me);
    const vao = await goi('POST', '/api/auth/login', la, { username: 'phuhuynh', password: '123456' });
    check(`"${la}": đăng nhập được, nhận cookie phiên`,
      vao.status === 200 && /^session=/.test(vao.setCookie || ''), vao.status);
  }

  console.log('\n[2] Cookie lạ hỏng đi kèm phiên hợp lệ → vẫn nhận ra đúng người');
  const phien = (await login('phuhuynh', '123456')).cookie;
  check('đăng nhập thường lấy được cookie phiên', /^session=/.test(phien || ''), phien);
  for (const la of COOKIE_HONG) {
    for (const cookie of [`${la}; ${phien}`, `${phien}; ${la}`]) {
      const me = await goi('GET', '/api/auth/me', cookie);
      check(`"${cookie.replace(/session=[^;]+/, 'session=…')}": /api/auth/me trả đúng phụ huynh`,
        me.status === 200 && me.data && me.data.user && me.data.user.username === 'phuhuynh', me.status);
    }
  }

  console.log('\n[3] Cookie phiên viết dạng mã hoá hợp lệ vẫn được giải mã');
  {
    const token = phien.slice('session='.length);
    const maHoa = `session=${token.split('').map(c => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join('')}`;
    const me = await goi('GET', '/api/auth/me', `pref=50%off; ${maHoa}`);
    check('token viết bằng %xx vẫn đăng nhập đúng người',
      me.status === 200 && me.data && me.data.user && me.data.user.username === 'phuhuynh', me.status);
  }
} finally {
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
