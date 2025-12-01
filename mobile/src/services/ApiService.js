/**
 * ================================================================================
 * API SERVICE - Mobile App
 * ================================================================================
 * 
 * Serviço centralizado para comunicação com o backend.
 * Implementa todas as requisições HTTP necessárias.
 * 
 * RESPONSABILIDADES:
 * - Comunicação com API Gateway
 * - Tratamento de erros
 * - Transformação de dados
 * - Timeout e retry (se necessário)
 * 
 * AUTOR: Mobile App UFSC
 * ================================================================================
 */

import axios from 'axios';
import Constants from 'expo-constants';

/**
 * URL base da API
 * Pode ser configurada em app.json (extra.apiUrl)
 * ou usar uma URL padrão para desenvolvimento
 */
const API_BASE_URL = Constants.expoConfig?.extra?.apiUrl || 'http://192.168.1.100:3000';

/**
 * Instância do axios configurada
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000, // 10 segundos
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Interceptor de requisição (para logging, auth, etc.)
 */
api.interceptors.request.use(
  (config) => {
    console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('[API] Request error:', error);
    return Promise.reject(error);
  }
);

/**
 * Interceptor de resposta (para tratamento de erros globais)
 */
api.interceptors.response.use(
  (response) => {
    console.log(`[API] Response ${response.status} from ${response.config.url}`);
    return response;
  },
  (error) => {
    if (error.response) {
      // Servidor respondeu com erro
      console.error(`[API] Server error ${error.response.status}:`, error.response.data);
    } else if (error.request) {
      // Requisição foi feita mas sem resposta
      console.error('[API] No response received:', error.message);
    } else {
      // Erro na configuração da requisição
      console.error('[API] Request setup error:', error.message);
    }
    return Promise.reject(error);
  }
);

/**
 * Classe ApiService
 * 
 * Agrupa todos os métodos de comunicação com a API
 */
class ApiService {
  /**
   * ============================================================================
   * CONFIGURAÇÃO
   * ============================================================================
   */
  
  /**
   * Busca o threshold atual
   * 
   * @returns {Promise<{threshold: number}>}
   * @throws {Error} Se falhar a requisição
   */
  static async getConfig() {
    try {
      const response = await api.get('/config');
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Erro ao buscar configuração');
    }
  }
  
  /**
   * Atualiza o threshold
   * 
   * @param {number} threshold - Novo valor do threshold (0-100)
   * @returns {Promise<Object>}
   * @throws {Error} Se falhar a requisição ou validação
   */
  static async updateConfig(threshold) {
    try {
      // Validação local
      const numThreshold = parseInt(threshold, 10);
      if (isNaN(numThreshold) || numThreshold < 0 || numThreshold > 100) {
        throw new Error('Threshold deve ser um número entre 0 e 100');
      }
      
      const response = await api.post('/config', { threshold: numThreshold });
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Erro ao atualizar configuração');
    }
  }
  
  /**
   * ============================================================================
   * LOGS
   * ============================================================================
   */
  
  /**
   * Busca logs com filtros
   * 
   * @param {Object} params - Parâmetros de busca
   * @param {number} [params.limit=50] - Limite de registros
   * @param {number} [params.offset=0] - Offset para paginação
   * @param {string} [params.status] - Filtrar por status
   * @param {number} [params.startDate] - Timestamp inicial
   * @param {number} [params.endDate] - Timestamp final
   * @returns {Promise<{logs: Array, pagination: Object}>}
   * @throws {Error} Se falhar a requisição
   */
  static async getLogs(params = {}) {
    try {
      const response = await api.get('/log', { params });
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Erro ao buscar logs');
    }
  }
  
  /**
   * Busca o último log registrado
   * 
   * @returns {Promise<Object>}
   * @throws {Error} Se falhar a requisição
   */
  static async getLatestLog() {
    try {
      const response = await api.get('/log/latest');
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Erro ao buscar último log');
    }
  }
  
  /**
   * Busca estatísticas dos logs
   * 
   * @param {Object} params - Parâmetros de período
   * @param {number} [params.startDate] - Timestamp inicial
   * @param {number} [params.endDate] - Timestamp final
   * @returns {Promise<Object>}
   * @throws {Error} Se falhar a requisição
   */
  static async getStatistics(params = {}) {
    try {
      const response = await api.get('/log/statistics', { params });
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Erro ao buscar estatísticas');
    }
  }
  
  /**
   * ============================================================================
   * HEALTH
   * ============================================================================
   */
  
  /**
   * Verifica saúde de todos os serviços
   * 
   * @returns {Promise<Object>}
   */
  static async checkHealth() {
    try {
      const response = await api.get('/health/all');
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'Erro ao verificar saúde dos serviços');
    }
  }
  
  /**
   * ============================================================================
   * HELPERS
   * ============================================================================
   */
  
  /**
   * Processa e padroniza erros
   * 
   * @param {Error} error - Erro original
   * @param {string} defaultMessage - Mensagem padrão
   * @returns {Error} Erro processado
   */
  static handleError(error, defaultMessage) {
    let message = defaultMessage;
    let details = null;
    
    if (error.response) {
      // Erro retornado pelo servidor
      if (error.response.data?.message) {
        message = error.response.data.message;
      }
      details = {
        status: error.response.status,
        data: error.response.data
      };
    } else if (error.request) {
      // Sem resposta do servidor
      message = 'Não foi possível conectar ao servidor. Verifique sua conexão.';
      details = {
        type: 'no_response',
        message: error.message
      };
    } else if (error.message) {
      // Erro na configuração ou validação
      message = error.message;
    }
    
    const processedError = new Error(message);
    processedError.details = details;
    processedError.original = error;
    
    return processedError;
  }
  
  /**
   * Retorna a URL base da API
   * 
   * @returns {string}
   */
  static getBaseUrl() {
    return API_BASE_URL;
  }
}

export default ApiService;
