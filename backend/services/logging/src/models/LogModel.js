import dbManager from '../config/database.js';

class LogModel {
  static create({ timestamp, humidity, status = 'normal', actuator = 'off' }) {
    const db = dbManager.getDatabase();

    if (timestamp === undefined || humidity === undefined) {
      throw new Error('timestamp e humidity sao obrigatorios');
    }

    const numHumidity = parseInt(humidity, 10);
    if (isNaN(numHumidity) || numHumidity < 0 || numHumidity > 100) {
      throw new Error('humidity deve ser entre 0 e 100');
    }

    const validStatuses = ['normal', 'low', 'critical'];
    if (!validStatuses.includes(status)) {
      throw new Error(`status deve ser: ${validStatuses.join(', ')}`);
    }

    const actuatorState = actuator === 'on' || actuator === true || actuator === 1 ? 'on' : 'off';

    const stmt = db.prepare('INSERT INTO sensor_logs (timestamp, humidity, status, actuator_state) VALUES (?, ?, ?, ?)');
    const result = stmt.run(timestamp, numHumidity, status, actuatorState);

    return this.getById(result.lastInsertRowid);
  }

  static getById(id) {
    const db = dbManager.getDatabase();
    return db.prepare('SELECT * FROM sensor_logs WHERE id = ?').get(id);
  }

  static getAll({ limit = 100, offset = 0, status = null, startDate = null, endDate = null } = {}) {
    const db = dbManager.getDatabase();

    let query = 'SELECT * FROM sensor_logs WHERE 1=1';
    const params = [];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    if (startDate) {
      query += ' AND timestamp >= ?';
      params.push(startDate);
    }

    if (endDate) {
      query += ' AND timestamp <= ?';
      params.push(endDate);
    }

    query += ' ORDER BY timestamp DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    return db.prepare(query).all(...params);
  }

  static count({ status = null, startDate = null, endDate = null } = {}) {
    const db = dbManager.getDatabase();

    let query = 'SELECT COUNT(*) as total FROM sensor_logs WHERE 1=1';
    const params = [];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    if (startDate) {
      query += ' AND timestamp >= ?';
      params.push(startDate);
    }

    if (endDate) {
      query += ' AND timestamp <= ?';
      params.push(endDate);
    }

    return db.prepare(query).get(...params).total;
  }

  static getLatest() {
    const db = dbManager.getDatabase();
    return db.prepare('SELECT * FROM sensor_logs ORDER BY timestamp DESC LIMIT 1').get();
  }

  static getStatistics({ startDate = null, endDate = null } = {}) {
    const db = dbManager.getDatabase();

    let query = `
      SELECT
        COUNT(*) as total_logs,
        AVG(humidity) as avg_humidity,
        MIN(humidity) as min_humidity,
        MAX(humidity) as max_humidity,
        SUM(CASE WHEN status = 'critical' THEN 1 ELSE 0 END) as critical_count,
        SUM(CASE WHEN status = 'low' THEN 1 ELSE 0 END) as low_count,
        SUM(CASE WHEN status = 'normal' THEN 1 ELSE 0 END) as normal_count,
        SUM(CASE WHEN actuator_state = 'on' THEN 1 ELSE 0 END) as actuator_on_count
      FROM sensor_logs WHERE 1=1
    `;
    const params = [];

    if (startDate) {
      query += ' AND timestamp >= ?';
      params.push(startDate);
    }

    if (endDate) {
      query += ' AND timestamp <= ?';
      params.push(endDate);
    }

    const stats = db.prepare(query).get(...params);

    return {
      total_logs: stats.total_logs,
      avg_humidity: Math.round(stats.avg_humidity * 100) / 100,
      min_humidity: stats.min_humidity,
      max_humidity: stats.max_humidity,
      status_distribution: {
        critical: stats.critical_count,
        low: stats.low_count,
        normal: stats.normal_count
      },
      actuator_on_count: stats.actuator_on_count
    };
  }

  static deleteOlderThan(days) {
    const db = dbManager.getDatabase();
    const cutoffTimestamp = Math.floor(Date.now() / 1000) - (days * 24 * 60 * 60);
    return db.prepare('DELETE FROM sensor_logs WHERE timestamp < ?').run(cutoffTimestamp).changes;
  }

  static deleteAll() {
    const db = dbManager.getDatabase();
    return db.prepare('DELETE FROM sensor_logs').run().changes;
  }
}

export default LogModel;
