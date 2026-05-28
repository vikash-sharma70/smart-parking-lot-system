import { pool } from './pool.js';
import { logger } from '../config/logger.js';

async function seed() {
  await pool.query('BEGIN');
  try {
    await pool.query("INSERT INTO parking_floor (floor_number, name) VALUES (1, 'Floor-1'), (2, 'Floor-2') ON CONFLICT (floor_number) DO NOTHING;");

    const floorRows = await pool.query('SELECT id, floor_number FROM parking_floor');
    for (const floor of floorRows.rows) {
      for (let i = 1; i <= 20; i++) {
        await pool.query(
          `INSERT INTO parking_spot (floor_id, spot_code, size)
           VALUES ($1, $2, 'SMALL') ON CONFLICT (spot_code) DO NOTHING`,
          [floor.id, `F${floor.floor_number}-S-${i.toString().padStart(3, '0')}`],
        );
      }
      for (let i = 1; i <= 30; i++) {
        await pool.query(
          `INSERT INTO parking_spot (floor_id, spot_code, size)
           VALUES ($1, $2, 'MEDIUM') ON CONFLICT (spot_code) DO NOTHING`,
          [floor.id, `F${floor.floor_number}-M-${i.toString().padStart(3, '0')}`],
        );
      }
      for (let i = 1; i <= 10; i++) {
        await pool.query(
          `INSERT INTO parking_spot (floor_id, spot_code, size)
           VALUES ($1, $2, 'LARGE') ON CONFLICT (spot_code) DO NOTHING`,
          [floor.id, `F${floor.floor_number}-L-${i.toString().padStart(3, '0')}`],
        );
      }
    }

    await pool.query('COMMIT');
    logger.info('Seeding completed');
  } catch (error) {
    await pool.query('ROLLBACK');
    throw error;
  } finally {
    await pool.end();
  }
}

seed().catch((error) => {
  logger.error(error, 'Seed failed');
  process.exit(1);
});
