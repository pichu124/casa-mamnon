// Bài canh ĐƠN VỊ 2 của Đ263: chốt sổ vắng, rà soát và sổ ngày (/class)
// theo NGÀY HỌC CỦA TỪNG BÉ.
//
// Chạy bằng:  node test/ngay-hoc-diem-danh.test.mjs
//
// Lỗi gốc: thứ Bảy văn phòng bấm "Chốt sổ vắng" sau giờ rà soát thì MỌI bé
// chưa có dòng bị ghi "nghỉ không phép" — cả những bé không ai chờ tới lớp
// hôm đó. Từ Đ263 chỉ bé có ngày học (đợt học thứ Bảy, ngày học bù của cơ sở)
// bị ghi; bé không học không có dòng nào.
//
// Máy chủ chạy trên ĐỒNG HỒ THỬ (CASA_GIO_THU), mỗi giai đoạn một ngày:
//   0. thứ Tư 25/11/2026 — văn phòng khai đợt thứ Bảy, học bù, lịch nghỉ
//   1. thứ Bảy 05/12 — bé đợt / bé không đợt, đơn nghỉ, văn phòng cơ sở 2,
//      ghi tay bé không đăng ký, rà soát một ngày đã qua
//   2. Chủ nhật 06/12 — học bù riêng cơ sở 1
//   3. thứ Bảy 12/12 — cơ sở 1 nghỉ (trường nghỉ thắng, Đ147)
//   4. thứ Bảy 19/12 — tắt phân hệ: về đúng thứ Hai – thứ Sáu
//   5. thứ Hai 07/12 — đối chứng: con số y như luật cũ
import path from 'node:path';
import Database from 'better-sqlite3';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem,
  taoReq, taoLogin, khoaVaoCoSo, datChucVu, batPhanHe, tatPhanHe, MAU,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const PORT = Number(process.env.TEST_PORT || 7650);
const DIR = thuMucTam('ngay-hoc-diem-danh');

// Dữ liệu mẫu dựng theo đồng hồ 25/11, để lịch điểm danh mẫu (20 ngày thường
// gần nhất) không bao giờ chạm vào những ngày bài này thử — dù bài chạy vào
// ngày nào, hay chạy với CASA_GIO_THU nào ở ngoài.
{
  const cu = process.env.CASA_GIO_THU;
  process.env.CASA_GIO_THU = '2026-11-25T09:00';
  try { sinhDuLieu(DIR); } finally {
    if (cu === undefined) delete process.env.CASA_GIO_THU; else process.env.CASA_GIO_THU = cu;
  }
}
batPhanHe(DIR, ['xinphep', 'diemdanh', 'ngayhoc']);
const MK = {
  bgh: taoQuanTri(DIR, 'Ban Giám Hiệu', 'bgh'),
  vp1: taoQuanTri(DIR, 'Văn Phòng Một', 'vpcs1'),
  vp2: taoQuanTri(DIR, 'Văn Phòng Hai', 'vpcs2'),
};
daDoiMatKhau(DIR, 'bgh', 'vpcs1', 'vpcs2');
datChucVu(DIR, 'vpcs1', 'vanphong-coso'); khoaVaoCoSo(DIR, 'vpcs1', 'cs1');
datChucVu(DIR, 'vpcs2', 'vanphong-coso'); khoaVaoCoSo(DIR, 'vpcs2', 'cs2');

// Dữ liệu mẫu chưa có bé nào ở cơ sở 2 (nhóm c3 trống) — thêm một bé.
const BE_CS2 = 'sx-cs2';
const TONG = MAU.soBe + 1;
{
  const c = new Database(path.join(DIR, 'school.db'));
  c.prepare(`INSERT INTO students (id, name, classId, active, createdAt)
             VALUES (?, 'Bé Cơ Sở Hai', 'c3', 1, ?)`).run(BE_CS2, new Date().toISOString());
  // s3 có đơn nghỉ đã duyệt đúng thứ Bảy 05/12.
  c.prepare(`INSERT INTO leave_requests (id, studentId, parentId, fromDate, toDate, reason, status,
               createdAt, reviewedBy, reviewNote)
             VALUES ('lv_t263', 's3', 'p2', '2026-12-05', '2026-12-05', 'Về quê', 'approved', ?, 't1', '')`)
    .run(new Date().toISOString());
  c.close();
}

function dongCuaNgay(ngay) {
  const c = new Database(path.join(DIR, 'school.db'), { readonly: true });
  const ds = c.prepare('SELECT studentId, status, note FROM attendance WHERE date = ? ORDER BY studentId').all(ngay);
  c.close();
  return new Map(ds.map(r => [r.studentId, r]));
}
const tap = (ds) => (ds || []).map(x => x.studentId).sort().join(',');

async function phien(gio) {
  const sv = await dungMayChu({ port: PORT, dir: DIR, env: { CASA_GIO_THU: gio } });
  const req = taoReq(sv.BASE);
  const login = taoLogin(req);
  const c = {
    bgh: (await login('bgh', MK.bgh)).cookie,
    vp1: (await login('vpcs1', MK.vp1)).cookie,
    vp2: (await login('vpcs2', MK.vp2)).cookie,
    co: (await login('giaovien', '123456')).cookie,
  };
  const raSoat = async (ck, q = '') => (await req('GET', `/api/attendance/ra-soat${q}`, { cookie: ck })).data || {};
  const chot = (ck, body = {}) => req('POST', '/api/attendance/chot-vang', { cookie: ck, body });
  const soNgay = async (ck, q = '') => (await req('GET', `/api/attendance/class${q}`, { cookie: ck })).data || {};
  return { sv, req, c, raSoat, chot, soNgay };
}
const beTrong = (so, id) => (so.students || []).find(x => x.student.id === id) || {};

try {
  // =========================================================================
  console.log('\n[0] Thứ Tư 25/11 — văn phòng khai lịch');
  {
    const { sv, req, c } = await phien('2026-11-25T09:00');
    const dot1 = await req('POST', '/api/ngayhoc/dot', {
      cookie: c.bgh,
      body: { ten: 'Ngoại khoá thứ Bảy', campusId: 'cs1', tuNgay: '2026-11-28', denNgay: '2026-12-31' },
    });
    check('tạo đợt thứ Bảy cơ sở 1', dot1.status === 201, dot1);
    const them1 = await req('PUT', `/api/ngayhoc/dot/${dot1.data?.dot?.id}/be`,
      { cookie: c.vp1, body: { them: ['s1', 's3'] } });
    check('văn phòng cơ sở 1 tích s1, s3 vào đợt', them1.status === 200, them1);

    const dot2 = await req('POST', '/api/ngayhoc/dot', {
      cookie: c.vp2, body: { ten: 'Thứ Bảy cơ sở 2', tuNgay: '2026-11-28', denNgay: '2026-12-31' },
    });
    check('văn phòng cơ sở 2 tạo đợt của cơ sở mình', dot2.status === 201 && dot2.data.dot.campusId === 'cs2', dot2);
    const them2 = await req('PUT', `/api/ngayhoc/dot/${dot2.data?.dot?.id}/be`,
      { cookie: c.vp2, body: { them: [BE_CS2] } });
    check('văn phòng cơ sở 2 tích bé cơ sở 2', them2.status === 200, them2);

    const bu = await req('POST', '/api/ngayhoc/hoc-bu',
      { cookie: c.vp1, body: { ngay: '2026-12-06', campusId: 'cs1', ten: 'Học bù cơ sở 1' } });
    check('văn phòng cơ sở 1 khai học bù Chủ nhật 06/12', bu.status === 201, bu);

    const nghi = await req('POST', '/api/leave/lich-nghi', {
      cookie: c.bgh, body: { ten: 'Sửa điện cơ sở 1', tuNgay: '2026-12-12', denNgay: '2026-12-12', campusId: 'cs1' },
    });
    check('lịch nghỉ riêng cơ sở 1 đúng thứ Bảy 12/12', nghi.status === 201, nghi);
    await sv.dungHan();
  }

  // =========================================================================
  console.log('\n[1] Thứ Bảy 05/12, 10h30 — chỉ bé có ngày học');
  {
    const { sv, req, c, raSoat, chot, soNgay } = await phien('2026-12-05T10:30');

    const so = await soNgay(c.bgh);
    check('/class: s1 có ngày học thứ Bảy, kèm tên đợt',
      JSON.stringify(beTrong(so, 's1').ngayHoc) === JSON.stringify({ laNgayHoc: true, vi: 'thu-bay', ten: 'Ngoại khoá thứ Bảy' }),
      beTrong(so, 's1').ngayHoc);
    check('/class: s4 (không đăng ký) hôm nay không học',
      JSON.stringify(beTrong(so, 's4').ngayHoc) === JSON.stringify({ laNgayHoc: false, vi: null, ten: '' }),
      beTrong(so, 's4').ngayHoc);
    check('/class: vẫn trả đủ mọi bé (bé không học vẫn chấm được)', (so.students || []).length === TONG, (so.students || []).length);
    check('/class: không phải ngày học bù', so.ngayHocBu === null, so.ngayHocBu);

    const rsCo = await raSoat(c.co);
    check('rà soát của cô nhóm c1: chỉ liệt kê s1 (s3 có đơn, bé khác không học)',
      rsCo.quaGio === true && tap(rsCo.danhSach) === 's1' && rsCo.soCanRaSoat === 1, rsCo);
    check('… đếm ba bé không học hôm nay (s4, s5, s6), không phải ngày "không học" của cả nhóm',
      rsCo.soKhongPhaiNgayHoc === 3 && rsCo.ngayKhongHoc === null, rsCo);

    const rsVp2 = await raSoat(c.vp2);
    check('rà soát của văn phòng cơ sở 2: chỉ bé cơ sở 2 đã đăng ký', tap(rsVp2.danhSach) === BE_CS2, rsVp2);

    const c2 = await chot(c.vp2);
    check('văn phòng cơ sở 2 chốt sổ → 200, chỉ ghi bé cơ sở 2',
      c2.status === 200 && tap(c2.data.danhSach) === BE_CS2 && c2.data.soNghiKhongPhep === 1, c2);
    check('… không chạm bé nào của cơ sở 1', !dongCuaNgay('2026-12-05').has('s1'), [...dongCuaNgay('2026-12-05').keys()]);

    // Quyết định 1 của chủ dự án: bé không đăng ký mà vẫn tới thì sổ phải ghi được.
    const tay = await req('POST', '/api/attendance/mark',
      { cookie: c.co, body: { studentId: 's4', date: '2026-12-05', status: 'present' } });
    check('cô vẫn ghi tay được bé không đăng ký học thứ Bảy', tay.status === 200 && tay.data.status === 'present', tay);

    const ch = await chot(c.bgh);
    check('ban giám hiệu chốt sổ → 200', ch.status === 200, ch);
    check('… chỉ ghi s1 (không phép) và s3 (có phép theo đơn)',
      tap(ch.data?.danhSach) === 's1,s3' && ch.data.soNghiKhongPhep === 1 && ch.data.soNghiCoPhep === 1, ch.data);
    check('… đếm bé không học hôm nay, bé đã có dòng tính riêng',
      ch.data?.soKhongPhaiNgayHoc === TONG - 4 && ch.data?.soDaCoTruoc === 2, ch.data);
    check('… câu trả lời nói rõ hôm nay thứ Bảy, chỉ bé đăng ký được ghi',
      /thứ Bảy/.test(ch.data?.lyDo || '') && /đăng ký/.test(ch.data?.lyDo || ''), ch.data?.lyDo);
    const d5 = dongCuaNgay('2026-12-05');
    check('sổ ngày 05/12 có đúng bốn dòng: s1, s3, s4, bé cơ sở 2',
      [...d5.keys()].sort().join(',') === ['s1', 's3', 's4', BE_CS2].sort().join(','), [...d5.keys()]);
    check('s1 nghỉ không phép, s3 nghỉ có phép, s4 có mặt (ghi tay giữ nguyên)',
      d5.get('s1')?.status === 'absent_unexcused' && d5.get('s3')?.status === 'absent_excused'
        && d5.get('s4')?.status === 'present', Object.fromEntries(d5));
    const lai = await chot(c.bgh);
    check('chốt lần hai không ghi thêm gì, cùng số bé không học',
      lai.status === 200 && lai.data.danhSach.length === 0 && lai.data.soKhongPhaiNgayHoc === TONG - 4, lai.data);

    // "Cả nhóm có mặt" ngày tách: chỉ các bé CÓ HỌC hôm nay (Đ263, rà soát Đ263e).
    const caNhom = await req('POST', '/api/attendance/mark-all',
      { cookie: c.co, body: { date: '2026-12-05', classId: 'c1', status: 'present' } });
    check('"Cả nhóm có mặt" thứ Bảy: bỏ qua ba bé không học (s4, s5, s6), giữ dòng s1, s3',
      caNhom.status === 200 && caNhom.data.soKhongHoc === 3 && caNhom.data.soDaGhi === 0
        && caNhom.data.soGiuNguyen === 2, caNhom.data);
    check('… sổ 05/12 vẫn đúng bốn dòng — s5, s6 không bị ghi có mặt',
      [...dongCuaNgay('2026-12-05').keys()].sort().join(',') === ['s1', 's3', 's4', BE_CS2].sort().join(','),
      [...dongCuaNgay('2026-12-05').keys()]);

    // Ngày đã qua: thứ Bảy 28/11 (s1, s3 và bé cơ sở 2 đã đăng ký từ đầu đợt).
    const qua = await raSoat(c.bgh, '?date=2026-11-28');
    check('rà soát thứ Bảy đã qua 28/11: chỉ bé đã đăng ký',
      qua.quaGio === true && tap(qua.danhSach) === ['s1', 's3', BE_CS2].sort().join(',') && qua.ngayKhongHoc === null, qua);
    const cn = await raSoat(c.bgh, '?date=2026-11-29');
    check('rà soát Chủ nhật đã qua 29/11 (không học bù): rỗng, "cuoi-tuan"',
      cn.danhSach.length === 0 && cn.soCanRaSoat === 0 && cn.ngayKhongHoc === 'cuoi-tuan', cn);
    await sv.dungHan();
  }

  // =========================================================================
  console.log('\n[2] Chủ nhật 06/12 — học bù riêng cơ sở 1');
  {
    const { sv, c, raSoat, chot, soNgay } = await phien('2026-12-06T10:30');
    const so = await soNgay(c.vp1);
    check('/class của văn phòng cơ sở 1: thẻ học bù', so.ngayHocBu && so.ngayHocBu.ten === 'Học bù cơ sở 1', so.ngayHocBu);
    check('/class: bé cơ sở 1 là ngày học bù',
      (so.students || []).length === MAU.soBeCoSo1
        && so.students.every(x => x.ngayHoc?.laNgayHoc && x.ngayHoc?.vi === 'hoc-bu'), (so.students || []).map(x => x.ngayHoc));

    const rs = await raSoat(c.bgh);
    check('rà soát: đủ bé cơ sở 1, không có bé cơ sở 2',
      rs.danhSach.length === MAU.soBeCoSo1 && !rs.danhSach.some(x => x.studentId === BE_CS2)
        && rs.soKhongPhaiNgayHoc === 1, rs);

    const c2 = await chot(c.vp2);
    check('văn phòng cơ sở 2 chốt → 200, không ghi ai, "cuoi-tuan"',
      c2.status === 200 && c2.data.danhSach.length === 0 && c2.data.soKhongPhaiNgayHoc === 1
        && c2.data.ngayKhongHoc === 'cuoi-tuan', c2);
    const ch = await chot(c.bgh);
    check('ban giám hiệu chốt → mọi bé cơ sở 1 bị ghi, bé cơ sở 2 không',
      ch.status === 200 && ch.data.danhSach.length === MAU.soBeCoSo1 && ch.data.soKhongPhaiNgayHoc === 1, ch.data);
    const d6 = dongCuaNgay('2026-12-06');
    check('sổ 06/12: không có dòng của bé cơ sở 2', d6.size === MAU.soBeCoSo1 && !d6.has(BE_CS2), [...d6.keys()]);
    await sv.dungHan();
  }

  // =========================================================================
  console.log('\n[3] Thứ Bảy 12/12 — cơ sở 1 nghỉ, trường nghỉ thắng');
  {
    const { sv, c, raSoat, chot } = await phien('2026-12-12T10:30');
    const rs1 = await raSoat(c.vp1);
    check('rà soát cơ sở 1: rỗng, "truong-nghi"',
      rs1.danhSach.length === 0 && rs1.ngayKhongHoc === 'truong-nghi' && rs1.soTruongNghi === 2, rs1);
    const ch = await chot(c.bgh);
    check('chốt → 200: s1, s3 nghỉ có phép (trường nghỉ), bé cơ sở 2 không phép',
      ch.status === 200 && ch.data.soNghiCoPhep === 2 && ch.data.soNghiKhongPhep === 1, ch.data);
    const d12 = dongCuaNgay('2026-12-12');
    check('s1 ghi "Trường nghỉ: Sửa điện cơ sở 1"',
      d12.get('s1')?.status === 'absent_excused' && d12.get('s1')?.note === 'Trường nghỉ: Sửa điện cơ sở 1', d12.get('s1'));
    check('s4 (không đăng ký) không có dòng', !d12.has('s4') && d12.size === 3, [...d12.keys()]);
    await sv.dungHan();
  }

  // =========================================================================
  console.log('\n[4] Thứ Bảy 19/12 — tắt phân hệ ngayhoc');
  tatPhanHe(DIR, ['ngayhoc']);
  {
    const { sv, c, raSoat, chot, soNgay } = await phien('2026-12-19T10:30');
    const so = await soNgay(c.bgh);
    check('/class: s1 thôi là ngày học', beTrong(so, 's1').ngayHoc?.laNgayHoc === false, beTrong(so, 's1').ngayHoc);
    const rs = await raSoat(c.bgh);
    check('rà soát: rỗng, "cuoi-tuan" như trước Đ263',
      rs.danhSach.length === 0 && rs.soCanRaSoat === 0 && rs.ngayKhongHoc === 'cuoi-tuan', rs);
    const ch = await chot(c.bgh);
    check('chốt → 200, không ai bị ghi, "cuoi-tuan"',
      ch.status === 200 && ch.data.danhSach.length === 0 && ch.data.soKhongPhaiNgayHoc === TONG
        && ch.data.ngayKhongHoc === 'cuoi-tuan', ch.data);
    check('sổ 19/12 trống', dongCuaNgay('2026-12-19').size === 0, [...dongCuaNgay('2026-12-19').keys()]);
    await sv.dungHan();
  }
  batPhanHe(DIR, ['ngayhoc']);

  // =========================================================================
  console.log('\n[5] Thứ Hai 07/12 — đối chứng, luật ngày thường');
  {
    const { sv, c, raSoat, chot, soNgay } = await phien('2026-12-07T10:30');
    const so = await soNgay(c.bgh);
    check('/class: mọi bé là ngày thường, không học bù',
      so.ngayHocBu === null && (so.students || []).length === TONG
        && so.students.every(x => x.ngayHoc?.laNgayHoc && x.ngayHoc?.vi === 'thuong' && x.ngayHoc?.ten === ''), so.students?.map(x => x.ngayHoc));
    const rs = await raSoat(c.bgh);
    check('rà soát: mọi bé cần gọi, như luật cũ',
      rs.soCanRaSoat === TONG && rs.ngayKhongHoc === null && rs.soTruongNghi === 0 && rs.soKhongPhaiNgayHoc === 0, rs);
    const ch = await chot(c.bgh);
    check('chốt: mọi bé nghỉ không phép, như luật cũ',
      ch.status === 200 && ch.data.soNghiKhongPhep === TONG && ch.data.soNghiCoPhep === 0
        && ch.data.soDaCoTruoc === 0 && ch.data.soKhongPhaiNgayHoc === 0 && ch.data.lyDo === '', ch.data);
    await sv.dungHan();
  }

  // Nhật ký thao tác ghi lại số bé không học của mỗi lượt chốt.
  {
    const c = new Database(path.join(DIR, 'school.db'), { readonly: true });
    const nk = c.prepare("SELECT detail FROM audit_log WHERE action = 'chot-vang' ORDER BY id").all()
      .map(r => JSON.parse(r.detail || '{}'));
    c.close();
    check('nhật ký chốt sổ có soKhongPhaiNgayHoc và ngayKhongHoc',
      nk.length > 0 && nk.every(x => typeof x.soKhongPhaiNgayHoc === 'number' && 'ngayKhongHoc' in x), nk);
  }
} finally {
  donThuMucTam(DIR);
}
tongKet();
