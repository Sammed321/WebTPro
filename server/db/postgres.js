import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const { Pool } = pg;

let pool = null;

/**
 * Translate SQLite-style '?' bound parameters outside single-quoted string literals to PostgreSQL '$1, $2, ...'.
 */
export function translatePlaceholders(sql) {
  let out = '';
  let paramIndex = 1;
  let inSingleQuote = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingleQuote && sql[i + 1] === "'") {
        out += "''";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      out += ch;
      continue;
    }
    if (ch === '?' && !inSingleQuote) {
      out += `$${paramIndex++}`;
    } else {
      out += ch;
    }
  }
  return out;
}

function normalizePgRow(row) {
  if (!row || typeof row !== 'object') return row;
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    if (v instanceof Date) {
      out[k] = k === 'activity_date' || k === 'last_active_date' ? v.toISOString().slice(0, 10) : v.toISOString();
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function getPostgresPool() {
  if (pool) return pool;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is required for PostgreSQL mode.');
  }

  const disableSsl = process.env.PGSSL === 'disable' || connectionString.includes('localhost');
  pool = new Pool({
    connectionString,
    ssl: disableSsl ? false : { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

  return pool;
}

export async function initPostgresSchema() {
  const p = getPostgresPool();
  const schemaPath = path.resolve(process.cwd(), 'database/schema.sql');
  const migrations = [
    path.resolve(process.cwd(), 'database/migrations/001_production_upgrade.sql'),
    path.resolve(process.cwd(), 'database/migrations/002_engagement_arena.sql'),
  ];

  const client = await p.connect();
  try {
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await client.query(schemaSql);
    for (const mPath of migrations) {
      if (fs.existsSync(mPath)) {
        await client.query(fs.readFileSync(mPath, 'utf8'));
      }
    }
  } finally {
    client.release();
  }
}

export function createPgClientWrapper(queryable) {
  return {
    async get(sql, ...params) {
      const res = await queryable.query(translatePlaceholders(sql), params);
      return normalizePgRow(res.rows[0]);
    },
    async all(sql, ...params) {
      const res = await queryable.query(translatePlaceholders(sql), params);
      return res.rows.map(normalizePgRow);
    },
    async run(sql, ...params) {
      const res = await queryable.query(translatePlaceholders(sql), params);
      return { changes: res.rowCount || 0 };
    },
  };
}
