// Kiểm tra swapExplanationLetters chỉ đổi chữ cái đáp án, không phá nhãn/giờ.
// Chạy: node tools/test_reading_swap.js
const assert = require('assert');
const { swapExplanationLetters } = require('./build_reading_test');

const PROTECT = 'to[àa]|Building|Room|Floor|Part|Section|Document|Schedule';

// Phải giữ nguyên: nhãn, giờ, tên tài liệu
const KEEP = [
  'Khởi hành lúc 8:00 A.M.',
  'Từ 9:00 A.M. đến 3:00 P.M.',
  'thang máy Tower B dừng',
  'thang máy A vẫn hoạt động',
  'Tower B tầng 7',
  'đi Bus A',
  'Side Door B bị chặn',
  'gặp ở Desk B',
  'cấp B bị tạm giữ',
  'Building C có lịch',
  'Option B được cộng 10%',
  'Neither A nor B',
  'Sector D có 18 robot',
  'Session B kéo dài',
  'theo Part A của tài liệu',
];

// Phải đổi: chữ cái đang nói về đáp án
const SWAP = [
  ['nên câu B bổ sung ý', 'B', 'D', 'nên câu D bổ sung ý'],
  ['câu A nối mạch', 'A', 'C', 'câu C nối mạch'],
  ['A sai vì thiếu số liệu', 'A', 'D', 'D sai vì thiếu số liệu'],
  ['C đúng, B sai', 'C', 'A', 'A đúng, B sai'],
];

KEEP.forEach(t => assert.strictEqual(swapExplanationLetters(t, 'A', 'D', PROTECT), t, 'phải giữ nguyên: ' + t));
SWAP.forEach(([input, cur, tgt, out]) => assert.strictEqual(swapExplanationLetters(input, cur, tgt, PROTECT), out, 'phải đổi: ' + input));
console.log(`✓ ${KEEP.length + SWAP.length} trường hợp đúng`);
