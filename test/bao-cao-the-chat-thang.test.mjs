// Bài canh BÁO CÁO THỂ CHẤT (P.E) THEO THÁNG (Đ281, mục 8c — phản hồi trường 09/12).
//
// Chạy bằng:  node test/bao-cao-the-chat-thang.test.mjs
//
// "Báo cáo P.E — cô thể chất, theo tháng, điền sẵn từ kế hoạch, thêm nhận xét
// chung." Dùng lại đúng luồng của báo cáo tháng (điền sẵn, duyệt, ngày công bố).
//
//   [1] Dữ liệu mẫu có mẫu "Báo cáo thể chất tháng": một dòng góc Thể chất và
//       một ô nhận xét chung.
//   [2] Mở bản P.E của tháng: dòng Thể chất nhận bài thể chất của kế hoạch kèm
//       ký tự thang P.E (NA / N / S / M) và chú giải; không nhận bài góc khác;
//       ô nhận xét chung để cô viết.
//   [3] Chỉ cô thể chất mở được khi nhóm đã khai cô thể chất; nhóm chưa khai
//       thì cô phụ trách nhóm soạn thay như cũ.
//   [4] Duyệt và ngày công bố y như báo cáo tháng: gia đình chỉ thấy khi quản
//       lý đã duyệt VÀ tới ngày công bố.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, HOM_NAY,
} from './_chung.mjs';
import Database from 'better-sqlite3';
import path from 'path';

const { check, tongKet } = taoBoDem();
const CONG = Number(process.env.TEST_PORT || 8281);

const DIR = thuMucTam('bao-cao-the-chat-thang');
sinhDuLieu(DIR, { phanHe: true });
batPhanHe(DIR, ['kehoachbe', 'baocaohoctap']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'bctc281_ht');
daDoiMatKhau(DIR, 'bctc281_ht');
// Nhóm c1: t3 (giaovien3) khai là cô thể chất. Nhóm c2 chưa khai cô thể chất.
{
  const c = new Database(path.join(DIR, 'school.db'));
  c.prepare("INSERT OR IGNORE INTO class_teachers (classId, teacherId, vaiTro, ganLuc) VALUES ('c1', 't3', 'phu', ?)").run(new Date().toISOString());
  c.prepare("INSERT OR REPLACE INTO class_teacher_nhom (classId, teacherId, nhom) VALUES ('c1', 't3', 'the-chat')").run();
  // Kế hoạch tháng này của s1 trong dữ liệu mẫu đã duyệt (khoá): đưa về nháp
  // để bài lập lại được phần thể chất và phần Montessori.
  c.prepare("UPDATE kehoachbe_ke SET trangThai = 'nhap' WHERE studentId = 's1'").run();
  c.prepare("UPDATE kehoachbe_ke_ct SET trangThai = 'nhap' WHERE keId IN (SELECT id FROM kehoachbe_ke WHERE studentId = 's1')").run();
  c.close();
}

const sv = await dungMayChu({ port: CONG, dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
try {
  const QL = (await login('bctc281_ht', mk)).cookie;
  const GV = (await login('giaovien', '123456')).cookie;       // cô phụ trách nhóm c1
  const GV2 = (await login('giaovien2', '123456')).cookie;     // cô phụ trách nhóm c2
  const GV3 = (await login('giaovien3', '123456')).cookie;     // cô thể chất của c1
  const GVNN = (await login('giaovien.nn', '123456')).cookie;
  const PH = (await login('phuhuynh', '123456')).cookie;       // mẹ bé s1
  const THANG = HOM_NAY().slice(0, 7);
  const KY = { tuNgay: `${THANG}-01`, denNgay: HOM_NAY() };

  // =========================================================================
  console.log('\n[1] Mẫu "Báo cáo thể chất tháng" của dữ liệu mẫu');
  const ds = await req('GET', '/api/baocaohoctap/mau?loai=thechat', { cookie: GV3 });
  const mauTC = (ds.data.mau || []).find(m => m.ten === 'Báo cáo thể chất tháng');
  check('có mẫu loại thể chất "Báo cáo thể chất tháng", lứa 0–72 tháng, đang dùng',
    !!mauTC && mauTC.loai === 'thechat' && mauTC.active && mauTC.tuThang === 0 && mauTC.denThang === 72, ds.data.mau);
  const dongTC = (await req('GET', `/api/baocaohoctap/mau/${mauTC?.id}`, { cookie: GV3 })).data.dong || [];
  check('mẫu có đúng một dòng góc Thể chất (Trả lời dài) và một ô nhận xét chung không gắn góc',
    dongTC.length === 2 && dongTC.filter(d => d.gocLinhVuc === 'the-chat' && d.kieu === 'chu').length === 1
      && dongTC.some(d => !d.gocLinhVuc && d.kieu === 'chu' && /Nhận xét chung/.test(d.tieuDe)), dongTC);

  // =========================================================================
  console.log('\n[2] Bản P.E của tháng: bài thể chất + ký tự thang P.E');
  const dm = (await req('GET', '/api/kehoachbe/bai-hoc', { cookie: GV3 })).data.baiHoc || [];
  const bai = (ten) => dm.find(x => x.ten === ten);
  const TC = ['Đi theo vạch', 'Bật xa tại chỗ', 'Ném bóng trúng đích', 'Bò chui qua cổng'].map(bai);
  const thapHong = bai('Tháp hồng');
  check('chuẩn bị: kho có bốn bài thể chất và bài Tháp hồng', TC.every(Boolean) && !!thapHong);
  // s1 đã có kế hoạch tháng này trong dữ liệu mẫu: lưu đè phần thể chất và
  // phần Montessori, mang dấu giờ của đúng phần đó để không bị coi là xung đột.
  const keCua = async () => ((await req('GET', `/api/kehoachbe?classId=c1&thang=${THANG}`, { cookie: GV3 })).data.danhSach || [])
    .find(x => x.studentId === 's1')?.ke || { baiHoc: [] };
  const moc = async (ct) => (((await keCua()).chuongTrinh || {})[ct] || {}).capNhatLuc || null;
  const lapTC = await req('PUT', '/api/kehoachbe', { cookie: GV3, body: { classId: 'c1', thang: THANG, chuongTrinh: 'the-chat',
    danhSach: [{ studentId: 's1', capNhatLucGoc: await moc('the-chat'), baiHoc: TC.map(x => ({ baiHocId: x.id, nhan: 'hoc-moi' })) }] } });
  const lapGQ = await req('PUT', '/api/kehoachbe', { cookie: GV, body: { classId: 'c1', thang: THANG, chuongTrinh: 'chu-nhiem',
    danhSach: [{ studentId: 's1', capNhatLucGoc: await moc('chu-nhiem'), baiHoc: [{ baiHocId: thapHong.id, nhan: 'hoc-moi' }] }] } });
  check('chuẩn bị: kế hoạch tháng của s1 có bài thể chất (cô thể chất) và Tháp hồng (cô phụ trách)',
    lapTC.status === 200 && lapGQ.status === 200 && lapTC.data.daLuu === 1 && lapGQ.data.daLuu === 1, [lapTC.data, lapGQ.data]);
  const ke = await keCua();
  const dongBai = (id) => (ke.baiHoc.find(x => x.baiHocId === id) || {}).id;
  // Mức của thang P.E ghi thẳng vào bảng: màn nhìn lại của Kế hoạch còn kiểm
  // bằng bộ mức chung, đổi sang thang theo chương trình ở đơn vị khác.
  const MUC = ['chua-day', 'dang-hinh-thanh', 'da-vung', 'vuot-troi'];
  {
    const c = new Database(path.join(DIR, 'school.db'));
    const ghi = c.prepare('INSERT OR REPLACE INTO kehoachbe_bai_muc_do (mucBaiId, mucDo, tiepTuc) VALUES (?, ?, \'\')');
    TC.forEach((x, i) => ghi.run(dongBai(x.id), MUC[i]));
    c.close();
  }
  check('chuẩn bị: bốn bài thể chất nằm trong kế hoạch, mỗi bài một mức của thang P.E', TC.every(x => dongBai(x.id)), ke.baiHoc);

  const tao = await req('POST', '/api/baocaohoctap/ban', { cookie: GV3, body: { studentId: 's1', mauId: mauTC?.id, ...KY } });
  check('cô thể chất mở bản P.E của s1 → 201, điền sẵn đúng một ô', tao.status === 201 && (tao.data.daDienSan || []).length === 1, tao.data);
  const oTC = (tao.data.ban?.dong || []).find(d => d.gocLinhVuc === 'the-chat')?.chu || '';
  const KY_VONG = [
    'Bài học trong tháng của con:',
    '• Đi theo vạch (học mới · NA)',
    '• Bật xa tại chỗ (học mới · N)',
    '• Ném bóng trúng đích (học mới · S)',
    '• Bò chui qua cổng (học mới · M)',
    'Chữ quy ước: M = vượt trội, S = đã vững, N = đang hình thành, NA = chưa dạy.',
  ].join('\n');
  check('dòng Thể chất: bài thể chất với ký tự thang P.E và chú giải bốn mức', oTC.startsWith(KY_VONG), `\n--- có:\n${oTC}\n--- cần:\n${KY_VONG}`);
  check('không nhận bài góc khác (Tháp hồng)', !JSON.stringify(tao.data.ban || {}).includes('Tháp hồng'));
  check('ô nhận xét chung để trống cho cô viết', !(tao.data.ban?.dong || []).find(d => !d.gocLinhVuc)?.chu);
  check('không phần trăm, không điểm số (QUY TẮC 4)', !/%|điểm/i.test(oTC));

  // =========================================================================
  console.log('\n[3] Ai mở được bản P.E');
  const gv = await req('POST', '/api/baocaohoctap/ban', { cookie: GV, body: { studentId: 's3', mauId: mauTC?.id, ...KY } });
  const nn = await req('POST', '/api/baocaohoctap/ban', { cookie: GVNN, body: { studentId: 's3', mauId: mauTC?.id, ...KY } });
  check('nhóm c1 đã khai cô thể chất: cô phụ trách và cô nước ngoài mở bản P.E → 403',
    gv.status === 403 && nn.status === 403 && /Báo cáo thể chất \(PE\) do cô thể chất soạn/.test(gv.data?.error || ''), [gv.data, nn.data]);
  const gvSua = await req('PUT', `/api/baocaohoctap/ban/${tao.data.ban?.id}`, { cookie: GV, body: { tongHop: 'thử' } });
  check('cô phụ trách sửa bản P.E của cô thể chất → 403', gvSua.status === 403, gvSua.data);
  const s1nhom = await req('GET', `/api/baocaohoctap/nhom?classId=c1&tuNgay=${KY.tuNgay}&denNgay=${KY.denNgay}&loai=thechat`, { cookie: GV3 });
  check('sổ của nhóm: cô thể chất soanDuoc = true', s1nhom.data.soanDuoc === true, s1nhom.data.soanDuoc);
  const c2 = await req('POST', '/api/baocaohoctap/ban', { cookie: GV2, body: { studentId: 's2', mauId: mauTC?.id, ...KY } });
  check('nhóm c2 chưa khai cô thể chất: cô phụ trách nhóm soạn bản P.E như cũ → 201', c2.status === 201, c2.data);

  // =========================================================================
  console.log('\n[4] Duyệt và ngày công bố như báo cáo tháng');
  const BAN = tao.data.ban?.id;
  const oNx = (tao.data.ban?.dong || []).find(d => !d.gocLinhVuc);
  const viet = await req('PUT', `/api/baocaohoctap/ban/${BAN}`, { cookie: GV3, body: { o: [{ dongId: oNx?.id, chu: 'Con rất hăng hái ở giờ vận động.' }] } });
  const gui = await req('POST', `/api/baocaohoctap/ban/${BAN}/gui`, { cookie: GV3, body: {} });
  check('cô thể chất viết nhận xét chung rồi gửi → chờ quản lý duyệt', viet.status === 200 && gui.status === 200 && gui.data.choDuyet === true, gui.data);
  const ph1 = await req('GET', `/api/baocaohoctap/ban/${BAN}`, { cookie: PH });
  check('gia đình chưa thấy bản đang chờ duyệt', ph1.status === 404, ph1.status);
  const cho = await req('GET', '/api/baocaohoctap/cho-duyet', { cookie: QL });
  check('bản P.E nằm trong danh sách chờ duyệt của quản lý, loại thechat',
    (cho.data.danhSach || []).some(x => x.banId === BAN && x.loai === 'thechat'), cho.data);
  const mai = new Date(Date.parse(`${HOM_NAY()}T00:00:00Z`) + 86400000 * 3).toISOString().slice(0, 10);
  const d1 = await req('POST', `/api/baocaohoctap/ban/${BAN}/duyet`, { cookie: QL, body: { quyetDinh: 'da-duyet', ngayCongBo: mai } });
  const ph2 = await req('GET', `/api/baocaohoctap/ban/${BAN}`, { cookie: PH });
  const ds2 = await req('GET', '/api/baocaohoctap/cua-be?studentId=s1', { cookie: PH });
  check('duyệt với ngày công bố sau hôm nay: gia đình vẫn chưa thấy',
    d1.status === 200 && ph2.status === 404 && !(ds2.data.ban || []).some(x => x.id === BAN), [d1.data, ph2.status]);
  const d2 = await req('POST', `/api/baocaohoctap/ban/${BAN}/duyet`, { cookie: QL, body: { quyetDinh: 'da-duyet', ngayCongBo: HOM_NAY() } });
  const ph3 = await req('GET', `/api/baocaohoctap/ban/${BAN}`, { cookie: PH });
  check('tới ngày công bố: gia đình đọc được, có dòng Thể chất và nhận xét chung',
    d2.status === 200 && ph3.status === 200 && JSON.stringify(ph3.data.ban).includes('Bò chui qua cổng (học mới · M)')
      && JSON.stringify(ph3.data.ban).includes('Con rất hăng hái'), [d2.data, ph3.status]);

  // =========================================================================
  console.log('\n[5] Thu hồi luôn chạy: bản đã gửi trước khi nhóm khai cô thể chất');
  // Cô phụ trách c2 soạn và gửi bản P.E khi nhóm chưa khai cô thể chất; sau đó
  // trường khai cô thể chất cho c2. Bản đã gửi của cô phụ trách phải thu về
  // được — không thì nó kẹt lại phía gia đình (ghi chú `thu-hoi` phải LUÔN chạy).
  const B2 = c2.data.ban?.id;
  const oNx2 = (c2.data.ban?.dong || []).find(d => !d.gocLinhVuc);
  await req('PUT', `/api/baocaohoctap/ban/${B2}`, { cookie: GV2, body: { o: [{ dongId: oNx2?.id, chu: 'Con thích chơi bóng.' }] } });
  const gui2 = await req('POST', `/api/baocaohoctap/ban/${B2}/gui`, { cookie: GV2, body: {} });
  check('chuẩn bị: cô phụ trách c2 gửi bản P.E', gui2.status === 200, gui2.data);
  {
    const c = new Database(path.join(DIR, 'school.db'));
    c.prepare("INSERT OR IGNORE INTO class_teachers (classId, teacherId, vaiTro, ganLuc) VALUES ('c2', 't3', 'phu', ?)").run(new Date().toISOString());
    c.prepare("INSERT OR REPLACE INTO class_teacher_nhom (classId, teacherId, nhom) VALUES ('c2', 't3', 'the-chat')").run();
    c.close();
  }
  const sua2 = await req('PUT', `/api/baocaohoctap/ban/${B2}`, { cookie: GV2, body: { tongHop: 'thử' } });
  check('nhóm c2 nay đã khai cô thể chất: cô phụ trách không sửa bản P.E nữa → 403', sua2.status === 403, sua2.data);
  const thu2 = await req('POST', `/api/baocaohoctap/ban/${B2}/thu-hoi`, { cookie: GV2, body: {} });
  check('…nhưng vẫn thu hồi được bản mình đã gửi → 200, về nháp', thu2.status === 200 && thu2.data.ban?.trangThai === 'nhap', thu2.data);
} finally {
  await sv.dung();
  donThuMucTam(DIR);
}
tongKet();
