// Bài canh lệnh XOÁ LETTER / WEEKLY PLAN ĐỂ LÀM LẠI (scripts/xoa-cambridge-mau.js).
//
// Chạy bằng:  node test/xoa-cambridge-mau.test.mjs
//
// Lệnh xoá dữ liệu thật trên máy chủ nên canh đủ bốn điều:
//   • mặc định CHỈ XEM — không đổi một dòng nào, không tạo bản sao lưu;
//   • có --xoa: sao lưu TRƯỚC, rồi xoá đúng phần đã hẹn — bài Letter / Weekly
//     Plan tạo từ 00:00 07/12 giờ Việt Nam (23:59 06/12 giờ VN là GIỮ), mọi dòng
//     phụ của bài, toàn bộ Kho mẫu, lịch gửi từ tuần 07/12;
//   • giữ nguyên: bài trước mốc, Home Connection, bài không ghi giờ tạo, lịch
//     tuần cũ, giờ tự gửi, ảnh còn bài khác dùng chung;
//   • chạy lần hai: "Không có gì để xoá".
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import zlib from 'node:zlib';
import Database from 'better-sqlite3';
import { GOC, thuMucTam, donThuMucTam, sinhDuLieu, taoBoDem } from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('xoa-cambridge-mau');
fs.mkdirSync(DIR, { recursive: true });
const chay = (args) => {
  const r = spawnSync(process.execPath, [path.join(GOC, 'scripts', 'xoa-cambridge-mau.js'), ...args], {
    cwd: GOC, encoding: 'utf8', env: { ...process.env, DATA_DIR: DIR },
  });
  return { ma: r.status, out: r.stdout || '', err: r.stderr || '' };
};
const anh = (n) => `${String(n).repeat(32).slice(0, 32)}.jpg`;
const tl = (n) => `${String(n).repeat(32).slice(0, 32)}.pdf`;
const UP = path.join(DIR, 'uploads');

try {
  sinhDuLieu(DIR);
  {
    const con = new Database(path.join(DIR, 'school.db'));
    con.exec(fs.readFileSync(path.join(GOC, 'modules', 'cambridge', 'schema.sql'), 'utf8'));
    const lop = con.prepare('SELECT id FROM classes LIMIT 1').get().id;
    const bai = con.prepare(`INSERT INTO cambridge_bai (id, loai, tieuDe, noiDung, tuan, phamVi, campusId, classId, anh, congBoLuc, taoLuc)
      VALUES (?, ?, ?, '', ?, 'nhom', '', ?, ?, ?, ?)`);
    // Mốc 00:00 07/12 giờ VN = 2026-12-06T17:00:00Z.
    bai.run('cu-thu', 'thu-phu-huynh', 'Letter cũ', '2026-11-30', lop, anh(1), '2026-12-01T01:00:00Z', '2026-12-01T01:00:00Z');
    bai.run('sat-moc', 'cambridge', 'Weekly Plan 23:59 06/12 giờ VN', '2026-11-30', lop, anh(2), null, '2026-12-06T16:59:00Z');
    bai.run('moi-thu', 'thu-phu-huynh', 'Letter mới', '2026-12-07', lop, `${anh(3)}\n${anh(2)}`, '2026-12-09T10:00:00Z', '2026-12-09T10:00:00Z');
    bai.run('moi-plan', 'cambridge', 'Weekly Plan mới', '2026-12-07', lop, anh(4), null, '2026-12-06T17:00:00Z');
    bai.run('moi-ketnoi', 'ket-noi', 'Home Connection mới', '2026-12-07', lop, '', '2026-12-09T10:00:00Z', '2026-12-09T10:00:00Z');
    bai.run('khong-gio', 'cambridge', 'Không ghi giờ tạo', '', lop, '', null, null);
    for (const id of ['cu-thu', 'moi-thu', 'moi-plan']) {
      con.prepare("INSERT INTO cambridge_bai_khung (baiId, tuanSo) VALUES (?, 1)").run(id);
      con.prepare("INSERT INTO cambridge_bai_khoang (baiId, tuNgay, denNgay) VALUES (?, '2026-12-07', '2026-12-13')").run(id);
    }
    con.prepare(`INSERT INTO cambridge_bai_tu_mau (baiId, mauId, classId, thuHai, loai, lua, soBlock, soTuan)
      VALUES ('moi-thu', 'm1', ?, '2026-12-07', 'thu-phu-huynh', '3-4', 1, 1)`).run(lop);
    con.prepare("INSERT INTO cambridge_bai_hoat_dong (baiId, thuTu) VALUES ('moi-plan', 1)").run();
    con.prepare("INSERT INTO cambridge_bai_them (baiId, story) VALUES ('moi-plan', 's')").run();
    con.prepare("INSERT INTO cambridge_anh_be (baiId, coMatBe) VALUES ('moi-plan', 0)").run();
    con.prepare("INSERT INTO cambridge_anh (file, baiId) VALUES (?, 'moi-thu')").run(anh(3));
    con.prepare("INSERT INTO cambridge_tep (id, baiId, file, tenGoc) VALUES ('t1', 'moi-plan', ?, 'a.pdf')").run(tl(5));
    con.prepare("INSERT INTO cambridge_tep (id, baiId, file, tenGoc) VALUES ('t2', 'cu-thu', ?, 'b.pdf')").run(tl(6));
    con.prepare(`INSERT INTO cambridge_mau (id, loai, lua, soBlock, soTuan, nguon, taoLuc)
      VALUES ('m1', 'thu-phu-huynh', '3-4', 1, 1, 'word', '2026-12-09T10:00:00Z'), ('m2', 'cambridge', '3-4', 1, 1, 'tay', '2026-12-09T10:00:00Z')`).run();
    con.prepare("INSERT INTO cambridge_mau_mon (mauId, thuTu, ten) VALUES ('m1', 1, 'ESL'), ('m2', 1, 'ESL')").run();
    con.prepare("INSERT INTO cambridge_mau_loi_mo (mauId, loiMo) VALUES ('m1', 'Welcome')").run();
    const lich = con.prepare('INSERT INTO cambridge_lich_cong_bo (classId, thuHai, congBoLuc, ghiLuc) VALUES (?, ?, ?, ?)');
    lich.run(lop, '2026-11-30', '2026-12-01T01:00:00Z', '2026-12-01T01:00:00Z');
    lich.run(lop, '2026-12-07', '2026-12-09T10:00:00Z', '2026-12-09T10:00:00Z');
    lich.run(lop, '2026-12-14', null, '2026-12-09T10:00:00Z');
    con.prepare("INSERT INTO cambridge_lich_cong_bo (classId, thuHai, boQua, ghiLuc) VALUES (?, '2026-12-21', 1, '2026-12-09T10:00:00Z')").run(lop);
    con.prepare("INSERT INTO cambridge_lich_cong_bo (classId, thuHai, henLuc, ghiLuc) VALUES (?, '2026-12-28', '2026-12-25T08:00:00.000Z', '2026-12-09T10:00:00Z')").run(lop);
    con.prepare("INSERT INTO cambridge_cai_dat (khoa, giaTri) VALUES ('lich', '{\"tuDong\":true,\"thu\":6,\"gio\":\"17:30\"}')").run();
    con.close();
    fs.mkdirSync(UP, { recursive: true });
    for (const f of [anh(1), anh(2), anh(3), anh(4), tl(5), tl(6)]) fs.writeFileSync(path.join(UP, f), 'x');
  }
  const dem = () => {
    const con = new Database(path.join(DIR, 'school.db'), { readonly: true });
    const n = (sql) => con.prepare(sql).get().n;
    const ra = {
      bai: con.prepare('SELECT id FROM cambridge_bai ORDER BY id').all().map(r => r.id).join(','),
      khung: n('SELECT COUNT(*) n FROM cambridge_bai_khung'),
      khoang: n('SELECT COUNT(*) n FROM cambridge_bai_khoang'),
      tuMau: n('SELECT COUNT(*) n FROM cambridge_bai_tu_mau'),
      phu: n(`SELECT (SELECT COUNT(*) FROM cambridge_bai_hoat_dong) + (SELECT COUNT(*) FROM cambridge_bai_them)
        + (SELECT COUNT(*) FROM cambridge_anh_be) + (SELECT COUNT(*) FROM cambridge_anh) n`),
      tep: con.prepare('SELECT id FROM cambridge_tep ORDER BY id').all().map(r => r.id).join(','),
      mau: n('SELECT COUNT(*) n FROM cambridge_mau') + n('SELECT COUNT(*) n FROM cambridge_mau_mon') + n('SELECT COUNT(*) n FROM cambridge_mau_loi_mo'),
      lich: con.prepare('SELECT thuHai FROM cambridge_lich_cong_bo ORDER BY thuHai').all().map(r => r.thuHai).join(','),
      caiDat: n('SELECT COUNT(*) n FROM cambridge_cai_dat'),
    };
    con.close();
    return ra;
  };
  const soSaoLuu = () => (fs.existsSync(path.join(DIR, 'backups')) ? fs.readdirSync(path.join(DIR, 'backups')).length : 0);
  const coTep = (f) => fs.existsSync(path.join(UP, f));

  console.log('\n[1] Mặc định CHỈ XEM');
  const truoc = dem();
  const xem = chay([]);
  check('chạy xong mã 0', xem.ma === 0, xem.err.slice(0, 300));
  check('báo đúng số bài sẽ xoá (2) và số bài giữ (3: cũ, sát mốc, không ghi giờ)',
    /sẽ xoá: 2 \(giữ lại 3 bài/.test(xem.out), xem.out.slice(0, 600));
  check('báo 2 mẫu, 4 dòng lịch, 1 tệp tài liệu, 2 ảnh', /Kho mẫu sẽ xoá: 2/.test(xem.out) && /sẽ xoá: 4 dòng/.test(xem.out)
    && /1 tệp tài liệu, 2 ảnh/.test(xem.out), xem.out);
  check('cảnh báo riêng tuần "bỏ qua" và giờ hẹn riêng sẽ mất, kèm tuần cụ thể',
    /1 tuần đã đánh dấu "bỏ qua" và 1 giờ hẹn riêng/.test(xem.out) && /tuần 2026-12-21: bỏ qua/.test(xem.out) && /tuần 2026-12-28: hẹn/.test(xem.out), xem.out.slice(-600));
  check('nói rõ mới là xem trước', /XEM TRƯỚC — chưa xoá gì/.test(xem.out));
  check('không đổi dòng nào', JSON.stringify(dem()) === JSON.stringify(truoc), { truoc, sau: dem() });
  check('không tạo bản sao lưu', soSaoLuu() === 0);
  check('không xoá tệp nào', [anh(1), anh(2), anh(3), anh(4), tl(5), tl(6)].every(coTep));

  console.log('\n[2] Mốc ngày sai dạng → dừng, không làm gì');
  const sai = chay(['--tu', '07/12/2026', '--xoa']);
  check('mã 2 kèm lời nhắc dạng NĂM-THÁNG-NGÀY', sai.ma === 2 && /NĂM-THÁNG-NGÀY/.test(sai.err), sai);
  check('vẫn không đổi gì', JSON.stringify(dem()) === JSON.stringify(truoc) && soSaoLuu() === 0);

  console.log('\n[2b] Sao lưu hỏng → dừng, KHÔNG xoá gì');
  fs.writeFileSync(path.join(DIR, 'backups'), 'không phải thư mục');
  const hong = chay(['--xoa']);
  fs.rmSync(path.join(DIR, 'backups'), { force: true });
  check('mã khác 0, báo sao lưu không thành công', hong.ma !== 0 && /Sao lưu KHÔNG thành công — dừng lại, chưa xoá gì/.test(hong.err), { ma: hong.ma, err: hong.err.slice(-300) });
  check('không đổi dòng nào, không xoá tệp nào', JSON.stringify(dem()) === JSON.stringify(truoc)
    && [anh(1), anh(2), anh(3), anh(4), tl(5), tl(6)].every(coTep), dem());

  console.log('\n[3] --xoa: sao lưu rồi xoá đúng phần đã hẹn');
  const xoa = chay(['--xoa']);
  check('chạy xong mã 0', xoa.ma === 0, xoa.err.slice(0, 300) + xoa.out.slice(-300));
  check('có bản sao lưu mới', soSaoLuu() >= 1);
  {
    // Bản sao lưu phải chụp TRƯỚC khi xoá: trong nó còn đủ bài mới và Kho mẫu.
    const gz = fs.readdirSync(path.join(DIR, 'backups')).find(t => /\.db\.gz$/.test(t));
    const tam = path.join(DIR, 'kiem-sao-luu.db');
    fs.writeFileSync(tam, zlib.gunzipSync(fs.readFileSync(path.join(DIR, 'backups', gz))));
    const c = new Database(tam, { readonly: true });
    const baiBan = c.prepare('SELECT id FROM cambridge_bai ORDER BY id').all().map(r => r.id).join(',');
    const mauBan = c.prepare('SELECT COUNT(*) n FROM cambridge_mau').get().n;
    c.close();
    check('bản sao lưu được chụp TRƯỚC khi xoá (còn bài mới và Kho mẫu)', baiBan === truoc.bai && mauBan === 2, { baiBan, mauBan });
  }
  const sau = dem();
  check('còn đúng bài cũ, bài sát mốc, Home Connection, bài không ghi giờ',
    sau.bai === 'cu-thu,khong-gio,moi-ketnoi,sat-moc', sau.bai);
  check('khung / khoảng của bài cũ còn, của bài mới mất', sau.khung === 1 && sau.khoang === 1, sau);
  check('mọi dòng phụ của bài mới mất (bản chụp mẫu, hoạt động, story, ảnh)', sau.tuMau === 0 && sau.phu === 0, sau);
  check('tệp kèm: còn của bài cũ, mất của bài mới', sau.tep === 't2', sau.tep);
  check('Kho mẫu trống (mẫu, môn, đoạn mở đầu)', sau.mau === 0, sau.mau);
  check('lịch gửi: còn tuần 30/11, mất 07/12 và 14/12', sau.lich === '2026-11-30', sau.lich);
  check('giữ giờ tự gửi', sau.caiDat === 1);
  check('ảnh của bài mới bị xoá trên đĩa', !coTep(anh(3)) && !coTep(anh(4)));
  check('ảnh bài sát mốc còn dùng chung → giữ; ảnh bài cũ giữ', coTep(anh(2)) && coTep(anh(1)));
  check('tài liệu của bài mới bị xoá, của bài cũ giữ', !coTep(tl(5)) && coTep(tl(6)));
  {
    const con = new Database(path.join(DIR, 'school.db'), { readonly: true });
    const a = con.prepare("SELECT target, detail FROM audit_log WHERE action = 'cambridge-xoa-lam-lai'").get();
    con.close();
    check('ghi nhật ký thao tác kèm số đã xoá', a && a.target === '2026-12-07' && /"bai":2/.test(a.detail) && /"lich":4/.test(a.detail), a);
  }

  console.log('\n[4] Chạy lần hai');
  const lai = chay(['--xoa']);
  check('báo không có gì để xoá', lai.ma === 0 && /Không có gì để xoá/.test(lai.out), lai.out.slice(-300));
  check('lời cuối nhắc chạy lại bản xem trước và nói rõ khôi phục là đưa CẢ dữ liệu về lúc xoá',
    /chạy lệnh này một lần nữa/.test(xoa.out) && /CẢ cơ sở dữ liệu/.test(xoa.out), xoa.out.slice(-400));
} finally {
  donThuMucTam(DIR);
}
tongKet();
