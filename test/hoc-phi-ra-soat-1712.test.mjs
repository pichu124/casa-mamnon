// Bài canh các lỗi phân hệ Học phí tìm ra trong đợt rà soát toàn app (Đ289,
// nhóm U08). Mỗi mục là một lỗi đã tái hiện được trên app thật.
//
// Chạy bằng:  node test/hoc-phi-ra-soat-1712.test.mjs
//
// [1] an-hocphi-1   Ưu đãi (mang hoàn cảnh gia đình) chỉ tới tay người đọc
//                   được bảng ưu đãi và gia đình của chính bé. Văn phòng và cô
//                   mở sổ tiền của bé thì `uuDai` rỗng.
// [2] an-hocphi-2   Tài khoản bị khoá vào một cơ sở KHÔNG ghi được tài khoản
//                   nhận tiền / ảnh QR dùng chung cả trường.
// [3] an-hocphi-3   Bé đã nghỉ mà còn khoản chưa nộp vẫn hiện trên sổ tiền.
// [4] vai-quan-ly-4 Ghi sổ hàng loạt ghi đúng loại khoản (tiền ăn, xe…).
// [5] an-hocphi-5   Người bị khoá một cơ sở không sửa, gửi duyệt hay xin mở
//                   khoá được biểu phí CẢ TRƯỜNG.
// [6] an-hocphi-6   Ban giám hiệu trả lại biểu phí thì ghi chú của kế toán còn
//                   nguyên.
import path from 'node:path';
import Database from 'better-sqlite3';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu,
  taoBoDem, taoReq, taoLogin, datChucVu, khoaVaoCoSo,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('hoc-phi-ra-soat-1712');
sinhDuLieu(DIR, { phanHe: true });

const mk = {};
for (const [t, ho] of [
  ['rs_bgh', 'Hiệu trưởng'], ['rs_kt', 'Kế toán'], ['rs_vp1', 'Văn phòng CS1'],
  ['rs_ql1', 'Quản trị CS1 chưa khai chức vụ'], ['rs_kt1', 'Kế toán CS1'], ['rs_kt2', 'Kế toán CS2'],
]) mk[t] = taoQuanTri(DIR, ho, t);
daDoiMatKhau(DIR, ...Object.keys(mk));
datChucVu(DIR, 'rs_bgh', 'hieu-truong');
datChucVu(DIR, 'rs_kt', 'ketoan');
datChucVu(DIR, 'rs_kt1', 'ketoan');
datChucVu(DIR, 'rs_kt2', 'ketoan');
datChucVu(DIR, 'rs_vp1', 'vanphong-coso');
khoaVaoCoSo(DIR, 'rs_vp1', 'cs1');
khoaVaoCoSo(DIR, 'rs_ql1', 'cs1');
khoaVaoCoSo(DIR, 'rs_kt1', 'cs1');
khoaVaoCoSo(DIR, 'rs_kt2', 'cs2');

// Một bé ở cơ sở 2 (nhóm Mầm 1 chưa có bé) để có gia đình chịu ảnh hưởng của
// tài khoản dùng chung.
const CSDL = path.join(DIR, 'school.db');
{
  const conn = new Database(CSDL);
  conn.prepare("INSERT INTO students (id, name, classId, active, createdAt) VALUES ('sx2', 'Trần Bé Cơ Sở Hai', 'c3', 1, '2026-09-01')").run();
  conn.prepare("INSERT OR IGNORE INTO student_parents (studentId, parentId) VALUES ('sx2', 'p9')").run();
  conn.close();
}
const docDb = (sql, args = []) => {
  const conn = new Database(CSDL, { readonly: true });
  try { return conn.prepare(sql).all(...args); } finally { conn.close(); }
};

const PNG_1x1 = 'data:image/png;base64,'
  + 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8415), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

try {
  const c = {};
  for (const t of Object.keys(mk)) c[t] = (await login(t, mk[t])).cookie;
  c.co = (await login('giaovien', '123456')).cookie;
  c.ph = (await login('phuhuynh', '123456')).cookie;
  c.nga = (await login('ph.nga', '123456')).cookie;

  // =========================================================================
  console.log('\n[1] an-hocphi-1 — ưu đãi không lộ sang văn phòng và cô qua sổ tiền của bé');
  {
    const dat = await req('POST', '/api/hocphi/uu-dai', {
      cookie: c.rs_kt,
      body: { studentId: 's1', ten: 'MOC-UUDAI Miễn giảm hộ nghèo', kieu: 'phan-tram', giaTri: 50 },
    });
    check('đối chứng — kế toán đặt được ưu đãi cho bé s1', dat.status === 201, dat.status);

    const vp = await req('GET', '/api/hocphi?studentId=s1', { cookie: c.rs_vp1 });
    check('văn phòng cơ sở vẫn mở được sổ tiền của bé', vp.status === 200, vp.status);
    check('NHƯNG không nhận ưu đãi của bé (chốt docUuDaiDuoc)',
      Array.isArray(vp.data?.uuDai) && vp.data.uuDai.length === 0, vp.data?.uuDai);
    check('cả gói trả về không có tên ưu đãi',
      !JSON.stringify(vp.data || {}).includes('MOC-UUDAI'), 'chuỗi mốc lọt ra');

    const co = await req('GET', '/api/hocphi?studentId=s1', { cookie: c.co });
    check('cô nhóm Chồi 2 vẫn mở được sổ tiền của bé', co.status === 200, co.status);
    check('NHƯNG không nhận ưu đãi của bé',
      Array.isArray(co.data?.uuDai) && co.data.uuDai.length === 0 && !JSON.stringify(co.data).includes('MOC-UUDAI'),
      co.data?.uuDai);

    const kt = await req('GET', '/api/hocphi?studentId=s1', { cookie: c.rs_kt });
    check('đối chứng — kế toán vẫn thấy ưu đãi',
      (kt.data?.uuDai || []).some(u => u.ten === 'MOC-UUDAI Miễn giảm hộ nghèo'), kt.data?.uuDai);
    const ph = await req('GET', '/api/hocphi?studentId=s1', { cookie: c.ph });
    check('đối chứng — gia đình của chính bé vẫn thấy ưu đãi của con',
      (ph.data?.uuDai || []).some(u => u.ten === 'MOC-UUDAI Miễn giảm hộ nghèo'), ph.data?.uuDai);
  }

  // =========================================================================
  console.log('\n[2] an-hocphi-2 — tài khoản khoá một cơ sở không đổi được tài khoản dùng chung');
  {
    const CHUNG = { campusId: '', maNganHang: '970436', soTaiKhoan: '0011001234567', chuTaiKhoan: 'TRUONG CASA', daDoiChieu: true };
    let r = await req('PUT', '/api/hocphi/tai-khoan', { cookie: c.rs_bgh, body: CHUNG });
    check('đối chứng — hiệu trưởng toàn trường đặt được tài khoản dùng chung', r.status === 200, r.status);
    r = await req('POST', '/api/hocphi/tai-khoan/qr-anh', {
      cookie: c.rs_bgh, body: { campusId: '', anh: PNG_1x1, daQuetThu: true },
    });
    check('đối chứng — hiệu trưởng toàn trường tải được ảnh QR dùng chung', r.status === 200, r.status);

    r = await req('POST', '/api/hocphi', {
      cookie: c.rs_bgh,
      body: { studentId: 'sx2', kyThu: 'Tháng 12/2026', noiDung: 'Học phí tháng 12', soTien: 5000000, hanNop: '2026-12-25' },
    });
    const khoanCs2 = r.data?.id;

    const gTk = await req('GET', '/api/hocphi/tai-khoan', { cookie: c.rs_ql1 });
    check('máy chủ nói cho tài khoản khoá cơ sở 1 biết nó ghi vào dòng của cơ sở 1',
      gTk.status === 200 && gTk.data?.campusIdGhi === 'cs1', gTk.data?.campusIdGhi);
    const gTkBgh = await req('GET', '/api/hocphi/tai-khoan', { cookie: c.rs_bgh });
    check('và với người toàn trường là dòng dùng chung', gTkBgh.data?.campusIdGhi === '', gTkBgh.data?.campusIdGhi);

    r = await req('PUT', '/api/hocphi/tai-khoan', {
      cookie: c.rs_ql1,
      body: { ...CHUNG, maNganHang: '970422', soTaiKhoan: '9999888877776666', chuTaiKhoan: 'NGUOI KHAC' },
    });
    check('quản trị khoá cơ sở 1 KHÔNG ghi được tài khoản dùng chung cả trường', r.status === 403,
      `${r.status} ${JSON.stringify(r.data).slice(0, 120)}`);
    check('câu từ chối nói rõ đó là việc của ban giám hiệu toàn trường',
      /ban giám hiệu toàn trường/.test(r.data?.error || ''), r.data?.error);

    r = await req('POST', '/api/hocphi/tai-khoan/qr-anh', {
      cookie: c.rs_ql1, body: { campusId: '', anh: PNG_1x1, daQuetThu: true },
    });
    check('cũng không tải được ảnh QR dùng chung', r.status === 403, r.status);
    r = await req('DELETE', '/api/hocphi/tai-khoan/qr-anh?campusId=', { cookie: c.rs_ql1 });
    check('cũng không gỡ được ảnh QR dùng chung', r.status === 403, r.status);
    check('ảnh QR dùng chung còn nguyên',
      docDb("SELECT campusId FROM hocphi_qr_anh WHERE campusId = ''").length === 1);

    const ph2 = await req('GET', `/api/hocphi/chuyen-khoan?khoanId=${encodeURIComponent(khoanCs2)}`, { cookie: c.nga });
    check('gia đình bé cơ sở 2 vẫn thấy đúng số tài khoản cũ',
      ph2.status === 200 && ph2.data?.soTaiKhoan === '0011001234567', `${ph2.status} ${ph2.data?.soTaiKhoan}`);

    r = await req('PUT', '/api/hocphi/tai-khoan', {
      cookie: c.rs_ql1, body: { ...CHUNG, campusId: 'cs1', soTaiKhoan: '1234123412' },
    });
    check('đối chứng — vẫn ghi được tài khoản RIÊNG của cơ sở mình', r.status === 200, r.status);
    r = await req('PUT', '/api/hocphi/tai-khoan', {
      cookie: c.rs_ql1, body: { ...CHUNG, campusId: 'cs2' },
    });
    check('đối chứng — và vẫn bị chặn ở cơ sở khác', r.status === 403, r.status);
  }

  // =========================================================================
  console.log('\n[3] an-hocphi-3 — bé nghỉ học mà còn nợ vẫn nằm trên sổ tiền');
  {
    const r = await req('POST', '/api/hocphi', {
      cookie: c.rs_kt,
      body: { studentId: 's3', kyThu: 'Tháng 12/2026', noiDung: 'Học phí tháng 12', soTien: 9000000 },
    });
    check('đối chứng — ghi được một khoản 9.000.000 đ cho bé s3', r.status === 201, r.status);

    const doc = async (cookie, ky = '') => {
      const b = await req('GET', `/api/hocphi/bang${ky ? `?kyThu=${encodeURIComponent(ky)}` : ''}`, { cookie });
      const be = (b.data?.bang || []).flatMap(cs => cs.nhom.flatMap(n => n.be.map(x => ({ ...x, the: cs.ten }))));
      return { status: b.status, be, tong: be.reduce((t, x) => t + Number(x.tienChuaNop || 0), 0), bang: b.data?.bang || [] };
    };
    const truoc = await doc(c.rs_kt);
    check('trước khi nghỉ — s3 có trên sổ', truoc.be.some(x => x.id === 's3'));

    const nghi = await req('DELETE', '/api/admin/students/s3', { cookie: c.rs_bgh });
    check('đối chứng — cho bé s3 nghỉ học được', nghi.status === 200, nghi.status);

    const sau = await doc(c.rs_kt);
    const s3 = sau.be.find(x => x.id === 's3');
    check('SAU KHI NGHỈ, bé s3 VẪN CÒN trên sổ tiền', !!s3, sau.be.map(x => x.id));
    check('tổng còn nợ trên sổ KHÔNG hụt đi', sau.tong === truoc.tong, { truoc: truoc.tong, sau: sau.tong });
    const s3Truoc = truoc.be.find(x => x.id === 's3');
    check('món nợ của bé y nguyên như lúc còn đi học (gồm khoản 9.000.000 đ vừa ghi)',
      s3 && s3Truoc.tienChuaNop >= 9000000 && s3.tienChuaNop === s3Truoc.tienChuaNop && s3.chuaNop === s3Truoc.chuaNop,
      { truoc: s3Truoc, sau: s3 });
    check('và nằm trong một thẻ riêng nói rõ bé đã nghỉ học',
      s3 && /nghỉ học/i.test(s3.the) && s3.daNghi === true, s3);
    const theNghi = sau.bang.find(cs => /nghỉ học/i.test(cs.ten));
    check('thẻ ấy là thẻ cuối bảng', theNghi && sau.bang[sau.bang.length - 1] === theNghi,
      sau.bang.map(x => x.ten));
    check('thẻ ấy chỉ gồm bé CÒN khoản chưa nộp',
      theNghi && theNghi.nhom.every(n => n.be.every(x => x.chuaNop > 0)), theNghi);

    const vp1 = await doc(c.rs_vp1);
    check('văn phòng cơ sở 1 cũng thấy món nợ của bé cơ sở mình', vp1.be.some(x => x.id === 's3'), vp1.be.map(x => x.id));
    const kt2 = await doc(c.rs_kt2);
    check('kế toán khoá cơ sở 2 KHÔNG thấy bé của cơ sở 1', !kt2.be.some(x => x.id === 's3'), kt2.be.map(x => x.id));

    const kyKhac = await doc(c.rs_kt, 'Kỳ không có thật');
    check('lọc một kỳ thu khác thì bé đã nghỉ không hiện (không có nợ ở kỳ đó)',
      !kyKhac.be.some(x => x.id === 's3'), kyKhac.be.map(x => x.id));

    // Nộp xong thì thôi hiện — thẻ này để đi thu, không phải danh sách bé đã nghỉ.
    const khoan = docDb("SELECT id FROM hocphi_khoan WHERE studentId = 's3' AND daNop = 0");
    for (const k of khoan) await req('POST', `/api/hocphi/${k.id}/xac-nhan`, { cookie: c.rs_kt, body: {} });
    const nop = await doc(c.rs_kt);
    check('nộp hết rồi thì bé đã nghỉ thôi hiện trên sổ', !nop.be.some(x => x.id === 's3'), nop.be.map(x => x.id));
  }

  // =========================================================================
  console.log('\n[4] vai-quan-ly-4 — ghi sổ hàng loạt ghi đúng loại khoản');
  {
    const sai = await req('POST', '/api/hocphi/hang-loat', {
      cookie: c.rs_kt,
      body: { pham: 'nhom', id: 'c2', kyThu: 'Tháng 12/2026', noiDung: 'Lạ', soTien: 1000, loai: 'loai-la' },
    });
    check('loại lạ bị từ chối', sai.status === 400, sai.status);

    const r = await req('POST', '/api/hocphi/hang-loat', {
      cookie: c.rs_kt,
      body: { pham: 'nhom', id: 'c2', kyThu: 'Tháng 12/2026', noiDung: 'Xe đưa đón tháng 12', soTien: 600000, loai: 'xe-dua-don' },
    });
    check('ghi sổ cả nhóm Lá 1 được', r.status === 201 && r.data?.daTao > 0, r.data);
    const beLa = docDb("SELECT id FROM students WHERE classId = 'c2' AND active = 1").map(x => x.id);
    let dung = 0;
    for (const id of beLa) {
      const so = await req('GET', `/api/hocphi?studentId=${id}`, { cookie: c.rs_kt });
      const k = (so.data?.khoan || []).find(x => x.noiDung === 'Xe đưa đón tháng 12');
      if (k && k.loai === 'xe-dua-don' && so.data.tongChuaNopDuocUuDai === so.data.tongChuaNop - 600000) dung++;
    }
    check('mọi khoản vừa ghi mang loại Xe đưa đón, và không tính vào phần được ưu đãi',
      dung === beLa.length && beLa.length > 0, { dung, tong: beLa.length });

    const md = await req('POST', '/api/hocphi/hang-loat', {
      cookie: c.rs_kt,
      body: { pham: 'nhom', id: 'c2', kyThu: 'Tháng 12/2026', noiDung: 'Học phí tháng 12 lá', soTien: 1000 },
    });
    const so = await req('GET', `/api/hocphi?studentId=${beLa[0]}`, { cookie: c.rs_kt });
    check('đối chứng — không gửi loại thì vẫn là Học phí như cũ',
      md.status === 201 && (so.data?.khoan || []).find(x => x.noiDung === 'Học phí tháng 12 lá')?.loai === 'hoc-phi');
  }

  // =========================================================================
  console.log('\n[5] an-hocphi-5 — người khoá một cơ sở không chiếm được biểu phí cả trường');
  {
    const DONG = [{ noiDung: 'Học phí', loai: 'hoc-phi', soTien: 5000000 }];
    const tao = await req('POST', '/api/hocphi/bieu-phi', {
      cookie: c.rs_bgh, body: { ten: 'BP cả trường', namHoc: '2026-2027', campusId: '', dong: DONG },
    });
    check('đối chứng — ban giám hiệu soạn được biểu phí cả trường', tao.status === 201 && !tao.data?.campusId, tao.status);
    const bpId = tao.data?.id;

    const ds = await req('GET', '/api/hocphi/bieu-phi', { cookie: c.rs_kt1 });
    const x = (ds.data?.bieuPhi || []).find(b => b.id === bpId);
    check('kế toán khoá cơ sở 1 vẫn ĐỌC được biểu phí cả trường', !!x);
    check('nhưng máy chủ không mời sửa / gửi duyệt',
      x && x.quyen.suaDuoc === false && x.quyen.guiDuyetDuoc === false, x && x.quyen);

    const chiem = await req('POST', '/api/hocphi/bieu-phi', {
      cookie: c.rs_kt1, body: { id: bpId, ten: 'BP cả trường', namHoc: '2026-2027', campusId: 'cs1', dong: [{ ...DONG[0], soTien: 1000 }] },
    });
    check('lưu lại với campusId của cơ sở mình bị chặn', chiem.status === 403, `${chiem.status} ${chiem.data?.campusId}`);
    const banGhi = docDb('SELECT campusId FROM hocphi_bieuphi WHERE id = ?', [bpId])[0];
    const tong = docDb('SELECT SUM(soTien) t FROM hocphi_bieuphi_dong WHERE bieuPhiId = ?', [bpId])[0].t;
    check('biểu phí cả trường còn nguyên chủ và nguyên giá',
      banGhi && !banGhi.campusId && tong === 5000000, { banGhi, tong });

    const gui = await req('POST', `/api/hocphi/bieu-phi/${bpId}/gui`, { cookie: c.rs_kt1, body: {} });
    check('gửi duyệt biểu phí cả trường bị chặn', gui.status === 403, gui.status);

    const kt = await req('GET', '/api/hocphi/bieu-phi', { cookie: c.rs_kt });
    const y = (kt.data?.bieuPhi || []).find(b => b.id === bpId);
    check('đối chứng — kế toán toàn trường vẫn sửa được', y && y.quyen.suaDuoc === true, y && y.quyen);

    await req('POST', `/api/hocphi/bieu-phi/${bpId}/gui`, { cookie: c.rs_kt, body: {} });
    const duyet = await req('POST', `/api/hocphi/bieu-phi/${bpId}/duyet`, { cookie: c.rs_bgh, body: { quyetDinh: 'duyet' } });
    check('đối chứng — ban giám hiệu duyệt xong, biểu phí khoá', duyet.data?.trangThai === 'da-duyet', duyet.data?.trangThai);
    const ds2 = await req('GET', '/api/hocphi/bieu-phi', { cookie: c.rs_kt1 });
    const z = (ds2.data?.bieuPhi || []).find(b => b.id === bpId);
    check('không mời kế toán khoá cơ sở 1 xin mở khoá',
      z && z.quyen.xinMoDuoc === false && z.quyen.moKhoaDuoc === false && z.quyen.chepDuoc === false, z && z.quyen);
    const xin = await req('POST', `/api/hocphi/bieu-phi/${bpId}/xin-mo`, {
      cookie: c.rs_kt1, body: { lyDo: 'Muốn đổi giá cho cơ sở 1' },
    });
    check('xin mở khoá biểu phí cả trường bị chặn', xin.status === 403, xin.status);

    const rieng = await req('POST', '/api/hocphi/bieu-phi', {
      cookie: c.rs_kt1, body: { ten: 'BP riêng cơ sở 1', campusId: 'cs1', dong: DONG },
    });
    check('đối chứng — vẫn soạn được biểu phí riêng của cơ sở mình',
      rieng.status === 201 && rieng.data?.quyen?.suaDuoc === true, rieng.status);
    const sua = await req('POST', '/api/hocphi/bieu-phi', {
      cookie: c.rs_kt1, body: { id: rieng.data?.id, ten: 'BP riêng cơ sở 1 (sửa)', campusId: 'cs1', dong: DONG },
    });
    check('và sửa được nó', sua.status === 200, sua.status);
  }

  // =========================================================================
  console.log('\n[6] an-hocphi-6 — trả lại biểu phí không xoá ghi chú của kế toán');
  {
    const GHI = 'MOC-GHICHU-KT đã trừ đóng trước của 12 nhà';
    const tao = await req('POST', '/api/hocphi/bieu-phi', {
      cookie: c.rs_kt,
      body: { ten: 'BP KT', namHoc: '2026-2027', ghiChu: GHI, dong: [{ noiDung: 'Học phí', loai: 'hoc-phi', soTien: 5000000 }] },
    });
    const id = tao.data?.id;
    await req('POST', `/api/hocphi/bieu-phi/${id}/gui`, { cookie: c.rs_kt, body: {} });
    const tra = await req('POST', `/api/hocphi/bieu-phi/${id}/duyet`, {
      cookie: c.rs_bgh, body: { quyetDinh: 'tra-lai', yKien: 'Sai giá bán trú' },
    });
    check('đối chứng — trả lại được', tra.status === 200 && tra.data?.trangThai === 'nhap', tra.status);
    check('ghi chú GỐC của kế toán còn nguyên', String(tra.data?.ghiChu || '').includes(GHI), tra.data?.ghiChu);
    check('và ý kiến trả lại vẫn đi theo bản ghi', /Sai giá bán trú/.test(String(tra.data?.ghiChu || '')), tra.data?.ghiChu);

    await req('POST', `/api/hocphi/bieu-phi/${id}/gui`, { cookie: c.rs_kt, body: {} });
    const tra2 = await req('POST', `/api/hocphi/bieu-phi/${id}/duyet`, {
      cookie: c.rs_bgh, body: { quyetDinh: 'tra-lai', yKien: 'Thiếu dòng tiền xe' },
    });
    const g = String(tra2.data?.ghiChu || '');
    check('trả lại lần hai không đè lý do lần đầu',
      g.includes(GHI) && /Sai giá bán trú/.test(g) && /Thiếu dòng tiền xe/.test(g), g);

    // Ghi chú dài + ý kiến trả lại dài: kế toán mở ra rồi bấm Lưu (màn gửi lại
    // nguyên ô ghi chú). Lý do trả lại MỚI NHẤT nằm cuối chuỗi, không được rơi.
    const dai = await req('POST', '/api/hocphi/bieu-phi', {
      cookie: c.rs_kt,
      body: { ten: 'BP dài', namHoc: '2026-2027', ghiChu: 'x'.repeat(480), dong: [{ noiDung: 'Học phí', loai: 'hoc-phi', soTien: 5000000 }] },
    });
    const idDai = dai.data?.id;
    await req('POST', `/api/hocphi/bieu-phi/${idDai}/gui`, { cookie: c.rs_kt, body: {} });
    const yKienDai = 'y'.repeat(300) + ' MOC-LYDO-MOI-NHAT';
    const tra3 = await req('POST', `/api/hocphi/bieu-phi/${idDai}/duyet`, {
      cookie: c.rs_bgh, body: { quyetDinh: 'tra-lai', yKien: yKienDai },
    });
    check('đối chứng — trả lại biểu phí ghi chú dài được', tra3.status === 200 && tra3.data?.trangThai === 'nhap', tra3.status);
    const luu = await req('POST', '/api/hocphi/bieu-phi', {
      cookie: c.rs_kt,
      body: { id: idDai, ten: 'BP dài', namHoc: '2026-2027', ghiChu: tra3.data?.ghiChu, dong: [{ noiDung: 'Học phí', loai: 'hoc-phi', soTien: 5000000 }] },
    });
    check('đối chứng — kế toán lưu lại được', luu.status === 200, luu.status);
    const docLai = await req('GET', '/api/hocphi/bieu-phi', { cookie: c.rs_kt });
    const bpDai = (docLai.data?.bieuPhi || []).find((x) => x.id === idDai);
    check('lưu lại sau khi trả lại không cắt mất lý do trả lại mới nhất',
      String(bpDai?.ghiChu || '').endsWith(`Ban giám hiệu trả lại: ${yKienDai}`), String(bpDai?.ghiChu || '').slice(-60));
  }
} finally {
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
