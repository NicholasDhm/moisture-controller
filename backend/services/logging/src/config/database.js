/**
 * ================================================================================
 * DATABASE CONFIGURATION - Logging Service
 * ================================================================================
 * 
 * Gerencia a conexão e inicialização do banco de dados SQLite para logs.
 * 
 * AUTOR: Sistema Backend UFSC
 * ================================================================================
 */

import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Classe DatabaseManager
 * Implementa Singleton para gerenciar conexão com banco de dados
 */
class DatabaseManager {
  constructor() {
    if (DatabaseManager.instance) {
      return DatabaseManager.instance;
    }
    
    this.db = null;
    DatabaseManager.instance = this;
  }
  
  /**
   * Inicializa a conexão com o banco de dados
   * 
   * @param {string} dbPath - Caminho para o arquivo do banco
   * @returns {Database} Instância do banco de dados
   */
  initialize(dbPath) {
    try {
      const databasePath = dbPath || process.env.DATABASE_PATH || join(__dirname, '../../data/logging.db');
      
      const dbDir = dirname(databasePath);
      if (!existsSync(dbDir)) {
        mkdirSync(dbDir, { recursive: true });
        console.log(`✓ Diretório de dados criado: ${dbDir}`);
      }
      
      this.db = new Database(databasePath, {
        verbose: process.env.NODE_ENV === 'development' ? console.log : null
      });
      
      console.log(`✓ Banco de dados conectado: ${databasePath}`);
      
      this.db.pragma('foreign_keys = ON');
      
      this.initializeTables();
      
      return this.db;
    } catch (error) {
      console.error('✗ Erro ao inicializar banco de dados:', error);
      throw error;
    }
  }
  
  /**
   * Cria as tabelas necessárias
   * 
   * TABELA: sensor_logs
   * - id: Identificador único
   * - timestamp: Timestamp do log (pode ser do ESP ou servidor)
   * - humidity: Valor de umidade em porcentagem
   * - status: Status do sistema (normal, low, critical)
   * - actuator_state: Estado do atuador (on, off)
   * - created_at: Timestamp de criação no servidor
   */
  initializeTables() {
    try {
      const createLogsTable = `
        CREATE TABLE IF NOT EXISTS sensor_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          timestamp INTEGER NOT NULL,
          humidity INTEGER NOT NULL,
          status TEXT NOT NULL DEFAULT 'normal',
          actuator_state TEXT NOT NULL DEFAULT 'off',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          CHECK (humidity >= 0 AND humidity <= 100),
          CHECK (status IN ('normal', 'low', 'critical')),
          CHECK (actuator_state IN ('on', 'off'))
        )
      `;
      
      this.db.exec(createLogsTable);
      console.log('✓ Tabela "sensor_logs" verificada/criada');
      
      // Índices para melhorar performance de queries
      this.db.exec('CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON sensor_logs(timestamp DESC)');
      this.db.exec('CREATE INDEX IF NOT EXISTS idx_logs_status ON sensor_logs(status)');
      this.db.exec('CREATE INDEX IF NOT EXISTS idx_logs_created_at ON sensor_logs(created_at DESC)');
      
      console.log('✓ Índices criados');
      
    } catch (error) {
      console.error('✗ Erro ao criar tabelas:', error);
      throw error;
    }
  }
  
  /**
   * Retorna a instância do banco de dados
   * 
   * @returns {Database} Instância do banco
   * @throws {Error} Se não inicializado
   */
  getDatabase() {
    if (!this.db) {
      throw new Error('Banco de dados não foi inicializado. Chame initialize() primeiro.');
    }
    return this.db;
  }
  
  /**
   * Fecha a conexão com o banco de dados
   */
  close() {
    if (this.db) {
      this.db.close();
      console.log('✓ Conexão com banco de dados fechada');
      this.db = null;
    }
  }
}

export default new DatabaseManager();
