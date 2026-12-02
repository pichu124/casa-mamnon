// Bài canh Đ270 — Báo cáo học tập theo phiếu thử 02/12 (phần máy chủ).
//
// Chạy bằng:  node test/bao-cao-chon-mau.test.mjs
//
//   [1] "Sổ của nhóm" chọn loại → mẫu → bé. Một lứa tuổi có nhiều mẫu cùng loại
//       thì mẫu nào cũng soạn được; sổ trả MỌI bé của nhóm kèm trạng thái theo
//       ĐÚNG mẫu đang chọn (bản cũ chỉ tra theo loại, nên bé đã có bản của mẫu
//       A hiện "Mở báo cáo" cả khi cô đang chọn mẫu B). Một bé có thể có nhiều
//       bản cùng kỳ nếu khác mẫu; cùng mẫu thì không đẻ bản thứ hai — kể cả khi
//       mẫu đã được lưu thành bản mới (Đ266).
//   [2] Bốn loại: Tháng / Định kỳ / Cambridge / Thể chất. "Báo cáo 6 tháng" đổi
//       nhãn thành "Báo cáo định kỳ" (mã `hocky` giữ nguyên). Loại thể chất tạo
//       mẫu, soạn, gửi, duyệt, gia đình đọc, xuất Excel được.
//   [3] BỎ khối "Cô kể thêm" (chủ dự án bỏ 02/12, lý do: hành động tiếp theo cô
//       đã ghi rõ trong ảnh hay nhận xét ở Hành trình của bé). Gửi duyệt không
//       còn bị chặn vì thiếu "ở lớp cô làm gì tiếp / ở nhà…". Dữ liệu cũ giữ
//       nguyên: bản cũ có chữ ở ba ô ấy vẫn tới gia đình và vẫn ra tệp xuất.
import path from 'node:path';
import { createRequire } from 'node:module';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, MAU, HOM_NAY, GOC,
} from './_chung.mjs';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('bao-cao-chon-mau');
sinhDuLieu(DIR);
batPhanHe(DIR, ['baocaohoctap', 'xuatbaocao']);
const mkHt = taoQuanTri(DIR, 'Hiệu Trưởng', 'bccm_ht');
daDoiMatKhau(DIR, 'bccm_ht');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 9641), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

const THANG = HOM_NAY().slice(0, 7);
const KY = { tu: `${THANG}-01`, den: HOM_NAY() };
const soNhom = (loai) => `/api/baocaohoctap/nhom?classId=c1&tuNgay=${KY.tu}&denNgay=${KY.den}&loai=${loai}`;
// Bản của một bé theo mẫu đang chọn: khớp mã mẫu, hoặc mẫu mới nhất của bản
// (bản viết theo bản cũ của mẫu — Đ266) — đúng cách màn Sổ của nhóm đọc.
const banTheoMau = (be, mauId) => (be.cacBan || []).find(x => x.mauId === mauId || x.mauMoiNhat === mauId) || null;

try {
  const HT = (await login('bccm_ht', mkHt)).cookie;
  const GV = (await login('giaovien', '123456')).cookie;
  const PH = (await login('phuhuynh', '123456')).cookie;
  check('đối chứng — đăng nhập được cả ba vai', !!HT && !!GV && !!PH);

  const taoMau = async (loai, ten, tuThang, denThang, dong) => {
    const r = await req('POST', '/api/baocaohoctap/mau', { cookie: HT, body: { loai, ten, tuThang, denThang, dong } });
    return r.data?.mau?.id;
  };
  const moBan = (studentId, mauId) => req('POST', '/api/baocaohoctap/ban', { cookie: GV, body: {
    studentId, mauId, tuNgay: KY.tu, denNgay: KY.den } });
  const cot = [{ nhom: 'I. TỰ PHỤC VỤ', tieuDe: 'Điều cô thấy hôm nay', kieu: 'ngan' }];

  // =========================================================================
  console.log('\n[1] Sổ của nhóm: chọn loại → mẫu → bé');
  {
    const A = await taoMau('thang', '[TEST] Tháng A', 0, 72, cot);
    const B = await taoMau('thang', '[TEST] Tháng B', 0, 72, [...cot, { nhom: 'II', tieuDe: 'Con kể', kieu: 'chu' }]);
    const NHO = await taoMau('thang', '[TEST] Tháng nhà trẻ', 12, 36, cot);
    check('đối chứng — tạo được ba mẫu tháng (hai mẫu cùng lứa 0–72)', !!A && !!B && !!NHO, [A, B, NHO]);

    const so = await req('GET', soNhom('thang'), { cookie: GV });
    check(`sổ trả MỌI bé của nhóm (${MAU.soBeNhomChoi2} bé)`,
      so.status === 200 && (so.data.danhSach || []).length === MAU.soBeNhomChoi2, [so.status, (so.data.danhSach || []).length]);

    const a1 = await moBan('s1', A);
    check('bé Bảo An: soạn bằng mẫu A được', a1.status === 201 && a1.data.ban?.mauId === A, [a1.status, a1.data]);
    const b1 = await moBan('s1', B);
    check('cùng bé, cùng kỳ: soạn tiếp bằng MẪU THỨ HAI được — bản riêng',
      b1.status === 201 && b1.data.ban?.mauId === B && b1.data.ban?.id !== a1.data.ban?.id, [b1.status, b1.data]);
    const b1Lai = await moBan('s1', B);
    check('mở lại cùng bé + cùng mẫu + cùng kỳ: KHÔNG đẻ bản thứ ba',
      b1Lai.status === 200 && b1Lai.data.daCoSan === true && b1Lai.data.ban?.id === b1.data.ban?.id, [b1Lai.status, b1Lai.data?.ban?.id]);

    const so2 = await req('GET', soNhom('thang'), { cookie: GV });
    const be = (d, id) => (d.data.danhSach || []).find(x => x.studentId === id) || {};
    check('đối chứng — trước khi soạn, bé Bảo An chưa có bản nào', (be(so, 's1').cacBan || []).length === 0, be(so, 's1'));
    check('sổ kèm MỌI bản cùng loại của bé trong kỳ (cả hai mẫu)',
      (be(so2, 's1').cacBan || []).map(x => x.mauId).sort().join(',') === [A, B].sort().join(','), be(so2, 's1').cacBan);
    check('chọn mẫu B: bé Bảo An mở đúng bản mẫu B', banTheoMau(be(so2, 's1'), B)?.banId === b1.data.ban?.id, be(so2, 's1').cacBan);
    check('chọn mẫu A: bé Bảo An mở đúng bản mẫu A', banTheoMau(be(so2, 's1'), A)?.banId === a1.data.ban?.id);
    check('mỗi bản kèm bước và tên mẫu của nó', (be(so2, 's1').cacBan || []).every(x => x.buoc === 'nhap')
      && banTheoMau(be(so2, 's1'), B)?.mauTen === '[TEST] Tháng B', be(so2, 's1').cacBan);
    check('chọn mẫu chưa ai soạn: bé Bảo An CHƯA có bản theo mẫu ấy (không mượn bản mẫu A/B)',
      banTheoMau(be(so2, 's1'), NHO) === null);
    check('chọn mẫu B: vẫn đủ mọi bé của nhóm, bé khác chưa có bản',
      (so2.data.danhSach || []).length === MAU.soBeNhomChoi2
      && (so2.data.danhSach || []).filter(x => x.studentId !== 's1').every(x => banTheoMau(x, B) === null));

    // Mẫu đã có báo cáo dùng mà đổi câu hỏi thì lưu thành bản mới (Đ266): bản
    // cũ của bé vẫn là bản "của mẫu này" — sổ mở nó, không mời soạn bản thứ hai.
    const a3 = await moBan('s3', A);
    const sua = await req('PUT', `/api/baocaohoctap/mau/${A}`, { cookie: HT, body: {
      dong: [...cot, { nhom: 'II', tieuDe: 'Câu mới thêm', kieu: 'chu' }] } });
    const A2 = sua.data?.mau?.id;
    check('đối chứng — mẫu A đã có báo cáo nên đổi câu hỏi thành bản mới A2', sua.data?.banMoi === true && A2 && A2 !== A, sua.data);
    const soA2 = await req('GET', soNhom('thang'), { cookie: GV });
    check('chọn bản mới A2: bé Gia Hân vẫn mở đúng bản đã viết theo A',
      banTheoMau(be(soA2, 's3'), A2)?.banId === a3.data.ban?.id, be(soA2, 's3').cacBan);
    const a3Lai = await moBan('s3', A2);
    check('soạn bằng A2 cho bé đã có bản theo A → mở lại bản cũ, không đẻ bản thứ hai',
      a3Lai.data?.daCoSan === true && a3Lai.data?.ban?.id === a3.data.ban?.id, a3Lai.data?.ban?.id);

    const ngoai = await moBan('s4', NHO);
    check('bé ngoài lứa tuổi của mẫu vẫn soạn được bằng mẫu ấy', ngoai.status === 201, [ngoai.status, ngoai.data]);
  }

  // =========================================================================
  console.log('\n[2] Bốn loại: Tháng / Định kỳ / Cambridge / Thể chất');
  {
    const d = await req('GET', '/api/baocaohoctap/mau', { cookie: GV });
    const loai = d.data.loai || [];
    check('bốn loại đúng thứ tự', loai.map(x => x.ma).join(',') === 'thang,hocky,cambridge,thechat', loai);
    check('mã hocky giữ nguyên, nhãn là "Báo cáo định kỳ"', loai.find(x => x.ma === 'hocky')?.ten === 'Báo cáo định kỳ', loai);
    check('loại mới "Báo cáo thể chất (PE)"', loai.find(x => x.ma === 'thechat')?.ten === 'Báo cáo thể chất (PE)', loai);
    check('không còn chữ "Báo cáo 6 tháng" trong danh sách loại', !JSON.stringify(loai).includes('6 tháng'), loai);

    const PE = await taoMau('thechat', '[TEST] Thể chất', 36, 72, [
      { nhom: 'VẬN ĐỘNG THÔ', tieuDe: 'Bật xa bằng hai chân', kieu: 'muc' },
      { nhom: 'VẬN ĐỘNG THÔ', tieuDe: 'Cô kể', kieu: 'chu' },
    ]);
    const m = (await req('GET', `/api/baocaohoctap/mau/${PE}`, { cookie: HT })).data?.mau;
    check('hiệu trưởng tạo được mẫu thể chất', !!PE && m?.loai === 'thechat' && m?.loaiTen === 'Báo cáo thể chất (PE)', m);

    const so = await req('GET', soNhom('thechat'), { cookie: GV });
    check('sổ của nhóm theo loại thể chất mở được', so.status === 200 && (so.data.danhSach || []).length === MAU.soBeNhomChoi2, so.status);
    const ban = (await moBan('s1', PE)).data?.ban;
    const id = (k) => (ban?.dong || []).find(x => x.kieu === k)?.id;
    const luu = await req('PUT', `/api/baocaohoctap/ban/${ban?.id}`, { cookie: GV, body: {
      o: [{ dongId: id('muc'), muc: 'da-vung' }, { dongId: id('chu'), chu: 'Con bật xa qua vạch kẻ.' }] } });
    check('cô soạn bản thể chất', luu.status === 200, luu.status);
    const gui = await req('POST', `/api/baocaohoctap/ban/${ban?.id}/gui`, { cookie: GV, body: {} });
    check('cô gửi quản lý duyệt bản thể chất (không đòi ô việc làm tiếp)', gui.status === 200 && gui.data?.choDuyet === true, [gui.status, gui.data]);
    const duyet = await req('POST', `/api/baocaohoctap/ban/${ban?.id}/duyet`, { cookie: HT, body: { quyetDinh: 'da-duyet' } });
    check('hiệu trưởng duyệt', duyet.status === 200, duyet.status);
    const ph = await req('GET', `/api/baocaohoctap/ban/${ban?.id}`, { cookie: PH });
    check('gia đình đọc bản thể chất', ph.status === 200 && ph.data.ban?.mau?.loaiTen === 'Báo cáo thể chất (PE)'
      && (ph.data.ban?.dong || []).some(x => x.chu === 'Con bật xa qua vạch kẻ.'), [ph.status, ph.data?.ban?.mau]);
    const dsPh = await req('GET', '/api/baocaohoctap/cua-be?studentId=s1', { cookie: PH });
    check('danh sách báo cáo của gia đình có bản thể chất', (dsPh.data.ban || []).some(x => x.loai === 'thechat'), dsPh.data);

    const r = await fetch(`${sv.BASE}/api/xuatbaocao/baocao-hoctap?pham=be&studentId=s1&loai=thechat&tu=${KY.tu}&den=${KY.den}`,
      { headers: { Cookie: HT } });
    const bang = r.status === 200 ? xlsx.doc(Buffer.from(await r.arrayBuffer())) : [];
    const chu = bang.flatMap(b => b.hang).flat().map(String);
    check('xuất Excel báo cáo thể chất được, ra đúng chữ cô ghi', r.status === 200 && chu.includes('Con bật xa qua vạch kẻ.'), [r.status, chu.slice(0, 20)]);
    check('tên trang tính là "Báo cáo thể chất (PE)"', bang[0]?.ten === 'Báo cáo thể chất (PE)', bang.map(b => b.ten));
    const hk = await fetch(`${sv.BASE}/api/xuatbaocao/baocao-hoctap?pham=be&studentId=s1&loai=hocky&tu=${KY.tu}&den=${KY.den}`,
      { headers: { Cookie: HT } });
    const bangHk = hk.status === 200 ? xlsx.doc(Buffer.from(await hk.arrayBuffer())) : [];
    check('xuất Excel loại định kỳ: trang tính tên "Báo cáo định kỳ"', bangHk[0]?.ten === 'Báo cáo định kỳ', bangHk.map(b => b.ten));
  }

  // =========================================================================
  console.log('\n[3] Bỏ khối "Cô kể thêm" — gửi duyệt không đòi việc ở lớp / ở nhà; dữ liệu cũ giữ');
  {
    const MUC = await taoMau('hocky', '[TEST] Định kỳ', 0, 72, [
      { nhom: 'I', tieuDe: 'Tự xúc cơm', kieu: 'muc' },
      { nhom: 'I', tieuDe: 'Cất giày dép', kieu: 'chon', luaChon: ['Đã làm được', 'Đang tập'] },
    ]);
    const ban = (await moBan('s5', MUC)).data?.ban;
    const id = (k) => (ban?.dong || []).find(x => x.kieu === k)?.id;
    await req('PUT', `/api/baocaohoctap/ban/${ban?.id}`, { cookie: GV, body: {
      o: [{ dongId: id('muc'), muc: 'da-vung' }, { dongId: id('chon'), chu: 'Đã làm được' }] } });
    const gui = await req('POST', `/api/baocaohoctap/ban/${ban?.id}/gui`, { cookie: GV, body: {} });
    check('bản có mức "Đã vững" + ô lựa chọn, KHÔNG có việc ở lớp / ở nhà → gửi duyệt được',
      gui.status === 200 && gui.data?.choDuyet === true, [gui.status, gui.data?.error]);

    // Bản cũ (soạn trước 02/12) có chữ ở ba ô ấy: dữ liệu giữ nguyên và vẫn tới
    // gia đình. Máy chủ vẫn nhận ba trường này để bản cũ sửa được.
    const cu = (await moBan('s1', MUC)).data?.ban;
    const luu = await req('PUT', `/api/baocaohoctap/ban/${cu?.id}`, { cookie: GV, body: {
      tongHop: 'Tháng này con vui vẻ.', oLopLamGi: 'Cô mời con rót nước.', oNhaChoiGi: 'Cùng con xếp giày.' } });
    check('đối chứng — bản cũ giữ được chữ ở ba ô', luu.status === 200 && luu.data.ban?.tongHop === 'Tháng này con vui vẻ.'
      && luu.data.ban?.oLopLamGi === 'Cô mời con rót nước.' && luu.data.ban?.oNhaChoiGi === 'Cùng con xếp giày.', luu.data?.ban);
    await req('POST', `/api/baocaohoctap/ban/${cu?.id}/gui`, { cookie: HT, body: {} });
    const doc = await req('GET', `/api/baocaohoctap/ban/${cu?.id}`, { cookie: HT });
    check('bản cũ đọc lại vẫn đủ chữ ở ba ô', doc.data.ban?.tongHop === 'Tháng này con vui vẻ.'
      && doc.data.ban?.oLopLamGi === 'Cô mời con rót nước.' && doc.data.ban?.oNhaChoiGi === 'Cùng con xếp giày.', doc.data?.ban);
    const g = await req('GET', `/api/baocaohoctap/ban/${cu?.id}`, { cookie: PH });
    check('gia đình của bé đọc được chữ cũ ở ba ô', g.status === 200 && g.data.ban?.tongHop === 'Tháng này con vui vẻ.'
      && g.data.ban?.oLopLamGi === 'Cô mời con rót nước.' && g.data.ban?.oNhaChoiGi === 'Cùng con xếp giày.', [g.status, g.data?.ban]);
    const r = await fetch(`${sv.BASE}/api/xuatbaocao/baocao-hoctap?pham=be&studentId=s1&loai=hocky&tu=${KY.tu}&den=${KY.den}`,
      { headers: { Cookie: HT } });
    const chu = r.status === 200 ? xlsx.doc(Buffer.from(await r.arrayBuffer())).flatMap(b => b.hang).flat().map(String) : [];
    check('tệp xuất báo cáo vẫn ra chữ cũ ở ba ô',
      ['Tháng này con vui vẻ.', 'Cô mời con rót nước.', 'Cùng con xếp giày.'].every(t => chu.includes(t)), [r.status, chu.slice(-30)]);
  }

  console.log('\n[4] App vẫn đăng nhập được');
  check('đăng nhập lại sau mọi việc trên', (await login('giaovien', '123456')).status === 200);
} catch (err) {
  check(`bài chạy hết không lỗi: ${err.message}`, false, err.stack);
} finally {
  sv.dung();
  await new Promise(r => setTimeout(r, 300));
  donThuMucTam(DIR);
}
tongKet();
