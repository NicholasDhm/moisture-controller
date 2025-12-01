/**
 * ================================================================================
 * SERVER - Logging Service
 * ================================================================================
 * 
 * Arquivo principal do microservice de logging.
 * 
 * AUTOR: Sistema Backend UFSC
 * ================================================================================
 */

import Fastify from 'fastify';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import dbManager from './config/database.js';
import routes from './routes/index.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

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
 */
fastify.register(import('@fastify/cors'), {
  origin: true,
  credentials: true
});

/**
 * Swagger (apenas em desenvolvimento)
 */
if (process.env.NODE_ENV === 'development') {
  fastify.register(import('@fastify/swagger'), {
    swagger: {
      info: {
        title: 'Logging Service API',
        description: 'Microservice de logging de dados do sistema de umidade',
        version: '1.0.0'
      },
      host: `localhost:${process.env.PORT || 3002}`,
      schemes: ['http'],
      consumes: ['application/json'],
      produces: ['application/json'],
      tags: [
        { name: 'logs', description: 'Endpoints de logs' },
        { name: 'statistics', description: 'Endpoints de estatísticas' },
        { name: 'admin', description: 'Endpoints administrativos' },
        { name: 'monitoring', description: 'Endpoints de monitoramento' }
      ]
    }
  });
  
  fastify.register(import('@fastify/swagger-ui'), {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false
    }
  });
}

/**
 * Registra as rotas
 */
fastify.register(routes);

/**
 * Hook onReady - Inicializa banco
 */
fastify.addHook('onReady', async () => {
  try {
    dbManager.initialize();
    fastify.log.info('✓ Banco de dados inicializado');
  } catch (error) {
    fastify.log.error('✗ Erro ao inicializar banco de dados:', error);
    throw error;
  }
});

/**
 * Hook de requisição
 */
fastify.addHook('onRequest', async (request, reply) => {
  request.log.info({
    method: request.method,
    url: request.url,
    ip: request.ip
  }, 'Requisição recebida');
});

/**
 * Hook de resposta
 */
fastify.addHook('onResponse', async (request, reply) => {
  request.log.info({
    method: request.method,
    url: request.url,
    statusCode: reply.statusCode,
    responseTime: reply.getResponseTime()
  }, 'Resposta enviada');
});

/**
 * Handler de erros
 */
fastify.setErrorHandler((error, request, reply) => {
  request.log.error(error);
  
  if (error.validation) {
    return reply.code(400).send({
      error: 'Validation Error',
      message: 'Dados inválidos',
      details: error.validation
    });
  }
  
  reply.code(error.statusCode || 500).send({
    error: error.name || 'Internal Server Error',
    message: error.message || 'Erro interno do servidor'
  });
});

/**
 * Handler de rota não encontrada
 */
fastify.setNotFoundHandler((request, reply) => {
  reply.code(404).send({
    error: 'Not Found',
    message: `Rota ${request.method} ${request.url} não encontrada`
  });
});

/**
 * Inicia o servidor
 */
async function start() {
  try {
    const port = parseInt(process.env.PORT || '3002', 10);
    const host = process.env.HOST || '0.0.0.0';
    
    await fastify.listen({ port, host });
    
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║          LOGGING SERVICE - Sistema de Umidade             ║');
    console.log('╠════════════════════════════════════════════════════════════╣');
    console.log(`║  Servidor rodando em: http://${host}:${port}              ║`);
    console.log(`║  Ambiente: ${process.env.NODE_ENV || 'development'}                              ║`);
    if (process.env.NODE_ENV === 'development') {
      console.log(`║  Documentação: http://localhost:${port}/docs              ║`);
    }
    console.log('╠════════════════════════════════════════════════════════════╣');
    console.log('║  Endpoints principais:                                     ║');
    console.log('║  POST /log            - Cria log (ESP)                     ║');
    console.log('║  GET  /log            - Busca logs (App)                   ║');
    console.log('║  GET  /log/latest     - Último log                         ║');
    console.log('║  GET  /log/statistics - Estatísticas                       ║');
    console.log('║  GET  /health         - Health check                       ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
    
  } catch (error) {
    fastify.log.error(error);
    process.exit(1);
  }
}

/**
 * Graceful shutdown
 */
const gracefulShutdown = async (signal) => {
  console.log(`\n\n${signal} recebido. Encerrando servidor...`);
  
  try {
    await fastify.close();
    console.log('✓ Servidor HTTP fechado');
    
    dbManager.close();
    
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
