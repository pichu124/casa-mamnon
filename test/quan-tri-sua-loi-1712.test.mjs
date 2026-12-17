// Bài canh các lỗi màn Quản trị tìm thấy ở đợt review toàn bộ (Đ289 — U12).
//
// Chạy bằng:  node test/quan-tri-sua-loi-1712.test.mjs
//
// [1] quantri-1 — Nhân sự tạo được cô kèm "Phụ trách nhóm", tức phân công cô
//     vào nhóm qua đường tạo cô, trong khi đường chuyển nhóm và đường nhập
//     danh sách cô đều chặn việc ấy với Nhân sự.
// [2] quantri-2 — giới tính nhập từ tệp không đúng hệt "Nam"/"Nữ" ("nữ",
//     "NAM", chữ dựng kiểu NFD) được lưu thô; phiếu Sửa hồ sơ không có lựa
//     chọn khớp nên văn phòng lưu là bị 403, quản lý lưu là mất giới tính.
// [3] quantri-4 — màn Một ngày đếm bé "chưa chấm" vào thứ Bảy, Chủ nhật, và
//     không theo ngày học bù (Đ263).
// [4] vai-quan-ly-6 — bước xem trước khi nhập báo "Sẽ tạo mới nhóm X" dù mọi
//     dòng của nhóm ấy đều lỗi và sẽ bị bỏ qua.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, datChucVu, khoaVaoCoSo,
  khaiHocBu, dungMayChu, taoBoDem, taoReq, taoLogin,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('quan-tri-sua-loi-1712');
sinhDuLieu(DIR);

const mk = {};
for (const [ten, u, cv, cs] of [
  ['Hiệu Trưởng', 'hieutruong', null, null],
  ['Chị Nhân Sự', 'nhansu', 'nhansu', null],
  ['Văn Phòng CS1', 'vanphongcs1', 'vanphong-coso', 'cs1'],
  ['Quản Lý CS2', 'quanlycs2', 'quanly-coso', 'cs2'],
]) {
  mk[u] = taoQuanTri(DIR, ten, u);
  daDoiMatKhau(DIR, u);
  if (cv) datChucVu(DIR, u, cv);
  if (cs) khoaVaoCoSo(DIR, u, cs);
}

// Một tuần không có dữ liệu mẫu nào: thứ Sáu, thứ Bảy (khai học bù cả
// trường), Chủ nhật.
const THU_SAU = '2027-03-12';
const THU_BAY_HOC_BU = '2027-03-13';
const CHU_NHAT = '2027-03-14';
khaiHocBu(DIR, THU_BAY_HOC_BU);

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8423), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const ck = {};
for (const u of Object.keys(mk)) ck[u] = (await login(u, mk[u])).cookie;

try {
  // =========================================================================
  console.log('\n[1] quantri-1: Nhân sự tạo cô được, nhưng không phân cô vào nhóm');
  {
    const kem = await req('POST', '/api/admin/teachers', {
      cookie: ck.nhansu, body: { name: 'Cô Lọt Nhóm', phone: '0909888777', classId: 'c1' },
    });
    check('Nhân sự tạo cô kèm classId → 403', kem.status === 403, [kem.status, kem.data]);
    check('câu từ chối nói đúng việc bị chặn', /Phân công cô vào nhóm/.test(kem.data?.error || ''), kem.data);
    const ds = (await req('GET', '/api/admin/teachers', { cookie: ck.hieutruong })).data || [];
    check('và KHÔNG có tài khoản cô nào được tạo ra', !ds.some(t => t.name === 'Cô Lọt Nhóm'),
      ds.map(t => t.name));

    const khong = await req('POST', '/api/admin/teachers', {
      cookie: ck.nhansu, body: { name: 'Cô Chưa Nhóm', phone: '0909888666' },
    });
    check('Nhân sự tạo cô KHÔNG kèm nhóm → 201 như trước', khong.status === 201, [khong.status, khong.data]);
    const rong = await req('POST', '/api/admin/teachers', {
      cookie: ck.nhansu, body: { name: 'Cô Ô Trống', phone: '0909888555', classId: '' },
    });
    check('ô "Phụ trách nhóm" để trống (classId rỗng) → vẫn 201', rong.status === 201, [rong.status, rong.data]);

    const bgh = await req('POST', '/api/admin/teachers', {
      cookie: ck.hieutruong, body: { name: 'Cô Mới Chồi Hai', phone: '0909888444', classId: 'c1' },
    });
    check('ban giám hiệu tạo cô kèm nhóm → 201 như trước', bgh.status === 201, [bgh.status, bgh.data]);
    const lop = ((await req('GET', '/api/admin/overview', { cookie: ck.hieutruong })).data?.classes || [])
      .find(c => c.id === 'c1');
    check('và cô mới vào đúng nhóm Chồi 2', (lop?.teachers || []).some(t => t.id === bgh.data?.id),
      lop?.teachers);
  }

  // =========================================================================
  console.log('\n[2] quantri-2: giới tính trong tệp nhập được chuẩn hoá về "Nam" / "Nữ"');
  {
    const nfd = 'Nữ'.normalize('NFD');
    const csv = 'Họ tên,Nhóm,Cơ sở,Họ tên phụ huynh,Điện thoại,Ngày sinh,Giới tính\n'
      + 'Trần Thị Thử,Chồi 2,Cơ sở 1,Trần Văn A,0911000001,2023-03-12,nữ\n'
      + 'Lê Văn Thử,Chồi 2,Cơ sở 1,Lê Văn B,0911000002,2023-05-15,NAM\n'
      + `Đỗ Thị Thử,Chồi 2,Cơ sở 1,Đỗ Văn C,0911000003,2023-06-15,${nfd}\n`
      + 'Vũ Bé Trai,Chồi 2,Cơ sở 1,Vũ Văn D,0911000004,2023-07-15,trai\n'
      + 'Hà Bé Gái,Chồi 2,Cơ sở 1,Hà Văn E,0911000005,2023-08-15, F \n'
      + 'Mai Chưa Ghi,Chồi 2,Cơ sở 1,Mai Văn G,0911000006,2023-09-15,\n'
      + 'Lý Ghi Lạ,Chồi 2,Cơ sở 1,Lý Văn H,0911000007,2023-10-15,khác\n';
    const pv = await req('POST', '/api/admin/import/preview', { cookie: ck.hieutruong, body: { csv } });
    const theoTen = new Map((pv.data?.rows || []).map(r => [r.hoTen, r]));
    check('xem trước → 200', pv.status === 200, [pv.status, pv.data?.error]);
    const gt = (ten) => theoTen.get(ten)?.gioiTinh;
    check('"nữ", chữ NFD, "F" → "Nữ"', gt('Trần Thị Thử') === 'Nữ' && gt('Đỗ Thị Thử') === 'Nữ' && gt('Hà Bé Gái') === 'Nữ',
      [gt('Trần Thị Thử'), gt('Đỗ Thị Thử'), gt('Hà Bé Gái')]);
    check('"NAM", "trai" → "Nam"', gt('Lê Văn Thử') === 'Nam' && gt('Vũ Bé Trai') === 'Nam',
      [gt('Lê Văn Thử'), gt('Vũ Bé Trai')]);
    check('ô trống vẫn là trống, không phải lỗi',
      gt('Mai Chưa Ghi') === '' && !(theoTen.get('Mai Chưa Ghi')?.loi || []).length, theoTen.get('Mai Chưa Ghi'));
    const la = theoTen.get('Lý Ghi Lạ') || {};
    check('giá trị không nhận ra ("khác") → lỗi của dòng, nói rõ cách sửa',
      (la.loi || []).some(x => /giới tính "khác"/.test(x) && /Nam hoặc Nữ/.test(x)), la.loi);
    check('chỉ đúng một dòng lỗi', pv.data?.loi === 1, pv.data?.loi);

    const im = await req('POST', '/api/admin/import/commit', { cookie: ck.hieutruong, body: { csv } });
    check('nhập → 6 bé, bỏ qua dòng lỗi', im.status === 200 && im.data?.imported === 6, [im.status, im.data]);

    const ds = (await req('GET', '/api/admin/students?classId=c1&keCaNghi=1', { cookie: ck.vanphongcs1 })).data || [];
    const luu = Object.fromEntries(ds.filter(s => /Thử|Bé|Chưa Ghi/.test(s.name)).map(s => [s.name, s.gender]));
    check('lưu xuống đúng chữ "Nữ" / "Nam" (NFC)',
      luu['Trần Thị Thử'] === 'Nữ' && luu['Đỗ Thị Thử'] === 'Nữ' && luu['Hà Bé Gái'] === 'Nữ'
        && luu['Lê Văn Thử'] === 'Nam' && luu['Vũ Bé Trai'] === 'Nam', luu);
    check('ô trống lưu là chưa ghi', !luu['Mai Chưa Ghi'], luu['Mai Chưa Ghi']);

    // Văn phòng gửi TRỌN phiếu như màn Sửa hồ sơ, chỉ đổi nhóm. Ô Giới tính
    // của phiếu chỉ chọn được "Nam" / "Nữ" / trống: lưu thô "nữ" thì ô hiện
    // trống và phiếu gửi '' — chính là gói làm văn phòng ăn 403 trước bản vá.
    for (const ten of ['Trần Thị Thử', 'Lê Văn Thử', 'Đỗ Thị Thử']) {
      const s = ds.find(x => x.name === ten);
      const r = await req('PUT', `/api/admin/students/${s.id}`, {
        cookie: ck.vanphongcs1,
        body: {
          name: s.name, code: s.code || '', dob: s.dob || '', gender: ['Nam', 'Nữ'].includes(s.gender) ? s.gender : '',
          address: s.address || '', ethnicity: s.ethnicity || '', classId: 'c2',
        },
      });
      check(`văn phòng chuyển nhóm cho bé ${ten} → 200`, r.status === 200, [r.status, r.data?.error]);
    }

    const mot = await req('POST', '/api/admin/students', {
      cookie: ck.vanphongcs1,
      body: { hoTen: 'Ngô Bé Lẻ', tenLop: 'Lá 1', phHoTen: 'Ngô Văn Lẻ', phSdt: '0911000008', ngaySinh: '2022-04-04', gioiTinh: 'nam' },
    });
    check('nhận một bé (đường lẻ) → 201', mot.status === 201, [mot.status, mot.data]);
    const le = ((await req('GET', '/api/admin/students?classId=c2', { cookie: ck.vanphongcs1 })).data || [])
      .find(s => s.name === 'Ngô Bé Lẻ');
    check('đường nhận một bé cũng chuẩn hoá "nam" → "Nam"', le?.gender === 'Nam', le?.gender);
  }

  // =========================================================================
  console.log('\n[3] quantri-4: màn Một ngày không đếm "chưa chấm" ngày bé không đi học');
  {
    const xem = async (ngay) => (await req('GET', `/api/admin/mot-ngay?ngay=${ngay}`, { cookie: ck.hieutruong })).data || {};
    const cs1 = (d) => (d.theoCoSo || []).find(x => x.campusId === 'cs1') || {};

    const sau = await xem(THU_SAU);
    const soBe = sau.be?.dangHoc;
    check('thứ Sáu chưa ai chấm: chưa chấm = sĩ số (như trước)',
      soBe > 0 && sau.be?.chuaCham === soBe, sau.be);
    const cn = await xem(CHU_NHAT);
    check('Chủ nhật: chưa chấm = 0', cn.be?.chuaCham === 0, cn.be);
    check('Chủ nhật: bảng cơ sở 1 chưa chấm = 0', cs1(cn).chuaCham === 0, cs1(cn));
    check('Chủ nhật: sĩ số vẫn đếm đủ', cn.be?.dangHoc === soBe && cs1(cn).dangHoc === cs1(sau).dangHoc
      && cs1(sau).chuaCham === cs1(sau).dangHoc, [cn.be?.dangHoc, cs1(cn), cs1(sau)]);
    const hb = await xem(THU_BAY_HOC_BU);
    check('thứ Bảy có học bù cả trường: chưa chấm = sĩ số', hb.be?.chuaCham === soBe, hb.be);
  }

  // =========================================================================
  console.log('\n[4] vai-quan-ly-6: xem trước không hứa tạo nhóm cho dòng lỗi');
  {
    const csv = 'Họ tên,Nhóm,Họ tên phụ huynh,Điện thoại,Ngày sinh\n'
      + 'Trần Bé Một,Mầm 1,Trần Văn Một,0977100001,2023-01-01\n'
      + 'Phan Bé Ba,Chồi 2,Phan Văn Ba,0977100003,2023-01-01\n'
      + 'Lê Bé Bốn,Mầm 9,Lê Văn Bốn,0977100004,2023-01-01\n';
    const pv = await req('POST', '/api/admin/import/preview', { cookie: ck.quanlycs2, body: { csv } });
    const ba = (pv.data?.rows || []).find(r => r.hoTen === 'Phan Bé Ba') || {};
    check('dòng nhóm Chồi 2 (của cơ sở 1) là lỗi', (ba.loi || []).some(x => /không thuộc cơ sở của bạn/.test(x)), ba.loi);
    check('lopMoi KHÔNG có "Chồi 2"', !(pv.data?.lopMoi || []).includes('Chồi 2'), pv.data?.lopMoi);
    check('lopMoi vẫn có nhóm mới thật "Mầm 9"', JSON.stringify(pv.data?.lopMoi) === '["Mầm 9"]', pv.data?.lopMoi);
  }
} finally {
  await sv.dung();
  donThuMucTam(DIR);
}
tongKet();
