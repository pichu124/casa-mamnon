// Bài canh lệnh DỌN KHO BÀI HỌC TRỪ CAMBRIDGE (scripts/xoa-kho-bai-hoc.js).
//
// Chạy bằng:  node test/xoa-kho-bai-hoc.test.mjs
//
// Lệnh đổi dữ liệu thật trên máy chủ nên canh:
//   • mặc định CHỈ XEM — không đổi một dòng nào, không tạo bản sao lưu;
//   • sao lưu hỏng → dừng, không đổi gì;
//   • có --xoa: sao lưu TRƯỚC; bài chưa dùng ở đâu → xoá hẳn (cùng dòng lứa,
//     mục con); bài đã dùng (kế hoạch tháng, đề xuất sửa, block, báo cáo) → chỉ
//     ẩn; Cambridge và mọi kế hoạch / báo cáo giữ nguyên từng dòng;
//   • không bao giờ để bảng bài học trống (máy chủ sẽ nạp lại bài mẫu cũ);
//   • chạy lần hai: không còn gì để làm.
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
  for (const t of ['kehoachbe_baihoc', 'kehoachbe_baihoc_lua', 'kehoachbe_baihoc_con', 'kehoachbe_muc_bai']) con.exec(`DELETE FROM ${t}`);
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
  const ra = {
    bai: Object.fromEntries(con.prepare('SELECT id, active FROM kehoachbe_baihoc ORDER BY id').all().map(r => [r.id, r.active])),
    lua: con.prepare('SELECT baiHocId FROM kehoachbe_baihoc_lua ORDER BY baiHocId').all().map(r => r.baiHocId).join(','),
    con: con.prepare('SELECT baiHocId FROM kehoachbe_baihoc_con ORDER BY baiHocId').all().map(r => r.baiHocId).join(','),
    mucBai: con.prepare('SELECT baiHocId FROM kehoachbe_muc_bai ORDER BY baiHocId').all().map(r => r.baiHocId).join(','),
    deXuat: con.prepare('SELECT COUNT(*) n FROM kehoachbe_de_xuat_ban').get().n,
    nhinLai: con.prepare('SELECT COUNT(*) n FROM kehoachbe_block_nhin_lai').get().n,
    camMuc: con.prepare('SELECT COUNT(*) n FROM baocaohoctap_cam_muc').get().n,
    mucTieu: con.prepare('SELECT COUNT(*) n FROM kehoachbe_lotrinh_muctieu').get().n,
    audit: con.prepare("SELECT detail FROM audit_log WHERE action = 'kehoachbe-xoa-kho-lam-lai'").all().map(r => r.detail),
  };
  con.close();
  return ra;
};

const DIR = thuMucTam('xoa-kho-bai-hoc');
const DIR2 = thuMucTam('xoa-kho-bai-hoc-chi-an');
try {
  dung(DIR, [
    ['c1', 'cambridge', 'Cambridge một', 1],
    ['c2', 'cambridge', 'Mục tiêu lộ trình', 1],
    ['t1', 'toan', 'Bài toán chưa dùng', 1],
    ['t2', 'toan', 'Bài toán đã tích', 1],
    ['t3', 'toan', 'Bài toán đã ẩn chưa dùng', 0],
    ['t4', 'toan', 'Bài toán đã ẩn đã tích', 0],
    ['p1', 'the-chat', 'Thể chất trong đề xuất', 1],
    ['p2', 'the-chat', 'Thể chất trong báo cáo', 1],
    ['p3', 'the-chat', 'Thể chất chưa dùng', 1],
    ['v1', 'tieng-viet', 'Ngôn ngữ đã nhìn lại', 1],
  ], (con) => {
    con.prepare("INSERT INTO kehoachbe_muc_bai (id, keId, baiHocId) VALUES ('mb1', 'k1', 't2'), ('mb2', 'k1', 't4'), ('mb3', 'k1', 'c1')").run();
    con.prepare(`INSERT INTO kehoachbe_lotrinh_muctieu (baiHocId, lua, linhVucCon) VALUES ('c2', '3-4', 'x')`).run();
    con.prepare(`INSERT INTO kehoachbe_de_xuat_ban (deXuatId, chuongTrinh, banJSON) VALUES ('d1', 'mam-non', ?)`)
      .run(JSON.stringify({ baiHoc: [{ baiHocId: 'p1', nhan: 'hoc-moi' }], muc: [] }));
    con.prepare("INSERT INTO baocaohoctap_cam_muc (banId, baiHocId) VALUES ('b1', 'p2')").run();
    con.prepare("INSERT INTO kehoachbe_block_nhin_lai (keBlockId, baiHocId) VALUES ('kb1', 'v1')").run();
  });

  console.log('\n[1] Mặc định CHỈ XEM');
  const truoc = docKho(DIR);
  const xem = chay(DIR, []);
  check('chạy xong mã 0', xem.ma === 0, xem.err.slice(0, 400));
  check('Toán: xoá hẳn 2, ẩn 1, 1 bài đã ẩn sẵn để nguyên', /Toán: xoá hẳn 2 bài · ẩn 1 bài đã dùng trong kế hoạch · 1 bài đã ẩn sẵn/.test(xem.out), xem.out);
  check('Thể chất: xoá hẳn 1, ẩn 2', /Thể chất: xoá hẳn 1 bài · ẩn 2 bài/.test(xem.out), xem.out);
  check('Ngôn ngữ: ẩn 1', /Ngôn ngữ: ẩn 1 bài/.test(xem.out), xem.out);
  check('không nhắc tới Cambridge như môn bị dọn, báo giữ 2 bài', !/• Cambridge/.test(xem.out) && /Giữ nguyên Cambridge: 2 bài/.test(xem.out), xem.out);
  check('nói rõ mới là xem trước', /XEM TRƯỚC — chưa đổi gì/.test(xem.out));
  check('không đổi dòng nào', JSON.stringify(docKho(DIR)) === JSON.stringify(truoc));
  check('không tạo bản sao lưu', soSaoLuu(DIR) === 0);

  console.log('\n[2] Sao lưu hỏng → dừng, KHÔNG đổi gì');
  fs.writeFileSync(path.join(DIR, 'backups'), 'không phải thư mục');
  const hong = chay(DIR, ['--xoa']);
  fs.rmSync(path.join(DIR, 'backups'), { force: true });
  check('mã khác 0, báo sao lưu không thành công', hong.ma !== 0 && /Sao lưu KHÔNG thành công — dừng lại, chưa đổi gì/.test(hong.err), { ma: hong.ma, err: hong.err.slice(-300) });
  check('không đổi dòng nào', JSON.stringify(docKho(DIR)) === JSON.stringify(truoc));

  console.log('\n[3] --xoa: sao lưu trước, xoá bài chưa dùng, ẩn bài đã dùng');
  const lam = chay(DIR, ['--xoa']);
  check('chạy xong mã 0', lam.ma === 0, lam.err.slice(-400));
  check('báo: xoá hẳn 3, ẩn 4, giữ Cambridge 2', /Đã xoá hẳn 3 bài, ẩn 4 bài\. Cambridge giữ nguyên 2 bài/.test(lam.out), lam.out.slice(-500));
  const sau = docKho(DIR);
  check('bài chưa dùng (t1, t3, p3) đã xoá hẳn', !('t1' in sau.bai) && !('t3' in sau.bai) && !('p3' in sau.bai), sau.bai);
  check('bài đã dùng (t2, p1, p2, v1) còn dòng, đã ẩn', ['t2', 'p1', 'p2', 'v1'].every(id => sau.bai[id] === 0), sau.bai);
  check('bài đã ẩn sẵn (t4) còn nguyên', sau.bai.t4 === 0);
  check('Cambridge (c1, c2) còn nguyên, vẫn hiện', sau.bai.c1 === 1 && sau.bai.c2 === 1, sau.bai);
  check('dòng lứa và mục con của bài đã xoá đi theo bài, của bài khác còn đủ',
    sau.lua === 'c1,c2,p1,p2,t2,t4,v1' && sau.con === 'c1,c2,p1,p2,t2,t4,v1', { lua: sau.lua, con: sau.con });
  check('kế hoạch tháng, đề xuất, nhìn lại block, báo cáo, mục tiêu lộ trình: không mất dòng nào',
    sau.mucBai === 'c1,t2,t4' && sau.deXuat === 1 && sau.nhinLai === 1 && sau.camMuc === 1 && sau.mucTieu === 1, sau);
  check('ghi nhật ký thao tác kèm số đếm', sau.audit.length === 1 && JSON.parse(sau.audit[0]).xoa === 3 && JSON.parse(sau.audit[0]).an === 4, sau.audit);
  check('đã tạo đúng một bản sao lưu', soSaoLuu(DIR) === 1);
  {
    const f = fs.readdirSync(path.join(DIR, 'backups'))[0];
    const buf = zlib.gunzipSync(fs.readFileSync(path.join(DIR, 'backups', f)));
    check('bản sao lưu chụp TRƯỚC khi xoá (còn bài "Bài toán chưa dùng")', buf.includes(Buffer.from('Bài toán chưa dùng')));
  }

  console.log('\n[4] Chạy lần hai: không còn gì để làm');
  const lai = chay(DIR, ['--xoa']);
  check('mã 0, báo không còn bài để xoá hay ẩn', lai.ma === 0 && /Không còn bài nào để xoá hay ẩn/.test(lai.out), lai.out);
  check('không tạo thêm bản sao lưu, không đổi dòng nào', soSaoLuu(DIR) === 1 && JSON.stringify(docKho(DIR)) === JSON.stringify(sau));

  console.log('\n[5] Máy chưa có bài Cambridge: không để kho trống — chỉ ẩn');
  dung(DIR2, [
    ['t1', 'toan', 'Toán một', 1],
    ['g1', 'giac-quan', 'Giác quan một', 1],
  ]);
  const xem2 = chay(DIR2, []);
  check('xem trước cảnh báo lần này chỉ ẨN', /lần này mọi bài chỉ được ẨN, không xoá/.test(xem2.out), xem2.out);
  const lam2 = chay(DIR2, ['--xoa']);
  const sau2 = docKho(DIR2);
  check('không xoá dòng nào, mọi bài đã ẩn', lam2.ma === 0 && sau2.bai.t1 === 0 && sau2.bai.g1 === 0, { out: lam2.out, bai: sau2.bai });
} finally {
  donThuMucTam(DIR);
  donThuMucTam(DIR2);
}
tongKet();
