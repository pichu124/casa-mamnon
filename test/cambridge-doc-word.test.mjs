// Bài canh BỘ ĐỌC TỆP WORD MẪU CAMBRIDGE (`modules/cambridge/doc-mau.js`,
// góp ý 09/12 mục 14 — Kho mẫu nạp Letter / Weekly Plan từ tệp Word của trường).
//
// Chạy bằng:  node test/cambridge-doc-word.test.mjs   (không dựng máy chủ)
//
// TỆP TỰ DỰNG, CHỮ TỰ VIẾT. Câu chữ trong tệp thật của trường là của
// Cambridge — không chép vào kho mã. Bài này dựng tệp .docx bằng gói `docx`
// theo ĐÚNG khung của hai mẫu (tiêu đề tuần + bảng môn; thư từng tuần với
// "This week", "You can support…", gạch đầu dòng, "Coming up!") nhưng chữ
// bên trong là chữ bịa.
//
// Canh:
//   • Weekly Plan: mỗi "Block n: … – Week m" thành một mục, đủ môn, đủ bốn
//     hàng; tuần "(Review)" là tuần ôn; lứa lấy từ "Early Years n".
//   • Letter: mỗi thư một mục; "This week" → học gì; gạch đầu dòng sau
//     "You can support…" → ở nhà, giữ "• "; "Coming up!" → sắp tới; lứa lấy
//     từ tên tệp EY1/EY2/EY3; kiểu đoạn chỉ là gợi ý thêm.
//   • Tệp rỗng / hỏng / không phải Word / không đúng mẫu / không rõ lứa →
//     `{ loi }` bằng câu tiếng Việt, không lộ chữ kỹ thuật, không ném.
import path from 'node:path';
import { createRequire } from 'node:module';
import { GOC, taoBoDem } from './_chung.mjs';

const require = createRequire(import.meta.url);
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  LevelFormat, AlignmentType,
} = require('docx');
const { docTepMau } = require(path.join(GOC, 'modules', 'cambridge', 'doc-mau.js'));
const xlsx = require(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();

const p = (text, opt = {}) => new Paragraph({ ...opt, children: [new TextRun(text)] });
const o = (dong) => new TableCell({ children: (Array.isArray(dong) ? dong : [dong]).map(t => p(t)) });
const hang = (cacO) => new TableRow({ children: cacO.map(o) });

async function dongGoi(children, them = {}) {
  const doc = new Document({
    ...them,
    numbering: {
      config: [{
        reference: 'cham',
        levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT }],
      }],
    },
    sections: [{ children }],
  });
  return Packer.toBuffer(doc);
}

const MON = ['Communication & Language (ESL)', 'Mathematics', "Let's Explore"];
function bangTuan(n, oNhaCuoi = ['• Hum a tune while tidying up.']) {
  return new Table({
    rows: [
      hang(['', ...MON]),
      hang(['Topic', `Puddle words ${n}`, `Counting pebbles ${n}`, `Shadows ${n}`]),
      hang(['What We Are Learning', `We chant puddle rhymes ${n}.`, `We line up pebbles ${n}.`, `We trace shadows ${n}.`]),
      hang(['Key Vocabulary', 'splash, drip, boots', 'more, fewer, same', '']),
      hang(['Home Links & Family Activities',
        ['• Jump over a chalk puddle.', '• Name three wet things.'],
        ['• Count spoons at dinner.'],
        oNhaCuoi]),
    ],
  });
}

// ---------------------------------------------------------------------------
console.log('\n[1] Weekly Plan for Families — khung bảng theo tuần');
{
  const buf = await dongGoi([
    p('Cambridge Early Years 2 – Weekly Plan for Families', { heading: HeadingLevel.TITLE }),
    p('Invented intro paragraph for a test file.'),
    p('Block 1: Rainy days – Week 1', { heading: HeadingLevel.HEADING_1 }),
    bangTuan(1),
    p(''),
    p('Block 1: Rainy days – Week 2', { heading: HeadingLevel.HEADING_1 }),
    bangTuan(2, ['• ' + 'x'.repeat(9000)]),
    p('Block 1: Rainy days – Week 6 (Review)', { heading: HeadingLevel.HEADING_1 }),
    p('Invented note about a review week.'),
    bangTuan(6),
    p('Block 2: Up-and-down hills – Week 1', { heading: HeadingLevel.HEADING_1 }),
    bangTuan(7),
  ]);
  const r = docTepMau(buf, 'ke-hoach-tuan.docx');
  check('không lỗi', !r.loi, r.loi);
  check('loai = cambridge', r.loai === 'cambridge', r.loai);
  check('lứa lấy từ "Early Years 2" → 4-5', r.lua === '4-5', r.lua);
  check('bốn tiêu đề tuần → bốn mục', r.muc && r.muc.length === 4, r.muc && r.muc.length);
  const [t1, t2, t6, b2] = r.muc || [];
  check('mục 1: Block 1 · Tuần 1, chủ đề block, không phải tuần ôn',
    t1 && t1.soBlock === 1 && t1.soTuan === 1 && t1.chuDeBlock === 'Rainy days' && t1.laOnTap === false && t1.sapToi === '', t1);
  check('tuần "(Review)" là tuần ôn, đúng số tuần',
    t6 && t6.soTuan === 6 && t6.laOnTap === true && t6.chuDeBlock === 'Rainy days', t6 && { ...t6, mon: undefined });
  check('chủ đề có gạch nối không cắt nhầm', b2 && b2.soBlock === 2 && b2.soTuan === 1 && b2.chuDeBlock === 'Up-and-down hills',
    b2 && b2.chuDeBlock);
  check('ba môn theo hàng tiêu đề', t1 && JSON.stringify(t1.mon.map(m => m.ten)) === JSON.stringify(MON), t1 && t1.mon.map(m => m.ten));
  const [esl, toan, kham] = (t1 && t1.mon) || [];
  check('Topic → chuDe', esl && esl.chuDe === 'Puddle words 1' && kham.chuDe === 'Shadows 1', esl);
  check('What We Are Learning → hocGi', toan && toan.hocGi === 'We line up pebbles 1.', toan);
  check('Key Vocabulary → tuVung; ô trống giữ rỗng', esl && esl.tuVung === 'splash, drip, boots' && kham.tuVung === '', [esl && esl.tuVung, kham && kham.tuVung]);
  check('Home Links → oNha, mỗi gạch một dòng bắt đầu "• "',
    esl && esl.oNha === '• Jump over a chalk puddle.\n• Name three wet things.', esl && esl.oNha);
  check('mỗi môn có đủ khoá, sapToi rỗng ở Weekly Plan',
    esl && ['ten', 'chuDe', 'hocGi', 'tuVung', 'oNha', 'sapToi'].every(k => typeof esl[k] === 'string') && esl.sapToi === '');
  const dai = t2 && t2.mon[2].oNha;
  check('ô quá dài bị cắt ở trần 4000 ký tự', dai && dai.length === 4000 && dai.endsWith('…'), dai && dai.length);
  check('không cảnh báo khi tệp đúng mẫu', Array.isArray(r.canhBao) && r.canhBao.length === 0, r.canhBao);
}

console.log('\n[2] Weekly Plan không ghi lứa trong tệp → lấy theo tên tệp, không có thì báo lỗi');
{
  const than = [
    p('Weekly Plan for Families', { heading: HeadingLevel.TITLE }),
    p('Block 3: Wheels – Week 4', { heading: HeadingLevel.HEADING_1 }),
    bangTuan(4),
  ];
  const buf = await dongGoi(than);
  const theoTen = docTepMau(buf, '9f3a-EY1_Blocks_Plan.docx');
  check('tên tệp có EY1 → 3-4', theoTen.lua === '3-4' && theoTen.muc.length === 1, theoTen.loi || theoTen.lua);
  check('tên tệp có EY3 → 5-6', docTepMau(buf, 'EY3 plan.docx').lua === '5-6');
  const khongRo = docTepMau(buf, 'ke-hoach.docx');
  check('không rõ lứa → loi', typeof khongRo.loi === 'string' && !khongRo.muc, khongRo);
  check('câu lỗi lứa chỉ cách sửa (EY1/EY2/EY3)', /EY1/.test(khongRo.loi || '') && /lứa/.test(khongRo.loi || ''), khongRo.loi);
  check('"EY12" trong tên tệp không bị nhận nhầm là EY1', !!docTepMau(buf, 'EY12-plan.docx').loi);

  const lech = docTepMau(await dongGoi([p('Cambridge Early Years 3 – Weekly Plan for Families'), ...than.slice(1)]), 'EY1_plan.docx');
  check('tên tệp và tiêu đề lệch nhau → theo tiêu đề, kèm cảnh báo',
    lech.lua === '5-6' && lech.canhBao.length === 1, lech.canhBao);
}

console.log('\n[3] Letter for Parent — thư từng tuần');
{
  const cham = (t) => p(t, { numbering: { reference: 'cham', level: 0 } });
  const buf = await dongGoi([
    p('Dear parents and carers,'),
    p(''),
    p('Block 2, Week 3', { style: 'EarlyYearsBlockheading' }),
    p("Let's Explore", { style: 'EarlyYearsBoldText' }),
    p('This week we watched snails climb a glass jar.'),
    p('We also drew their shells.'),
    p("You can support your child's learning by:"),
    cham('looking for snails after rain.'),
    cham('counting the stripes on a shell.'),
    p('Mathematics'),
    p('This week we sorted buttons by size.'),
    p('You can support your child’s learning by:'),
    p('• stacking cups from big to small.'),
    p('Music and Movement', { style: 'EarlyYearsBoldText' }),
    p('This week we clapped slow and fast beats.'),
    p("You can support your child's learning by:"),
    p('dancing to a favourite song.', { style: 'EarlyYearsbulletedtext' }),
    p('Coming up! Block 2, Week 4', { style: 'EarlyYearsBlockheading' }),
    p('A special request for next week:'),
    p('Please send one empty cardboard box.'),
    cham('a box no bigger than a shoe box.'),
    p('Many thanks!'),
    p('Dear parents and carers,'),
    p('Block 2, Week 4'),
    p('Mathematics'),
    p('This week we made paper chains.'),
    p("You can support your child's learning by:"),
    cham('making a chain of ten clips.'),
    p('Many thanks!'),
  ], {
    styles: {
      paragraphStyles: [
        { id: 'EarlyYearsBlockheading', name: 'EarlyYearsBlockheading', run: { bold: true } },
        { id: 'EarlyYearsBoldText', name: 'EarlyYearsBoldText', run: { bold: true } },
        { id: 'EarlyYearsbulletedtext', name: 'EarlyYearsbulletedtext' },
      ],
    },
  });
  const r = docTepMau(buf, 'Early_Years_3_letters_to_parents.docx');
  check('không lỗi', !r.loi, r.loi);
  check('loai = thu-phu-huynh', r.loai === 'thu-phu-huynh', r.loai);
  check('lứa từ tên tệp "Early_Years_3" → 5-6', r.lua === '5-6', r.lua);
  check('hai thư → hai mục', r.muc && r.muc.length === 2, r.muc && r.muc.length);
  const [a, b] = r.muc || [];
  check('thư 1: Block 2 · Tuần 3, không chủ đề block, không phải tuần ôn',
    a && a.soBlock === 2 && a.soTuan === 3 && a.chuDeBlock === '' && a.laOnTap === false, a && { ...a, mon: undefined });
  check('ba môn theo đúng thứ tự (môn lạ nhận qua kiểu đoạn)',
    a && JSON.stringify(a.mon.map(m => m.ten)) === JSON.stringify(["Let's Explore", 'Mathematics', 'Music and Movement']),
    a && a.mon.map(m => m.ten));
  const [kham, toan, nhac] = (a && a.mon) || [];
  check('"This week" (nhiều đoạn) → hocGi', kham && kham.hocGi === 'This week we watched snails climb a glass jar.\nWe also drew their shells.', kham && kham.hocGi);
  check('câu "You can support…" không lọt vào chữ', kham && !/support/.test(kham.hocGi + kham.oNha));
  check('gạch đầu dòng đánh số tự động → "• " trong oNha',
    kham && kham.oNha === '• looking for snails after rain.\n• counting the stripes on a shell.', kham && kham.oNha);
  check('gạch "• " gõ tay giữ nguyên, không nhân đôi', toan && toan.oNha === '• stacking cups from big to small.', toan && toan.oNha);
  check('gạch theo kiểu đoạn EarlyYearsbulletedtext → "• "', nhac && nhac.oNha === '• dancing to a favourite song.', nhac && nhac.oNha);
  check('thư không có chủ đề / từ vựng theo môn', toan && toan.chuDe === '' && toan.tuVung === '');
  check('"Coming up!" và lời nhờ → sapToi của thư',
    a && a.sapToi === 'Block 2, Week 4\nA special request for next week:\nPlease send one empty cardboard box.\n• a box no bigger than a shoe box.', a && a.sapToi);
  check('"Many thanks!" và "Dear parents" không lọt vào đâu', !JSON.stringify(r.muc).match(/Many thanks|Dear parents/));
  check('thư 2: Block 2 · Tuần 4, một môn, không có sắp tới',
    b && b.soTuan === 4 && b.mon.length === 1 && b.mon[0].oNha === '• making a chain of ten clips.' && b.sapToi === '', b);
}

// Phản hồi 10/12: block có 7 tuần mà nạp Letter chỉ ra 4–5 tuần. Tệp thật
// ghi tiêu đề tuần ôn tập là "Block 1, Week 6 – Review week" (EY1) hoặc
// "Block 1, Week 6 (Review week)" (EY2), và có chỗ quên dấu phẩy
// "Block 2 Week 5". Bộ đọc cũ chỉ nhận đúng "Block n, Week m" nên các thư ấy
// bị dồn vào thư liền trước (một thư 8 môn). Đoạn mở đầu thư (trước môn đầu
// tiên) cũng bị bỏ — trường muốn thư hiện đúng như lá thư.
console.log('\n[3b] Letter — tuần ôn tập, tiêu đề thiếu dấu phẩy, đoạn mở đầu');
{
  const cham = (t) => p(t, { numbering: { reference: 'cham', level: 0 } });
  const thu = (dau, moDau, sap) => [
    p('Dear parents and carers,'),
    p(dau, { style: 'EarlyYearsBlockheading' }),
    ...moDau.map(t => p(t)),
    p('Mathematics', { style: 'EarlyYearsBoldText' }),
    p(`This week we counted puddles (${dau}).`),
    p("You can support your child's learning by:"),
    cham('counting steps on the stairs.'),
    p("Let's Explore", { style: 'EarlyYearsBoldText' }),
    p('This week we looked at clouds.'),
    p("You can support your child's learning by:"),
    cham('naming cloud shapes together.'),
    ...(sap ? [p(`Coming up! ${sap}`, { style: 'EarlyYearsBlockheading' }), p('Invented note about next week.')] : []),
    p('Many thanks!'),
  ];
  const buf = await dongGoi([
    ...thu('Block 2, Week 4', ['Invented welcome paragraph one.', 'Invented welcome paragraph two.'], 'Block 2, Week 5'),
    ...thu('Block 2 Week 5', [], 'Block 2, Week 6 – Review week'),
    ...thu('Block 2, Week 6 – Review week', ['Invented review intro.'], 'Block 2, Week 7 (Review week)'),
    ...thu('Block 2, Week 7 (Review week)', [], 'Block 3, Week 1'),
    ...thu('Block 3, Week 1 (Review)', [], ''),
  ], {
    styles: {
      paragraphStyles: [
        { id: 'EarlyYearsBlockheading', name: 'EarlyYearsBlockheading', run: { bold: true } },
        { id: 'EarlyYearsBoldText', name: 'EarlyYearsBoldText', run: { bold: true } },
      ],
    },
  });
  const r = docTepMau(buf, 'EY1_letters.docx');
  check('không lỗi', !r.loi, r.loi);
  const tuan = (r.muc || []).map(x => `${x.soBlock}.${x.soTuan}`);
  check('năm thư → năm mục, không thư nào bị dồn', JSON.stringify(tuan) === JSON.stringify(['2.4', '2.5', '2.6', '2.7', '3.1']), tuan);
  check('mỗi thư đúng hai môn (không có thư 4 môn do dồn)',
    (r.muc || []).every(x => x.mon.length === 2), (r.muc || []).map(x => x.mon.length));
  const theo = Object.fromEntries((r.muc || []).map(x => [`${x.soBlock}.${x.soTuan}`, x]));
  check('"– Review week" và "(Review week)" → tuần ôn; tuần thường không',
    theo['2.6'] && theo['2.6'].laOnTap === true && theo['2.7'] && theo['2.7'].laOnTap === true
      && theo['2.4'] && theo['2.4'].laOnTap === false && theo['2.5'] && theo['2.5'].laOnTap === false,
    Object.values(theo).map(x => x.laOnTap));
  check('"(Review)" ngắn cũng là tuần ôn', theo['3.1'] && theo['3.1'].laOnTap === true, theo['3.1'] && theo['3.1'].laOnTap);
  check('"Block 2 Week 5" (thiếu dấu phẩy) vẫn là một thư', theo['2.5'] && /\(Block 2 Week 5\)/.test(theo['2.5'].mon[0].hocGi),
    theo['2.5'] && theo['2.5'].mon[0]);
  check('đoạn mở đầu thư → loiMo (giữ nhiều đoạn)',
    theo['2.4'] && theo['2.4'].loiMo === 'Invented welcome paragraph one.\nInvented welcome paragraph two.', theo['2.4'] && theo['2.4'].loiMo);
  check('thư tuần ôn có đoạn mở đầu riêng', theo['2.6'] && theo['2.6'].loiMo === 'Invented review intro.', theo['2.6'] && theo['2.6'].loiMo);
  check('thư không có đoạn mở đầu → loiMo rỗng', theo['2.5'] && theo['2.5'].loiMo === '', theo['2.5'] && theo['2.5'].loiMo);
  check('"Coming up!" của tuần ôn giữ nguyên chữ "Review week"',
    theo['2.5'] && theo['2.5'].sapToi === 'Block 2, Week 6 – Review week\nInvented note about next week.', theo['2.5'] && theo['2.5'].sapToi);
  check('đoạn mở đầu không lọt vào môn', !(r.muc || []).some(x => x.mon.some(m => /Invented welcome|review intro/.test(m.hocGi + m.oNha))));
}

// Review Đ283: thư quá 8 môn (thường do hai thư bị dồn vì một kiểu tiêu đề lạ)
// thì phần thừa KHÔNG được chảy vào đoạn mở đầu — đoạn ấy hiện ngay đầu thư cho
// gia đình. Văn phòng phải thấy cảnh báo ở bước xem trước.
console.log('\n[3c] Letter quá 8 môn — phần thừa không lọt vào đoạn mở đầu, có cảnh báo');
{
  const than = [p('Dear parents and carers,'), p('Block 1, Week 1', { style: 'EarlyYearsBlockheading' })];
  for (let i = 1; i <= 9; i += 1) {
    than.push(p(`Subject ${i}`, { style: 'EarlyYearsBoldText' }), p(`This week body ${i}.`),
      p("You can support your child's learning by:"), p(`• home ${i}.`));
  }
  than.push(p('Block 1 – Week 2'), p('Mathematics', { style: 'EarlyYearsBoldText' }), p('This week merged.'));
  const r = docTepMau(await dongGoi(than, {
    styles: { paragraphStyles: [
      { id: 'EarlyYearsBlockheading', name: 'EarlyYearsBlockheading' }, { id: 'EarlyYearsBoldText', name: 'EarlyYearsBoldText' }] },
  }), 'EY1_letters.docx');
  const a = (r.muc || [])[0];
  check('một thư, giữ 8 môn đầu', a && a.mon.length === 8, a && a.mon.length);
  check('đoạn mở đầu vẫn rỗng (chữ môn 9 và thư dồn không lọt vào)', a && a.loiMo === '', a && a.loiMo);
  check('cảnh báo thư quá 8 môn, nhắc kiểm tra thư bị dồn',
    (r.canhBao || []).some(c => /Block 1 · Tuần 1/.test(c) && /8 môn/.test(c)), r.canhBao);
}

console.log('\n[4] Tệp rỗng, hỏng, không phải Word, không đúng mẫu → { loi } tiếng Việt, không ném');
{
  const word = await dongGoi([p('Shopping list'), p('Apples and pears.')]);
  const excel = await xlsx.ghiAsync([{ ten: 'Trang 1', hang: [['a', 'b']] }]);
  const cuTruong = word.subarray(0, Math.floor(word.length / 2));
  const ca = {
    'tệp 0 byte': [Buffer.alloc(0), 'EY1_letters.docx'],
    'rác ngẫu nhiên': [Buffer.from('this is not a word file at all, just text '.repeat(20)), 'EY2_plan.docx'],
    'tệp Word tải dở (cụt nửa)': [cuTruong, 'EY2_plan.docx'],
    'tệp Excel đổi đuôi': [excel, 'EY2_plan.docx'],
    'tệp Word không theo mẫu': [word, 'EY2_plan.docx'],
    'không phải bộ đệm': [null, 'EY2_plan.docx'],
  };
  for (const [ten, [buf, tenTep]] of Object.entries(ca)) {
    let r; let nem = null;
    try { r = docTepMau(buf, tenTep); } catch (e) { nem = e; }
    check(`${ten} → không ném`, !nem, nem && nem.message);
    check(`${ten} → có loi, không có muc`, r && typeof r.loi === 'string' && r.loi.length > 10 && !r.muc, r);
    check(`${ten} → câu lỗi không lộ chữ kỹ thuật`,
      r && r.loi && !/zip|xml|buffer|undefined|null|error|excel|\.xlsx/i.test(r.loi), r && r.loi);
  }
  check('không đúng mẫu → câu nêu tên hai mẫu',
    /Weekly Plan/.test(docTepMau(word, 'EY2_plan.docx').loi || ''), docTepMau(word, 'EY2_plan.docx').loi);
}

tongKet();
