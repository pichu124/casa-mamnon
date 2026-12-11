// Bài canh lệnh XOÁ KHO BÀI HỌC TRỪ CAMBRIDGE (scripts/xoa-kho-bai-hoc.js).
//
// Chạy bằng:  node test/xoa-kho-bai-hoc.test.mjs
//
// Lệnh xoá dữ liệu thật trên máy chủ nên canh:
//   • mặc định CHỈ XEM — không đổi một dòng nào, không tạo bản sao lưu;
//   • sao lưu hỏng → dừng, không xoá gì;
//   • có --xoa: sao lưu TRƯỚC; xoá MỌI bài ngoài Cambridge (cả bài đang ẩn) cùng
//     mọi dòng trỏ tới chúng — bài đã tích trong kế hoạch tháng, mức độ nhìn
//     lại của dòng ấy, dòng block / báo cáo, bài trong bản đề xuất sửa — để
//     không còn dòng nào trỏ vào bài không có;
//   • giữ nguyên từng dòng của Cambridge, kế hoạch tháng (bản thân nó, bài
//     Cambridge đã tích, "Việc khác"), đề xuất (lý do, ảnh chụp bản cũ);
//   • máy chưa có bài Cambridge → DỪNG (kho trống thì máy chủ nạp lại bài mẫu);
//   • chạy lần hai: "Không có gì để xoá".
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import zlib from 'node:zlib';
import Database from 'better-sqlite3';
import { GOC, thuMucTam, donThuMucTam, sinhDuLieu, taoBoDem } from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const SCHEMA = ['kehoachbe', 'baocaohoctap'].map(m => fs.readFileSync(path.join(GOC, 'modules', m, 'schema.sql'), 'utf8'));

const chay = (dir, args) => {
  const r = spawnSync(process.execPath, [path.join(GOC, 'scripts', 'xoa-kho-bai-hoc.js'), ...args], {
    cwd: GOC, encoding: 'utf8', env: { ...process.env, DATA_DIR: dir },
  });
  return { ma: r.status, out: r.stdout || '', err: r.stderr || '' };
};
const soSaoLuu = (dir) => (fs.existsSync(path.join(dir, 'backups')) ? fs.readdirSync(path.join(dir, 'backups')).length : 0);

function dung(dir, bai, them) {
  sinhDuLieu(dir);
  const con = new Database(path.join(dir, 'school.db'));
  for (const s of SCHEMA) con.exec(s);
  // Bắt đầu từ kho trống để đếm chắc từng dòng.
  for (const t of ['kehoachbe_baihoc', 'kehoachbe_baihoc_lua', 'kehoachbe_baihoc_con', 'kehoachbe_muc_bai', 'kehoachbe_ke']) con.exec(`DELETE FROM ${t}`);
  const ins = con.prepare('INSERT INTO kehoachbe_baihoc (id, gocLinhVuc, ten, thuTu, active, taoLuc) VALUES (?, ?, ?, 0, ?, ?)');
  for (const [id, goc, ten, active] of bai) {
    ins.run(id, goc, ten, active, '2026-12-01T00:00:00Z');
    con.prepare("INSERT INTO kehoachbe_baihoc_lua (baiHocId, lua) VALUES (?, '3-4')").run(id);
    con.prepare("INSERT INTO kehoachbe_baihoc_con (baiHocId, linhVucCon, capNhatLuc) VALUES (?, 'x', '')").run(id);
  }
  if (them) them(con);
  con.close();
}
const docKho = (dir) => {
  const con = new Database(path.join(dir, 'school.db'), { readonly: true });
  const ds = (sql) => con.prepare(sql).all().map(r => Object.values(r)[0]).join(',');
  const n = (sql) => con.prepare(sql).get().n;
  const ra = {
    bai: ds('SELECT id FROM kehoachbe_baihoc ORDER BY id'),
    lua: ds('SELECT baiHocId FROM kehoachbe_baihoc_lua ORDER BY baiHocId'),
    con: ds('SELECT baiHocId FROM kehoachbe_baihoc_con ORDER BY baiHocId'),
    ke: ds('SELECT id FROM kehoachbe_ke ORDER BY id'),
    mucBai: ds('SELECT id FROM kehoachbe_muc_bai ORDER BY id'),
    mucDo: ds('SELECT mucBaiId FROM kehoachbe_bai_muc_do ORDER BY mucBaiId'),
    viecKhac: n('SELECT COUNT(*) n FROM kehoachbe_muc'),
    deXuat: con.prepare('SELECT banJSON, banCuJSON FROM kehoachbe_de_xuat_ban').get(),
    nhinLai: ds('SELECT baiHocId FROM kehoachbe_block_nhin_lai ORDER BY baiHocId'),
    camMuc: ds('SELECT baiHocId FROM baocaohoctap_cam_muc ORDER BY baiHocId'),
    mucTieu: ds('SELECT baiHocId FROM kehoachbe_lotrinh_muctieu ORDER BY baiHocId'),
    moCoi: n(`SELECT COUNT(*) n FROM kehoachbe_muc_bai mb LEFT JOIN kehoachbe_baihoc b ON b.id = mb.baiHocId WHERE b.id IS NULL`),
    audit: con.prepare("SELECT detail FROM audit_log WHERE action = 'kehoachbe-xoa-kho-lam-lai'").all().map(r => JSON.parse(r.detail)),
  };
  con.close();
  return ra;
};

const DIR = thuMucTam('xoa-kho-bai-hoc');
const DIR2 = thuMucTam('xoa-kho-bai-hoc-khong-cam');
try {
  dung(DIR, [
    ['c1', 'cambridge', 'Cambridge một', 1],
    ['c2', 'cambridge', 'Mục tiêu lộ trình', 1],
    ['t1', 'toan', 'Bài toán chưa dùng', 1],
    ['t2', 'toan', 'Bài toán đã tích', 1],
    ['t3', 'toan', 'Bài toán đã ẩn', 0],
    ['p1', 'the-chat', 'Thể chất trong đề xuất', 1],
    ['v1', 'tieng-viet', 'Ngôn ngữ trong báo cáo', 1],
  ], (con) => {
    const be = con.prepare('SELECT id, classId FROM students LIMIT 2').all();
    const ke = con.prepare("INSERT INTO kehoachbe_ke (id, studentId, classId, thang, trangThai) VALUES (?, ?, ?, '2026-12', 'da-duyet')");
    ke.run('k1', be[0].id, be[0].classId);
    ke.run('k2', be[1].id, be[1].classId);
    const mb = con.prepare("INSERT INTO kehoachbe_muc_bai (id, keId, baiHocId) VALUES (?, ?, ?)");
    mb.run('mb1', 'k1', 't2'); mb.run('mb2', 'k1', 'c1'); mb.run('mb3', 'k2', 't3'); mb.run('mb4', 'k2', 'c1');
    con.prepare("INSERT INTO kehoachbe_bai_muc_do (mucBaiId, mucDo) VALUES ('mb1', 'da-vung'), ('mb2', 'dang-hinh-thanh')").run();
    con.prepare("INSERT INTO kehoachbe_muc (id, keId, gocLinhVuc, noiDung) VALUES ('m1', 'k1', 'toan', 'Việc khác của cô')").run();
    con.prepare(`INSERT INTO kehoachbe_lotrinh_muctieu (baiHocId, lua, linhVucCon) VALUES ('c2', '3-4', 'x')`).run();
    con.prepare(`INSERT INTO kehoachbe_de_xuat_ban (deXuatId, chuongTrinh, banJSON, banCuJSON) VALUES ('d1', 'montessori', ?, ?)`).run(
      JSON.stringify({ baiHoc: [{ baiHocId: 'p1', nhan: 'hoc-moi' }, { baiHocId: 'c1', nhan: 'on-tap' }], muc: [{ gocLinhVuc: 'toan', noiDung: 'x' }] }),
      JSON.stringify({ baiHoc: [{ baiHocId: 't2', ten: 'Bài toán đã tích', nhan: 'hoc-moi' }], muc: [] }));
    con.prepare("INSERT INTO baocaohoctap_cam_muc (banId, baiHocId) VALUES ('b1', 'v1'), ('b1', 'c2')").run();
    con.prepare("INSERT INTO kehoachbe_block_nhin_lai (keBlockId, baiHocId) VALUES ('kb1', 'c2')").run();
  });

  console.log('\n[1] Mặc định CHỈ XEM');
  const truoc = docKho(DIR);
  const xem = chay(DIR, []);
  check('chạy xong mã 0', xem.ma === 0, xem.err.slice(0, 400));
  check('báo 5 bài sẽ xoá, từng môn, kể cả bài đang ẩn', /Bài sẽ xoá: 5/.test(xem.out) && /Toán: 3 bài \(trong đó 1 bài đang ẩn\)/.test(xem.out)
    && /Thể chất: 1 bài/.test(xem.out) && /Ngôn ngữ: 1 bài/.test(xem.out), xem.out);
  check('không liệt kê Cambridge như môn bị xoá, báo giữ 2 bài', !/• Cambridge/.test(xem.out) && /Giữ nguyên Cambridge: 2 bài/.test(xem.out), xem.out);
  check('báo dữ liệu liên quan: 2 dòng kế hoạch của 2 bé, 1 dòng nhìn lại, 1 dòng báo cáo, 1 đề xuất bỏ 1 bài',
    /2 dòng bài đã tích trong kế hoạch tháng của 2 bé, kèm 1 dòng nhìn lại/.test(xem.out) && /1 dòng ở lộ trình/.test(xem.out)
    && /1 đề xuất sửa kế hoạch: bỏ 1 bài/.test(xem.out), xem.out);
  check('nói rõ mới là xem trước', /XEM TRƯỚC — chưa xoá gì/.test(xem.out));
  check('không đổi dòng nào', JSON.stringify(docKho(DIR)) === JSON.stringify(truoc));
  check('không tạo bản sao lưu', soSaoLuu(DIR) === 0);

  console.log('\n[2] Sao lưu hỏng → dừng, KHÔNG xoá gì');
  fs.writeFileSync(path.join(DIR, 'backups'), 'không phải thư mục');
  const hong = chay(DIR, ['--xoa']);
  fs.rmSync(path.join(DIR, 'backups'), { force: true });
  check('mã khác 0, báo sao lưu không thành công', hong.ma !== 0 && /Sao lưu KHÔNG thành công — dừng lại, chưa xoá gì/.test(hong.err), { ma: hong.ma, err: hong.err.slice(-300) });
  check('không đổi dòng nào', JSON.stringify(docKho(DIR)) === JSON.stringify(truoc));

  console.log('\n[3] --xoa: sao lưu trước, xoá mọi bài ngoài Cambridge và dòng trỏ tới chúng');
  const lam = chay(DIR, ['--xoa']);
  check('chạy xong mã 0', lam.ma === 0, lam.err.slice(-400));
  check('báo: xoá 5 bài, 2 dòng kế hoạch, sửa 1 đề xuất, giữ Cambridge 2', /Đã xoá 5 bài và 2 dòng bài trong kế hoạch tháng, sửa 1 đề xuất\. Cambridge giữ nguyên 2 bài/.test(lam.out), lam.out.slice(-500));
  const sau = docKho(DIR);
  check('kho chỉ còn Cambridge (c1, c2)', sau.bai === 'c1,c2', sau.bai);
  check('dòng lứa và mục con chỉ còn của Cambridge', sau.lua === 'c1,c2' && sau.con === 'c1,c2', { lua: sau.lua, con: sau.con });
  check('kế hoạch tháng của hai bé vẫn còn', sau.ke === 'k1,k2', sau.ke);
  check('chỉ còn dòng bài Cambridge trong kế hoạch, không dòng nào mồ côi', sau.mucBai === 'mb2,mb4' && sau.moCoi === 0, sau);
  check('mức độ nhìn lại: dòng của bài xoá đi theo, dòng Cambridge còn', sau.mucDo === 'mb2', sau.mucDo);
  check('ô "Việc khác" của kế hoạch còn nguyên', sau.viecKhac === 1);
  const ban = JSON.parse(sau.deXuat.banJSON);
  check('đề xuất: bỏ bài đã xoá, giữ bài Cambridge và "Việc khác"',
    ban.baiHoc.length === 1 && ban.baiHoc[0].baiHocId === 'c1' && ban.muc.length === 1, sau.deXuat.banJSON);
  check('ảnh chụp bản cũ của đề xuất giữ nguyên (tự mang tên bài)', sau.deXuat.banCuJSON === truoc.deXuat.banCuJSON);
  check('báo cáo / block / lộ trình: dòng của bài xoá đi, dòng Cambridge còn',
    sau.camMuc === 'c2' && sau.nhinLai === 'c2' && sau.mucTieu === 'c2', sau);
  check('ghi nhật ký thao tác kèm số đếm', sau.audit.length === 1 && sau.audit[0].bai === 5 && sau.audit[0].mucBai === 2 && sau.audit[0].deXuat === 1, sau.audit);
  check('đã tạo đúng một bản sao lưu', soSaoLuu(DIR) === 1);
  {
    const f = fs.readdirSync(path.join(DIR, 'backups'))[0];
    const buf = zlib.gunzipSync(fs.readFileSync(path.join(DIR, 'backups', f)));
    check('bản sao lưu chụp TRƯỚC khi xoá (còn bài "Bài toán chưa dùng")', buf.includes(Buffer.from('Bài toán chưa dùng')));
  }

  console.log('\n[4] Chạy lần hai: không còn gì để xoá');
  const lai = chay(DIR, ['--xoa']);
  check('mã 0, báo không có gì để xoá', lai.ma === 0 && /Không có gì để xoá/.test(lai.out), lai.out);
  check('không tạo thêm bản sao lưu, không đổi dòng nào', soSaoLuu(DIR) === 1 && JSON.stringify(docKho(DIR)) === JSON.stringify(sau));

  console.log('\n[5] Máy chưa có bài Cambridge: DỪNG, không để kho trống');
  dung(DIR2, [['t1', 'toan', 'Toán một', 1], ['g1', 'giac-quan', 'Giác quan một', 1]]);
  const truoc2 = docKho(DIR2);
  const lam2 = chay(DIR2, ['--xoa']);
  check('mã 3, giải thích vì sao dừng', lam2.ma === 3 && /DỪNG: máy chưa có bài Cambridge nào/.test(lam2.out), lam2);
  check('không xoá dòng nào, không sao lưu', JSON.stringify(docKho(DIR2)) === JSON.stringify(truoc2) && soSaoLuu(DIR2) === 0);
} finally {
  donThuMucTam(DIR);
  donThuMucTam(DIR2);
}
tongKet();
