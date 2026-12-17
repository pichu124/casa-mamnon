// Bài canh hai lỗi của routes/albums.js (Đ289, lỗi lien-lac-1 và vai-phu-huynh-2).
//
// Chạy bằng:  node test/album-cau-chuyen-mo-rong-va-loi-nhac-1712.test.mjs
//
// [1] ĐỔI ALBUM THEO THẺ SANG PHẠM VI RỘNG HƠN KHI TRONG ĐÓ CÒN ẢNH CÂU CHUYỆN
//     RIÊNG CỦA MỘT BÉ. Câu chuyện kể cho gia đình là LỚP 3 — chỉ phụ huynh của
//     chính bé đó đọc (CLAUDE.md; nhà trường chốt A15). Lúc THÊM, máy chủ đã chặn
//     ảnh câu chuyện vào album cả nhóm; nhưng đường đổi chế độ thì không tra gì,
//     nên cô đổi "theo thẻ" → "Cả nhóm" là mọi nhà trong nhóm đọc được nguyên
//     văn câu chuyện riêng và tải được ảnh của bé.
//
// [2] LỜI NHẮC "CÔ CẦN ĐÁNH DẤU BÉ… GIA ĐÌNH NHẮN CÔ MỘT CÂU" chỉ đúng với ảnh
//     CHƯA gắn thẻ. Ảnh đã gắn thẻ mà vẫn ẩn (vì có bé khác trong ảnh chưa đồng
//     ý chia sẻ) thì cô gắn lại cũng không làm ảnh hiện được: lời nhắc khi ấy
//     xui gia đình hỏi cô một việc cô không làm được, về chuyện riêng của một
//     nhà khác. Không bao giờ nêu tên nhà nào.
import { thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, taoReq, taoLogin, batPhanHe, batChoRutChiaSeAnh } from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('album-cau-chuyen-mo-rong-va-loi-nhac-1712');
sinhDuLieu(DIR);
batChoRutChiaSeAnh(DIR);
batPhanHe(DIR, ['hanhtrinh']);

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8404), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

const GV = (await login('giaovien', '123456')).cookie;     // cô nhóm Chồi 2 (c1)
const PH1 = (await login('phuhuynh', '123456')).cookie;    // nhà bé An (s1)
const PH2 = (await login('phuhuynh2', '123456')).cookie;   // nhà bé Gia Hân (s3)
const PH5 = (await login('ph.minh', '123456')).cookie;     // nhà bé Gia Bảo (s6), cùng nhóm

const ANH = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const chiTiet = async (cookie, id) => (await req('GET', `/api/albums/${id}`, { cookie })).data || {};
const doiCheDo = (id, cheDo, nha) => req('PUT', `/api/albums/${id}/che-do`, { cookie: GV, body: { cheDo, ...(nha ? { nha } : {}) } });

try {
  // =========================================================================
  console.log('\n[1] Album theo thẻ còn ảnh câu chuyện riêng thì không mở rộng được');
  const CHUYEN = 'CHUYEN-RIENG: tuần này con hay khóc khi chia tay mẹ';
  const al = await req('POST', '/api/albums', {
    cookie: GV,
    body: {
      title: 'Hành trình riêng từng bé', cheDo: 'theo-the', photos: [{ dataUrl: ANH, caption: 'Ảnh chung' }],
      // Đủ lời kể và gợi ý ở nhà, để "Cả trường" chỉ còn vướng đúng chốt đang canh.
      description: 'Một tuần các bé làm quen góc thực hành cuộc sống.',
      cungConONha: 'Cho con tự rót nước từ bình nhỏ vào cốc.',
    },
  });
  check('cô tạo album theo thẻ', al.status === 201 && al.data?.cheDo === 'theo-the', al.data);
  const ALB = al.data.id;
  const qs = await req('POST', '/api/hanhtrinh', { cookie: GV, body: { studentId: 's1', moTa: 'Bé ngồi góc lớp', anh: ANH } });
  const cb = await req('POST', `/api/hanhtrinh/${qs.data?.id}/cong-bo`, {
    cookie: GV, body: { cauChuyen: CHUYEN, albumId: ALB, beTrongAnh: [] },
  });
  check('cô kể chuyện cho nhà bé An và lưu ảnh về album theo thẻ', cb.status === 200 && cb.data?.daVeAlbum?.id === ALB, cb.data);
  const tamChuyen = (await chiTiet(GV, ALB)).photos?.find(p => p.caption === CHUYEN);
  check('ảnh câu chuyện đã ở trong album', !!tamChuyen);

  for (const [cheDo, nha] of [['cong-khai'], ['ca-truong'], ['chon-nha', ['p5']]]) {
    const r = await doiCheDo(ALB, cheDo, nha);
    check(`đổi sang "${cheDo}" bị từ chối, nói rõ lý do bằng tiếng của trường`,
      r.status === 400 && /câu chuyện riêng/.test(r.data?.error || ''), r);
  }
  check('album vẫn ở chế độ theo thẻ', (await chiTiet(GV, ALB)).cheDo === 'theo-the');
  const minh = await chiTiet(PH5, ALB);
  check('nhà bé Gia Bảo KHÔNG đọc được câu chuyện riêng của bé An',
    !JSON.stringify(minh.photos || []).includes('CHUYEN-RIENG'), minh.photos);
  const byte = await fetch(`${sv.BASE}/api/albums/${ALB}/photo/${tamChuyen?.id}`, { headers: { cookie: PH5 } });
  check('nhà bé Gia Bảo KHÔNG tải được ảnh của bé An', byte.status !== 200, byte.status);
  check('nhà bé An vẫn thấy ảnh câu chuyện của con', (await chiTiet(PH1, ALB)).photos?.some(p => p.caption === CHUYEN));

  const xoa = await req('DELETE', `/api/albums/${ALB}/photos/${tamChuyen?.id}`, { cookie: GV });
  check('cô gỡ ảnh câu chuyện khỏi album', xoa.status === 200, xoa.data);
  const mo = await doiCheDo(ALB, 'cong-khai');
  check('không còn ảnh câu chuyện thì mở cho cả nhóm được như trước', mo.status === 200 && mo.data?.doiGi === 'mo-rong', mo.data);
  check('album nay ở chế độ cả nhóm', (await chiTiet(GV, ALB)).cheDo === 'cong-khai');

  // =========================================================================
  console.log('\n[2] Lời nhắc cho gia đình: chỉ bảo nhắn cô khi còn ảnh CHƯA gắn thẻ');
  const rut = await req('PUT', '/api/dong-y', { cookie: PH2, body: { studentId: 's3', chiaSeGiaDinh: false } });
  check('nhà bé Gia Hân rút đồng ý chia sẻ ảnh', rut.status === 200, rut.data);
  const al2 = await req('POST', '/api/albums', {
    cookie: GV,
    body: {
      title: 'Sinh nhật các bé', cheDo: 'cong-khai',
      photos: ['A', 'B', 'C', 'D'].map(c => ({ dataUrl: ANH, caption: `Tấm ${c}` })),
    },
  });
  check('cô tạo album cả nhóm bốn tấm', al2.status === 201, al2.data);
  const AL2 = al2.data.id;
  const [A, B, C, D] = (al2.data.photos || []).map(p => p.id);
  const gan = async (pid, studentIds) =>
    (await req('PUT', `/api/albums/${AL2}/photos/${pid}/be`, { cookie: GV, body: { studentIds } })).status;
  check('cô gắn thẻ: A = An + Gia Hân, B = Gia Hân, D = An; C chưa gắn',
    [await gan(A, ['s1', 's3']), await gan(B, ['s3']), await gan(D, ['s1'])].every(s => s === 200));

  const x1 = await chiTiet(PH5, AL2);
  check('nhà bé Gia Bảo chỉ thấy tấm D', (x1.photos || []).map(p => p.id).join() === D, (x1.photos || []).map(p => p.caption));
  const n1 = x1.nhacChoPhuHuynh || '';
  check('còn một tấm chưa gắn thẻ: lời nhắc nói đúng 1 tấm cô cần đánh dấu, nhắn cô được',
    /1 ảnh chưa hiện/.test(n1) && /đánh dấu/.test(n1) && /nhắn cô/.test(n1), n1);
  check('và nói riêng 2 tấm có bé khác nên chưa chia sẻ được', /2 ảnh có bé khác/.test(n1), n1);

  check('cô gắn thẻ nốt tấm C = An', await gan(C, ['s1']) === 200);
  const x2 = await chiTiet(PH5, AL2);
  check('nhà bé Gia Bảo thấy C và D', (x2.photos || []).length === 2, (x2.photos || []).map(p => p.caption));
  const n2 = x2.nhacChoPhuHuynh || '';
  check('mọi tấm đã gắn thẻ: vẫn giải thích 2 tấm chưa hiện', /2 ảnh/.test(n2), n2);
  check('nhưng KHÔNG xui gia đình nhắn cô, KHÔNG bảo cô đánh dấu', !/nhắn cô/.test(n2) && !/đánh dấu/.test(n2), n2);
  check('không nêu tên bé hay nhà nào', !/Gia Hân|Phạm|phuhuynh2/.test(n1 + n2), n1 + n2);
} finally {
  await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
