// Bài canh THANG ĐÁNH GIÁ THEO CHƯƠNG TRÌNH (U0, phản hồi trường 09/12 mục 9).
//
// Chạy bằng:  node test/thang-theo-ct.test.mjs
//
// Mỗi chương trình (Montessori & KNS / Cambridge / P.E) có thang riêng, hiệu
// trưởng chỉnh được. Bài này chốt:
//   1. Ba thang mặc định ra đúng ký tự, đúng chữ hai tiếng, đúng vai trò.
//   2. Ba thang chỉ có bốn mức của trường, KHÔNG có "Chưa quan sát thấy" (chủ
//      dự án chốt 09/12/2026: bài đã vào kế hoạch dạy thì cô phải dạy). Bản ghi
//      cũ mang mã ấy vẫn đọc ra chữ, xám, từ bộ mức chung; bộ mức chung giữ nó.
//      Riêng nguyên cụm "Đạt yêu cầu" được làm nhãn (chủ dự án duyệt 09/12/2026);
//      mọi chữ "Đạt" khác vẫn bị chặn.
//   3. Mã cũ — năm mã gốc và mã `muc_*` trường tự thêm — luôn tra ra chữ,
//      không bao giờ trống, kể cả khi mã không thuộc thang của chương trình.
//   4. Đường ghi có người gác: chữ xếp loại tiếng Việt và tiếng Anh, phần trăm,
//      con số, mã lạ, trùng chữ, ngoài 2–8 mức — đều bị từ
//      chối, và một dòng sai là cả lượt không ghi gì (QUY TẮC 4).
//   5. Bộ mức chung (`boMuc`, `choManHinh`) không đổi một byte; không bản ghi
//      mức độ nào của bé bị đụng tới.
//
// Chạy thẳng trên lib với cơ sở dữ liệu tạm, không dựng máy chủ.
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { GOC, thuMucTam, donThuMucTam, taoBoDem } from './_chung.mjs';

const require = createRequire(import.meta.url);
const { check, tongKet } = taoBoDem();

const DIR = thuMucTam('thang-theo-ct');
process.env.DATA_DIR = DIR;
const db = require(path.join(GOC, 'lib', 'db.js'));
const ndg = require(path.join(GOC, 'lib', 'nhan-danh-gia.js'));

// Bảng mức độ của Kế hoạch của bé — lib này không được đụng tới nó. Dựng từ
// đúng lược đồ của phân hệ (chỉ CREATE ... IF NOT EXISTS) rồi gieo vài dòng.
db.sqlite.exec(fs.readFileSync(path.join(GOC, 'modules', 'kehoachbe', 'schema.sql'), 'utf8'));
const gieo = db.sqlite.prepare(
  'INSERT INTO kehoachbe_bai_muc_do (mucBaiId, mucDo, tiepTuc, nguoiGhi, capNhatLuc) VALUES (?, ?, ?, ?, ?)');
for (const [i, ma] of ['chua-day', 'dang-hinh-thanh', 'da-vung', 'vuot-troi', 'chua-quan-sat-thay'].entries()) {
  gieo.run(`mb_${i}`, ma, '', 'u_co', '2026-12-01T08:00:00');
}
const demMucDo = () => db.sqlite.prepare('SELECT COUNT(*) AS n FROM kehoachbe_bai_muc_do').get().n;
const SO_MUC_DO = demMucDo();

// Bộ mức chung có một mức trường tự thêm từ trước — bản cũ chấm bằng nó phải
// còn tra ra chữ ở mọi thang.
const r0 = ndg.ghiBoMuc(db, [
  ...ndg.boMuc(db).map(m => ({ ma: m.ma, kyTu: m.kyTu, nhan: m.nhan, dienGiai: m.dienGiai, an: m.an })),
  { kyTu: 'HT', nhan: 'Hoàn thành', dienGiai: 'Con tự làm trọn việc này.' },
], null);
const MA_TU_THEM = r0.ok ? r0.boMuc.find(m => m.kyTu === 'HT').ma : null;
check('chuẩn bị: bộ mức chung có thêm một mức của trường', !!MA_TU_THEM && /^muc_/.test(MA_TU_THEM), r0);

const BO_MUC_TRUOC = JSON.stringify(ndg.boMuc(db));
const MAN_HINH_TRUOC = JSON.stringify(ndg.choManHinh(db));
const caiDat = (khoa) => JSON.stringify((db.first('settings', 'SELECT value FROM settings WHERE key = ?', [khoa]) || {}).value);
const NHAN_TRUOC = caiDat(ndg.KHOA);
const BO_TRUOC = caiDat(ndg.KHOA_BO_MUC);

const tom = (ct) => ndg.boMucCt(db, ct).map(m => [m.ma, m.kyTu, m.nhan, m.nhanEn, m.vaiTro, m.an]);
const hien = (ct) => ndg.boMucCt(db, ct).filter(m => !m.an);
const dongGhi = (ct) => ndg.boMucCt(db, ct).map(m => ({
  ma: m.ma, kyTu: m.kyTu, nhan: m.nhan, nhanEn: m.nhanEn, dienGiai: m.dienGiai, an: m.an, vaiTro: m.vaiTro,
}));
const sua = (ct, ma, doi) => dongGhi(ct).map(d => (d.ma === ma ? { ...d, ...doi } : d));

try {
  // =========================================================================
  console.log('\n[1] Ba thang mặc định: đúng ký tự, đúng chữ, đúng vai trò');
  {
    check('ba chương trình đúng ba nhóm cô', JSON.stringify(ndg.CHUONG_TRINH_CT) === JSON.stringify(['chu-nhiem', 'nuoc-ngoai', 'the-chat']),
      ndg.CHUONG_TRINH_CT);
    check('Montessori & KNS: NA · P · W · M, "Đã vững" còn nhưng ẩn', JSON.stringify(tom('chu-nhiem')) === JSON.stringify([
      ['chua-day', 'NA', 'Chưa giới thiệu', 'Not yet presented', 'day-moi', false],
      ['da-gioi-thieu', 'P', 'Đã giới thiệu', 'Presented', 'on-tap', false],
      ['dang-hinh-thanh', 'W', 'Đang tập luyện', 'Working / Practicing', 'on-tap', false],
      ['vuot-troi', 'M', 'Thành thạo', 'Mastered', 'hoan-thanh', false],
      ['da-vung', 'S', 'Đã vững', 'Secure', 'on-tap', true],
    ]), tom('chu-nhiem'));
    check('Cambridge: NA · W · S · M', JSON.stringify(tom('nuoc-ngoai')) === JSON.stringify([
      ['chua-day', 'NA', 'Chưa dạy', 'Not yet taught', 'day-moi', false],
      ['dang-hinh-thanh', 'W', 'Đang thực hành', 'Working towards', 'on-tap', false],
      ['da-vung', 'S', 'Đạt yêu cầu', 'Strong progress', 'on-tap', false],
      ['vuot-troi', 'M', 'Thuần thục', 'Mastered', 'hoan-thanh', false],
    ]), tom('nuoc-ngoai'));
    check('P.E: NA · N · S · M', JSON.stringify(tom('the-chat')) === JSON.stringify([
      ['chua-day', 'NA', 'Chưa dạy', 'Not yet taught', 'day-moi', false],
      ['dang-hinh-thanh', 'N', 'Đang hình thành', 'Developing', 'on-tap', false],
      ['da-vung', 'S', 'Đã vững', 'Secure', 'on-tap', false],
      ['vuot-troi', 'M', 'Vượt trội', 'Mastered', 'hoan-thanh', false],
    ]), tom('the-chat'));

    check('vai trò từng mã đúng ở từng chương trình',
      ndg.vaiTroCua(db, 'chu-nhiem', 'chua-day') === 'day-moi'
      && ndg.vaiTroCua(db, 'chu-nhiem', 'da-gioi-thieu') === 'on-tap'
      && ndg.vaiTroCua(db, 'nuoc-ngoai', 'da-vung') === 'on-tap'
      && ndg.vaiTroCua(db, 'the-chat', 'vuot-troi') === 'hoan-thanh',
      ndg.CHUONG_TRINH_CT.map(ct => ndg.boMucCt(db, ct).map(m => `${m.ma}:${m.vaiTro}`)));
    // QUY TẮC 4: vai trò là một chữ chỉ việc làm tiếp, không phải một con số.
    const moiVai = ndg.CHUONG_TRINH_CT.flatMap(ct => ndg.boMucCt(db, ct).map(m => m.vaiTro));
    check('mọi vai trò nằm trong ba chữ day-moi / on-tap / hoan-thanh, không có con số',
      moiVai.every(v => ['day-moi', 'on-tap', 'hoan-thanh'].includes(v)), moiVai);
    check('mã không có trong thang thì không có vai trò', ndg.vaiTroCua(db, 'the-chat', 'khong-co') === null);

    // Mỗi thang đủ bốn mã gốc, trừ "Chưa quan sát thấy" — mã ấy không thuộc thang nào.
    const MA_THANG = ndg.MA.filter(ma => ma !== 'chua-quan-sat-thay');
    check('mỗi thang có đủ bốn mã gốc (trừ "Chưa quan sát thấy")', ndg.CHUONG_TRINH_CT.every(ct => MA_THANG.every(ma => ndg.boMucCt(db, ct).some(m => m.ma === ma))));
    check('không thang nào có "Chưa quan sát thấy"', ndg.CHUONG_TRINH_CT.every(ct => !ndg.boMucCt(db, ct).some(m => m.ma === 'chua-quan-sat-thay')));
    check('mỗi thang đúng bốn mức đang hiện', ndg.CHUONG_TRINH_CT.every(ct => hien(ct).length === 4),
      ndg.CHUONG_TRINH_CT.map(ct => hien(ct).map(m => m.kyTu)));
    check('chỉ thêm đúng MỘT mã mới (da-gioi-thieu)',
      JSON.stringify([...new Set(ndg.CHUONG_TRINH_CT.flatMap(ct => ndg.boMucCt(db, ct).map(m => m.ma)))].filter(ma => !ndg.MA.includes(ma)))
        === JSON.stringify(['da-gioi-thieu']));

    // Chữ mặc định phải tự qua được người gác của chính nó: ghi lại nguyên
    // thang mặc định là được, không bị từ chối.
    for (const ct of ndg.CHUONG_TRINH_CT) {
      const r = ndg.ghiBoMucCt(db, ct, dongGhi(ct), null);
      check(`${ct}: ghi lại nguyên thang mặc định được`, r && r.ok && JSON.stringify(r.boMuc) === JSON.stringify(ndg.boMucCt(db, ct)), r);
    }
    check('…và đọc ra vẫn y như mặc định', JSON.stringify(tom('the-chat')[2]) === JSON.stringify(['da-vung', 'S', 'Đã vững', 'Secure', 'on-tap', false]));

    const theo = ndg.theoCt(db);
    check('theoCt trả về cả ba thang', JSON.stringify(Object.keys(theo)) === JSON.stringify(ndg.CHUONG_TRINH_CT)
      && JSON.stringify(theo['the-chat']) === JSON.stringify(ndg.boMucCt(db, 'the-chat')), Object.keys(theo));
    const mh = ndg.choManHinhCt(db, 'nuoc-ngoai');
    check('choManHinhCt mang tên trường màn hình đang đọc (ten / chuCai) cộng tenEn, vaiTro',
      mh.find(m => m.ma === 'da-vung').ten === 'Đạt yêu cầu' && mh.find(m => m.ma === 'da-vung').chuCai === 'S'
      && mh.find(m => m.ma === 'da-vung').tenEn === 'Strong progress' && mh.find(m => m.ma === 'vuot-troi').vaiTro === 'hoan-thanh', mh);
    check('chương trình lạ: thang rỗng', JSON.stringify(ndg.boMucCt(db, 'khong-co')) === '[]');
  }

  // =========================================================================
  console.log('\n[2] "Chưa quan sát thấy": ngoài ba thang, bản cũ vẫn đọc ra chữ, xám; bộ chung giữ nguyên');
  {
    for (const ct of ndg.CHUONG_TRINH_CT) {
      const m = ndg.timMucCt(db, ct, 'chua-quan-sat-thay');
      check(`${ct}: bản cũ tra ra "Chưa quan sát thấy" từ bộ chung, xám, ngoài thang`,
        m && m.nhan === 'Chưa quan sát thấy' && m.mau === 'gray' && m.ngoaiThang === true, m);
      check(`${ct}: ô mới không chọn được`, ndg.maHopLeCt(db, ct, 'chua-quan-sat-thay') === false);
      check(`${ct}: ô đang mang sẵn thì lưu lại được, không mất`,
        ndg.maHopLeCt(db, ct, 'chua-quan-sat-thay', () => 'chua-quan-sat-thay') === true);
    }
    check('bộ mức chung vẫn có "Chưa quan sát thấy", không ẩn', ndg.boMuc(db).some(m => m.ma === 'chua-quan-sat-thay' && !m.an));
    const mau = ndg.CHUONG_TRINH_CT.flatMap(ct => ndg.boMucCt(db, ct).map(m => m.mau));
    check('không thang nào có đỏ hay cam', mau.every(x => ['gray', 'blue', 'green'].includes(x)), mau);
    check('hai mức "chưa" của mọi thang đều xám',
      ndg.CHUONG_TRINH_CT.every(ct => ndg.MA_CHUA.every(ma => ndg.timMucCt(db, ct, ma).mau === 'gray')));
  }

  // =========================================================================
  console.log('\n[3] Mã cũ không bao giờ hiện trống');
  {
    for (const ct of ndg.CHUONG_TRINH_CT) {
      for (const ma of ndg.MA) {
        const m = ndg.timMucCt(db, ct, ma);
        check(`${ct} · ${ma}: có chữ`, m && m.nhan && m.nhanEn, m);
      }
      const t = ndg.timMucCt(db, ct, MA_TU_THEM);
      check(`${ct} · mã trường tự thêm: rơi về bộ mức chung, vẫn ra "Hoàn thành"`,
        t && t.nhan === 'Hoàn thành' && t.kyTu === 'HT' && t.ngoaiThang === true && t.vaiTro === null, t);
    }
    check('mã không ai biết: null', ndg.timMucCt(db, 'chu-nhiem', 'muc_khongaibiet') === null);
    check('chương trình lạ vẫn tra được mã gốc từ bộ mức chung',
      ndg.timMucCt(db, 'khong-co', 'da-vung')?.nhan === 'Đã vững');
  }

  // =========================================================================
  console.log('\n[4] Mã ghi được không (maHopLeCt)');
  {
    check('mức đang hiện: được', ndg.maHopLeCt(db, 'chu-nhiem', 'da-gioi-thieu') === true);
    check('mức đã ẩn ("Đã vững" ở Montessori), ô mới: không', ndg.maHopLeCt(db, 'chu-nhiem', 'da-vung') === false);
    check('mức đã ẩn, ô đang mang sẵn đúng mức ấy: được', ndg.maHopLeCt(db, 'chu-nhiem', 'da-vung', () => 'da-vung') === true);
    check('mã ngoài thang, ô mới: không', ndg.maHopLeCt(db, 'nuoc-ngoai', MA_TU_THEM) === false);
    check('mã ngoài thang, ô đang mang sẵn: được', ndg.maHopLeCt(db, 'nuoc-ngoai', MA_TU_THEM, () => MA_TU_THEM) === true);
    check('mã lạ: không', ndg.maHopLeCt(db, 'nuoc-ngoai', 'muc_khongaibiet', () => 'muc_khongaibiet') === false);
    check('da-gioi-thieu không thuộc thang P.E', ndg.maHopLeCt(db, 'the-chat', 'da-gioi-thieu') === false);
  }

  // =========================================================================
  console.log('\n[5] Đường ghi có người gác — một dòng sai là cả lượt dừng');
  {
    const truoc = caiDat(ndg.KHOA_BO_MUC_CT);
    const tuChoi = (ten, ct, vao, mau) => {
      const r = ndg.ghiBoMucCt(db, ct, vao, null);
      check(`từ chối: ${ten}`, r && r.loi && !r.ok && (!mau || mau.test(r.loi)), r);
      check(`  …và không ghi gì: ${ten}`, caiDat(ndg.KHOA_BO_MUC_CT) === truoc);
    };
    const cam = [
      ['nhan', 'Giỏi'], ['nhan', 'Đạt'], ['nhan', 'Chưa đạt'], ['nhan', 'Không đạt'], ['nhan', 'Đạt chuẩn'],
      ['nhan', 'Đạt yêu cầu cao'], ['nhan', 'Rất đạt yêu cầu'], ['nhanEn', 'Đạt yêu cầu'], ['nhan', 'Khá'], ['nhan', 'Mức 3'], ['nhan', '80%'],
      ['nhanEn', 'Excellent'], ['nhanEn', 'Poor'], ['nhanEn', 'Fail'], ['nhanEn', 'Failed'], ['nhanEn', 'Grade A'],
      ['nhanEn', 'Top score'], ['nhanEn', 'Ranked'], ['nhanEn', 'Level 2'], ['nhanEn', '100%'], ['nhanEn', 'Pass'],
    ];
    for (const [truong, chu] of cam) {
      tuChoi(`${truong} = "${chu}"`, 'nuoc-ngoai', sua('nuoc-ngoai', 'da-vung', { [truong]: chu }), /Không dùng được chữ này/);
    }
    tuChoi('đưa "Chưa quan sát thấy" vào thang', 'the-chat',
      [...dongGhi('the-chat'), { ma: 'chua-quan-sat-thay', kyTu: '', nhan: 'Chưa quan sát thấy', nhanEn: 'Not yet observed', vaiTro: 'on-tap' }]);
    tuChoi('vai trò là một con số', 'the-chat', sua('the-chat', 'da-vung', { vaiTro: 2 }), /vai trò/);
    tuChoi('vai trò lạ', 'the-chat', sua('the-chat', 'da-vung', { vaiTro: 'xuat-sac' }), /vai trò/);
    tuChoi('trùng ký tự trong một thang', 'the-chat', sua('the-chat', 'da-vung', { kyTu: 'm' }), /trùng ký tự/);
    tuChoi('trùng chữ tiếng Việt', 'the-chat', sua('the-chat', 'da-vung', { nhan: 'Vượt Trội' }), /trùng chữ/);
    tuChoi('trùng chữ tiếng Anh', 'the-chat', sua('the-chat', 'da-vung', { nhanEn: 'mastered' }), /trùng chữ tiếng Anh/);
    tuChoi('thiếu chữ tiếng Anh', 'the-chat', sua('the-chat', 'da-vung', { nhanEn: '  ' }), /tiếng Anh/);
    tuChoi('ký tự có số', 'the-chat', sua('the-chat', 'da-vung', { kyTu: 'S2' }), /chữ cái/);
    tuChoi('ẩn tới còn một mức', 'the-chat',
      dongGhi('the-chat').map(d => ({ ...d, an: d.ma !== 'chua-day' })), /từ 2 đến 8/);
    tuChoi('quá tám mức đang dùng', 'nuoc-ngoai', [...dongGhi('nuoc-ngoai'),
      ...['Bước một', 'Bước hai', 'Bước ba', 'Bước bốn', 'Bước năm'].map((n, i) => ({
        kyTu: ['BA', 'BB', 'BC', 'BD', 'BE'][i], nhan: n, nhanEn: ['Step one', 'Step two', 'Step three', 'Step four', 'Step five'][i], vaiTro: 'on-tap',
      }))], /từ 2 đến 8/);
    tuChoi('mã lạ (màn hình cũ)', 'the-chat', [...dongGhi('the-chat'), { ma: 'muc_lala', kyTu: 'L', nhan: 'Lạ', nhanEn: 'Odd', vaiTro: 'on-tap' }], /tải lại trang/);
    tuChoi('chương trình lạ', 'khong-co', dongGhi('the-chat'), /chương trình/);
    for (const ct of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) {
      tuChoi(`chương trình mang tên khoá của Object: ${ct}`, ct, dongGhi('the-chat'), /chương trình/);
      check(`  …boMucCt('${ct}') là thang rỗng, không nổ`, JSON.stringify(ndg.boMucCt(db, ct)) === '[]');
    }
    tuChoi('lượt rỗng', 'the-chat', [], /Chưa có mức/);
    // Một dòng sai giữa nhiều dòng đúng: cả lượt dừng.
    const vao = sua('nuoc-ngoai', 'chua-day', { nhan: 'Chưa tới lượt' });
    vao.find(d => d.ma === 'vuot-troi').nhanEn = 'Excellent';
    tuChoi('dòng đầu đúng, dòng sau sai', 'nuoc-ngoai', vao);
  }

  // =========================================================================
  console.log('\n[6] Ghi hợp lệ: đổi chữ, thêm mức, giữ mã không gửi, thang khác không đổi');
  {
    const cnTruoc = JSON.stringify(ndg.boMucCt(db, 'chu-nhiem'));
    const vao = sua('nuoc-ngoai', 'da-vung', { nhan: 'Tiến bộ rõ', nhanEn: 'Good progress' })
      .filter(d => d.ma !== 'chua-day'); // màn hình không gửi một mã → mã ấy không rơi mất
    vao.push({ kyTu: 'BT', nhan: 'Bắt đầu thử', nhanEn: 'Beginning', vaiTro: 'on-tap', dienGiai: 'Con bắt đầu tự thử.' });
    const r = ndg.ghiBoMucCt(db, 'nuoc-ngoai', vao, null);
    check('ghi được', r && r.ok, r);
    const nn = ndg.boMucCt(db, 'nuoc-ngoai');
    check('chữ mới đọc ra đúng', ndg.timMucCt(db, 'nuoc-ngoai', 'da-vung').nhanEn === 'Good progress'
      && ndg.timMucCt(db, 'nuoc-ngoai', 'da-vung').nhan === 'Tiến bộ rõ');
    check('mã không gửi vẫn còn, giữ nguyên chữ cũ', ndg.timMucCt(db, 'nuoc-ngoai', 'chua-day')?.nhan === 'Chưa dạy', nn.map(m => m.ma));
    const moi = nn.find(m => m.kyTu === 'BT');
    check('mức mới có mã muc_*, đúng vai trò, màu xanh dương', moi && /^muc_/.test(moi.ma) && moi.vaiTro === 'on-tap' && moi.mau === 'blue', moi);
    check('mức mới ghi được ở thang của nó', moi && ndg.maHopLeCt(db, 'nuoc-ngoai', moi.ma) === true);
    check('thang Montessori không đổi', JSON.stringify(ndg.boMucCt(db, 'chu-nhiem')) === cnTruoc);

    // Hiện lại "Đã vững" ở Montessori, đổi ký tự và vai trò một mức.
    const r2 = ndg.ghiBoMucCt(db, 'chu-nhiem', sua('chu-nhiem', 'da-vung', { an: false }), null);
    check('hiện lại mức đã ẩn', r2.ok && ndg.maHopLeCt(db, 'chu-nhiem', 'da-vung') === true, r2);
    const r3 = ndg.ghiBoMucCt(db, 'chu-nhiem', sua('chu-nhiem', 'da-gioi-thieu', { kyTu: 'GT', vaiTro: 'day-moi' }), null);
    check('đổi ký tự và vai trò một mức được', r3.ok
      && ndg.timMucCt(db, 'chu-nhiem', 'da-gioi-thieu').kyTu === 'GT'
      && ndg.vaiTroCua(db, 'chu-nhiem', 'da-gioi-thieu') === 'day-moi', r3);

    // Nguyên cụm "Đạt yêu cầu" (gõ khác hoa thường, thừa khoảng trắng) ghi được
    // ở thang theo chương trình; bộ mức chung vẫn chặn nó.
    const r4 = ndg.ghiBoMucCt(db, 'the-chat', sua('the-chat', 'da-vung', { nhan: '  đạt   Yêu cầu ' }), null);
    check('"Đạt yêu cầu" ghi được làm nhãn ở thang theo chương trình', r4.ok, r4);
    check('…bộ mức chung vẫn chặn "Đạt yêu cầu"', !!ndg.kiemTraNhan('Đạt yêu cầu'));

    // Sửa thẳng dưới cơ sở dữ liệu thành chữ cấm: đọc ra về chữ mặc định.
    const v = JSON.parse(caiDat(ndg.KHOA_BO_MUC_CT));
    v['the-chat'] = { thuTu: [], muc: { 'da-vung': { nhan: 'Giỏi', nhanEn: 'Excellent', kyTu: '9', vaiTro: 3 }, 'chua-quan-sat-thay': { an: true } } };
    db.upsert('settings', { key: ndg.KHOA_BO_MUC_CT, value: v }, ['key']);
    const dv = ndg.timMucCt(db, 'the-chat', 'da-vung');
    check('chữ cấm sửa thẳng dưới sổ: về chữ mặc định',
      dv.nhan === 'Đã vững' && dv.nhanEn === 'Secure' && dv.kyTu === 'S' && dv.vaiTro === 'on-tap', dv);
    check('…và "Chưa quan sát thấy" sửa thẳng dưới sổ không thành mức của thang',
      ndg.timMucCt(db, 'the-chat', 'chua-quan-sat-thay').ngoaiThang === true && !ndg.boMucCt(db, 'the-chat').some(m => m.ma === 'chua-quan-sat-thay'));
    db.upsert('settings', { key: ndg.KHOA_BO_MUC_CT, value: 'hỏng' }, ['key']);
    check('sổ hỏng: về ba thang mặc định, không nổ', hien('the-chat').length === 4 && ndg.timMucCt(db, 'nuoc-ngoai', 'da-vung').nhan === 'Đạt yêu cầu');
  }

  // =========================================================================
  console.log('\n[7] Bộ mức chung và bản ghi của bé không đổi');
  {
    check('boMuc() giống hệt trước khi có thang theo chương trình', JSON.stringify(ndg.boMuc(db)) === BO_MUC_TRUOC);
    check('choManHinh() giống hệt', JSON.stringify(ndg.choManHinh(db)) === MAN_HINH_TRUOC);
    check('settings nhan-danh-gia và bo-muc-danh-gia không đổi',
      caiDat(ndg.KHOA) === NHAN_TRUOC && caiDat(ndg.KHOA_BO_MUC) === BO_TRUOC);
    check('số dòng kehoachbe_bai_muc_do không đổi', demMucDo() === SO_MUC_DO, { truoc: SO_MUC_DO, sau: demMucDo() });
    check('mã mức độ đã lưu không đổi',
      db.sqlite.prepare('SELECT mucDo FROM kehoachbe_bai_muc_do ORDER BY mucBaiId').all().map(r => r.mucDo).join(',')
        === 'chua-day,dang-hinh-thanh,da-vung,vuot-troi,chua-quan-sat-thay');
  }
} finally {
  db.sqlite.close();
  donThuMucTam(DIR);
}

tongKet();
