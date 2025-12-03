import ConfigurationService from '../services/ConfigurationService.js';

class ConfigurationController {
  // GET /config - Busca threshold (ESP)
  static async getConfig(request, reply) {
    try {
      const config = await ConfigurationService.getThreshold();
      return reply.code(200).send(config);
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({ error: 'Internal Server Error', message: 'Erro ao buscar configuracao' });
    }
  }

  // POST /config - Atualiza threshold (App)
  static async updateConfig(request, reply) {
    try {
      const { threshold } = request.body;

      if (threshold === undefined) {
        return reply.code(400).send({ error: 'Bad Request', message: 'Campo "threshold" obrigatorio' });
      }

      const updated = await ConfigurationService.updateThreshold(threshold);
      return reply.code(200).send({ message: 'Threshold atualizado', data: updated });
    } catch (error) {
      request.log.error(error);

      if (error.message.includes('deve ser')) {
        return reply.code(400).send({ error: 'Bad Request', message: error.message });
      }

      return reply.code(500).send({ error: 'Internal Server Error', message: 'Erro ao atualizar' });
    }
  }

  // GET /configurations - Lista todas
  static async getAllConfigurations(request, reply) {
    try {
      const configurations = await ConfigurationService.getAllConfigurations();
      return reply.code(200).send({ count: configurations.length, data: configurations });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({ error: 'Internal Server Error', message: 'Erro ao listar' });
    }
  }

  // GET /configurations/:key
  static async getConfigurationByKey(request, reply) {
    try {
      const { key } = request.params;
      const configuration = await ConfigurationService.getConfigurationByKey(key);

      if (!configuration) {
        return reply.code(404).send({ error: 'Not Found', message: `Key "${key}" nao encontrada` });
      }

      return reply.code(200).send(configuration);
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({ error: 'Internal Server Error', message: 'Erro ao buscar' });
    }
  }

  // POST /configurations
  static async createConfiguration(request, reply) {
    try {
      const created = await ConfigurationService.createConfiguration(request.body);
      return reply.code(201).send({ message: 'Configuracao criada', data: created });
    } catch (error) {
      request.log.error(error);

      if (error.message.includes('obrigatorio') || error.message.includes('ja existe')) {
        return reply.code(400).send({ error: 'Bad Request', message: error.message });
      }

      return reply.code(500).send({ error: 'Internal Server Error', message: 'Erro ao criar' });
    }
  }

  // PUT /configurations/:key
  static async updateConfiguration(request, reply) {
    try {
      const { key } = request.params;
      const updated = await ConfigurationService.updateConfiguration(key, request.body);
      return reply.code(200).send({ message: 'Configuracao atualizada', data: updated });
    } catch (error) {
      request.log.error(error);

      if (error.message.includes('nao encontrada')) {
        return reply.code(404).send({ error: 'Not Found', message: error.message });
      }

      return reply.code(500).send({ error: 'Internal Server Error', message: 'Erro ao atualizar' });
    }
  }

  // DELETE /configurations/:key
  static async deleteConfiguration(request, reply) {
    try {
      const { key } = request.params;
      await ConfigurationService.deleteConfiguration(key);
      return reply.code(200).send({ message: 'Configuracao deletada' });
    } catch (error) {
      request.log.error(error);

      if (error.message.includes('nao encontrada')) {
        return reply.code(404).send({ error: 'Not Found', message: error.message });
      }

      if (error.message.includes('nao permitido')) {
        return reply.code(403).send({ error: 'Forbidden', message: error.message });
      }

      return reply.code(500).send({ error: 'Internal Server Error', message: 'Erro ao deletar' });
    }
  }

  // GET /health
  static async healthCheck(request, reply) {
    return reply.code(200).send({
      status: 'ok',
      service: 'control-service',
      timestamp: new Date().toISOString()
    });
  }
}

export default ConfigurationController;
