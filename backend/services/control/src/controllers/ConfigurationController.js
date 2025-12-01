/**
 * ================================================================================
 * CONFIGURATION CONTROLLER - Control Service
 * ================================================================================
 * 
 * Camada de controle (Controller) seguindo padrão MVC.
 * 
 * RESPONSABILIDADES:
 * - Receber requisições HTTP
 * - Validar dados de entrada
 * - Chamar serviços apropriados
 * - Formatar respostas HTTP
 * - Tratamento de erros HTTP
 * 
 * ENDPOINTS DISPONÍVEIS:
 * - GET /config → Busca threshold (usado pelo ESP)
 * - GET /configurations → Lista todas configurações
 * - GET /configurations/:key → Busca configuração específica
 * - POST /configurations → Cria nova configuração
 * - PUT /configurations/:key → Atualiza configuração
 * - PATCH /config → Atualiza apenas o threshold (usado pelo app mobile)
 * - DELETE /configurations/:key → Deleta configuração
 * 
 * AUTOR: Sistema Backend UFSC
 * ================================================================================
 */

import ConfigurationService from '../services/ConfigurationService.js';

/**
 * Classe ConfigurationController
 * 
 * Implementa os handlers de requisições HTTP relacionadas a configurações.
 */
class ConfigurationController {
  /**
   * GET /config
   * Busca o threshold atual - usado pelo ESP8266/ESP32
   * 
   * @param {FastifyRequest} request - Requisição Fastify
   * @param {FastifyReply} reply - Resposta Fastify
   */
  static async getConfig(request, reply) {
    try {
      const config = await ConfigurationService.getThreshold();
      
      // Log para debug
      request.log.info({ threshold: config.threshold }, 'Threshold solicitado');
      
      return reply.code(200).send(config);
    } catch (error) {
      request.log.error(error, 'Erro ao buscar config');
      return reply.code(500).send({
        error: 'Internal Server Error',
        message: 'Erro ao buscar configuração'
      });
    }
  }
  
  /**
   * PATCH /config
   * Atualiza o threshold - usado pelo app mobile
   * 
   * Espera body: { "threshold": 45 }
   * 
   * @param {FastifyRequest} request - Requisição Fastify
   * @param {FastifyReply} reply - Resposta Fastify
   */
  static async updateConfig(request, reply) {
    try {
      const { threshold } = request.body;
      
      // Validação
      if (threshold === undefined) {
        return reply.code(400).send({
          error: 'Bad Request',
          message: 'Campo "threshold" é obrigatório'
        });
      }
      
      const updated = await ConfigurationService.updateThreshold(threshold);
      
      request.log.info({ threshold }, 'Threshold atualizado');
      
      return reply.code(200).send({
        message: 'Threshold atualizado com sucesso',
        data: updated
      });
    } catch (error) {
      request.log.error(error, 'Erro ao atualizar config');
      
      // Erros de validação retornam 400
      if (error.message.includes('deve ser')) {
        return reply.code(400).send({
          error: 'Bad Request',
          message: error.message
        });
      }
      
      return reply.code(500).send({
        error: 'Internal Server Error',
        message: 'Erro ao atualizar configuração'
      });
    }
  }
  
  /**
   * GET /configurations
   * Lista todas as configurações - endpoint administrativo
   * 
   * @param {FastifyRequest} request - Requisição Fastify
   * @param {FastifyReply} reply - Resposta Fastify
   */
  static async getAllConfigurations(request, reply) {
    try {
      const configurations = await ConfigurationService.getAllConfigurations();
      
      return reply.code(200).send({
        count: configurations.length,
        data: configurations
      });
    } catch (error) {
      request.log.error(error, 'Erro ao listar configurações');
      return reply.code(500).send({
        error: 'Internal Server Error',
        message: 'Erro ao listar configurações'
      });
    }
  }
  
  /**
   * GET /configurations/:key
   * Busca uma configuração específica por chave
   * 
   * @param {FastifyRequest} request - Requisição Fastify
   * @param {FastifyReply} reply - Resposta Fastify
   */
  static async getConfigurationByKey(request, reply) {
    try {
      const { key } = request.params;
      
      const configuration = await ConfigurationService.getConfigurationByKey(key);
      
      if (!configuration) {
        return reply.code(404).send({
          error: 'Not Found',
          message: `Configuração com key "${key}" não encontrada`
        });
      }
      
      return reply.code(200).send(configuration);
    } catch (error) {
      request.log.error(error, 'Erro ao buscar configuração');
      return reply.code(500).send({
        error: 'Internal Server Error',
        message: 'Erro ao buscar configuração'
      });
    }
  }
  
  /**
   * POST /configurations
   * Cria uma nova configuração
   * 
   * Espera body: { "key": "nome", "value": "valor", "description": "..." }
   * 
   * @param {FastifyRequest} request - Requisição Fastify
   * @param {FastifyReply} reply - Resposta Fastify
   */
  static async createConfiguration(request, reply) {
    try {
      const configData = request.body;
      
      const created = await ConfigurationService.createConfiguration(configData);
      
      request.log.info({ key: created.key }, 'Configuração criada');
      
      return reply.code(201).send({
        message: 'Configuração criada com sucesso',
        data: created
      });
    } catch (error) {
      request.log.error(error, 'Erro ao criar configuração');
      
      // Erros de validação ou duplicação retornam 400
      if (error.message.includes('obrigatório') || 
          error.message.includes('já existe') ||
          error.message.includes('deve')) {
        return reply.code(400).send({
          error: 'Bad Request',
          message: error.message
        });
      }
      
      return reply.code(500).send({
        error: 'Internal Server Error',
        message: 'Erro ao criar configuração'
      });
    }
  }
  
  /**
   * PUT /configurations/:key
   * Atualiza uma configuração existente
   * 
   * Espera body: { "value": "novo_valor", "description": "..." }
   * 
   * @param {FastifyRequest} request - Requisição Fastify
   * @param {FastifyReply} reply - Resposta Fastify
   */
  static async updateConfiguration(request, reply) {
    try {
      const { key } = request.params;
      const updates = request.body;
      
      const updated = await ConfigurationService.updateConfiguration(key, updates);
      
      request.log.info({ key }, 'Configuração atualizada');
      
      return reply.code(200).send({
        message: 'Configuração atualizada com sucesso',
        data: updated
      });
    } catch (error) {
      request.log.error(error, 'Erro ao atualizar configuração');
      
      // Erros de validação retornam 400
      if (error.message.includes('não encontrada')) {
        return reply.code(404).send({
          error: 'Not Found',
          message: error.message
        });
      }
      
      if (error.message.includes('deve') || error.message.includes('Nenhum campo')) {
        return reply.code(400).send({
          error: 'Bad Request',
          message: error.message
        });
      }
      
      return reply.code(500).send({
        error: 'Internal Server Error',
        message: 'Erro ao atualizar configuração'
      });
    }
  }
  
  /**
   * DELETE /configurations/:key
   * Deleta uma configuração
   * 
   * @param {FastifyRequest} request - Requisição Fastify
   * @param {FastifyReply} reply - Resposta Fastify
   */
  static async deleteConfiguration(request, reply) {
    try {
      const { key } = request.params;
      
      await ConfigurationService.deleteConfiguration(key);
      
      request.log.info({ key }, 'Configuração deletada');
      
      return reply.code(200).send({
        message: 'Configuração deletada com sucesso'
      });
    } catch (error) {
      request.log.error(error, 'Erro ao deletar configuração');
      
      if (error.message.includes('não encontrada')) {
        return reply.code(404).send({
          error: 'Not Found',
          message: error.message
        });
      }
      
      if (error.message.includes('não é permitido')) {
        return reply.code(403).send({
          error: 'Forbidden',
          message: error.message
        });
      }
      
      return reply.code(500).send({
        error: 'Internal Server Error',
        message: 'Erro ao deletar configuração'
      });
    }
  }
  
  /**
   * GET /health
   * Health check endpoint
   * 
   * @param {FastifyRequest} request - Requisição Fastify
   * @param {FastifyReply} reply - Resposta Fastify
   */
  static async healthCheck(request, reply) {
    return reply.code(200).send({
      status: 'ok',
      service: 'control-service',
      timestamp: new Date().toISOString()
    });
  }
}

export default ConfigurationController;
