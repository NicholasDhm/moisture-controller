/**
 * ================================================================================
 * SERVER - Control Service
 * ================================================================================
 * 
 * Arquivo principal do microservice de controle.
 * Configura e inicia o servidor Fastify.
 * 
 * RESPONSABILIDADES:
 * - Inicializar servidor HTTP
 * - Registrar plugins e middlewares
 * - Registrar rotas
 * - Configurar CORS
 * - Tratamento de erros globais
 * - Graceful shutdown
 * 
 * AUTOR: Sistema Backend UFSC
 * ================================================================================
 */

import Fastify from 'fastify';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dbManager from './config/database.js';
import routes from './routes/index.js';

// Carrega variáveis de ambiente
dotenv.config();

// Obtém diretório atual (necessário para ES Modules)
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
 * Permite requisições de qualquer origem (ajuste em produção)
 */
fastify.register(import('@fastify/cors'), {
  origin: true, // Em produção, especifique domínios permitidos
  credentials: true
});

/**
 * Plugin para expor informações de schema (opcional, útil para debug)
 */
if (process.env.NODE_ENV === 'development') {
  fastify.register(import('@fastify/swagger'), {
    swagger: {
      info: {
        title: 'Control Service API',
        description: 'Microservice de controle de configurações do sistema de umidade',
        version: '1.0.0'
      },
      host: `localhost:${process.env.PORT || 3001}`,
      schemes: ['http'],
      consumes: ['application/json'],
      produces: ['application/json'],
      tags: [
        { name: 'config', description: 'Endpoints principais do sistema' },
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
 * Registra as rotas da aplicação
 */
fastify.register(routes);

/**
 * Hook executado antes do servidor iniciar
 */
fastify.addHook('onReady', async () => {
  try {
    // Inicializa banco de dados
    dbManager.initialize();
    fastify.log.info('✓ Banco de dados inicializado');
  } catch (error) {
    fastify.log.error('✗ Erro ao inicializar banco de dados:', error);
    throw error;
  }
});

/**
 * Hook para log de requisições
 */
fastify.addHook('onRequest', async (request, reply) => {
  request.log.info({
    method: request.method,
    url: request.url,
    ip: request.ip
  }, 'Requisição recebida');
});

/**
 * Hook para log de respostas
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
 * Handler de erros não tratados
 */
fastify.setErrorHandler((error, request, reply) => {
  request.log.error(error);
  
  // Erros de validação do Fastify
  if (error.validation) {
    return reply.code(400).send({
      error: 'Validation Error',
      message: 'Dados inválidos',
      details: error.validation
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
    message: `Rota ${request.method} ${request.url} não encontrada`
  });
});

/**
 * Função para iniciar o servidor
 */
async function start() {
  try {
    const port = parseInt(process.env.PORT || '3001', 10);
    const host = process.env.HOST || '0.0.0.0';
    
    await fastify.listen({ port, host });
    
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║          CONTROL SERVICE - Sistema de Umidade             ║');
    console.log('╠════════════════════════════════════════════════════════════╣');
    console.log(`║  Servidor rodando em: http://${host}:${port}              ║`);
    console.log(`║  Ambiente: ${process.env.NODE_ENV || 'development'}                              ║`);
    if (process.env.NODE_ENV === 'development') {
      console.log(`║  Documentação: http://localhost:${port}/docs              ║`);
    }
    console.log('╠════════════════════════════════════════════════════════════╣');
    console.log('║  Endpoints principais:                                     ║');
    console.log('║  GET  /config         - Busca threshold (ESP)              ║');
    console.log('║  POST /config         - Atualiza threshold (App)           ║');
    console.log('║  GET  /health         - Health check                       ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
    
  } catch (error) {
    fastify.log.error(error);
    process.exit(1);
  }
}

/**
 * Graceful shutdown
 * Garante que todas as conexões sejam fechadas corretamente
 */
const gracefulShutdown = async (signal) => {
  console.log(`\n\n${signal} recebido. Encerrando servidor...`);
  
  try {
    // Fecha servidor HTTP
    await fastify.close();
    console.log('✓ Servidor HTTP fechado');
    
    // Fecha conexão com banco de dados
    dbManager.close();
    
    console.log('✓ Shutdown completo\n');
    process.exit(0);
  } catch (error) {
    console.error('✗ Erro durante shutdown:', error);
    process.exit(1);
  }
};

// Registra handlers de sinais de término
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Inicia o servidor
start();
