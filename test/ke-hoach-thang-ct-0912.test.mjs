// Bài canh NHÌN LẠI CUỐI THÁNG THEO THANG CỦA CHƯƠNG TRÌNH (Đ281, phản hồi
// trường 09/12 mục 9 — U11).
//
// Chạy bằng:  node test/ke-hoach-thang-ct-0912.test.mjs
//
//   [1] GET /api/kehoachbe và GET /api/kehoachbe/block gửi thêm `mucDoTheoCt`
//       (ba thang, mỗi thang bốn mức của trường, không có "Chưa quan sát
//       thấy"); khoá `mucDo` (bộ chung) giữ nguyên cho app cũ.
//   [2] PUT /nhin-lai kiểm mức bằng thang của chương trình của bài:
//       Montessori nhận "Đã giới thiệu" (P); Thể chất không nhận P; mã lạ 400;
//       "Chưa quan sát thấy" chọn MỚI 400, ô đang mang sẵn nó (bản cũ) lưu lại
//       được và không đổi mã.
//   [3] Gợi ý tháng sau theo VAI của mức: hoàn thành → không gợi ý; ôn tập →
//       Ôn tập; dạy mới → Dạy mới; "Tiếp tục ở tháng sau" cô đã chọn luôn
//       thắng; mã ngoài thang đi luật cũ.
//   [4] Không viết lại mã mức đã lưu: số dòng và mã của bảng mức trước / sau.
import path from 'path';
import Database from 'better-sqlite3';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, HOM_NAY,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('ke-hoach-thang-ct-0912');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'tct_ht');
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8331), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const csdl = (fn) => { const c = new Database(path.join(DIR, 'school.db')); c.pragma('busy_timeout = 5000'); try { return fn(c); } finally { c.close(); } };

const THANG = HOM_NAY().slice(0, 7);
const [Y, M] = THANG.split('-').map(Number);
const THANG_SAU = new Date(Date.UTC(Y, M, 1)).toISOString().slice(0, 7);

try {
  const d0 = await login('tct_ht', mk);
  await req('POST', '/api/auth/set-new-password', { cookie: d0.cookie, body: { newPassword: 'quantri2026' } });
  const QL = (await login('tct_ht', 'quantri2026')).cookie;
  const GV = (await login('giaovien', '123456')).cookie;

  const nhom = async (cookie = QL, thang = THANG) => (await req('GET', `/api/kehoachbe?classId=c1&thang=${thang}`, { cookie })).data || {};
  const keCua = async (id, thang = THANG) => (((await nhom(QL, thang)).danhSach || []).find(x => x.studentId === id) || {}).ke;
  const luu = (ct, studentId, baiHoc) => req('PUT', '/api/kehoachbe', { cookie: QL,
    body: { classId: 'c1', thang: THANG, chuongTrinh: ct, danhSach: [{ studentId, capNhatLucGoc: null, baiHoc }] } });
  const nhinLai = (keId, baiHoc, cookie = QL) => req('PUT', '/api/kehoachbe/nhin-lai', { cookie, body: { id: keId, baiHoc } });
  const dong = (k, baiHocId) => ((k || {}).baiHoc || []).find(b => b.baiHocId === baiHocId) || {};

  const dm = (await req('GET', '/api/kehoachbe/bai-hoc', { cookie: GV })).data || {};
  const bai = (goc, ten) => (dm.baiHoc || []).find(b => b.gocLinhVuc === goc && (!ten || b.ten === ten));
  const thapHong = bai('giac-quan', 'Tháp hồng');
  const hopMau = bai('giac-quan', 'Hộp màu 1');
  const rotNuoc = bai('thuc-hanh-cuoc-song', 'Rót nước');
  const cauThang = bai('giac-quan', 'Cầu thang nâu');
  const theChat = bai('the-chat');
  check('đối chứng — kho có đủ bài Montessori và Thể chất', thapHong && hopMau && rotNuoc && cauThang && theChat);

  // =========================================================================
  console.log('\n[1] Máy chủ gửi thang của từng chương trình');
  {
    const d = await nhom(GV);
    const t = d.mucDoTheoCt || {};
    const chu = (ct) => (t[ct] || []).filter(m => !m.an).map(m => `${m.chuCai}·${m.ten}`).join('|');
    check('ba thang: Montessori & KNS, Cambridge, Thể chất', Object.keys(t).sort().join(',') === 'chu-nhiem,nuoc-ngoai,the-chat', Object.keys(t));
    check('Montessori: NA · Chưa giới thiệu / P · Đã giới thiệu / W · Đang tập luyện / M · Thành thạo',
      chu('chu-nhiem') === 'NA·Chưa giới thiệu|P·Đã giới thiệu|W·Đang tập luyện|M·Thành thạo', chu('chu-nhiem'));
    check('Cambridge: NA / W / S · Đạt yêu cầu / M · Thuần thục',
      chu('nuoc-ngoai') === 'NA·Chưa dạy|W·Đang thực hành|S·Đạt yêu cầu|M·Thuần thục', chu('nuoc-ngoai'));
    check('Thể chất: NA / N · Đang hình thành / S · Đã vững / M · Vượt trội',
      chu('the-chat') === 'NA·Chưa dạy|N·Đang hình thành|S·Đã vững|M·Vượt trội', chu('the-chat'));
    check('không thang nào có "Chưa quan sát thấy" (chủ dự án chốt 09/12)',
      !Object.values(t).flat().some(m => m.ma === 'chua-quan-sat-thay'));
    check('mỗi mức mang vai (dạy mới / ôn tập / hoàn thành), không mang con số',
      Object.values(t).flat().every(m => ['day-moi', 'on-tap', 'hoan-thanh'].includes(m.vaiTro)) && !/%|điểm|\d/.test(JSON.stringify(t).replace(/"ma":"[^"]*"/g, '')));
    check('khoá cũ `mucDo` (bộ chung) giữ nguyên năm mức cho app cũ',
      (d.mucDo || []).map(m => m.ma).join(',') === 'chua-day,chua-quan-sat-thay,dang-hinh-thanh,da-vung,vuot-troi', d.mucDo);
    const b = await req('GET', '/api/kehoachbe/block?studentId=s1', { cookie: GV });
    check('GET /block cũng gửi `mucDoTheoCt` (thang Cambridge cho nhìn lại cuối block)',
      b.status === 200 && (b.data.mucDoTheoCt?.['nuoc-ngoai'] || []).some(m => m.ma === 'da-vung' && m.chuCai === 'S'), b.status);
  }

  // =========================================================================
  console.log('\n[2] Nhìn lại cuối tháng kiểm mức theo thang của bài');
  const luuMon = await luu('chu-nhiem', 's1', [
    { baiHocId: thapHong.id, nhan: 'hoc-moi' }, { baiHocId: hopMau.id, nhan: 'hoc-moi' },
    { baiHocId: rotNuoc.id, nhan: 'on-tap' }, { baiHocId: cauThang.id, nhan: 'on-tap' }]);
  const luuTc = await luu('the-chat', 's1', [{ baiHocId: theChat.id, nhan: 'hoc-moi' }]);
  check('đối chứng — lập kế hoạch Montessori và Thể chất cho s1', luuMon.status === 200 && luuTc.status === 200, [luuMon.data, luuTc.data]);
  let k1 = await keCua('s1');
  {
    const p = await nhinLai(k1.id, [{ id: dong(k1, thapHong.id).id, mucDo: 'da-gioi-thieu', tiepTuc: 'on-tap' }]);
    check('Montessori nhận "Đã giới thiệu" (mã mới của thang)', p.status === 200, p.data);
    k1 = await keCua('s1');
    check('đọc lại đúng mã da-gioi-thieu', dong(k1, thapHong.id).mucDo === 'da-gioi-thieu', dong(k1, thapHong.id));
    const tcP = await nhinLai(k1.id, [{ id: dong(k1, theChat.id).id, mucDo: 'da-gioi-thieu' }]);
    check('Thể chất KHÔNG nhận "Đã giới thiệu" (không có trong thang P.E) → 400', tcP.status === 400, tcP.data);
    const tcN = await nhinLai(k1.id, [{ id: dong(k1, theChat.id).id, mucDo: 'dang-hinh-thanh' }]);
    check('Thể chất nhận "N · Đang hình thành"', tcN.status === 200, tcN.data);
    const la = await nhinLai(k1.id, [{ id: dong(k1, hopMau.id).id, mucDo: 'xuat-sac' }]);
    check('mã lạ → 400', la.status === 400 && /Mức độ chưa hợp lệ/.test(la.data?.error || ''), la.data);
    const an = await nhinLai(k1.id, [{ id: dong(k1, hopMau.id).id, mucDo: 'da-vung' }]);
    check('Montessori: "Đã vững" (mức đã ẩn của thang) chọn mới → 400', an.status === 400, an.data);
    const cq = await nhinLai(k1.id, [{ id: dong(k1, hopMau.id).id, mucDo: 'chua-quan-sat-thay' }]);
    check('"Chưa quan sát thấy" chọn MỚI → 400 (không thuộc thang nào)', cq.status === 400, cq.data);
    // Bản cũ: ô đang mang sẵn "Chưa quan sát thấy" từ trước ngày đổi thang.
    csdl(c => c.prepare(`INSERT INTO kehoachbe_bai_muc_do (mucBaiId, mucDo, tiepTuc, nguoiGhi, capNhatLuc)
                         VALUES (?, 'chua-quan-sat-thay', '', 't1', ?)`).run(dong(k1, cauThang.id).id, new Date().toISOString()));
    const giu = await nhinLai(k1.id, [{ id: dong(k1, cauThang.id).id, mucDo: 'chua-quan-sat-thay', tiepTuc: '', nhanXet: 'Ghi thêm' }]);
    k1 = await keCua('s1');
    check('ô đang mang sẵn "Chưa quan sát thấy" (bản cũ): gửi lại nguyên → 200, mã giữ nguyên',
      giu.status === 200 && dong(k1, cauThang.id).mucDo === 'chua-quan-sat-thay' && dong(k1, cauThang.id).nhanXet === 'Ghi thêm', giu.data);
  }

  // =========================================================================
  console.log('\n[2b] "Việc khác" (cô tự ghi) nhìn lại theo đúng thang của chương trình');
  {
    const beKhac = (((await nhom(QL)).danhSach || []).find(x => x.studentId !== 's1' && !x.ke) || {}).studentId;
    const ghiMuc = await req('PUT', '/api/kehoachbe', { cookie: QL, body: { classId: 'c1', thang: THANG, chuongTrinh: 'chu-nhiem',
      danhSach: [{ studentId: beKhac, capNhatLucGoc: null, baiHoc: [{ baiHocId: thapHong.id, nhan: 'hoc-moi' }],
        muc: [{ gocLinhVuc: 'toan', noiDung: 'Đếm hạt cùng bạn' }] }] } });
    let k = await keCua(beKhac);
    const mt = ((k || {}).muc || []).find(m => m.noiDung === 'Đếm hạt cùng bạn');
    check('đối chứng — ghi được một "Việc khác" ở Toán', ghiMuc.status === 200 && !!mt, ghiMuc.data);
    const nlMuc = (ketQua) => req('PUT', '/api/kehoachbe/nhin-lai', { cookie: QL, body: { id: k.id, muc: [{ id: mt.id, ketQua, nhanXet: '' }] } });
    const ketQuaCua = (ke) => ((ke || {}).muc || []).find(m => m.id === mt.id)?.ketQua;
    const cq = await nlMuc('chua-quan-sat-thay');
    check('"Việc khác": "Chưa quan sát thấy" chọn MỚI → 400', cq.status === 400, cq.data);
    const p = await nlMuc('da-gioi-thieu');
    k = await keCua(beKhac);
    check('"Việc khác" Montessori nhận "P · Đã giới thiệu" (mã của thang)', p.status === 200 && ketQuaCua(k) === 'da-gioi-thieu', p.data);
    csdl(c => c.prepare("UPDATE kehoachbe_muc SET ketQua = 'chua-quan-sat-thay' WHERE id = ?").run(mt.id));
    const giu = await nlMuc('chua-quan-sat-thay');
    k = await keCua(beKhac);
    check('"Việc khác" bản cũ mang "Chưa quan sát thấy": gửi lại nguyên → 200, giữ nguyên', giu.status === 200 && ketQuaCua(k) === 'chua-quan-sat-thay', giu.data);
  }

  // =========================================================================
  console.log('\n[3] Gợi ý tháng sau theo vai của mức');
  {
    const r = await nhinLai(k1.id, [
      { id: dong(k1, thapHong.id).id, mucDo: 'vuot-troi', tiepTuc: '' },         // M · hoàn thành
      { id: dong(k1, hopMau.id).id, mucDo: 'chua-day', tiepTuc: '' },            // NA · dạy mới
      { id: dong(k1, rotNuoc.id).id, mucDo: 'dang-hinh-thanh', tiepTuc: '' },    // W · ôn tập
    ]);
    const r2 = await nhinLai(k1.id, [{ id: dong(k1, theChat.id).id, mucDo: 'vuot-troi', tiepTuc: 'on-tap' }]);
    check('đối chứng — nhìn lại bốn bài', r.status === 200 && r2.status === 200, [r.data, r2.data]);
    const gy = await req('GET', `/api/kehoachbe/goi-y?studentId=s1&thang=${THANG_SAU}`, { cookie: GV });
    const g = (id) => ((gy.data || {}).baiHoc || []).find(b => b.baiHocId === id);
    check('mức hoàn thành ("M · Thành thạo"), cô không chọn tháng sau → KHÔNG gợi ý', gy.status === 200 && !g(thapHong.id), gy.data);
    check('mức dạy mới ("NA · Chưa giới thiệu") → gợi ý Dạy mới', g(hopMau.id)?.nhan === 'hoc-moi', g(hopMau.id));
    check('mức ôn tập ("W · Đang tập luyện") → gợi ý Ôn tập', g(rotNuoc.id)?.nhan === 'on-tap', g(rotNuoc.id));
    check('"Tiếp tục ở tháng sau" cô đã chọn luôn thắng: Thể chất "M · Vượt trội" + Ôn tập → Ôn tập', g(theChat.id)?.nhan === 'on-tap', g(theChat.id));
    check('mã ngoài thang ("Chưa quan sát thấy" cũ, không chọn tiếp tục) đi luật cũ → không gợi ý', !g(cauThang.id), g(cauThang.id));
    const tc2 = await nhinLai(k1.id, [{ id: dong(k1, thapHong.id).id, mucDo: 'vuot-troi', tiepTuc: 'hoc-moi' }]);
    const gy2 = await req('GET', `/api/kehoachbe/goi-y?studentId=s1&thang=${THANG_SAU}`, { cookie: GV });
    check('cô chọn "Dạy mới ở tháng sau" cho bài Thành thạo → gợi ý Dạy mới (cô sửa tay được)',
      tc2.status === 200 && ((gy2.data || {}).baiHoc || []).find(b => b.baiHocId === thapHong.id)?.nhan === 'hoc-moi', gy2.data);
    const x = (((await nhom(GV, THANG_SAU)).danhSach || []).find(y => y.studentId === 's1') || {}).goiY || {};
    check('màn tháng sau (khoá goiY) dùng cùng luật', (x.baiHoc || []).some(b => b.baiHocId === rotNuoc.id && b.nhan === 'on-tap')
      && !(x.baiHoc || []).some(b => b.baiHocId === cauThang.id), x);
  }

  // =========================================================================
  console.log('\n[4] Không viết lại mã mức đã lưu');
  {
    const truoc = csdl(c => c.prepare('SELECT mucBaiId, mucDo FROM kehoachbe_bai_muc_do ORDER BY mucBaiId').all());
    await nhom(GV);
    await req('GET', `/api/kehoachbe/goi-y?studentId=s1&thang=${THANG_SAU}`, { cookie: GV });
    const sau = csdl(c => c.prepare('SELECT mucBaiId, mucDo FROM kehoachbe_bai_muc_do ORDER BY mucBaiId').all());
    check('đọc màn và gợi ý không đổi một dòng mức nào', JSON.stringify(truoc) === JSON.stringify(sau) && truoc.length === 5, [truoc.length, sau.length]);
  }
} finally {
  await sv.dung();
  donThuMucTam(DIR);
}
tongKet();
