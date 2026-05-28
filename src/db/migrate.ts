import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pool } from './pool.js';
import { logger } from '../config/logger.js';

async function migrate() {
  const dir = join(process.cwd(), 'sql');
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();

  for (const file of files) {
    const sql = await readFile(join(dir, file), 'utf8');
    logger.info(`Applying migration ${file}`);
    await pool.query(sql);
  }

  logger.info('Migrations completed');
  await pool.end();
}

migrate().catch(async (error) => {
  logger.error(error, 'Migration failed');
  await pool.end();
  process.exit(1);
});
