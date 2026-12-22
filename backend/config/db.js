const fs = require('fs');
const path = require('path');
const { DATA_DIR } = require('./paths');

// Table name -> JSON filename. Add new tables here as the app grows.
const TABLES = {
  users: 'users.json',
  menu: 'menu.json',
  orders: 'orders.json',
  premiumPayments: 'premiumPayments.json',
  refundRequests: 'refundRequests.json',
};

// With DATABASE_URL set, data is kept in PostgreSQL. Without it, in local files.
let pool = null;
const cache = {};
let queue = Promise.resolve();
const copy = (rows) => JSON.parse(JSON.stringify(rows));

function filePathFor(table) {
  const filename = TABLES[table];
  if (!filename) throw new Error(`Unknown table: ${table}`);
  return path.join(DATA_DIR, filename);
}

function readFile(table) {
  const filePath = filePathFor(table);
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  return raw ? JSON.parse(raw) : [];
}

async function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  for (const table of Object.keys(TABLES)) {
    const filePath = filePathFor(table);
    if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, '[]', 'utf8');
  }
  if (!process.env.DATABASE_URL) return;

  const { Pool } = require('pg');
  pool = new Pool({ connectionString: process.env.DATABASE_URL });
  pool.on('error', (err) => console.error('Database error:', err.message));
  await pool.query('CREATE TABLE IF NOT EXISTS app_data (name text PRIMARY KEY, rows jsonb NOT NULL)');
  await pool.query('CREATE TABLE IF NOT EXISTS menu_images (id text PRIMARY KEY, mime text NOT NULL, data bytea NOT NULL)');
  for (const table of Object.keys(TABLES)) {
    await pool.query(
      'INSERT INTO app_data (name, rows) VALUES ($1, $2::jsonb) ON CONFLICT (name) DO NOTHING',
      [table, JSON.stringify(readFile(table))]
    );
    const result = await pool.query('SELECT rows FROM app_data WHERE name = $1', [table]);
    cache[table] = result.rows[0].rows;
  }
  console.log('Connected to PostgreSQL');
}

function readTable(table) {
  filePathFor(table);
  return pool ? copy(cache[table]) : readFile(table);
}

function writeTable(table, rows) {
  const filePath = filePathFor(table);
  if (!pool) return fs.writeFileSync(filePath, JSON.stringify(rows, null, 2), 'utf8');
  cache[table] = copy(rows);
  const json = JSON.stringify(rows);
  queue = queue
    .then(() => pool.query('UPDATE app_data SET rows = $2::jsonb WHERE name = $1', [table, json]))
    .catch((err) => console.error(`Failed to save ${table}:`, err.message));
}

const getPool = () => pool;

module.exports = { getPool, ensureStore, readTable, writeTable };
