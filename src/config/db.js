'use strict';

const { Pool } = require('pg');
const env = require('./env');

const pool = new Pool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  ssl: env.db.ssl,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on('error', (err) => {
  console.error('[db] Unexpected idle client error', err);
});

/**
 * Run a parameterized query. ALWAYS pass user input through `params`.
 * Never build SQL by concatenating values.
 */
function query(text, params = []) {
  return pool.query(text, params);
}

/**
 * Run a set of statements inside a single transaction.
 * The callback receives a dedicated client; throw to roll back.
 *
 * @template T
 * @param {(client: import('pg').PoolClient) => Promise<T>} fn
 * @returns {Promise<T>}
 */
async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      console.error('[db] Rollback failed', rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
}

async function healthCheck() {
  const { rows } = await query('SELECT 1 AS ok');
  return rows[0].ok === 1;
}

async function close() {
  await pool.end();
}

module.exports = { pool, query, withTransaction, healthCheck, close };
