/**
 * Creates the database (if absent) and applies schema.sql.
 * node src/migrate.js -> create/update tables
 * node src/migrate.js --fresh -> drop and recreate database
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { config } from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fresh = process.argv.includes('--fresh');

function connectionOptions(database = undefined) {
  return {
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    ...(database ? { database } : {}),
    ssl: process.env.DB_SSL === 'true'
      ? { minVersion: 'TLSv1.2' }
      : undefined,
    multipleStatements: true,
  };
}

async function main() {
  let admin;
  let db;

  try {
    // Connect without selecting a database.
    admin = await mysql.createConnection(connectionOptions());

    if (fresh) {
      await admin.query(`DROP DATABASE IF EXISTS \`${config.db.database}\``);
      console.log(`Dropped database ${config.db.database}`);
    }

    await admin.query(
      `CREATE DATABASE IF NOT EXISTS \`${config.db.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`
    );

    console.log(`Database "${config.db.database}" is available.`);

    // Close the initial connection and reconnect directly to the database.
    await admin.end();
    admin = null;

    db = await mysql.createConnection(connectionOptions(config.db.database));

    console.log('Connected to the Campus Connect database.');

    const sql = fs.readFileSync(
      path.join(__dirname, 'schema.sql'),
      'utf8'
    );

    await db.query(sql);

    // Safely ensure new columns on existing installations.
    try {
      const [cols] = await db.query('SHOW COLUMNS FROM applications');

      const existingNames = new Set(
        cols.map((c) => c.Field.toLowerCase())
      );

      const columnsToAdd = [
        { name: 'full_name', spec: 'VARCHAR(150) NULL AFTER applicant_id' },
        { name: 'email', spec: 'VARCHAR(191) NULL AFTER full_name' },
        { name: 'phone', spec: 'VARCHAR(50) NULL AFTER email' },
        { name: 'program', spec: 'VARCHAR(150) NULL AFTER phone' },
        { name: 'year_of_study', spec: 'VARCHAR(50) NULL AFTER program' },
        { name: 'availability', spec: 'VARCHAR(100) NULL AFTER year_of_study' },
        { name: 'skills', spec: 'TEXT NULL AFTER availability' },
        { name: 'portfolio_url', spec: 'VARCHAR(255) NULL AFTER skills' },
        { name: 'resume_url', spec: 'VARCHAR(255) NULL AFTER portfolio_url' },
      ];

      for (const col of columnsToAdd) {
        if (!existingNames.has(col.name.toLowerCase())) {
          await db.query(
            `ALTER TABLE applications ADD COLUMN ${col.name} ${col.spec}`
          );

          console.log(`Added missing column "${col.name}"`);
        }
      }
    } catch (err) {
      console.log('Additional application-column check:', err.message);
    }

    const [tables] = await db.query('SHOW TABLES');

    console.log(
      `Database "${config.db.database}" ready with ${tables.length} tables:`
    );

    console.log(
      '  ' + tables.map((t) => Object.values(t)[0]).join(', ')
    );

  } finally {
    if (db) await db.end();
    if (admin) await admin.end();
  }
}

main().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exitCode = 1;
});