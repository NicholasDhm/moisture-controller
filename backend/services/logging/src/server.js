import Fastify from 'fastify';
import dotenv from 'dotenv';
import dbManager from './config/database.js';
import routes from './routes/index.js';

dotenv.config();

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

fastify.register(import('@fastify/cors'), {
  origin: true,
  credentials: true
});

fastify.register(routes);

fastify.addHook('onReady', async () => {
  dbManager.initialize();
  fastify.log.info('Banco de dados inicializado');
});

fastify.setErrorHandler((error, request, reply) => {
  request.log.error(error);

  if (error.validation) {
    return reply.code(400).send({
      error: 'Validation Error',
      message: 'Dados invalidos',
      details: error.validation
    });
  }

  reply.code(error.statusCode || 500).send({
    error: error.name || 'Internal Server Error',
    message: error.message
  });
});

fastify.setNotFoundHandler((request, reply) => {
  reply.code(404).send({
    error: 'Not Found',
    message: `Rota ${request.method} ${request.url} nao encontrada`
  });
});

async function start() {
  try {
    const port = parseInt(process.env.PORT || '3002', 10);
    const host = process.env.HOST || '0.0.0.0';

    await fastify.listen({ port, host });
    console.log(`\n[Logging Service] Rodando em http://${host}:${port}\n`);

  } catch (error) {
    fastify.log.error(error);
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  await fastify.close();
  dbManager.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  await fastify.close();
  dbManager.close();
  process.exit(0);
});

start();
