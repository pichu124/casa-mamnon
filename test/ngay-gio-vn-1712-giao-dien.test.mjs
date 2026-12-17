// Ngày của một MỐC GIỜ đọc theo giờ Việt Nam, như giờ của nó (Đ289, lỗi nen-chung-4).
//
// Chạy bằng:  node test/ngay-gio-vn-1712-giao-dien.test.mjs
//
// Từ Đ127 `UI.fmtTime` đọc giờ theo giờ Việt Nam dù máy đặt múi giờ nào. Nhưng
// `UI.fmtDate` / `UI.fmtDateShort` nhận một mốc giờ ISO thì vẫn đọc NGÀY theo
// múi giờ của máy. Một dòng như "Thứ Tư, 16/12/2026 lúc 06:30" (màn Thông báo,
// Năm học trước, Nhật ký thao tác) vì thế lệch nửa nọ nửa kia trên điện thoại
// xách tay còn để múi giờ nước ngoài: ngày lùi một hôm, giờ thì đúng.
//
// Nạp đúng tệp public/js/ui.js vào Chromium thật, đổi múi giờ của trình duyệt.
// Không cần máy chủ: thứ đang canh là cách tệp ấy đọc đồng hồ của máy.
//
//   [1] Mốc giờ ISO (Z, +07:00, số mili giây) → ngày theo giờ Việt Nam, ở mọi múi giờ.
//   [2] Ngày thuần YYYY-MM-DD → y như cũ, ở mọi múi giờ.
//   [3] timeAgo của tin cũ hơn một tuần → ngày theo giờ Việt Nam.
import path from 'path';
import { chromium } from 'playwright';
import { GOC, CHROMIUM, taoBoDem } from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const UI_JS = path.join(GOC, 'public', 'js', 'ui.js');
// Máy ở sau Việt Nam (London, Los Angeles) và trước Việt Nam (Tokyo, Auckland).
// Kèm độ lệch so với UTC vào tháng 12 (phút), để chắc trình duyệt đã đổi múi thật.
const MUI_GIO = {
  'Asia/Ho_Chi_Minh': 420, 'Europe/London': 0, 'America/Los_Angeles': -480, 'Asia/Tokyo': 540, 'Pacific/Auckland': 780,
};

const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  for (const [tz, lech] of Object.entries(MUI_GIO)) {
    console.log(`\n=== Máy đặt múi giờ ${tz} ===`);
    const ctx = await browser.newContext({ timezoneId: tz });
    const page = await ctx.newPage();
    await page.goto('about:blank');
    await page.addScriptTag({ path: UI_JS });
    const r = await page.evaluate(() => {
      const ra = (s) => [UI.fmtDate(s), UI.fmtDate(s, { weekday: false }), UI.fmtDateShort(s), UI.fmtTime(s)];
      return {
        sangSom: ra('2026-12-16T23:30:00.000Z'),          // 06:30 sáng 17/12 giờ VN
        toiMuon: ra('2026-12-17T16:30:00.000Z'),          // 23:30 tối 17/12 giờ VN
        coLech: ra('2026-12-17T06:30:00+07:00'),
        soMs: [UI.fmtDate(Date.parse('2026-12-16T23:30:00.000Z')), UI.fmtDateShort(Date.parse('2026-12-16T23:30:00.000Z'))],
        ngayThuan: [UI.fmtDate('2026-12-17'), UI.fmtDateShort('2026-12-17'), UI.fmtDate('2026-01-01', { weekday: false })],
        cachDayLau: UI.timeAgo(new Date(Date.UTC(2026, 0, 4, 23, 30)).toISOString()),   // 06:30 sáng 05/01 giờ VN
        lechCuaMay: -new Date(Date.UTC(2026, 11, 17)).getTimezoneOffset(),
      };
    });
    check(`[${tz}] trình duyệt đúng là đang đặt múi giờ này (lệch ${lech} phút)`, r.lechCuaMay === lech, r.lechCuaMay);

    // [1]
    check(`[${tz}] 06:30 sáng 17/12 (giờ VN): "Thứ Năm, 17/12/2026", "17/12/2026", "17/12", "06:30"`,
      JSON.stringify(r.sangSom) === JSON.stringify(['Thứ Năm, 17/12/2026', '17/12/2026', '17/12', '06:30']), r.sangSom);
    check(`[${tz}] 23:30 tối 17/12 (giờ VN): vẫn là ngày 17/12, giờ 23:30`,
      JSON.stringify(r.toiMuon) === JSON.stringify(['Thứ Năm, 17/12/2026', '17/12/2026', '17/12', '23:30']), r.toiMuon);
    check(`[${tz}] chuỗi mang sẵn +07:00 cũng ra 17/12`,
      JSON.stringify(r.coLech) === JSON.stringify(['Thứ Năm, 17/12/2026', '17/12/2026', '17/12', '06:30']), r.coLech);
    check(`[${tz}] mốc dạng số mili giây cũng ra 17/12`,
      JSON.stringify(r.soMs) === JSON.stringify(['Thứ Năm, 17/12/2026', '17/12']), r.soMs);

    // [2]
    check(`[${tz}] ngày thuần "2026-12-17" giữ nguyên: "Thứ Năm, 17/12/2026", "17/12"; "2026-01-01" → "01/01/2026"`,
      JSON.stringify(r.ngayThuan) === JSON.stringify(['Thứ Năm, 17/12/2026', '17/12', '01/01/2026']), r.ngayThuan);

    // [3]
    check(`[${tz}] tin gửi 06:30 sáng 05/01 (giờ VN), xem sau một tuần: "05/01/2026"`,
      r.cachDayLau === '05/01/2026', r.cachDayLau);

    await ctx.close();
  }
} finally {
  await browser.close();
}
tongKet();
