/**
 * Đẩy đáp án & giải thích từ tools/.export_supabase/toeic_answers.json lên bảng public.toeic_answers trên Supabase.
 * Yêu cầu biến môi trường SUPABASE_SERVICE_ROLE_KEY (hoặc khai báo trong .env ở thư mục gốc).
 *
 * Chạy (PowerShell):
 *   $env:SUPABASE_SERVICE_ROLE_KEY="eyJ..."; node tools/sync_answers_to_supabase.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DEFAULT_SUPABASE_URL = 'https://hblaqxeltpulixmyakic.supabase.co';

function loadEnvFile() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}

async function main() {
  loadEnvFile();
  const supabaseUrl = (process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!serviceKey) {
    console.error('❌ Thiếu SUPABASE_SERVICE_ROLE_KEY. Hãy chạy: $env:SUPABASE_SERVICE_ROLE_KEY="<service_role_key>"; node tools/sync_answers_to_supabase.js');
    process.exit(1);
  }

  const srcPath = path.join(__dirname, '.export_supabase', 'toeic_answers.json');
  if (!fs.existsSync(srcPath)) {
    console.error('❌ Chưa có tools/.export_supabase/toeic_answers.json. Hãy chạy `node tools/export_r2_and_supabase.js` trước.');
    process.exit(1);
  }

  const rows = JSON.parse(fs.readFileSync(srcPath, 'utf8'));
  console.log(`Đang đồng bộ ${rows.length} đề lên ${supabaseUrl}/rest/v1/toeic_answers ...`);

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const res = await fetch(`${supabaseUrl}/rest/v1/toeic_answers?on_conflict=test_id`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Prefer: 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify({
        test_id: row.test_id,
        kind: row.kind,
        version: row.version,
        answers: row.answers,
        updated_at: new Date().toISOString()
      })
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`❌ Lỗi ở đề ${row.test_id} (HTTP ${res.status}): ${errText}`);
      process.exit(1);
    }
    console.log(`✅ [${i + 1}/${rows.length}] ${row.test_id} (${row.kind}, v=${row.version}, keys=${Object.keys(row.answers).length})`);
  }

  console.log('🎉 Hoàn tất đồng bộ toàn bộ đáp án lên Supabase!');
}

main().catch(err => {
  console.error('❌ Lỗi:', err.message);
  process.exit(1);
});
