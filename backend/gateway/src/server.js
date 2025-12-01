/**
 * ================================================================================
 * API GATEWAY - Sistema de Umidade
 * ================================================================================
 * 
 * Gateway central que roteia requisições para os microservices apropriados.
 * 
 * ARQUITETURA:
 * 
 *   ESP8266/ESP32  ──────┐
 *                        │
 *   App Mobile     ──────┼────> API GATEWAY (porta 3000)
 *                        │            │
 *   Web Client     ──────┘            │
 *                                     ├──> Control Service (porta 3001)
 *                                     │    - GET/POST /config
 *                                     │
 *                                     └──> Logging Service (porta 3002)
 *                                          - POST /log
 *                                          - GET /log
 *                                          - GET /log/latest
 *                                          - GET /log/statistics
 * 
 * RESPONSABILIDADES:
 * - Roteamento de requisições
 * - Ponto único de entrada
 * - CORS centralizado
 * - Rate limiting (futuro)
 * - Autenticação (futuro)
 * - Cache (futuro)
 * 
 * AUTOR: Sistema Backend UFSC
 * ================================================================================
 */

import Fastify from 'fastify';
import httpProxy from '@fastify/http-proxy';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Configuração do servidor Fastify
 */
const fastify = Fastify({
  logger: {
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    transport: process.env.NODE_ENV === 'development' ? {
      target: 'pino-pretty',
      options: {
        translateTime: 'HH:MM:ss Z',
        ignore: 'pid,hostname',
        colorize: true
      }
    } : undefined
  }
});

/**
 * Configuração de CORS
 * Permite requisições de qualquer origem (ajustar em produção)
 */
fastify.register(import('@fastify/cors'), {
  origin: true, // Em produção: especificar domínios permitidos
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
});

/**
 * URLs dos microservices (via variáveis de ambiente)
 */
const CONTROL_SERVICE_URL = process.env.CONTROL_SERVICE_URL || 'http://localhost:3001';
const LOGGING_SERVICE_URL = process.env.LOGGING_SERVICE_URL || 'http://localhost:3002';
const SERVICE_TIMEOUT = parseInt(process.env.SERVICE_TIMEOUT || '30000', 10);

/**
 * ============================================================================
 * ROTAS DO GATEWAY - Roteamento para microservices
 * ============================================================================
 */

/**
 * Rota raiz - Informações do gateway
 */
fastify.get('/', async (request, reply) => {
  return {
    name: 'Moisture Controller API Gateway',
    version: '1.0.0',
    description: 'Gateway para o sistema de controle de umidade do solo',
    services: {
      control: {
        url: CONTROL_SERVICE_URL,
        endpoints: [
          'GET /config',
          'POST /config',
          'GET /configurations',
          'GET /configurations/:key',
          'POST /configurations',
          'PUT /configurations/:key',
          'DELETE /configurations/:key'
        ]
      },
      logging: {
        url: LOGGING_SERVICE_URL,
        endpoints: [
          'POST /log',
          'GET /log',
          'GET /log/latest',
          'GET /log/statistics',
          'DELETE /log/cleanup'
        ]
      }
    },
    health: {
      gateway: 'GET /health',
      services: [
        'GET /health/control',
        'GET /health/logging',
        'GET /health/all'
      ]
    },
    documentation: process.env.NODE_ENV === 'development' ? {
      control: `${CONTROL_SERVICE_URL}/docs`,
      logging: `${LOGGING_SERVICE_URL}/docs`
    } : null
  };
});

/**
 * ============================================================================
 * PROXY PARA CONTROL SERVICE
 * ============================================================================
 * 
 * Roteia todas as requisições relacionadas a configurações
 * para o microservice de controle.
 */
fastify.register(httpProxy, {
  upstream: CONTROL_SERVICE_URL,
  prefix: '/config', // Rotas que começam com /config
  rewritePrefix: '/config',
  http2: false,
  httpMethods: ['GET', 'POST', 'PATCH'],
  replyOptions: {
    rewriteRequestHeaders: (originalReq, headers) => {
      return {
        ...headers,
        'x-forwarded-by': 'api-gateway',
        'x-forwarded-for': originalReq.ip
      };
    }
  },
  preHandler: async (request, reply) => {
    request.log.info(`Proxying to Control Service: ${request.method} ${request.url}`);
  }
});

/**
 * Proxy adicional para rotas administrativas de configuração
 */
fastify.register(httpProxy, {
  upstream: CONTROL_SERVICE_URL,
  prefix: '/configurations',
  rewritePrefix: '/configurations',
  http2: false,
  httpMethods: ['GET', 'POST', 'PUT', 'DELETE'],
  replyOptions: {
    rewriteRequestHeaders: (originalReq, headers) => {
      return {
        ...headers,
        'x-forwarded-by': 'api-gateway',
        'x-forwarded-for': originalReq.ip
      };
    }
  },
  preHandler: async (request, reply) => {
    request.log.info(`Proxying to Control Service: ${request.method} ${request.url}`);
  }
});

/**
 * ============================================================================
 * PROXY PARA LOGGING SERVICE
 * ============================================================================
 * 
 * Roteia todas as requisições relacionadas a logs
 * para o microservice de logging.
 */
fastify.register(httpProxy, {
  upstream: LOGGING_SERVICE_URL,
  prefix: '/log',
  rewritePrefix: '/log',
  http2: false,
  httpMethods: ['GET', 'POST', 'DELETE'],
  replyOptions: {
    rewriteRequestHeaders: (originalReq, headers) => {
      return {
        ...headers,
        'x-forwarded-by': 'api-gateway',
        'x-forwarded-for': originalReq.ip
      };
    }
  },
  preHandler: async (request, reply) => {
    request.log.info(`Proxying to Logging Service: ${request.method} ${request.url}`);
  }
});

/**
 * ============================================================================
 * HEALTH CHECKS
 * ============================================================================
 */

/**
 * Health check do próprio gateway
 */
fastify.get('/health', async (request, reply) => {
  return {
    status: 'ok',
    service: 'api-gateway',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  };
});

/**
 * Health check do Control Service
 */
fastify.get('/health/control', async (request, reply) => {
  try {
    const response = await fetch(`${CONTROL_SERVICE_URL}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000)
    });
    
    if (!response.ok) {
      throw new Error(`Control service returned status ${response.status}`);
    }
    
    const data = await response.json();
    return {
      service: 'control-service',
      status: 'ok',
      data
    };
  } catch (error) {
    request.log.error(error, 'Control service health check failed');
    return reply.code(503).send({
      service: 'control-service',
      status: 'error',
      message: error.message
    });
  }
});

/**
 * Health check do Logging Service
 */
fastify.get('/health/logging', async (request, reply) => {
  try {
    const response = await fetch(`${LOGGING_SERVICE_URL}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000)
    });
    
    if (!response.ok) {
      throw new Error(`Logging service returned status ${response.status}`);
    }
    
    const data = await response.json();
    return {
      service: 'logging-service',
      status: 'ok',
      data
    };
  } catch (error) {
    request.log.error(error, 'Logging service health check failed');
    return reply.code(503).send({
      service: 'logging-service',
      status: 'error',
      message: error.message
    });
  }
});

/**
 * Health check de todos os serviços
 */
fastify.get('/health/all', async (request, reply) => {
  const results = {
    gateway: { status: 'ok', timestamp: new Date().toISOString() },
    control: { status: 'unknown' },
    logging: { status: 'unknown' }
  };
  
  // Check Control Service
  try {
    const controlResponse = await fetch(`${CONTROL_SERVICE_URL}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000)
    });
    results.control = {
      status: controlResponse.ok ? 'ok' : 'error',
      statusCode: controlResponse.status
    };
  } catch (error) {
    results.control = { status: 'error', message: error.message };
  }
  
  // Check Logging Service
  try {
    const loggingResponse = await fetch(`${LOGGING_SERVICE_URL}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000)
    });
    results.logging = {
      status: loggingResponse.ok ? 'ok' : 'error',
      statusCode: loggingResponse.status
    };
  } catch (error) {
    results.logging = { status: 'error', message: error.message };
  }
  
  // Determina status geral
  const allOk = results.control.status === 'ok' && results.logging.status === 'ok';
  
  return reply.code(allOk ? 200 : 503).send({
    overall_status: allOk ? 'healthy' : 'degraded',
    services: results,
    timestamp: new Date().toISOString()
  });
});

/**
 * ============================================================================
 * ERROR HANDLERS
 * ============================================================================
 */

/**
 * Handler de erros não tratados
 */
fastify.setErrorHandler((error, request, reply) => {
  request.log.error(error);
  
  // Erro de proxy
  if (error.statusCode === 503) {
    return reply.code(503).send({
      error: 'Service Unavailable',
      message: 'Microservice não está disponível. Verifique se todos os serviços estão rodando.',
      details: error.message
    });
  }
  
  // Erro de timeout
  if (error.code === 'ETIMEDOUT' || error.code === 'ECONNREFUSED') {
    return reply.code(503).send({
      error: 'Service Unavailable',
      message: 'Não foi possível conectar ao microservice',
      details: error.message
    });
  }
  
  // Erro genérico
  reply.code(error.statusCode || 500).send({
    error: error.name || 'Internal Server Error',
    message: error.message || 'Erro interno do servidor'
  });
});

/**
 * Handler para rotas não encontradas
 */
fastify.setNotFoundHandler((request, reply) => {
  reply.code(404).send({
    error: 'Not Found',
    message: `Rota ${request.method} ${request.url} não encontrada`,
    available_routes: [
      'GET /',
      'GET /config',
      'POST /config',
      'GET /log',
      'POST /log',
      'GET /health',
      'GET /health/all'
    ]
  });
});

/**
 * ============================================================================
 * SERVER STARTUP
 * ============================================================================
 */

/**
 * Inicia o servidor
 */
async function start() {
  try {
    const port = parseInt(process.env.PORT || '3000', 10);
    const host = process.env.HOST || '0.0.0.0';
    
    await fastify.listen({ port, host });
    
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║              API GATEWAY - Sistema de Umidade             ║');
    console.log('╠════════════════════════════════════════════════════════════╣');
    console.log(`║  Gateway rodando em: http://${host}:${port}               ║`);
    console.log(`║  Ambiente: ${process.env.NODE_ENV || 'development'}                              ║`);
    console.log('╠════════════════════════════════════════════════════════════╣');
    console.log('║  Microservices:                                            ║');
    console.log(`║  Control:  ${CONTROL_SERVICE_URL}                      ║`);
    console.log(`║  Logging:  ${LOGGING_SERVICE_URL}                      ║`);
    console.log('╠════════════════════════════════════════════════════════════╣');
    console.log('║  Endpoints principais (via Gateway):                       ║');
    console.log('║  GET  /                - Informações do gateway            ║');
    console.log('║  GET  /config          - Busca threshold (ESP)             ║');
    console.log('║  POST /config          - Atualiza threshold (App)          ║');
    console.log('║  POST /log             - Cria log (ESP)                    ║');
    console.log('║  GET  /log             - Busca logs (App)                  ║');
    console.log('║  GET  /health/all      - Status de todos serviços         ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
    
    // Verifica conectividade com microservices
    console.log('Verificando conectividade com microservices...\n');
    
    try {
      const controlHealth = await fetch(`${CONTROL_SERVICE_URL}/health`, {
        signal: AbortSignal.timeout(5000)
      });
      console.log(`✓ Control Service: ${controlHealth.ok ? 'OK' : 'ERROR'}`);
    } catch (error) {
      console.log(`✗ Control Service: NÃO DISPONÍVEL (${error.message})`);
    }
    
    try {
      const loggingHealth = await fetch(`${LOGGING_SERVICE_URL}/health`, {
        signal: AbortSignal.timeout(5000)
      });
      console.log(`✓ Logging Service: ${loggingHealth.ok ? 'OK' : 'ERROR'}`);
    } catch (error) {
      console.log(`✗ Logging Service: NÃO DISPONÍVEL (${error.message})`);
    }
    
    console.log('\n⚠️  Certifique-se de que ambos os microservices estão rodando!\n');
    
  } catch (error) {
    fastify.log.error(error);
    process.exit(1);
  }
}

/**
 * Graceful shutdown
 */
const gracefulShutdown = async (signal) => {
  console.log(`\n\n${signal} recebido. Encerrando gateway...`);
  
  try {
    await fastify.close();
    console.log('✓ Gateway fechado');
    console.log('✓ Shutdown completo\n');
    process.exit(0);
  } catch (error) {
    console.error('✗ Erro durante shutdown:', error);
    process.exit(1);
  }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

start();
