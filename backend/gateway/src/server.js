import Fastify from 'fastify';
import httpProxy from '@fastify/http-proxy';
import dotenv from 'dotenv';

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

// CORS
fastify.register(import('@fastify/cors'), {
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
});

// URLs dos microservices
const CONTROL_SERVICE_URL = process.env.CONTROL_SERVICE_URL || 'http://localhost:3001';
const LOGGING_SERVICE_URL = process.env.LOGGING_SERVICE_URL || 'http://localhost:3002';

// Rota raiz
fastify.get('/', async () => ({
  name: 'Moisture Controller API Gateway',
  version: '1.0.0',
  endpoints: {
    config: ['GET /config', 'POST /config'],
    logs: ['POST /log', 'GET /log', 'GET /log/latest', 'GET /log/statistics'],
    health: ['GET /health', 'GET /health/all']
  }
}));

// Proxy para Control Service
fastify.register(httpProxy, {
  upstream: CONTROL_SERVICE_URL,
  prefix: '/config',
  rewritePrefix: '/config',
  http2: false,
  httpMethods: ['GET', 'POST', 'PATCH']
});

fastify.register(httpProxy, {
  upstream: CONTROL_SERVICE_URL,
  prefix: '/configurations',
  rewritePrefix: '/configurations',
  http2: false,
  httpMethods: ['GET', 'POST', 'PUT', 'DELETE']
});

// Proxy para Logging Service
fastify.register(httpProxy, {
  upstream: LOGGING_SERVICE_URL,
  prefix: '/log',
  rewritePrefix: '/log',
  http2: false,
  httpMethods: ['GET', 'POST', 'DELETE']
});

// Health checks
fastify.get('/health', async () => ({
  status: 'ok',
  service: 'api-gateway',
  timestamp: new Date().toISOString()
}));

fastify.get('/health/all', async (_request, reply) => {
  const results = {
    gateway: { status: 'ok' },
    control: { status: 'unknown' },
    logging: { status: 'unknown' }
  };

  try {
    const res = await fetch(`${CONTROL_SERVICE_URL}/health`, { signal: AbortSignal.timeout(5000) });
    results.control = { status: res.ok ? 'ok' : 'error' };
  } catch (e) {
    results.control = { status: 'error', message: e.message };
  }

  try {
    const res = await fetch(`${LOGGING_SERVICE_URL}/health`, { signal: AbortSignal.timeout(5000) });
    results.logging = { status: res.ok ? 'ok' : 'error' };
  } catch (e) {
    results.logging = { status: 'error', message: e.message };
  }

  const allOk = results.control.status === 'ok' && results.logging.status === 'ok';
  return reply.code(allOk ? 200 : 503).send({
    overall_status: allOk ? 'healthy' : 'degraded',
    services: results
  });
});

// Error handlers
fastify.setErrorHandler((error, request, reply) => {
  request.log.error(error);

  if (error.statusCode === 503 || error.code === 'ETIMEDOUT' || error.code === 'ECONNREFUSED') {
    return reply.code(503).send({
      error: 'Service Unavailable',
      message: 'Microservice nao disponivel'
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

// Startup
async function start() {
  try {
    const port = parseInt(process.env.PORT || '3000', 10);
    const host = process.env.HOST || '0.0.0.0';

    await fastify.listen({ port, host });

    console.log(`\n[Gateway] Rodando em http://${host}:${port}`);
    console.log(`[Gateway] Control Service: ${CONTROL_SERVICE_URL}`);
    console.log(`[Gateway] Logging Service: ${LOGGING_SERVICE_URL}\n`);

  } catch (error) {
    fastify.log.error(error);
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  await fastify.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  await fastify.close();
  process.exit(0);
});

start();
