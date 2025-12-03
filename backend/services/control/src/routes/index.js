import ConfigurationController from '../controllers/ConfigurationController.js';

async function routes(fastify) {
  // Rotas principais (ESP e App)
  fastify.get('/config', ConfigurationController.getConfig);
  fastify.post('/config', ConfigurationController.updateConfig);

  // CRUD
  fastify.get('/configurations', ConfigurationController.getAllConfigurations);
  fastify.get('/configurations/:key', ConfigurationController.getConfigurationByKey);
  fastify.post('/configurations', ConfigurationController.createConfiguration);
  fastify.put('/configurations/:key', ConfigurationController.updateConfiguration);
  fastify.delete('/configurations/:key', ConfigurationController.deleteConfiguration);

  // Health
  fastify.get('/health', ConfigurationController.healthCheck);
}

export default routes;
