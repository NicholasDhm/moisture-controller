/**
 * ================================================================================
 * LOG CONTROLLER - Logging Service
 * ================================================================================
 * 
 * Camada de controle para requisições HTTP relacionadas a logs.
 * 
 * ENDPOINTS:
 * - POST /log - Cria novo log (usado pelo ESP)
 * - GET /log - Busca logs com filtros (usado pelo App)
 * - GET /log/latest - Busca último log
 * - GET /log/statistics - Busca estatísticas
 * - DELETE /log/cleanup - Limpa logs antigos
 * 
 * AUTOR: Sistema Backend UFSC
 * ================================================================================
 */

import LogService from '../services/LogService.js';

/**
 * Classe LogController
 */
class LogController {
  /**
   * POST /log
   * Cria um novo log - usado pelo ESP8266/ESP32
   * 
   * Espera body:
   * {
   *   "timestamp": 1234567,
   *   "humidity": 45,
   *   "status": "normal",
   *   "actuator": "off"
   * }
   * 
   * @param {FastifyRequest} request - Requisição
   * @param {FastifyReply} reply - Resposta
   */
  static async createLog(request, reply) {
    try {
      const logData = request.body;
      
      // Validação básica
      if (logData.humidity === undefined) {
        return reply.code(400).send({
          error: 'Bad Request',
          message: 'Campo "humidity" é obrigatório'
        });
      }
      
      const created = await LogService.createLog(logData);
      
      request.log.info({ 
        humidity: created.humidity,
        status: created.status 
      }, 'Log criado');
      
      return reply.code(201).send({
        message: 'Log criado com sucesso',
        data: created
      });
    } catch (error) {
      request.log.error(error, 'Erro ao criar log');
      
      if (error.message.includes('obrigatório') || error.message.includes('deve ser')) {
        return reply.code(400).send({
          error: 'Bad Request',
          message: error.message
        });
      }
      
      return reply.code(500).send({
        error: 'Internal Server Error',
        message: 'Erro ao criar log'
      });
    }
  }
  
  /**
   * GET /log
   * Busca logs com filtros - usado pelo App Mobile
   * 
   * Query params:
   * - limit: número de registros (padrão: 100, máx: 1000)
   * - offset: offset para paginação (padrão: 0)
   * - status: filtrar por status (normal, low, critical)
   * - startDate: timestamp Unix inicial
   * - endDate: timestamp Unix final
   * 
   * @param {FastifyRequest} request - Requisição
   * @param {FastifyReply} reply - Resposta
   */
  static async getLogs(request, reply) {
    try {
      const filters = request.query;
      
      const result = await LogService.getLogs(filters);
      
      return reply.code(200).send(result);
    } catch (error) {
      request.log.error(error, 'Erro ao buscar logs');
      return reply.code(500).send({
        error: 'Internal Server Error',
        message: 'Erro ao buscar logs'
      });
    }
  }
  
  /**
   * GET /log/latest
   * Busca o último log registrado
   * 
   * @param {FastifyRequest} request - Requisição
   * @param {FastifyReply} reply - Resposta
   */
  static async getLatestLog(request, reply) {
    try {
      const latest = await LogService.getLatestLog();
      
      if (!latest) {
        return reply.code(404).send({
          error: 'Not Found',
          message: 'Nenhum log encontrado'
        });
      }
      
      return reply.code(200).send(latest);
    } catch (error) {
      request.log.error(error, 'Erro ao buscar último log');
      return reply.code(500).send({
        error: 'Internal Server Error',
        message: 'Erro ao buscar último log'
      });
    }
  }
  
  /**
   * GET /log/statistics
   * Busca estatísticas dos logs
   * 
   * Query params:
   * - startDate: timestamp Unix inicial
   * - endDate: timestamp Unix final
   * 
   * @param {FastifyRequest} request - Requisição
   * @param {FastifyReply} reply - Resposta
   */
  static async getStatistics(request, reply) {
    try {
      const options = request.query;
      
      const stats = await LogService.getStatistics(options);
      
      return reply.code(200).send(stats);
    } catch (error) {
      request.log.error(error, 'Erro ao buscar estatísticas');
      return reply.code(500).send({
        error: 'Internal Server Error',
        message: 'Erro ao buscar estatísticas'
      });
    }
  }
  
  /**
   * DELETE /log/cleanup
   * Remove logs mais antigos que X dias
   * 
   * Query params:
   * - days: número de dias de retenção
   * 
   * @param {FastifyRequest} request - Requisição
   * @param {FastifyReply} reply - Resposta
   */
  static async cleanupLogs(request, reply) {
    try {
      const { days } = request.query;
      
      if (!days) {
        return reply.code(400).send({
          error: 'Bad Request',
          message: 'Parâmetro "days" é obrigatório'
        });
      }
      
      const deletedCount = await LogService.cleanOldLogs(days);
      
      request.log.info({ days, deletedCount }, 'Logs limpos');
      
      return reply.code(200).send({
        message: `${deletedCount} logs deletados com sucesso`,
        deleted_count: deletedCount
      });
    } catch (error) {
      request.log.error(error, 'Erro ao limpar logs');
      
      if (error.message.includes('deve ser')) {
        return reply.code(400).send({
          error: 'Bad Request',
          message: error.message
        });
      }
      
      return reply.code(500).send({
        error: 'Internal Server Error',
        message: 'Erro ao limpar logs'
      });
    }
  }
  
  /**
   * GET /health
   * Health check
   * 
   * @param {FastifyRequest} request - Requisição
   * @param {FastifyReply} reply - Resposta
   */
  static async healthCheck(request, reply) {
    return reply.code(200).send({
      status: 'ok',
      service: 'logging-service',
      timestamp: new Date().toISOString()
    });
  }
}

export default LogController;
