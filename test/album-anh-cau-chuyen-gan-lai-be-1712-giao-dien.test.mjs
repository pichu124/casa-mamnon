// Bài canh trên trình duyệt thật — U22: MÀN ALBUM KHÔNG MỜI ĐỔI BÉ Ở ẢNH CÂU CHUYỆN.
//
// Chạy bằng:  node test/album-anh-cau-chuyen-gan-lai-be-1712-giao-dien.test.mjs
//
// Máy chủ đã chặn gắn lại thẻ cho ảnh đi kèm câu chuyện của một bé (bài
// album-anh-cau-chuyen-gan-lai-be-1712). Màn hình không được mời cô bấm vào một
// việc sẽ bị từ chối: nút trên tấm ảnh câu chuyện nói rõ đó là ảnh câu chuyện,
// bấm vào thì giải thích và chỉ sang "Ghi nhầm bé", không mở danh sách bé; ô
// gắn nhiều ảnh không liệt kê tấm ấy. Ảnh thường vẫn gắn thẻ như cũ.
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('album-anh-cau-chuyen-gan-lai-be-1712-gd');
sinhDuLieu(DIR);
batPhanHe(DIR, ['hanhtrinh', 'album']);

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8448), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

const ANH = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const browser = await chromium.launch({ executablePath: CHROMIUM });
const ctx = await tatBannerMoiCai(await browser.newContext({
  viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
}));
const page = await ctx.newPage();
const loiJs = [];
page.on('pageerror', e => loiJs.push(e.message));

async function dangNhap(u, p) {
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', u);
  await page.fill('#lg-pass', p);
  await page.click('button[type=submit]');
  await page.waitForTimeout(1200);
}
const moMan = async (hash) => {
  await page.goto(`${sv.BASE}/${hash}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
};
const nutThe = id => page.locator(`button[onclick*="moGanThe('${id}')"]`);
const chuModal = () => page.locator('#modal-overlay').innerText().catch(() => '');
const dongModal = async () => { await page.evaluate(() => UI.closeModal()); await page.waitForTimeout(400); };

try {
  const GV = (await login('giaovien', '123456')).cookie;
  const al = await req('POST', '/api/albums', {
    cookie: GV,
    body: { title: 'Góc làm việc từng bé', cheDo: 'theo-the', photos: [{ dataUrl: ANH }, { dataUrl: ANH }] },
  });
  check('đối chứng — cô tạo album theo thẻ hai ảnh thường', al.status === 201, al.data);
  const ALB = al.data.id;
  const [T1, T2] = al.data.photos.map(p => p.id);
  const qs = await req('POST', '/api/hanhtrinh', { cookie: GV, body: { studentId: 's1', moTa: 'Bé xếp tháp', anh: ANH } });
  const cb = await req('POST', `/api/hanhtrinh/${qs.data?.id}/cong-bo`, {
    cookie: GV, body: { cauChuyen: 'CHUYEN-RIENG An xếp tháp hồng', albumId: ALB, beTrongAnh: [] },
  });
  check('đối chứng — câu chuyện của bé An về album', cb.status === 200 && cb.data?.daVeAlbum?.id === ALB, cb.data);
  const CC = ((await req('GET', `/api/albums/${ALB}`, { cookie: GV })).data?.photos || [])
    .find(p => /CHUYEN-RIENG/.test(p.caption || ''))?.id;
  check('đối chứng — tìm được tấm ảnh câu chuyện', !!CC);

  await dangNhap('giaovien', '123456');
  await moMan(`#/albums/${ALB}`);

  // =========================================================================
  console.log('\n[1] Nút trên ảnh câu chuyện không mời đổi bé');
  const chuCC = (await nutThe(CC).innerText().catch(() => '')).trim();
  check('nút trên ảnh câu chuyện ghi "câu chuyện", không ghi số bé hay "gắn bé"',
    /câu chuyện/.test(chuCC) && !/👧|gắn bé/.test(chuCC), chuCC);
  check('ảnh thường vẫn có nút "gắn bé"', /gắn bé/.test(await nutThe(T1).innerText().catch(() => '')));

  await nutThe(CC).click();
  await page.waitForTimeout(600);
  const loiGiai = await chuModal();
  check('bấm vào: lời giải thích ảnh đi kèm câu chuyện của một bé, chỉ sang "Ghi nhầm bé"',
    /câu chuyện/.test(loiGiai) && /Ghi nhầm bé/.test(loiGiai), loiGiai);
  check('không mở danh sách bé để chọn, không có nút Lưu',
    await page.locator('#modal-overlay .gt-be').count() === 0 && await page.locator('#gt-luu').count() === 0);
  await dongModal();

  // =========================================================================
  console.log('\n[2] Gắn thẻ nhiều ảnh một lượt không liệt kê ảnh câu chuyện');
  await page.click('#btn-gan-nhieu');
  await page.waitForSelector('#gn-anh');
  const oAnh = await page.locator('#gn-anh .gn-anh-o').evaluateAll(xs => xs.map(x => x.value));
  check('ô chọn có đủ hai ảnh thường', oAnh.includes(T1) && oAnh.includes(T2), oAnh);
  check('ô chọn KHÔNG có ảnh câu chuyện', !oAnh.includes(CC), oAnh);
  check('có lời nói vì sao ảnh câu chuyện không có ở đây', /Ghi nhầm bé/.test(await chuModal()), await chuModal());
  await page.locator(`#gn-anh .gn-anh-o[value="${T1}"]`).check();
  await page.locator(`#gn-anh .gn-anh-o[value="${T2}"]`).check();
  await page.locator('#gn-be .gn-be-o[value="s1"]').check();
  await page.click('#gn-luu');
  await page.waitForTimeout(1500);
  const sau = (await req('GET', `/api/albums/${ALB}`, { cookie: GV })).data?.photos || [];
  const the = id => (sau.find(p => p.id === id)?.beTrongAnh || []).map(b => b.id).join();
  check('hai ảnh thường được gắn bé An', the(T1) === 's1' && the(T2) === 's1', [the(T1), the(T2)]);

  // =========================================================================
  console.log('\n[3] Ảnh thường vẫn gắn lại từng tấm như cũ');
  await moMan(`#/albums/${ALB}`);
  await nutThe(T1).click();
  await page.waitForSelector('#gt-ds');
  await page.locator('#gt-ds .gt-be[value="s1"]').uncheck();
  await page.locator('#gt-ds .gt-be[value="s6"]').check();
  await page.click('#gt-luu');
  await page.waitForTimeout(1500);
  const sau2 = (await req('GET', `/api/albums/${ALB}`, { cookie: GV })).data?.photos || [];
  const the2 = id => (sau2.find(p => p.id === id)?.beTrongAnh || []).map(b => b.id).join();
  check('ảnh thường đổi sang bé Gia Bảo', the2(T1) === 's6', the2(T1));
  check('ảnh câu chuyện vẫn chỉ gắn bé An', the2(CC) === 's1', the2(CC));

  check('không có lỗi JavaScript trên trang', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
