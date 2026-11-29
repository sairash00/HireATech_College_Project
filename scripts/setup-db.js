'use strict';

/**
 * One-command database setup:
 *   npm run db:setup
 *
 * Uses the credentials in .env to:
 *   1. connect to the maintenance database ("postgres")
 *   2. create DB_NAME if it does not exist
 *   3. run database/schema.sql
 *   4. run database/seed.sql
 */

const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');
const env = require('../src/config/env');

const ROOT = path.resolve(__dirname, '..');
const DB_NAME = env.db.database;

function baseConfig(database) {
  return {
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database,
    ssl: env.db.ssl,
  };
}

async function ensureDatabase() {
  const client = new Client(baseConfig('postgres'));
  await client.connect();
  try {
    const { rowCount } = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [DB_NAME],
    );
    if (rowCount === 0) {
      // Identifiers cannot be parameterized; validate the name first.
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(DB_NAME)) {
        throw new Error(`Unsafe database name: ${DB_NAME}`);
      }
      await client.query(`CREATE DATABASE ${DB_NAME}`);
      console.log(`[setup] Created database "${DB_NAME}"`);
    } else {
      console.log(`[setup] Database "${DB_NAME}" already exists`);
    }
  } finally {
    await client.end();
  }
}

async function runSqlFile(filename) {
  const filePath = path.join(ROOT, 'database', filename);
  const sql = fs.readFileSync(filePath, 'utf8');
  const client = new Client(baseConfig(DB_NAME));
  await client.connect();
  try {
    await client.query(sql);
    console.log(`[setup] Ran database/${filename}`);
  } finally {
    await client.end();
  }
}

async function main() {
  console.log(`[setup] Target ${env.db.host}:${env.db.port}/${DB_NAME} as ${env.db.user}`);
  await ensureDatabase();
  await runSqlFile('schema.sql');
  await runSqlFile('seed.sql');
  console.log('[setup] Done. Start the API with: npm run dev');
}

main().catch((error) => {
  console.error('[setup] Failed:', error.message);
  if (error.code === 'ECONNREFUSED') {
    console.error('[setup] PostgreSQL is not running. Start it first (sudo service postgresql start).');
  }
  if (error.code === '28P01') {
    console.error('[setup] Wrong password for the DB user. Update DB_PASSWORD in .env.');
  }
  process.exit(1);
});
