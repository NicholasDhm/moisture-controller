import LogService from '../services/LogService.js';

class LogController {
  // POST /log - Cria log (ESP)
  static async createLog(request, reply) {
    try {
      const logData = request.body;

      if (logData.humidity === undefined) {
        return reply.code(400).send({ error: 'Bad Request', message: 'Campo "humidity" obrigatorio' });
      }

      const created = await LogService.createLog(logData);
      return reply.code(201).send({ message: 'Log criado', data: created });
    } catch (error) {
      request.log.error(error);

      if (error.message.includes('obrigatorio') || error.message.includes('deve ser')) {
        return reply.code(400).send({ error: 'Bad Request', message: error.message });
      }

      return reply.code(500).send({ error: 'Internal Server Error', message: 'Erro ao criar log' });
    }
  }

  // GET /log - Busca logs (App)
  static async getLogs(request, reply) {
    try {
      const result = await LogService.getLogs(request.query);
      return reply.code(200).send(result);
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({ error: 'Internal Server Error', message: 'Erro ao buscar logs' });
    }
  }

  // GET /log/latest
  static async getLatestLog(request, reply) {
    try {
      const latest = await LogService.getLatestLog();

      if (!latest) {
        return reply.code(404).send({ error: 'Not Found', message: 'Nenhum log encontrado' });
      }

      return reply.code(200).send(latest);
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({ error: 'Internal Server Error', message: 'Erro ao buscar ultimo log' });
    }
  }

  // GET /log/statistics
  static async getStatistics(request, reply) {
    try {
      const stats = await LogService.getStatistics(request.query);
      return reply.code(200).send(stats);
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({ error: 'Internal Server Error', message: 'Erro ao buscar estatisticas' });
    }
  }

  // DELETE /log/cleanup
  static async cleanupLogs(request, reply) {
    try {
      const { days } = request.query;

      if (!days) {
        return reply.code(400).send({ error: 'Bad Request', message: 'Parametro "days" obrigatorio' });
      }

      const deletedCount = await LogService.cleanOldLogs(days);
      return reply.code(200).send({ message: `${deletedCount} logs deletados`, deleted_count: deletedCount });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({ error: 'Internal Server Error', message: 'Erro ao limpar logs' });
    }
  }

  // GET /health
  static async healthCheck(request, reply) {
    return reply.code(200).send({
      status: 'ok',
      service: 'logging-service',
      timestamp: new Date().toISOString()
    });
  }
}

export default LogController;
