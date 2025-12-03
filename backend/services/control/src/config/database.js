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
    const databasePath = dbPath || process.env.DATABASE_PATH || join(__dirname, '../../data/control.db');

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
      CREATE TABLE IF NOT EXISTS configurations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        key TEXT NOT NULL UNIQUE,
        value TEXT NOT NULL,
        description TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const check = this.db.prepare('SELECT COUNT(*) as count FROM configurations WHERE key = ?').get('threshold');

    if (check.count === 0) {
      this.db.prepare('INSERT INTO configurations (key, value, description) VALUES (?, ?, ?)').run(
        'threshold',
        '30',
        'Threshold de umidade. Abaixo deste valor, o atuador e acionado.'
      );
    }

    this.db.exec('CREATE INDEX IF NOT EXISTS idx_config_key ON configurations(key)');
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
