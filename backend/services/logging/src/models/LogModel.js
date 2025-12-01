/**
 * ================================================================================
 * LOG MODEL - Logging Service
 * ================================================================================
 * 
 * Camada de modelo para operações de logs de sensores.
 * 
 * RESPONSABILIDADES:
 * - Persistir logs do ESP8266/ESP32
 * - Buscar histórico de logs com filtros
 * - Estatísticas e agregações
 * - Limpeza de logs antigos
 * 
 * AUTOR: Sistema Backend UFSC
 * ================================================================================
 */

import dbManager from '../config/database.js';

/**
 * Classe LogModel
 */
class LogModel {
  /**
   * Cria um novo registro de log
   * 
   * @param {Object} logData - Dados do log
   * @param {number} logData.timestamp - Timestamp Unix
   * @param {number} logData.humidity - Umidade em %
   * @param {string} logData.status - Status (normal, low, critical)
   * @param {string} logData.actuator - Estado do atuador (on, off)
   * @returns {Object} Log criado
   */
  static create({ timestamp, humidity, status = 'normal', actuator = 'off' }) {
    try {
      const db = dbManager.getDatabase();
      
      // Validações
      if (!timestamp || !humidity) {
        throw new Error('timestamp e humidity são obrigatórios');
      }
      
      const numHumidity = parseInt(humidity, 10);
      if (isNaN(numHumidity) || numHumidity < 0 || numHumidity > 100) {
        throw new Error('humidity deve ser um número entre 0 e 100');
      }
      
      const validStatuses = ['normal', 'low', 'critical'];
      if (!validStatuses.includes(status)) {
        throw new Error(`status deve ser um de: ${validStatuses.join(', ')}`);
      }
      
      const validActuatorStates = ['on', 'off'];
      const actuatorState = actuator === 'on' || actuator === true || actuator === 1 ? 'on' : 'off';
      
      // Insere log
      const stmt = db.prepare(`
        INSERT INTO sensor_logs (timestamp, humidity, status, actuator_state)
        VALUES (?, ?, ?, ?)
      `);
      
      const result = stmt.run(timestamp, numHumidity, status, actuatorState);
      
      // Retorna o log criado
      return this.getById(result.lastInsertRowid);
    } catch (error) {
      console.error('Erro ao criar log:', error);
      throw error;
    }
  }
  
  /**
   * Busca um log por ID
   * 
   * @param {number} id - ID do log
   * @returns {Object|null} Log encontrado ou null
   */
  static getById(id) {
    try {
      const db = dbManager.getDatabase();
      const stmt = db.prepare(`
        SELECT id, timestamp, humidity, status, actuator_state, created_at
        FROM sensor_logs
        WHERE id = ?
      `);
      
      return stmt.get(id);
    } catch (error) {
      console.error(`Erro ao buscar log ${id}:`, error);
      throw new Error('Falha ao buscar log');
    }
  }
  
  /**
   * Busca logs com filtros e paginação
   * 
   * @param {Object} options - Opções de busca
   * @param {number} [options.limit=100] - Limite de registros
   * @param {number} [options.offset=0] - Offset para paginação
   * @param {string} [options.status] - Filtrar por status
   * @param {number} [options.startDate] - Timestamp inicial (Unix)
   * @param {number} [options.endDate] - Timestamp final (Unix)
   * @returns {Array} Array de logs
   */
  static getAll({
    limit = 100,
    offset = 0,
    status = null,
    startDate = null,
    endDate = null
  } = {}) {
    try {
      const db = dbManager.getDatabase();
      
      // Constrói query dinâmica baseada nos filtros
      let query = 'SELECT id, timestamp, humidity, status, actuator_state, created_at FROM sensor_logs WHERE 1=1';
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
      
      const stmt = db.prepare(query);
      return stmt.all(...params);
    } catch (error) {
      console.error('Erro ao buscar logs:', error);
      throw new Error('Falha ao buscar logs');
    }
  }
  
  /**
   * Conta total de logs com filtros
   * 
   * @param {Object} options - Mesmas opções do getAll
   * @returns {number} Total de logs
   */
  static count({ status = null, startDate = null, endDate = null } = {}) {
    try {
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
      
      const stmt = db.prepare(query);
      const result = stmt.get(...params);
      
      return result.total;
    } catch (error) {
      console.error('Erro ao contar logs:', error);
      throw new Error('Falha ao contar logs');
    }
  }
  
  /**
   * Busca o último log registrado
   * 
   * @returns {Object|null} Último log ou null
   */
  static getLatest() {
    try {
      const db = dbManager.getDatabase();
      const stmt = db.prepare(`
        SELECT id, timestamp, humidity, status, actuator_state, created_at
        FROM sensor_logs
        ORDER BY timestamp DESC
        LIMIT 1
      `);
      
      return stmt.get();
    } catch (error) {
      console.error('Erro ao buscar último log:', error);
      throw new Error('Falha ao buscar último log');
    }
  }
  
  /**
   * Busca estatísticas dos logs
   * 
   * @param {Object} options - Opções de período
   * @param {number} [options.startDate] - Timestamp inicial
   * @param {number} [options.endDate] - Timestamp final
   * @returns {Object} Estatísticas
   */
  static getStatistics({ startDate = null, endDate = null } = {}) {
    try {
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
        FROM sensor_logs
        WHERE 1=1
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
      
      const stmt = db.prepare(query);
      const stats = stmt.get(...params);
      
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
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error);
      throw new Error('Falha ao buscar estatísticas');
    }
  }
  
  /**
   * Deleta logs mais antigos que determinado período
   * 
   * @param {number} days - Dias de retenção
   * @returns {number} Número de logs deletados
   */
  static deleteOlderThan(days) {
    try {
      const db = dbManager.getDatabase();
      const cutoffTimestamp = Math.floor(Date.now() / 1000) - (days * 24 * 60 * 60);
      
      const stmt = db.prepare('DELETE FROM sensor_logs WHERE timestamp < ?');
      const result = stmt.run(cutoffTimestamp);
      
      return result.changes;
    } catch (error) {
      console.error('Erro ao deletar logs antigos:', error);
      throw new Error('Falha ao deletar logs antigos');
    }
  }
  
  /**
   * Deleta todos os logs (use com cuidado!)
   * 
   * @returns {number} Número de logs deletados
   */
  static deleteAll() {
    try {
      const db = dbManager.getDatabase();
      const stmt = db.prepare('DELETE FROM sensor_logs');
      const result = stmt.run();
      
      return result.changes;
    } catch (error) {
      console.error('Erro ao deletar todos logs:', error);
      throw new Error('Falha ao deletar logs');
    }
  }
}

export default LogModel;
