/**
 * Cân bằng đáp án trong content JSON của Luyện đọc, để file nguồn không lộ quy luật
 * (phân bố lệch, chuỗi A→B→C→D lặp). Chỉ đổi thứ tự 4 phương án, không đổi nội dung.
 * Mượn lịch đáp án của tools/build_reading_test.js → sau khi sửa, builder không phải
 * hoán vị nữa nên key hiển thị trong app giữ nguyên.
 *
 * Chạy: node tools/balance_reading_answers.js <level> [test...] [--dry]
 *   vd: node tools/balance_reading_answers.js 6 3
 *
 * Lưu ý: KHÔNG tự sửa chữ cái trong `explanation`. Câu nào giải thích có nhắc
 * A/B/C/D mà đáp án đổi sẽ được in cảnh báo để kiểm tra tay (có thể là "cấp B",
 * "Building C", "Option B"... chứ không phải chữ cái đáp án).
 */
const fs = require('fs');
const path = require('path');
const { makeSchedule, LEVELS } = require('./build_reading_test');

const ROOT = path.resolve(__dirname, '..', 'en', 'toeic');
const LETTERS = ['A', 'B', 'C', 'D'];
const LETTER_MENTION = /(^|[\s.,;:(\/])[ABCD](?=$|[\s.,;:)\/])/;
const DRY = process.argv.includes('--dry');

const fail = msg => { console.error('❌ ' + msg); process.exit(1); };

function questionStarts(text) {
  const map = new Map();
  const re = /"n":\s*(\d+),/g;
  let m;
  while ((m = re.exec(text))) {
    if (text[m.index - 1] === '\\') continue;
    map.set(Number(m[1]), m.index);
  }
  return map;
}

/** Vị trí kết thúc của mảng JSON bắt đầu tại '[' ở index i. */
function bracketEnd(text, i) {
  let depth = 0, inStr = false;
  for (let k = i; k < text.length; k++) {
    const c = text[k];
    if (inStr) {
      if (c === '\\') k++;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === '[') depth++;
    else if (c === ']' && --depth === 0) return k + 1;
  }
  return -1;
}

function emitOptions(slice, arr) {
  if (!slice.includes('\n')) return '[' + arr.map(x => JSON.stringify(x)).join(', ') + ']';
  const indent = (slice.match(/^\[\r?\n([ \t]*)/) || [, ''])[1];
  const close = (slice.match(/\n([ \t]*)\]$/) || [, ''])[1];
  return '[\n' + arr.map(x => indent + JSON.stringify(x)).join(',\n') + '\n' + close + ']';
}

function balance(level, testNum) {
  const cfg = LEVELS[level];
  if (!cfg) fail(`Level không hợp lệ: ${level}`);
  const pad2 = String(testNum).padStart(2, '0');
  const dir = path.join(ROOT, 'content', 'reading', `level-${level}`, `test-${pad2}`);
  if (!fs.existsSync(dir)) fail(`Không có ${path.relative(ROOT, dir)}`);
  const schedule = makeSchedule(cfg.seed(Number(testNum)));
  const before = { A: 0, B: 0, C: 0, D: 0 };
  const after = { A: 0, B: 0, C: 0, D: 0 };
  const warnings = [];
  let changed = 0;

  for (const file of ['part5.json', 'part6.json', 'part7a.json', 'part7b.json']) {
    const full = path.join(dir, file);
    let text = fs.readFileSync(full, 'utf8');
    const data = JSON.parse(text);
    const list = (Array.isArray(data[0]?.questions) ? data.flatMap(g => g.questions) : data);
    list.forEach(q => { before[q.answer] = (before[q.answer] || 0) + 1; });

    const starts = questionStarts(text);
    const sortedPos = [...starts.entries()].sort((a, b) => a[1] - b[1]);
    const edits = [];

    list.forEach(q => {
      const target = schedule[q.n - 101];
      if (!target) fail(`Câu ${q.n} ngoài lịch 101–200`);
      if (q.answer === target) { after[target]++; return; }
      if (LETTER_MENTION.test(q.explanation || '')) {
        warnings.push(`${file} Q${q.n}: ${q.answer}→${target} | ${String(q.explanation).slice(0, 120)}…`);
      }
      const start = starts.get(q.n);
      if (start === undefined) fail(`${file}: không tìm thấy câu ${q.n}`);
      const next = sortedPos.find(([, pos]) => pos > start);
      const end = next ? next[1] : text.length;

      const optAt = text.indexOf('"options"', start);
      const open = text.indexOf('[', optAt);
      const close = bracketEnd(text, open);
      if (optAt < 0 || optAt > end || close < 0 || open > end) fail(`${file}: câu ${q.n} thiếu "options"`);
      const slice = text.slice(open, close);
      const arr = JSON.parse(slice);
      const cur = LETTERS.indexOf(q.answer);
      const tgt = LETTERS.indexOf(target);
      [arr[cur], arr[tgt]] = [arr[tgt], arr[cur]];

      const ansAt = text.indexOf('"answer"', close);
      const ansMatch = text.slice(ansAt, ansAt + 40).match(/^"answer":\s*"([A-D])"/);
      if (ansAt < 0 || ansAt > end || !ansMatch) fail(`${file}: câu ${q.n} thiếu "answer"`);

      edits.push({ at: ansAt, from: ansMatch[0], to: ansMatch[0].replace(/"[A-D]"$/, `"${target}"`) });
      edits.push({ at: open, from: slice, to: emitOptions(slice, arr) });
      after[target]++;
      changed++;
      q.answer = target;
      q.options = arr;
    });

    if (!edits.length) continue;
    edits.sort((a, b) => b.at - a.at).forEach(e => {
      if (text.slice(e.at, e.at + e.from.length) !== e.from) fail(`${file}: lệch vị trí khi sửa, dừng để tránh hỏng dữ liệu`);
      text = text.slice(0, e.at) + e.to + text.slice(e.at + e.from.length);
    });
    const check = JSON.parse(text);
    const checkList = (Array.isArray(check[0]?.questions) ? check.flatMap(g => g.questions) : check);
    if (checkList.length !== list.length) fail(`${file}: số câu đổi sau khi sửa`);
    checkList.forEach((q, i) => {
      if (q.options.length !== 4) fail(`${file}: câu ${q.n} mất phương án`);
      if ([...q.options].sort().join('|') !== [...list[i].options].sort().join('|')) fail(`${file}: câu ${q.n} đổi nội dung phương án`);
    });
    if (!DRY) fs.writeFileSync(full, text, 'utf8');
    console.log(`${DRY ? '~' : '✓'} ${file}: ${edits.length / 2} câu`);
  }

  console.log(`Level ${level} Test ${pad2} — trước: ${JSON.stringify(before)} | sau: ${JSON.stringify(after)} | đổi ${changed} câu${DRY ? ' (DRY, chưa ghi)' : ''}`);
  if (warnings.length) {
    console.log(`\n⚠ ${warnings.length} câu có chữ cái A–D trong giải thích, cần kiểm tra tay:`);
    warnings.forEach(w => console.log('  - ' + w));
  }
  return changed;
}

if (require.main === module) {
  const args = process.argv.slice(2).filter(a => a !== '--dry');
  const [level, ...tests] = args;
  if (!level) fail('Cách dùng: node tools/balance_reading_answers.js <level> [test...] [--dry]  (vd: 6 3)');
  (tests.length ? tests : ['1']).forEach(t => balance(Number(level), Number(t)));
}
