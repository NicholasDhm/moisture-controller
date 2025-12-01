/**
 * ================================================================================
 * LOG SERVICE - Logging Service
 * ================================================================================
 * 
 * Camada de serviço para lógica de negócio relacionada a logs.
 * 
 * AUTOR: Sistema Backend UFSC
 * ================================================================================
 */

import LogModel from '../models/LogModel.js';

/**
 * Classe LogService
 */
class LogService {
  /**
   * Cria um novo log
   * 
   * @param {Object} logData - Dados do log
   * @returns {Promise<Object>} Log criado
   */
  static async createLog(logData) {
    try {
      // Normaliza dados
      const normalizedData = {
        timestamp: logData.timestamp || Math.floor(Date.now() / 1000),
        humidity: logData.humidity,
        status: logData.status || 'normal',
        actuator: logData.actuator || logData.actuator_state || 'off'
      };
      
      return LogModel.create(normalizedData);
    } catch (error) {
      console.error('Erro no serviço ao criar log:', error);
      throw error;
    }
  }
  
  /**
   * Busca logs com filtros
   * 
   * @param {Object} filters - Filtros de busca
   * @returns {Promise<Object>} Logs e metadados
   */
  static async getLogs(filters = {}) {
    try {
      const {
        limit = 100,
        offset = 0,
        status,
        startDate,
        endDate
      } = filters;
      
      // Limita quantidade máxima para evitar sobrecarga
      const effectiveLimit = Math.min(parseInt(limit, 10) || 100, 1000);
      const effectiveOffset = parseInt(offset, 10) || 0;
      
      const logs = LogModel.getAll({
        limit: effectiveLimit,
        offset: effectiveOffset,
        status,
        startDate: startDate ? parseInt(startDate, 10) : null,
        endDate: endDate ? parseInt(endDate, 10) : null
      });
      
      const total = LogModel.count({
        status,
        startDate: startDate ? parseInt(startDate, 10) : null,
        endDate: endDate ? parseInt(endDate, 10) : null
      });
      
      return {
        logs,
        pagination: {
          total,
          limit: effectiveLimit,
          offset: effectiveOffset,
          hasMore: total > (effectiveOffset + effectiveLimit)
        }
      };
    } catch (error) {
      console.error('Erro no serviço ao buscar logs:', error);
      throw new Error('Não foi possível buscar os logs');
    }
  }
  
  /**
   * Busca o último log
   * 
   * @returns {Promise<Object|null>} Último log
   */
  static async getLatestLog() {
    try {
      return LogModel.getLatest();
    } catch (error) {
      console.error('Erro no serviço ao buscar último log:', error);
      throw new Error('Não foi possível buscar último log');
    }
  }
  
  /**
   * Busca estatísticas
   * 
   * @param {Object} options - Opções de período
   * @returns {Promise<Object>} Estatísticas
   */
  static async getStatistics(options = {}) {
    try {
      return LogModel.getStatistics({
        startDate: options.startDate ? parseInt(options.startDate, 10) : null,
        endDate: options.endDate ? parseInt(options.endDate, 10) : null
      });
    } catch (error) {
      console.error('Erro no serviço ao buscar estatísticas:', error);
      throw new Error('Não foi possível buscar estatísticas');
    }
  }
  
  /**
   * Limpa logs antigos
   * 
   * @param {number} days - Dias de retenção
   * @returns {Promise<number>} Número de logs deletados
   */
  static async cleanOldLogs(days) {
    try {
      const numDays = parseInt(days, 10);
      
      if (isNaN(numDays) || numDays < 1) {
        throw new Error('Dias deve ser um número maior que 0');
      }
      
      return LogModel.deleteOlderThan(numDays);
    } catch (error) {
      console.error('Erro no serviço ao limpar logs:', error);
      throw error;
    }
  }
}

export default LogService;
