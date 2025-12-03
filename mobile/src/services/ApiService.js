import axios from 'axios';
import Constants from 'expo-constants';

const API_BASE_URL = Constants.expoConfig?.extra?.apiUrl || 'http://200.135.79.166:3000';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(
  (config) => {
    console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      console.error(`[API] Error ${error.response.status}:`, error.response.data);
    } else if (error.request) {
      console.error('[API] No response:', error.message);
    }
    return Promise.reject(error);
  }
);

class ApiService {
  static async getConfig() {
    try {
      const response = await api.get('/config');
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Erro ao buscar configuracao');
    }
  }

  static async updateConfig(threshold) {
    try {
      const numThreshold = parseInt(threshold, 10);
      if (isNaN(numThreshold) || numThreshold < 0 || numThreshold > 100) {
        throw new Error('Threshold deve ser entre 0 e 100');
      }
      const response = await api.post('/config', { threshold: numThreshold });
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Erro ao atualizar configuracao');
    }
  }

  static async getLogs(params = {}) {
    try {
      const response = await api.get('/log', { params });
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Erro ao buscar logs');
    }
  }

  static async getLatestLog() {
    try {
      const response = await api.get('/log/latest');
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Erro ao buscar ultimo log');
    }
  }

  static async getStatistics(params = {}) {
    try {
      const response = await api.get('/log/statistics', { params });
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Erro ao buscar estatisticas');
    }
  }

  static async checkHealth() {
    try {
      const response = await api.get('/health/all');
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Erro ao verificar servicos');
    }
  }

  static handleError(error, defaultMessage) {
    let message = defaultMessage;

    if (error.response?.data?.message) {
      message = error.response.data.message;
    } else if (error.request) {
      message = 'Nao foi possivel conectar ao servidor';
    } else if (error.message) {
      message = error.message;
    }

    const processedError = new Error(message);
    processedError.original = error;
    return processedError;
  }

  static getBaseUrl() {
    return API_BASE_URL;
  }
}

export default ApiService;
