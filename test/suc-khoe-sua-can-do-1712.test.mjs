// Bài canh ĐƯỜNG SỬA ghi nhận sức khoẻ và NGÀY CHƯA TỚI (Đ289 — lỗi
// mot-ngay-cua-be-2, mot-ngay-cua-be-3).
//
// Chạy bằng:  node test/suc-khoe-sua-can-do-1712.test.mjs
//
//   1. "Một tháng một lần cân đo gửi gia đình" (Đ260e) phải giữ cả ở đường SỬA
//      (PUT /api/health/:id), không chỉ ở ba đường ghi mới. Ba ngả lọt cũ:
//      đổi Sự cố → Khám có số, thêm số vào một lần khám chưa có số, dời ngày
//      một lần cân đo sang tháng đã có. Cả ba → 409, không đổi gì.
//      Đối chứng: sửa số của chính lần cân đo trong tháng, dời ngày trong cùng
//      tháng, dữ liệu cũ đã lỡ có hai lần — vẫn sửa được như cũ.
//   2. Ngày chưa tới: hộp nhập lẻ và đường sửa từ chối (400), như bảng cả nhóm
//      và nạp tệp đã làm. Ngày chưa tới mà lọt vào thì tháng thật năm sau bị
//      khoá 409 khi y tế cân thật, và biểu đồ gia đình có điểm ở tương lai.
import path from 'node:path';
import Database from 'better-sqlite3';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu,
  taoBoDem, taoReq, taoLogin, HOM_NAY,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('suc-khoe-sua-can-do-1712');
sinhDuLieu(DIR);
const mkQT = taoQuanTri(DIR, 'Văn phòng thử', 's_vp');
daDoiMatKhau(DIR, 's_vp');
const CSDL = path.join(DIR, 'school.db');
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8413), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

const NGAY = HOM_NAY();
const THANG = NGAY.slice(0, 7);
const congNgay = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const MAI = congNgay(NGAY, 1);
const SANG_NAM = `${Number(NGAY.slice(0, 4)) + 1}-03-01`;
// Một tháng cũ, chắc chắn không có cân đo nào của dữ liệu mẫu.
const THANG_CU = '2024-02';

function dongCanDo(studentId, thang) {
  const c = new Database(CSDL, { readonly: true });
  try {
    return c.prepare(`SELECT id, date, type, height, weight FROM health WHERE studentId = ? AND type = 'checkup'
      AND date LIKE ? AND (height IS NOT NULL OR weight IS NOT NULL) ORDER BY date`).all(studentId, `${thang}-%`);
  } finally { c.close(); }
}
function dong(id) {
  const c = new Database(CSDL, { readonly: true });
  try { return c.prepare('SELECT id, date, type, title, height, weight FROM health WHERE id = ?').get(id) || null; }
  finally { c.close(); }
}

try {
  const co = (await login('giaovien', '123456')).cookie;     // cô Chồi 2 (c1): s1, s3, s4, s5, s6
  const vp = (await login('s_vp', mkQT)).cookie;
  const ph = (await login('phuhuynh', '123456')).cookie;     // mẹ bé s1
  check('đối chứng — đăng nhập được cả cô, văn phòng, gia đình', !!co && !!vp && !!ph);

  const ghi = (body) => req('POST', '/api/health', { cookie: co, body: { studentId: 's1', ...body } });
  const sua = (id, body, cookie = co) => req('PUT', `/api/health/${encodeURIComponent(id)}`, { cookie, body });

  // =========================================================================
  console.log('\n[1] Đường SỬA giữ luật một tháng một lần cân đo');
  {
    check('đối chứng — tháng này s1 chưa có lần cân đo nào', dongCanDo('s1', THANG).length === 0, dongCanDo('s1', THANG));
    const canDo = await ghi({ type: 'checkup', title: 'Cân đo tháng', date: NGAY, height: 104, weight: 16.5 });
    check('lần cân đo đầu tháng của s1 ghi được (201)', canDo.status === 201, `${canDo.status} ${JSON.stringify(canDo.data)}`);
    const CAN_DO = canDo.data.id;

    // Ngả 1 — đổi Sự cố thành Khám có số.
    const suCo = await ghi({ type: 'incident', title: 'Va nhẹ đầu gối', date: NGAY });
    check('đối chứng — ghi được một sự cố hôm nay', suCo.status === 201, suCo.status);
    const r1 = await sua(suCo.data.id, { type: 'checkup', title: 'Khám định kỳ', height: 120, weight: 22, date: NGAY });
    check('đổi Sự cố → Khám có số trong tháng đã có cân đo → 409',
      r1.status === 409, `${r1.status} ${JSON.stringify(r1.data)}`);
    check('409 kèm đúng lần cân đo đã có của tháng',
      Array.isArray(r1.data && r1.data.daCo) && r1.data.daCo.length === 1 && r1.data.daCo[0].id === CAN_DO
      && r1.data.daCo[0].height === 104, r1.data && r1.data.daCo);
    check('câu từ chối nói bằng tiếng của trường và chỉ đường sửa đúng chỗ',
      /Tháng này đã gửi số đo cho gia đình của 1 bé \(Nguyễn Bảo An\)/.test(r1.data.error)
      && /một tháng chỉ gửi gia đình một lần cân đo/i.test(r1.data.error) && !/Cô muốn sửa lại số liệu\?/.test(r1.data.error),
      r1.data.error);
    const sc = dong(suCo.data.id);
    check('…và KHÔNG đổi gì: sự cố vẫn là sự cố, không có số', sc.type === 'incident' && sc.height == null && sc.weight == null
      && sc.title === 'Va nhẹ đầu gối', sc);
    check('…tháng này vẫn MỘT lần cân đo', dongCanDo('s1', THANG).length === 1, dongCanDo('s1', THANG));

    // Ngả 2 — thêm số vào một lần khám chưa có số.
    const kham = await ghi({ type: 'checkup', title: 'Khám răng', detail: 'Răng sạch', date: NGAY });
    check('đối chứng — khám KHÔNG số đo ghi được (201)', kham.status === 201, kham.status);
    const r2 = await sua(kham.data.id, { type: 'checkup', title: 'Khám răng', height: 105, weight: null, date: NGAY });
    check('thêm chiều cao vào lần khám chưa có số → 409', r2.status === 409, `${r2.status} ${JSON.stringify(r2.data)}`);
    check('…lần khám ấy vẫn chưa có số', dong(kham.data.id).height == null, dong(kham.data.id));
    const r2b = await sua(kham.data.id, { type: 'checkup', title: 'Khám răng định kỳ', height: null, weight: null, date: NGAY });
    check('đối chứng — sửa tiêu đề lần khám không số vẫn được (200)',
      r2b.status === 200 && dong(kham.data.id).title === 'Khám răng định kỳ', `${r2b.status} ${JSON.stringify(r2b.data)}`);

    // Ngả 3 — dời ngày một lần cân đo tháng khác sang tháng đã có (văn phòng
    // sửa được mọi lúc, cô sửa được trong ngày gõ).
    const cu = await ghi({ type: 'checkup', title: 'Cân đo tháng cũ', date: `${THANG_CU}-05`, height: 95, weight: 14 });
    check('đối chứng — cân đo tháng cũ ghi được (201)', cu.status === 201, `${cu.status} ${JSON.stringify(cu.data)}`);
    for (const [ai, cookie] of [['cô', co], ['văn phòng', vp]]) {
      const r3 = await sua(cu.data.id, { type: 'checkup', title: 'Cân đo tháng cũ', height: 95, weight: 14, date: NGAY }, cookie);
      check(`${ai} dời ngày cân đo sang tháng đã có → 409`, r3.status === 409, `${r3.status} ${JSON.stringify(r3.data)}`);
    }
    check('…ngày vẫn ở tháng cũ, tháng này vẫn MỘT lần cân đo',
      dong(cu.data.id).date === `${THANG_CU}-05` && dongCanDo('s1', THANG).length === 1, [dong(cu.data.id), dongCanDo('s1', THANG)]);

    // Đối chứng: những lần sửa không sinh ra lần cân đo thứ hai vẫn đi như cũ.
    const r4 = await sua(CAN_DO, { type: 'checkup', title: 'Cân đo tháng', height: 104.5, weight: 16.6, date: NGAY });
    check('sửa số của CHÍNH lần cân đo trong tháng vẫn được (200)',
      r4.status === 200 && dong(CAN_DO).height === 104.5, `${r4.status} ${JSON.stringify(r4.data)}`);
    const dau = `${THANG}-01`;
    const r5 = await sua(CAN_DO, { type: 'checkup', title: 'Cân đo tháng', height: 104.5, weight: 16.6, date: dau });
    check('dời ngày lần cân đo trong CÙNG tháng vẫn được (200)',
      r5.status === 200 && dong(CAN_DO).date === dau, `${r5.status} ${JSON.stringify(r5.data)}`);
    const r6 = await sua(cu.data.id, { type: 'checkup', title: 'Cân đo tháng cũ', height: 96, weight: 14, date: `${THANG_CU}-20` }, vp);
    check('văn phòng sửa số + dời ngày trong tháng cũ vẫn được (200)',
      r6.status === 200 && dong(cu.data.id).height === 96 && dong(cu.data.id).date === `${THANG_CU}-20`, `${r6.status} ${JSON.stringify(r6.data)}`);
    const r7 = await sua(CAN_DO, { type: 'incident', title: 'Không phải cân đo', height: null, weight: null, date: dau });
    check('đổi lần cân đo thành sự cố (bỏ số) vẫn được (200)', r7.status === 200, `${r7.status} ${JSON.stringify(r7.data)}`);
    const r8 = await sua(suCo.data.id, { type: 'checkup', title: 'Khám định kỳ', height: 120, weight: 22, date: NGAY });
    check('tháng không còn lần cân đo nào thì đổi Sự cố → Khám có số được (200)',
      r8.status === 200 && dongCanDo('s1', THANG).length === 1, `${r8.status} ${JSON.stringify(r8.data)}`);
    const r9 = await sua(CAN_DO, { type: 'checkup', title: 'Cân đo tháng', height: 104.5, weight: 16.6, date: dau });
    check('…và lần cân đo cũ muốn thành cân đo lại thì bị chặn (409)', r9.status === 409, `${r9.status} ${JSON.stringify(r9.data)}`);
    const xoa = await req('DELETE', `/api/health/${encodeURIComponent(suCo.data.id)}`, { cookie: co });
    const r10 = await sua(CAN_DO, { type: 'checkup', title: 'Cân đo tháng', height: 104.5, weight: 16.6, date: dau });
    check('lần cân đo đã THU HỒI không còn tính: sửa lại thành cân đo được (200)',
      xoa.status === 200 && r10.status === 200, `${xoa.status} ${r10.status} ${JSON.stringify(r10.data)}`);

    // Dữ liệu cũ đã lỡ có hai lần trong một tháng: vẫn sửa được số của từng dòng.
    const c = new Database(CSDL);
    try {
      const them = c.prepare(`INSERT INTO health (id, studentId, date, type, title, detail, height, weight)
        VALUES (?, 's6', ?, 'checkup', ?, '', ?, ?)`);
      them.run('ht_cu_1', `${THANG_CU}-03`, 'Cân đo tháng (cũ)', 100, 16);
      them.run('ht_cu_2', `${THANG_CU}-04`, 'Khám định kỳ tháng (cũ)', 100.5, 16.1);
    } finally { c.close(); }
    const r11 = await sua('ht_cu_1', { type: 'checkup', title: 'Cân đo tháng (cũ)', height: 100.2, weight: 16, date: `${THANG_CU}-03` }, vp);
    check('dữ liệu cũ lỡ có hai lần/tháng: sửa số của một dòng vẫn được (200), không mất dòng nào',
      r11.status === 200 && dong('ht_cu_1').height === 100.2 && dongCanDo('s6', THANG_CU).length === 2, `${r11.status} ${JSON.stringify(r11.data)}`);

    const lsu = await req('GET', '/api/health?studentId=s1', { cookie: ph });
    const thangNay = (lsu.data.records || []).filter(x => x.type === 'checkup' && x.date.startsWith(THANG) && (x.height || x.weight));
    check('gia đình thấy đúng MỘT lần cân đo trong tháng này', lsu.status === 200 && thangNay.length === 1, thangNay);
  }

  // =========================================================================
  console.log('\n[2] Ngày chưa tới: từ chối ở hộp nhập lẻ và đường sửa');
  {
    const r1 = await ghi({ studentId: 's6', type: 'checkup', title: 'Cân đo', date: SANG_NAM, height: 105, weight: 17 });
    check(`cân đo ngày ${SANG_NAM} (chưa tới) → 400`, r1.status === 400, `${r1.status} ${JSON.stringify(r1.data)}`);
    check('câu từ chối tiếng Việt, nói rõ ngày chưa tới', /ngày chưa tới/.test((r1.data || {}).error || ''), r1.data);
    check('…không ghi dòng nào ở tháng chưa tới', dongCanDo('s6', SANG_NAM.slice(0, 7)).length === 0);
    const r2 = await ghi({ studentId: 's6', type: 'incident', title: 'Sự cố', date: MAI });
    check('sự cố ngày mai → 400', r2.status === 400, `${r2.status} ${JSON.stringify(r2.data)}`);

    const nay = await ghi({ studentId: 's6', type: 'checkup', title: 'Cân đo', date: NGAY, height: 105, weight: 17 });
    check('đối chứng — cân đo hôm nay ghi được (201)', nay.status === 201, `${nay.status} ${JSON.stringify(nay.data)}`);
    const r3 = await sua(nay.data.id, { type: 'checkup', title: 'Cân đo', height: 105, weight: 17, date: SANG_NAM });
    check('đường sửa: dời ngày sang ngày chưa tới → 400', r3.status === 400 && /ngày chưa tới/.test(r3.data.error || ''),
      `${r3.status} ${JSON.stringify(r3.data)}`);
    check('…ngày vẫn là hôm nay', dong(nay.data.id).date === NGAY, dong(nay.data.id));
    const r4 = await sua(nay.data.id, { type: 'checkup', title: 'Cân đo', height: 105.5, weight: 17, date: NGAY });
    check('đối chứng — đường sửa với ngày hôm nay vẫn được (200)', r4.status === 200, `${r4.status} ${JSON.stringify(r4.data)}`);

    const thangThat = await req('POST', '/api/health/can-do-nhom', { cookie: co, body: { classId: 'c1', date: SANG_NAM, danhSach: [
      { studentId: 's6', height: 105, weight: 17 },
    ] } });
    check('đối chứng — bảng cả nhóm vẫn từ chối ngày chưa tới như cũ (400)', thangThat.status === 400, thangThat.status);
  }
} finally {
  sv.dung();
  donThuMucTam(DIR);
}

tongKet('Sức khoẻ: đường sửa giữ luật một tháng một lần cân đo, từ chối ngày chưa tới');
