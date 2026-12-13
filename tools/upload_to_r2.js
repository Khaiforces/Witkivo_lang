/**
 * Upload toàn bộ 48 file JSON câu hỏi trắng từ tools/.export_r2/ lên Cloudflare R2 bucket `witkivo-data`.
 *
 * Cách 1 (nhanh, dùng API Token hoặc .env):
 *   $env:CLOUDFLARE_API_TOKEN="..."; node tools/upload_to_r2.js
 * Cách 2 (dùng phiên đăng nhập Wrangler trên máy):
 *   npx wrangler login
 *   node tools/upload_to_r2.js
 */
const fs = require('fs');
const path = require('path');
const { execFileSync, execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const R2_DIR = path.join(__dirname, '.export_r2');
const ACCOUNT_ID = 'baf56a697dfc676cd8c558accc360450';
const BUCKET = 'witkivo-data';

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

function walkFiles(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walkFiles(p, out);
    else out.push(p);
  }
  return out;
}

async function uploadViaApi(files, token) {
  for (let i = 0; i < files.length; i++) {
    const full = files[i];
    const key = path.relative(R2_DIR, full).replace(/\\/g, '/');
    const body = fs.readFileSync(full);
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/r2/buckets/${BUCKET}/objects/${key}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600'
      },
      body
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} on ${key}: ${await res.text()}`);
    }
    console.log(`✅ [${i + 1}/${files.length}] ${key} (${(body.length / 1024).toFixed(1)} KB)`);
  }
}

function quoteWinArg(s) {
  return /[\s";&|<>^()]/.test(s) ? `"${String(s).replace(/"/g, '\\"')}"` : String(s);
}

function uploadViaWrangler(files) {
  const isWin = process.platform === 'win32';
  for (let i = 0; i < files.length; i++) {
    const full = files[i];
    const key = path.relative(R2_DIR, full).replace(/\\/g, '/');
    const args = [
      '--no-install', 'wrangler', 'r2', 'object', 'put', `${BUCKET}/${key}`,
      '--file', full,
      '--remote',
      '--content-type', 'application/json; charset=utf-8',
      '--cache-control', 'public, max-age=3600'
    ];
    if (isWin) {
      execSync(['npx', ...args].map(quoteWinArg).join(' '), { cwd: ROOT, stdio: 'inherit' });
    } else {
      execFileSync('npx', args, { cwd: ROOT, stdio: 'inherit' });
    }
    console.log(`✅ [${i + 1}/${files.length}] ${key}`);
  }
}

async function main() {
  loadEnvFile();
  if (!fs.existsSync(R2_DIR)) {
    console.error('❌ Chưa có tools/.export_r2. Hãy chạy `node tools/export_r2_and_supabase.js` trước.');
    process.exit(1);
  }
  const files = walkFiles(R2_DIR).sort();
  console.log(`Chuẩn bị upload ${files.length} tệp lên R2 bucket "${BUCKET}"...`);

  const token = process.env.CLOUDFLARE_API_TOKEN || '';
  if (token) {
    await uploadViaApi(files, token);
  } else {
    uploadViaWrangler(files);
  }
  console.log('🎉 Upload hoàn tất lên R2! Kiểm tra: https://cdn.witkivo.com/en/toeic/questions/manifest.json');
}

main().catch(err => {
  console.error('❌ Lỗi upload R2:', err.message);
  process.exit(1);
});
