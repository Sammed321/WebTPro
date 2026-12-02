import { getSqliteDb, initSqliteSchema, hashPassword, verifyPassword, safeJsonParse } from './sqlite.js';
import { getPostgresPool, initPostgresSchema, createPgClientWrapper } from './postgres.js';

const hasPostgresUrl = Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());

export const dialect = hasPostgresUrl ? 'postgres' : 'sqlite';

export function getPersistenceInfo() {
  const isVercel = Boolean(process.env.VERCEL);
  if (dialect === 'postgres') {
    return {
      engine: 'postgres',
      persistent: true,
      serverlessWarning: null,
    };
  }
  return {
    engine: 'sqlite',
    persistent: !isVercel,
    serverlessWarning: isVercel
      ? 'Running SQLite on ephemeral /tmp storage because DATABASE_URL is not configured. Configure PostgreSQL/Supabase for persistent production storage.'
      : null,
  };
}

export function boolParam(value) {
  if (dialect === 'postgres') return Boolean(value);
  return value ? 1 : 0;
}

export async function initDatabaseSchema() {
  if (dialect === 'postgres') {
    await initPostgresSchema();
  } else {
    initSqliteSchema();
  }
}

function sqliteRunner(sqlite) {
  return {
    async get(sql, ...params) {
      return sqlite.prepare(sql).get(...params);
    },
    async all(sql, ...params) {
      return sqlite.prepare(sql).all(...params);
    },
    async run(sql, ...params) {
      const info = sqlite.prepare(sql).run(...params);
      return { changes: Number(info?.changes || 0) };
    },
  };
}

export const db = {
  dialect,
  bool: boolParam,
  async get(sql, ...params) {
    if (dialect === 'postgres') {
      return createPgClientWrapper(getPostgresPool()).get(sql, ...params);
    }
    return sqliteRunner(getSqliteDb()).get(sql, ...params);
  },
  async all(sql, ...params) {
    if (dialect === 'postgres') {
      return createPgClientWrapper(getPostgresPool()).all(sql, ...params);
    }
    return sqliteRunner(getSqliteDb()).all(sql, ...params);
  },
  async run(sql, ...params) {
    if (dialect === 'postgres') {
      return createPgClientWrapper(getPostgresPool()).run(sql, ...params);
    }
    return sqliteRunner(getSqliteDb()).run(sql, ...params);
  },
  async transaction(fn) {
    if (dialect === 'postgres') {
      const client = await getPostgresPool().connect();
      const tx = { ...createPgClientWrapper(client), bool: boolParam };
      try {
        await client.query('BEGIN');
        const result = await fn(tx);
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    }

    const sqlite = getSqliteDb();
    const tx = { ...sqliteRunner(sqlite), bool: boolParam };
    sqlite.exec('BEGIN');
    try {
      const result = await fn(tx);
      sqlite.exec('COMMIT');
      return result;
    } catch (err) {
      sqlite.exec('ROLLBACK');
      throw err;
    }
  },
};

export { hashPassword, verifyPassword, safeJsonParse };
