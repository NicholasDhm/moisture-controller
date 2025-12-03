import LogController from '../controllers/LogController.js';

async function routes(fastify) {
  // Rotas principais
  fastify.post('/log', LogController.createLog);
  fastify.get('/log', LogController.getLogs);
  fastify.get('/log/latest', LogController.getLatestLog);
  fastify.get('/log/statistics', LogController.getStatistics);
  fastify.delete('/log/cleanup', LogController.cleanupLogs);

  // Health
  fastify.get('/health', LogController.healthCheck);
}

export default routes;
