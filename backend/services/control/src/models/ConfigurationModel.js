import dbManager from '../config/database.js';

class ConfigurationModel {
  static getAll() {
    const db = dbManager.getDatabase();
    return db.prepare('SELECT * FROM configurations ORDER BY key ASC').all();
  }

  static getByKey(key) {
    const db = dbManager.getDatabase();
    return db.prepare('SELECT * FROM configurations WHERE key = ?').get(key);
  }

  static getById(id) {
    const db = dbManager.getDatabase();
    return db.prepare('SELECT * FROM configurations WHERE id = ?').get(id);
  }

  static getThreshold() {
    const config = this.getByKey('threshold');
    return config ? { threshold: parseInt(config.value, 10) } : { threshold: 30 };
  }

  static create({ key, value, description = null }) {
    if (!key || !value) throw new Error('Key e value sao obrigatorios');

    const db = dbManager.getDatabase();
    const existing = this.getByKey(key);
    if (existing) throw new Error(`Key "${key}" ja existe`);

    const stmt = db.prepare('INSERT INTO configurations (key, value, description) VALUES (?, ?, ?)');
    const result = stmt.run(key, String(value), description);

    return this.getById(result.lastInsertRowid);
  }

  static update(key, { value, description }) {
    const db = dbManager.getDatabase();
    const existing = this.getByKey(key);
    if (!existing) throw new Error(`Key "${key}" nao encontrada`);

    const updates = [];
    const values = [];

    if (value !== undefined) {
      updates.push('value = ?');
      values.push(String(value));
    }

    if (description !== undefined) {
      updates.push('description = ?');
      values.push(description);
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');

    if (updates.length === 1) throw new Error('Nenhum campo para atualizar');

    values.push(key);
    db.prepare(`UPDATE configurations SET ${updates.join(', ')} WHERE key = ?`).run(...values);

    return this.getByKey(key);
  }

  static updateThreshold(newValue) {
    const numValue = parseInt(newValue, 10);
    if (isNaN(numValue) || numValue < 0 || numValue > 100) {
      throw new Error('Threshold deve ser entre 0 e 100');
    }

    return this.update('threshold', { value: String(numValue) });
  }

  static delete(key) {
    const db = dbManager.getDatabase();
    const result = db.prepare('DELETE FROM configurations WHERE key = ?').run(key);
    return result.changes > 0;
  }
}

export default ConfigurationModel;
