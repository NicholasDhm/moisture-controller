/**
 * ================================================================================
 * ROUTES - Logging Service
 * ================================================================================
 * 
 * Define todas as rotas HTTP do microservice de logging.
 * 
 * AUTOR: Sistema Backend UFSC
 * ================================================================================
 */

import LogController from '../controllers/LogController.js';

/**
 * Registra todas as rotas do serviço de logging
 * 
 * @param {FastifyInstance} fastify - Instância do Fastify
 * @param {Object} options - Opções de rota
 */
async function routes(fastify, options) {
  
  // ============================================================================
  // ROTAS PRINCIPAIS
  // ============================================================================
  
  /**
   * POST /log
   * Cria novo log - usado pelo ESP8266/ESP32
   */
  fastify.post('/log', {
    schema: {
      description: 'Registra nova leitura do sensor',
      tags: ['logs'],
      body: {
        type: 'object',
        required: ['humidity'],
        properties: {
          timestamp: { 
            type: 'number',
            description: 'Timestamp Unix (segundos)' 
          },
          humidity: { 
            type: 'number',
            minimum: 0,
            maximum: 100,
            description: 'Umidade em %' 
          },
          status: { 
            type: 'string',
            enum: ['normal', 'low', 'critical'],
            description: 'Status do sistema' 
          },
          actuator: { 
            type: 'string',
            enum: ['on', 'off'],
            description: 'Estado do atuador' 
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
  }, LogController.createLog);
  
  /**
   * GET /log
   * Busca logs com filtros - usado pelo App Mobile
   */
  fastify.get('/log', {
    schema: {
      description: 'Busca logs com filtros e paginação',
      tags: ['logs'],
      querystring: {
        type: 'object',
        properties: {
          limit: { 
            type: 'number',
            minimum: 1,
            maximum: 1000,
            default: 100,
            description: 'Limite de resultados' 
          },
          offset: { 
            type: 'number',
            minimum: 0,
            default: 0,
            description: 'Offset para paginação' 
          },
          status: { 
            type: 'string',
            enum: ['normal', 'low', 'critical'],
            description: 'Filtrar por status' 
          },
          startDate: { 
            type: 'number',
            description: 'Timestamp Unix inicial' 
          },
          endDate: { 
            type: 'number',
            description: 'Timestamp Unix final' 
          }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            logs: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'number' },
                  timestamp: { type: 'number' },
                  humidity: { type: 'number' },
                  status: { type: 'string' },
                  actuator_state: { type: 'string' },
                  created_at: { type: 'string' }
                }
              }
            },
            pagination: {
              type: 'object',
              properties: {
                total: { type: 'number' },
                limit: { type: 'number' },
                offset: { type: 'number' },
                hasMore: { type: 'boolean' }
              }
            }
          }
        }
      }
    }
  }, LogController.getLogs);
  
  /**
   * GET /log/latest
   * Busca último log
   */
  fastify.get('/log/latest', {
    schema: {
      description: 'Busca o último log registrado',
      tags: ['logs'],
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'number' },
            timestamp: { type: 'number' },
            humidity: { type: 'number' },
            status: { type: 'string' },
            actuator_state: { type: 'string' },
            created_at: { type: 'string' }
          }
        }
      }
    }
  }, LogController.getLatestLog);
  
  /**
   * GET /log/statistics
   * Busca estatísticas
   */
  fastify.get('/log/statistics', {
    schema: {
      description: 'Busca estatísticas dos logs',
      tags: ['statistics'],
      querystring: {
        type: 'object',
        properties: {
          startDate: { 
            type: 'number',
            description: 'Timestamp Unix inicial' 
          },
          endDate: { 
            type: 'number',
            description: 'Timestamp Unix final' 
          }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            total_logs: { type: 'number' },
            avg_humidity: { type: 'number' },
            min_humidity: { type: ['number', 'null'] },
            max_humidity: { type: ['number', 'null'] },
            status_distribution: {
              type: 'object',
              properties: {
                critical: { type: 'number' },
                low: { type: 'number' },
                normal: { type: 'number' }
              }
            },
            actuator_on_count: { type: 'number' }
          }
        }
      }
    }
  }, LogController.getStatistics);
  
  /**
   * DELETE /log/cleanup
   * Limpa logs antigos
   */
  fastify.delete('/log/cleanup', {
    schema: {
      description: 'Remove logs mais antigos que X dias',
      tags: ['admin'],
      querystring: {
        type: 'object',
        required: ['days'],
        properties: {
          days: { 
            type: 'number',
            minimum: 1,
            description: 'Dias de retenção' 
          }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            deleted_count: { type: 'number' }
          }
        }
      }
    }
  }, LogController.cleanupLogs);
  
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
  }, LogController.healthCheck);
}

export default routes;
