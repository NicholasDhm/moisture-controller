/**
 * ================================================================================
 * ROUTES - Control Service
 * ================================================================================
 * 
 * Define todas as rotas HTTP do microservice de controle.
 * 
 * ORGANIZAÇÃO:
 * - Rotas principais para ESP (/config)
 * - Rotas CRUD completas (/configurations)
 * - Health check (/health)
 * 
 * AUTOR: Sistema Backend UFSC
 * ================================================================================
 */

import ConfigurationController from '../controllers/ConfigurationController.js';

/**
 * Registra todas as rotas do serviço de controle
 * 
 * @param {FastifyInstance} fastify - Instância do Fastify
 * @param {Object} options - Opções de rota
 */
async function routes(fastify, options) {
  
  // ============================================================================
  // ROTAS PRINCIPAIS - Usadas pelo ESP e App Mobile
  // ============================================================================
  
  /**
   * GET /config
   * Busca o threshold atual
   * Usado pelo ESP8266/ESP32 para obter configuração
   */
  fastify.get('/config', {
    schema: {
      description: 'Busca o threshold de umidade atual',
      tags: ['config'],
      response: {
        200: {
          type: 'object',
          properties: {
            threshold: { type: 'number', description: 'Threshold de umidade em %' }
          }
        }
      }
    }
  }, ConfigurationController.getConfig);
  
  /**
   * POST /config
   * Atualiza o threshold
   * Usado pelo App Mobile para configurar o sistema
   */
  fastify.post('/config', {
    schema: {
      description: 'Atualiza o threshold de umidade',
      tags: ['config'],
      body: {
        type: 'object',
        required: ['threshold'],
        properties: {
          threshold: { 
            type: 'number',
            minimum: 0,
            maximum: 100,
            description: 'Novo threshold de umidade (0-100%)' 
          }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                threshold: { type: 'number' },
                updated_at: { type: 'string' }
              }
            }
          }
        }
      }
    }
  }, ConfigurationController.updateConfig);
  
  // ============================================================================
  // ROTAS ADMINISTRATIVAS - CRUD Completo
  // ============================================================================
  
  /**
   * GET /configurations
   * Lista todas as configurações do sistema
   */
  fastify.get('/configurations', {
    schema: {
      description: 'Lista todas as configurações',
      tags: ['admin'],
      response: {
        200: {
          type: 'object',
          properties: {
            count: { type: 'number' },
            data: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'number' },
                  key: { type: 'string' },
                  value: { type: ['string', 'number', 'boolean'] },
                  description: { type: ['string', 'null'] },
                  updated_at: { type: 'string' },
                  created_at: { type: 'string' }
                }
              }
            }
          }
        }
      }
    }
  }, ConfigurationController.getAllConfigurations);
  
  /**
   * GET /configurations/:key
   * Busca uma configuração específica
   */
  fastify.get('/configurations/:key', {
    schema: {
      description: 'Busca configuração por chave',
      tags: ['admin'],
      params: {
        type: 'object',
        properties: {
          key: { type: 'string', description: 'Chave da configuração' }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'number' },
            key: { type: 'string' },
            value: { type: ['string', 'number', 'boolean'] },
            description: { type: ['string', 'null'] },
            updated_at: { type: 'string' },
            created_at: { type: 'string' }
          }
        },
        404: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' }
          }
        }
      }
    }
  }, ConfigurationController.getConfigurationByKey);
  
  /**
   * POST /configurations
   * Cria uma nova configuração
   */
  fastify.post('/configurations', {
    schema: {
      description: 'Cria nova configuração',
      tags: ['admin'],
      body: {
        type: 'object',
        required: ['key', 'value'],
        properties: {
          key: { 
            type: 'string',
            pattern: '^[a-z][a-z0-9_]*$',
            description: 'Chave única (snake_case)' 
          },
          value: { 
            type: ['string', 'number', 'boolean'],
            description: 'Valor da configuração' 
          },
          description: { 
            type: 'string',
            description: 'Descrição da configuração (opcional)' 
          }
        }
      },
      response: {
        201: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            data: { type: 'object' }
          }
        }
      }
    }
  }, ConfigurationController.createConfiguration);
  
  /**
   * PUT /configurations/:key
   * Atualiza uma configuração existente
   */
  fastify.put('/configurations/:key', {
    schema: {
      description: 'Atualiza configuração existente',
      tags: ['admin'],
      params: {
        type: 'object',
        properties: {
          key: { type: 'string' }
        }
      },
      body: {
        type: 'object',
        properties: {
          value: { type: ['string', 'number', 'boolean'] },
          description: { type: 'string' }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            data: { type: 'object' }
          }
        }
      }
    }
  }, ConfigurationController.updateConfiguration);
  
  /**
   * DELETE /configurations/:key
   * Deleta uma configuração
   */
  fastify.delete('/configurations/:key', {
    schema: {
      description: 'Deleta uma configuração',
      tags: ['admin'],
      params: {
        type: 'object',
        properties: {
          key: { type: 'string' }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' }
          }
        }
      }
    }
  }, ConfigurationController.deleteConfiguration);
  
  // ============================================================================
  // HEALTH CHECK
  // ============================================================================
  
  /**
   * GET /health
   * Verifica se o serviço está funcionando
   */
  fastify.get('/health', {
    schema: {
      description: 'Health check do serviço',
      tags: ['monitoring'],
      response: {
        200: {
          type: 'object',
          properties: {
            status: { type: 'string' },
            service: { type: 'string' },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, ConfigurationController.healthCheck);
}

export default routes;
