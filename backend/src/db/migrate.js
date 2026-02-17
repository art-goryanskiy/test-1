import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { query } from './client.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.join(__dirname, '../../migrations');

async function ensureMigrationsTable() {
  await query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      name VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
}

async function run() {
  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
  await ensureMigrationsTable();

  for (const file of files) {
    const name = path.basename(file, '.sql');
    const { rows } = await query('SELECT 1 FROM _migrations WHERE name = $1', [name]);
    if (rows.length) continue;

    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    await query(sql);
    await query('INSERT INTO _migrations (name) VALUES ($1)', [name]);
    console.log('Applied:', file);
  }
}

run().catch((e) => { console.error(e); process.exit(1); });
