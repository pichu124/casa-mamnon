// Đường API của THANG ĐÁNH GIÁ THEO CHƯƠNG TRÌNH (Đ281, phản hồi 09/12 mục 9b).
//
// Chạy bằng:  node test/thang-theo-ct-api.test.mjs
//
//   [1] GET /api/admin/nhan-danh-gia trả thêm `boMucCt` cho ba chương trình,
//       mọi khoá cũ còn nguyên.
//   [2] Ban giám hiệu sửa nhãn mức S của Cambridge: 200, đọc lại thấy chữ mới;
//       hai thang kia và bộ mức chung không đổi; thêm được mức mới.
//   [3] Quản lý bị khoá một cơ sở, cô, gia đình: 403 và sổ không đổi.
//   [4] Chữ xếp loại (tiếng Việt, tiếng Anh, "Chưa đạt"), ẩn tới dưới hai
//       mức, chương trình lạ: 400 bằng câu tiếng Việt, sổ không đổi.
//
// Ba thang chỉ có bốn mức của trường, không có "Chưa quan sát thấy"; mức S
// Cambridge mặc định "Đạt yêu cầu" (chủ dự án chốt 09/12/2026).
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  khoaVaoCoSo, datChucVu,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('thang-theo-ct-api');
sinhDuLieu(DIR);
const mk = {
  ht: taoQuanTri(DIR, 'Hiệu Trưởng Đ281', 'tct_ht'),
  ql: taoQuanTri(DIR, 'Quản Lý CS1 Đ281', 'tct_ql'),
};
datChucVu(DIR, 'tct_ht', 'hieu-truong');
khoaVaoCoSo(DIR, 'tct_ql', 'cs1'); datChucVu(DIR, 'tct_ql', 'quanly-coso');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 9741), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

async function vao(u, m) {
  const d = await login(u, m);
  await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
  return (await login(u, 'quantri2026')).cookie;
}

try {
  const HT = await vao('tct_ht', mk.ht);
  const QL = await vao('tct_ql', mk.ql);
  const GV = (await login('giaovien', '123456')).cookie;
  const PH = (await login('phuhuynh', '123456')).cookie;

  const doc = async () => (await req('GET', '/api/admin/nhan-danh-gia', { cookie: HT })).data || {};
  const ghi = (ct, boMuc, ck = HT) => req('PUT', '/api/admin/nhan-danh-gia/bo-muc-ct', { cookie: ck, body: { ct, boMuc } });
  const gui = (ds) => ds.map(m => ({
    ma: m.ma, kyTu: m.kyTu, nhan: m.nhan, nhanEn: m.nhanEn, dienGiai: m.dienGiai, an: m.an, vaiTro: m.vaiTro,
  }));
  const doiS = (ds, nhan, nhanEn) => gui(ds).map(m => (m.ma === 'da-vung' ? { ...m, nhan, nhanEn: nhanEn || m.nhanEn } : m));

  // =========================================================================
  console.log('\n[1] GET trả thêm boMucCt, giữ nguyên khoá cũ');
  const goc = await doc();
  {
    check('khoá cũ còn đủ: nhan, toiDa, suaDuoc, boMuc, gioiHan',
      Array.isArray(goc.nhan) && goc.nhan.length === 5 && goc.toiDa === 40 && goc.suaDuoc === true
      && Array.isArray(goc.boMuc) && goc.boMuc.length === 5 && goc.gioiHan && goc.gioiHan.soMucHien, Object.keys(goc));
    const ct = goc.boMucCt || {};
    check('boMucCt có đúng ba chương trình', Object.keys(ct).sort().join(',') === 'chu-nhiem,nuoc-ngoai,the-chat', Object.keys(ct));
    const ky = (ds) => (ds || []).filter(m => !m.an).map(m => m.kyTu).join(' ');
    check('Montessori đang hiện: NA P W M', ky(ct['chu-nhiem']) === 'NA P W M', ky(ct['chu-nhiem']));
    check('Cambridge đang hiện: NA W S M', ky(ct['nuoc-ngoai']) === 'NA W S M', ky(ct['nuoc-ngoai']));
    check('Thể chất đang hiện: NA N S M', ky(ct['the-chat']) === 'NA N S M', ky(ct['the-chat']));
    check('không thang nào có "Chưa quan sát thấy"',
      Object.values(ct).flat().every(m => m.ma !== 'chua-quan-sat-thay' && m.nhan !== 'Chưa quan sát thấy'));
    check('Montessori có mức P "Đã giới thiệu"',
      (ct['chu-nhiem'] || []).some(m => m.kyTu === 'P' && m.nhan === 'Đã giới thiệu' && m.ma === 'da-gioi-thieu'));
    check('Montessori còn "Đã vững" ở dạng ẩn',
      (ct['chu-nhiem'] || []).some(m => m.ma === 'da-vung' && m.nhan === 'Đã vững' && m.an === true));
    check('Cambridge: mức S "Đạt yêu cầu" / "Strong progress"',
      (ct['nuoc-ngoai'] || []).some(m => m.ma === 'da-vung' && m.kyTu === 'S' && m.nhan === 'Đạt yêu cầu' && m.nhanEn === 'Strong progress'));
    check('P.E: N là "Đang hình thành"',
      (ct['the-chat'] || []).some(m => m.kyTu === 'N' && m.nhan === 'Đang hình thành'));
    check('mọi mức mang vai trò dạy mới / ôn tập / đã hoàn thành, không mang con số',
      Object.values(ct).flat().every(m => ['day-moi', 'on-tap', 'hoan-thanh'].includes(m.vaiTro)
        && !Object.values(m).some(v => typeof v === 'number')));
  }

  // =========================================================================
  console.log('\n[2] Ban giám hiệu sửa thang Cambridge');
  {
    const r = await ghi('nuoc-ngoai', doiS(goc.boMucCt['nuoc-ngoai'], 'Làm được chắc chắn', 'Secure'));
    check('ban giám hiệu: 200', r.status === 200 && r.data.ok === true, r.status + ' ' + JSON.stringify(r.data));
    const sau = await doc();
    const s = sau.boMucCt['nuoc-ngoai'].find(m => m.ma === 'da-vung');
    check('đọc lại: mức S của Cambridge mang chữ mới', s && s.nhan === 'Làm được chắc chắn' && s.nhanEn === 'Secure', s);
    check('thang Montessori không đổi', JSON.stringify(sau.boMucCt['chu-nhiem']) === JSON.stringify(goc.boMucCt['chu-nhiem']));
    check('thang P.E không đổi', JSON.stringify(sau.boMucCt['the-chat']) === JSON.stringify(goc.boMucCt['the-chat']));
    check('bộ mức chung không đổi từng chữ', JSON.stringify(sau.boMuc) === JSON.stringify(goc.boMuc));
    const rLai = await ghi('nuoc-ngoai', doiS(sau.boMucCt['nuoc-ngoai'], 'Đạt yêu cầu', 'Strong progress'));
    const sLai = (await doc()).boMucCt['nuoc-ngoai'].find(m => m.ma === 'da-vung');
    check('ghi lại "Đạt yêu cầu" qua đường API: 200', rLai.status === 200 && sLai.nhan === 'Đạt yêu cầu', rLai.status + ' ' + JSON.stringify(rLai.data));

    const moi = [...gui(sau.boMucCt['chu-nhiem']), {
      kyTu: 'TL', nhan: 'Tự làm', nhanEn: 'Independent', dienGiai: 'Con tự lấy giáo cụ và tự làm.', an: false, vaiTro: 'hoan-thanh',
    }];
    const r2 = await ghi('chu-nhiem', moi);
    const ds2 = (await doc()).boMucCt['chu-nhiem'];
    const tl = ds2.find(m => m.kyTu === 'TL');
    check('thêm được mức mới ở Montessori, mang mã mới muc_…',
      r2.status === 200 && tl && /^muc_/.test(tl.ma) && tl.vaiTro === 'hoan-thanh' && ds2.length === goc.boMucCt['chu-nhiem'].length + 1,
      r2.status + ' ' + JSON.stringify(r2.data));
  }

  // =========================================================================
  console.log('\n[3] Người không được sửa');
  {
    const truoc = JSON.stringify((await doc()).boMucCt);
    const thu = doiS((await doc()).boMucCt['nuoc-ngoai'], 'Đã làm quen');
    const rQl = await ghi('nuoc-ngoai', thu, QL);
    check('quản lý bị khoá một cơ sở: 403, câu tiếng Việt nói rõ vì sao',
      rQl.status === 403 && /MỌI cơ sở/.test(rQl.data.error || ''), rQl.status + ' ' + JSON.stringify(rQl.data));
    const rGv = await ghi('nuoc-ngoai', thu, GV);
    check('cô: 403', rGv.status === 403, rGv.status);
    const rPh = await ghi('nuoc-ngoai', thu, PH);
    check('gia đình: 403', rPh.status === 403, rPh.status);
    check('sổ không đổi sau ba lần bị chặn', JSON.stringify((await doc()).boMucCt) === truoc);
    const dQl = (await req('GET', '/api/admin/nhan-danh-gia', { cookie: QL })).data || {};
    check('quản lý cơ sở vẫn đọc được thang, suaDuoc = false',
      dQl.suaDuoc === false && Object.keys(dQl.boMucCt || {}).length === 3);
  }

  // =========================================================================
  console.log('\n[4] Người gác chữ ở đường ghi');
  {
    const truoc = JSON.stringify((await doc()).boMucCt);
    const ds = (await doc()).boMucCt['nuoc-ngoai'];
    const r1 = await ghi('nuoc-ngoai', doiS(ds, 'Giỏi'));
    check('chữ xếp loại tiếng Việt: 400, câu tiếng Việt',
      r1.status === 400 && /không xếp các bé trên dưới nhau/.test(r1.data.error || ''), r1.status + ' ' + JSON.stringify(r1.data));
    const r2 = await ghi('nuoc-ngoai', doiS(ds, 'Làm được chắc chắn', 'Excellent'));
    check('chữ xếp loại tiếng Anh: 400', r2.status === 400 && /tiếng Anh/.test(r2.data.error || ''), r2.status + ' ' + JSON.stringify(r2.data));
    const r3 = await ghi('nuoc-ngoai', doiS(ds, 'Đạt 80%'));
    check('phần trăm: 400', r3.status === 400, r3.status);
    const r5 = await ghi('nuoc-ngoai', doiS(ds, 'Chưa đạt'));
    check('"Chưa đạt": 400 — ngoại lệ chỉ là nguyên cụm "Đạt yêu cầu"', r5.status === 400, r5.status + ' ' + JSON.stringify(r5.data));
    const r4 = await ghi('nuoc-ngoai', gui(ds).map(m => (m.ma === 'chua-day' ? m : { ...m, an: true })));
    check('ẩn tới chỉ còn một mức: 400, nói rõ cần từ 2 mức',
      r4.status === 400 && /từ 2 đến 8 mức/.test(r4.data.error || ''), r4.status + ' ' + JSON.stringify(r4.data));
    for (const ct of ['constructor', '__proto__', 'tieng-anh', '']) {
      const r = await ghi(ct, gui(ds));
      check(`chương trình lạ "${ct}": 400 bằng tiếng Việt, không phải lỗi máy chủ`,
        r.status === 400 && /chương trình/.test(r.data.error || ''), r.status + ' ' + JSON.stringify(r.data));
    }
    check('sổ không đổi sau các lần bị từ chối', JSON.stringify((await doc()).boMucCt) === truoc);
  }
} finally {
  await sv.dung();
  donThuMucTam(DIR);
}

tongKet('Thang đánh giá theo chương trình — đường API');
