import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class DatabaseManager {
  constructor() {
    if (DatabaseManager.instance) {
      return DatabaseManager.instance;
    }
    this.db = null;
    DatabaseManager.instance = this;
  }

  initialize(dbPath) {
    const databasePath = dbPath || process.env.DATABASE_PATH || join(__dirname, '../../data/logging.db');

    const dbDir = dirname(databasePath);
    if (!existsSync(dbDir)) {
      mkdirSync(dbDir, { recursive: true });
    }

    this.db = new Database(databasePath);
    this.db.pragma('foreign_keys = ON');
    this.initializeTables();

    return this.db;
  }

  initializeTables() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS sensor_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp INTEGER NOT NULL,
        humidity INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'normal',
        actuator_state TEXT NOT NULL DEFAULT 'off',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        CHECK (humidity >= 0 AND humidity <= 100),
        CHECK (status IN ('normal', 'low', 'critical')),
        CHECK (actuator_state IN ('on', 'off'))
      )
    `);

    this.db.exec('CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON sensor_logs(timestamp DESC)');
    this.db.exec('CREATE INDEX IF NOT EXISTS idx_logs_status ON sensor_logs(status)');
  }

  getDatabase() {
    if (!this.db) throw new Error('Banco nao inicializado');
    return this.db;
  }

  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}

export default new DatabaseManager();
