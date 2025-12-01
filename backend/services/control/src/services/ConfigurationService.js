/**
 * ================================================================================
 * CONFIGURATION SERVICE - Control Service
 * ================================================================================
 * 
 * Camada de serviço (Service Layer) seguindo padrão arquitetural em camadas.
 * 
 * RESPONSABILIDADES:
 * - Lógica de negócio da aplicação
 * - Orquestração entre múltiplos modelos (se necessário)
 * - Validações complexas de regras de negócio
 * - Preparação de dados para os controllers
 * 
 * SEPARAÇÃO DE RESPONSABILIDADES:
 * Model → Acesso a dados
 * Service → Lógica de negócio
 * Controller → Manipulação de requisições HTTP
 * 
 * AUTOR: Sistema Backend UFSC
 * ================================================================================
 */

import ConfigurationModel from '../models/ConfigurationModel.js';

/**
 * Classe ConfigurationService
 * 
 * Implementa a lógica de negócio relacionada a configurações.
 */
class ConfigurationService {
  /**
   * Busca todas as configurações
   * 
   * @returns {Promise<Array>} Array com todas as configurações
   */
  static async getAllConfigurations() {
    try {
      const configurations = ConfigurationModel.getAll();
      
      // Transforma valores para tipos apropriados
      return configurations.map(config => ({
        ...config,
        value: this.parseValue(config.value)
      }));
    } catch (error) {
      console.error('Erro no serviço ao buscar configurações:', error);
      throw new Error('Não foi possível buscar as configurações');
    }
  }
  
  /**
   * Busca uma configuração específica por chave
   * 
   * @param {string} key - Chave da configuração
   * @returns {Promise<Object|null>} Configuração encontrada ou null
   */
  static async getConfigurationByKey(key) {
    try {
      const config = ConfigurationModel.getByKey(key);
      
      if (!config) {
        return null;
      }
      
      return {
        ...config,
        value: this.parseValue(config.value)
      };
    } catch (error) {
      console.error(`Erro no serviço ao buscar configuração ${key}:`, error);
      throw new Error('Não foi possível buscar a configuração');
    }
  }
  
  /**
   * Busca o threshold atual (endpoint usado pelo ESP)
   * 
   * @returns {Promise<Object>} Objeto com o threshold: { threshold: number }
   */
  static async getThreshold() {
    try {
      return ConfigurationModel.getThreshold();
    } catch (error) {
      console.error('Erro no serviço ao buscar threshold:', error);
      // Retorna valor padrão em caso de erro para não quebrar o ESP
      return { threshold: 30 };
    }
  }
  
  /**
   * Cria uma nova configuração
   * 
   * @param {Object} configData - Dados da configuração
   * @returns {Promise<Object>} Configuração criada
   */
  static async createConfiguration(configData) {
    try {
      // Validações de negócio adicionais podem ser feitas aqui
      this.validateConfigurationData(configData);
      
      const created = ConfigurationModel.create(configData);
      
      return {
        ...created,
        value: this.parseValue(created.value)
      };
    } catch (error) {
      console.error('Erro no serviço ao criar configuração:', error);
      throw error;
    }
  }
  
  /**
   * Atualiza uma configuração existente
   * 
   * @param {string} key - Chave da configuração
   * @param {Object} updates - Dados a atualizar
   * @returns {Promise<Object>} Configuração atualizada
   */
  static async updateConfiguration(key, updates) {
    try {
      // Validação específica para threshold
      if (key === 'threshold' && updates.value !== undefined) {
        const numValue = parseInt(updates.value, 10);
        
        if (isNaN(numValue) || numValue < 0 || numValue > 100) {
          throw new Error('Threshold deve ser um número entre 0 e 100');
        }
      }
      
      const updated = ConfigurationModel.update(key, updates);
      
      return {
        ...updated,
        value: this.parseValue(updated.value)
      };
    } catch (error) {
      console.error('Erro no serviço ao atualizar configuração:', error);
      throw error;
    }
  }
  
  /**
   * Atualiza especificamente o threshold (usado pelo app mobile)
   * 
   * @param {number} newValue - Novo valor do threshold
   * @returns {Promise<Object>} Threshold atualizado
   */
  static async updateThreshold(newValue) {
    try {
      const updated = ConfigurationModel.updateThreshold(newValue);
      
      return {
        threshold: parseInt(updated.value, 10),
        updated_at: updated.updated_at
      };
    } catch (error) {
      console.error('Erro no serviço ao atualizar threshold:', error);
      throw error;
    }
  }
  
  /**
   * Deleta uma configuração
   * 
   * @param {string} key - Chave da configuração a deletar
   * @returns {Promise<boolean>} true se deletada com sucesso
   */
  static async deleteConfiguration(key) {
    try {
      // Regra de negócio: não permitir deletar threshold
      if (key === 'threshold') {
        throw new Error('Não é permitido deletar a configuração de threshold');
      }
      
      const deleted = ConfigurationModel.delete(key);
      
      if (!deleted) {
        throw new Error('Configuração não encontrada');
      }
      
      return true;
    } catch (error) {
      console.error('Erro no serviço ao deletar configuração:', error);
      throw error;
    }
  }
  
  /**
   * Valida dados de configuração
   * 
   * @param {Object} configData - Dados a validar
   * @throws {Error} Se dados inválidos
   */
  static validateConfigurationData(configData) {
    if (!configData.key || typeof configData.key !== 'string') {
      throw new Error('Key é obrigatória e deve ser uma string');
    }
    
    if (configData.value === undefined || configData.value === null) {
      throw new Error('Value é obrigatório');
    }
    
    // Validação para chave key (formato snake_case recomendado)
    if (!/^[a-z][a-z0-9_]*$/.test(configData.key)) {
      throw new Error('Key deve estar em formato snake_case (letras minúsculas, números e underscores)');
    }
  }
  
  /**
   * Tenta fazer parse do valor para tipo apropriado
   * (número, boolean, ou mantém string)
   * 
   * @param {string} value - Valor a converter
   * @returns {*} Valor convertido
   */
  static parseValue(value) {
    // Tenta converter para número
    const numValue = Number(value);
    if (!isNaN(numValue) && value.trim() !== '') {
      return numValue;
    }
    
    // Tenta converter para boolean
    if (value.toLowerCase() === 'true') return true;
    if (value.toLowerCase() === 'false') return false;
    
    // Mantém como string
    return value;
  }
}

export default ConfigurationService;
