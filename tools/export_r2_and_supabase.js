/**
 * Tách toàn bộ dữ liệu TOEIC (Mock Tests, Listening, Reading) thành 2 phần:
 *   1. tools/.export_r2/en/toeic/questions/... -> Câu hỏi trắng (KHÔNG có đáp án / giải thích), đưa lên Cloudflare R2.
 *   2. tools/.export_supabase/toeic_answers.json -> Đáp án, bản dịch, giải thích, đẩy lên Supabase Database.
 *
 * Chạy: node tools/export_r2_and_supabase.js
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const TOEIC = path.join(ROOT, 'en', 'toeic');
const R2_DIR = path.join(__dirname, '.export_r2');
const SB_DIR = path.join(__dirname, '.export_supabase');

function md5Short(obj) {
  return crypto.createHash('md5').update(JSON.stringify(obj)).digest('hex').slice(0, 8);
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data), 'utf8');
}

function loadAllData() {
  global.window = { DAU_DATA: { mockTests: [], listeningExercises: [], readingExercises: [] } };
  require(path.join(TOEIC, 'data', 'data.js'));
  require(path.join(TOEIC, 'data', 'mock_tests_data.js'));

  const html = fs.readFileSync(path.join(TOEIC, 'index.html'), 'utf8');
  const scriptRe = /<script\s+src="((?:listening|reading)\/[^"]+)"/g;
  let m;
  while ((m = scriptRe.exec(html))) {
    require(path.join(TOEIC, m[1].split('?')[0]));
  }
  return global.window.DAU_DATA;
}

function main() {
  fs.rmSync(R2_DIR, { recursive: true, force: true });
  fs.rmSync(SB_DIR, { recursive: true, force: true });

  const dau = loadAllData();
  const manifest = { generatedAt: new Date().toISOString(), mock: [], listening: [], reading: [] };
  const supabaseRows = [];

  // 1. Mock Tests
  for (const mt of dau.mockTests || []) {
    const publicQuestions = [];
    const answers = {};
    for (const q of mt.questions || []) {
      const qPub = {
        id: q.id,
        type: q.type,
        part: q.part,
        partName: q.partName,
        imageType: q.imageType || undefined,
        imageCaption: q.imageCaption || undefined,
        imageUrl: q.imageUrl || undefined,
        audioUrl: q.audioUrl || undefined,
        passageTitle: q.passageTitle || undefined,
        passageHtml: q.passageHtml || undefined,
        questionText: q.questionText,
        options: q.options
      };
      publicQuestions.push(qPub);
      answers[String(q.id)] = {
        correct: q.correct,
        type: q.type,
        translation: q.translation || '',
        explanation: q.explanation || '',
        vocab: q.vocab || [],
        audioScript: q.audioScript || ''
      };
    }

    const publicDoc = {
      id: mt.id,
      title: mt.title,
      category: mt.category,
      duration: mt.duration,
      totalQuestions: mt.totalQuestions,
      AdaptiveQuestionsCount: mt.AdaptiveQuestionsCount,
      participants: mt.participants,
      difficulty: mt.difficulty,
      isFree: mt.isFree,
      description: mt.description,
      questions: publicQuestions
    };
    const version = md5Short({ publicDoc, answers });
    publicDoc.version = version;

    const relKey = `en/toeic/questions/mock/${mt.id}.json`;
    writeJson(path.join(R2_DIR, relKey), publicDoc);
    manifest.mock.push({ id: mt.id, title: mt.title, count: publicQuestions.length, version, path: relKey });
    supabaseRows.push({ test_id: mt.id, kind: 'mock', version, answers });
  }

  // 2. Listening Exercises (gom nhóm theo etsTestId)
  const listeningByTest = new Map();
  for (const ex of dau.listeningExercises || []) {
    const tid = ex.etsTestId || 'listening-misc';
    if (!listeningByTest.has(tid)) listeningByTest.set(tid, []);
    listeningByTest.get(tid).push(ex);
  }
  for (const [tid, items] of listeningByTest.entries()) {
    const publicItems = [];
    const answers = {};
    for (const ex of items) {
      const correctOpt = (ex.practiceOptions || []).find(o => o.correct);
      const cleanPracticeOptions = (ex.practiceOptions || []).map(o => ({
        key: o.key,
        text: o.text,
        audioUrl: o.audioUrl || undefined,
        keyVocab: o.keyVocab || undefined
      }));
      publicItems.push({
        id: ex.id,
        questionNumber: ex.questionNumber,
        etsYear: ex.etsYear,
        etsTestId: ex.etsTestId,
        part: ex.part,
        partNumber: ex.partNumber,
        passageTitle: ex.passageTitle || '',
        level: ex.level,
        title: ex.title,
        questionPrompt: ex.questionPrompt,
        imageType: ex.imageType || '',
        imageCaption: ex.imageCaption || '',
        imageUrl: ex.imageUrl || '',
        audioUrl: ex.audioUrl || '',
        questionAudioUrl: ex.questionAudioUrl || undefined,
        keyVocab: ex.keyVocab || [],
        practiceOptions: cleanPracticeOptions
      });
      answers[String(ex.id)] = {
        correct: correctOpt ? correctOpt.key : (ex.correct || ''),
        vietnamese: ex.vietnamese || '',
        optionTranslations: ex.optionTranslations || '',
        explanation: ex.explanation || '',
        keyVocab: ex.keyVocab || [],
        fullTranscript: ex.fullTranscript || '',
        rawAudioScript: ex.rawAudioScript || '',
        audioText: ex.audioText || '',
        questionScript: ex.questionScript || '',
        questionVi: ex.questionVi || '',
        questionOnlyAudio: ex.questionOnlyAudio || '',
        questionVocab: ex.questionVocab || [],
        hintWords: ex.hintWords || []
      };
    }

    const publicDoc = { id: tid, exercises: publicItems };
    const version = md5Short({ publicDoc, answers });
    publicDoc.version = version;

    const relKey = `en/toeic/questions/listening/${tid}.json`;
    writeJson(path.join(R2_DIR, relKey), publicDoc);
    manifest.listening.push({ id: tid, level: items[0]?.level || '', count: publicItems.length, version, path: relKey });
    supabaseRows.push({ test_id: tid, kind: 'listening', version, answers });
  }

  // 3. Reading Exercises (gom nhóm theo etsTestId)
  const readingByTest = new Map();
  for (const ex of dau.readingExercises || []) {
    const tid = ex.etsTestId || 'reading-misc';
    if (!readingByTest.has(tid)) readingByTest.set(tid, []);
    readingByTest.get(tid).push(ex);
  }
  for (const [tid, items] of readingByTest.entries()) {
    const publicItems = [];
    const answers = {};
    for (const ex of items) {
      publicItems.push({
        id: ex.id,
        questionNumber: ex.questionNumber,
        etsYear: ex.etsYear,
        etsTestId: ex.etsTestId,
        part: ex.part,
        partNumber: ex.partNumber,
        partName: ex.partName || '',
        level: ex.level || '',
        title: ex.title,
        passageTitle: ex.passageTitle || '',
        passageHtml: ex.passageHtml || '',
        questionText: ex.questionText,
        options: ex.options
      });
      answers[String(ex.id)] = {
        correct: ex.correct || '',
        translation: ex.translation || '',
        explanation: ex.explanation || '',
        vocab: ex.vocab || []
      };
    }

    const publicDoc = { id: tid, exercises: publicItems };
    const version = md5Short({ publicDoc, answers });
    publicDoc.version = version;

    const relKey = `en/toeic/questions/reading/${tid}.json`;
    writeJson(path.join(R2_DIR, relKey), publicDoc);
    manifest.reading.push({ id: tid, level: items[0]?.level || '', count: publicItems.length, version, path: relKey });
    supabaseRows.push({ test_id: tid, kind: 'reading', version, answers });
  }

  writeJson(path.join(R2_DIR, 'en/toeic/questions/manifest.json'), manifest);
  writeJson(path.join(SB_DIR, 'toeic_answers.json'), supabaseRows);

  // Kiểm tra an toàn: tuyệt đối không có key "correct" hay "explanation" trong các file R2
  const r2Files = [
    'en/toeic/questions/manifest.json',
    ...manifest.mock.map(x => x.path),
    ...manifest.listening.map(x => x.path),
    ...manifest.reading.map(x => x.path)
  ];
  for (const rel of r2Files) {
    const raw = fs.readFileSync(path.join(R2_DIR, rel), 'utf8');
    if (/"correct"\s*:/.test(raw) || /"explanation"\s*:/.test(raw)) {
      throw new Error(`Security check failed: sensitive key found in ${rel}`);
    }
  }

  console.log(
    `Exported R2 (${r2Files.length} JSON files, 0 leaks) + Supabase (${supabaseRows.length} rows):` +
    ` mock=${manifest.mock.length}, listening=${manifest.listening.length}, reading=${manifest.reading.length}`
  );
}

main();
