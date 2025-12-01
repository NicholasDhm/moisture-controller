/**
 * ================================================================================
 * CONFIGURATION MODEL - Control Service
 * ================================================================================
 * 
 * Camada de modelo (Model) seguindo padrão MVC.
 * Responsável por toda a lógica de acesso aos dados de configuração.
 * 
 * RESPONSABILIDADES:
 * - Operações CRUD no banco de dados
 * - Validação de dados antes de persistir
 * - Transformação de dados (ex: conversão de tipos)
 * - Abstração da camada de banco de dados
 * 
 * AUTOR: Sistema Backend UFSC
 * ================================================================================
 */

import dbManager from '../config/database.js';

/**
 * Classe ConfigurationModel
 * 
 * Implementa todas as operações de dados relacionadas a configurações.
 */
class ConfigurationModel {
  /**
   * Busca todas as configurações do sistema
   * 
   * @returns {Array} Array de objetos com todas as configurações
   */
  static getAll() {
    try {
      const db = dbManager.getDatabase();
      const stmt = db.prepare(`
        SELECT id, key, value, description, updated_at, created_at
        FROM configurations
        ORDER BY key ASC
      `);
      
      return stmt.all();
    } catch (error) {
      console.error('Erro ao buscar todas configurações:', error);
      throw new Error('Falha ao buscar configurações');
    }
  }
  
  /**
   * Busca uma configuração específica por sua chave
   * 
   * @param {string} key - Chave da configuração (ex: 'threshold')
   * @returns {Object|null} Objeto da configuração ou null se não encontrada
   */
  static getByKey(key) {
    try {
      const db = dbManager.getDatabase();
      const stmt = db.prepare(`
        SELECT id, key, value, description, updated_at, created_at
        FROM configurations
        WHERE key = ?
      `);
      
      return stmt.get(key);
    } catch (error) {
      console.error(`Erro ao buscar configuração ${key}:`, error);
      throw new Error('Falha ao buscar configuração');
    }
  }
  
  /**
   * Cria uma nova configuração
   * 
   * @param {Object} config - Dados da configuração
   * @param {string} config.key - Chave única da configuração
   * @param {string} config.value - Valor da configuração
   * @param {string} [config.description] - Descrição opcional
   * @returns {Object} Configuração criada com ID
   * @throws {Error} Se a chave já existe ou dados inválidos
   */
  static create({ key, value, description = null }) {
    try {
      // Validação básica
      if (!key || !value) {
        throw new Error('Key e value são obrigatórios');
      }
      
      const db = dbManager.getDatabase();
      
      // Verifica se a chave já existe
      const existing = this.getByKey(key);
      if (existing) {
        throw new Error(`Configuração com key "${key}" já existe`);
      }
      
      // Insere nova configuração
      const stmt = db.prepare(`
        INSERT INTO configurations (key, value, description)
        VALUES (?, ?, ?)
      `);
      
      const result = stmt.run(key, String(value), description);
      
      // Retorna a configuração criada
      return this.getById(result.lastInsertRowid);
    } catch (error) {
      console.error('Erro ao criar configuração:', error);
      throw error;
    }
  }
  
  /**
   * Atualiza uma configuração existente
   * 
   * @param {string} key - Chave da configuração a atualizar
   * @param {Object} updates - Dados a atualizar
   * @param {string} [updates.value] - Novo valor
   * @param {string} [updates.description] - Nova descrição
   * @returns {Object} Configuração atualizada
   * @throws {Error} Se a configuração não existe
   */
  static update(key, { value, description }) {
    try {
      const db = dbManager.getDatabase();
      
      // Verifica se a configuração existe
      const existing = this.getByKey(key);
      if (!existing) {
        throw new Error(`Configuração com key "${key}" não encontrada`);
      }
      
      // Prepara campos para atualizar
      const updates = [];
      const values = [];
      
      if (value !== undefined) {
        updates.push('value = ?');
        values.push(String(value));
      }
      
      if (description !== undefined) {
        updates.push('description = ?');
        values.push(description);
      }
      
      // Sempre atualiza timestamp
      updates.push('updated_at = CURRENT_TIMESTAMP');
      
      if (updates.length === 1) { // Apenas timestamp
        throw new Error('Nenhum campo para atualizar');
      }
      
      // Adiciona o WHERE parameter
      values.push(key);
      
      // Executa atualização
      const stmt = db.prepare(`
        UPDATE configurations
        SET ${updates.join(', ')}
        WHERE key = ?
      `);
      
      stmt.run(...values);
      
      // Retorna a configuração atualizada
      return this.getByKey(key);
    } catch (error) {
      console.error('Erro ao atualizar configuração:', error);
      throw error;
    }
  }
  
  /**
   * Deleta uma configuração
   * 
   * @param {string} key - Chave da configuração a deletar
   * @returns {boolean} true se deletada, false se não encontrada
   */
  static delete(key) {
    try {
      const db = dbManager.getDatabase();
      
      const stmt = db.prepare('DELETE FROM configurations WHERE key = ?');
      const result = stmt.run(key);
      
      return result.changes > 0;
    } catch (error) {
      console.error('Erro ao deletar configuração:', error);
      throw new Error('Falha ao deletar configuração');
    }
  }
  
  /**
   * Busca uma configuração por ID (método auxiliar)
   * 
   * @param {number} id - ID da configuração
   * @returns {Object|null} Configuração encontrada ou null
   */
  static getById(id) {
    try {
      const db = dbManager.getDatabase();
      const stmt = db.prepare(`
        SELECT id, key, value, description, updated_at, created_at
        FROM configurations
        WHERE id = ?
      `);
      
      return stmt.get(id);
    } catch (error) {
      console.error(`Erro ao buscar configuração por ID ${id}:`, error);
      throw new Error('Falha ao buscar configuração');
    }
  }
  
  /**
   * Busca o valor atual do threshold (método de conveniência)
   * Este é o método usado pelo ESP8266/ESP32
   * 
   * @returns {Object} Objeto com o threshold: { threshold: number }
   */
  static getThreshold() {
    try {
      const config = this.getByKey('threshold');
      
      if (!config) {
        // Retorna valor padrão se não configurado
        return { threshold: 30 };
      }
      
      // Converte valor para número
      return {
        threshold: parseInt(config.value, 10)
      };
    } catch (error) {
      console.error('Erro ao buscar threshold:', error);
      // Em caso de erro, retorna valor padrão seguro
      return { threshold: 30 };
    }
  }
  
  /**
   * Atualiza o valor do threshold (método de conveniência)
   * 
   * @param {number} newValue - Novo valor do threshold (0-100)
   * @returns {Object} Configuração atualizada
   * @throws {Error} Se valor inválido
   */
  static updateThreshold(newValue) {
    try {
      // Validação
      const numValue = parseInt(newValue, 10);
      
      if (isNaN(numValue) || numValue < 0 || numValue > 100) {
        throw new Error('Threshold deve ser um número entre 0 e 100');
      }
      
      return this.update('threshold', {
        value: String(numValue)
      });
    } catch (error) {
      console.error('Erro ao atualizar threshold:', error);
      throw error;
    }
  }
}

export default ConfigurationModel;
