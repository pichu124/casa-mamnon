// Bài canh SỐ THÀNH VIÊN TRÊN PHỤ ĐỀ PHÒNG NHÓM (Đ289, vai-phu-huynh-4).
//
// Chạy bằng:  node test/phong-nhom-dem-thanh-vien-1712.test.mjs
//
// Phòng "Nhóm Chồi 2 – Thông tin chung" ghi "6 thành viên" nhưng bấm
// "Thành viên" ra 3 cô và 5 gia đình. Phụ đề đếm hàng `conversation_members`
// (cô lập phòng + 5 nhà), còn hộp Thành viên đếm theo luật "ai đang đọc được
// phòng": mọi cô đang dạy nhóm cộng thành viên còn quyền. Phụ huynh nhìn phụ
// đề sẽ hiểu sai có bao nhiêu người đọc được điều mình viết. Hai chỗ phải nói
// cùng một con số, cả khi có hàng thành viên cũ của nhà đã không còn quyền.
import path from 'node:path';
import Database from 'better-sqlite3';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, taoReq, taoLogin,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('phong-nhom-dem-thanh-vien-1712');
sinhDuLieu(DIR);

const CSDL = path.join(DIR, 'school.db');
const ghi = (sql, ...ts) => {
  const c = new Database(CSDL);
  try { return c.prepare(sql).run(...ts); } finally { c.close(); }
};
// Nhà ph.huong (p6) chỉ có con ở nhóm c2: một hàng thành viên cũ còn sót trong
// phòng của nhóm c1 không làm họ đọc được phòng, nên cũng không được đếm.
ghi('INSERT INTO conversation_members (conversationId, userId, lastRead) VALUES (?, ?, NULL)', 'cv4', 'p6');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8420), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

const soTrenPhuDe = (s) => {
  const m = /(\d+) thành viên/.exec(s || '');
  return m ? Number(m[1]) : null;
};

try {
  const PH = (await login('ph.minh', '123456')).cookie;   // p5, con s6 nhóm c1
  const GV = (await login('giaovien', '123456')).cookie;  // t1, nhóm c1
  check('đối chứng — đăng nhập được phụ huynh và cô', PH && GV);

  for (const [vai, cookie] of [['phụ huynh', PH], ['cô', GV]]) {
    console.log(`\n[${vai}] Phụ đề phòng Nhóm Chồi 2 khớp hộp Thành viên`);
    const tv = await req('GET', '/api/messages/cv4/thanh-vien', { cookie });
    check(`${vai}: xem được hộp Thành viên`, tv.status === 200, tv.status);
    const soCo = (tv.data.co || []).length;
    const soNha = (tv.data.giaDinh || []).length;
    check(`${vai}: đối chứng — hộp Thành viên có 3 cô và 5 gia đình`, soCo === 3 && soNha === 5,
      { co: (tv.data.co || []).map(u => u.id), giaDinh: (tv.data.giaDinh || []).map(u => u.id) });

    const ds = await req('GET', '/api/messages', { cookie });
    const dong = (ds.data.conversations || []).find(c => c.id === 'cv4');
    check(`${vai}: phòng có trong danh sách`, !!dong, ds.status);
    check(`${vai}: phụ đề danh sách ghi tên nhóm`, /Nhóm Chồi 2/.test(dong?.subtitle || ''), dong?.subtitle);
    check(`${vai}: phụ đề danh sách ghi đúng ${soCo + soNha} thành viên như hộp Thành viên`,
      soTrenPhuDe(dong?.subtitle) === soCo + soNha, dong?.subtitle);

    const mo = await req('GET', '/api/messages/cv4', { cookie });
    const phuDeMo = mo.data?.subtitle ?? mo.data?.conversation?.subtitle;
    check(`${vai}: mở phòng ra cũng ghi đúng ${soCo + soNha} thành viên`,
      mo.status === 200 && soTrenPhuDe(phuDeMo) === soCo + soNha, { status: mo.status, phuDeMo });
  }
} finally {
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
