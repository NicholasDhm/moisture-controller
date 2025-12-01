/**
 * ================================================================================
 * DATABASE CONFIGURATION - Control Service
 * ================================================================================
 * 
 * Gerencia a conexão e inicialização do banco de dados SQLite.
 * Responsável por criar as tabelas necessárias se não existirem.
 * 
 * ESCOLHA DO SQLITE:
 * - Leve e sem necessidade de servidor separado
 * - Ideal para projetos acadêmicos e MVPs
 * - Fácil backup (apenas um arquivo)
 * - Suficiente para aplicações IoT de pequeno/médio porte
 * 
 * AUTOR: Sistema Backend UFSC
 * ================================================================================
 */

import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';

// Obtém o diretório do módulo atual (necessário para ES Modules)
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Classe DatabaseManager
 * 
 * Implementa o padrão Singleton para garantir uma única instância
 * da conexão com o banco de dados em toda a aplicação.
 */
class DatabaseManager {
  constructor() {
    // Garante que é singleton
    if (DatabaseManager.instance) {
      return DatabaseManager.instance;
    }
    
    this.db = null;
    DatabaseManager.instance = this;
  }
  
  /**
   * Inicializa a conexão com o banco de dados
   * 
   * @param {string} dbPath - Caminho para o arquivo do banco de dados
   * @returns {Database} Instância do banco de dados
   */
  initialize(dbPath) {
    try {
      // Define caminho padrão se não fornecido
      const databasePath = dbPath || process.env.DATABASE_PATH || join(__dirname, '../../data/control.db');
      
      // Cria diretório se não existir
      const dbDir = dirname(databasePath);
      if (!existsSync(dbDir)) {
        mkdirSync(dbDir, { recursive: true });
        console.log(`✓ Diretório de dados criado: ${dbDir}`);
      }
      
      // Cria/abre conexão com o banco
      this.db = new Database(databasePath, {
        verbose: process.env.NODE_ENV === 'development' ? console.log : null
      });
      
      console.log(`✓ Banco de dados conectado: ${databasePath}`);
      
      // Habilita chaves estrangeiras (por padrão está desabilitado no SQLite)
      this.db.pragma('foreign_keys = ON');
      
      // Inicializa as tabelas
      this.initializeTables();
      
      return this.db;
    } catch (error) {
      console.error('✗ Erro ao inicializar banco de dados:', error);
      throw error;
    }
  }
  
  /**
   * Cria as tabelas necessárias se não existirem
   * 
   * TABELA: configurations
   * - id: Identificador único (INTEGER PRIMARY KEY)
   * - key: Nome da configuração (TEXT UNIQUE) - ex: "threshold"
   * - value: Valor da configuração (TEXT) - armazenamos como texto para flexibilidade
   * - description: Descrição da configuração (TEXT)
   * - updated_at: Timestamp da última atualização (DATETIME)
   * - created_at: Timestamp de criação (DATETIME)
   */
  initializeTables() {
    try {
      // Cria tabela de configurações
      const createConfigTable = `
        CREATE TABLE IF NOT EXISTS configurations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          key TEXT NOT NULL UNIQUE,
          value TEXT NOT NULL,
          description TEXT,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `;
      
      this.db.exec(createConfigTable);
      console.log('✓ Tabela "configurations" verificada/criada');
      
      // Insere configuração padrão se não existir
      const checkDefault = this.db.prepare('SELECT COUNT(*) as count FROM configurations WHERE key = ?').get('threshold');
      
      if (checkDefault.count === 0) {
        const insertDefault = this.db.prepare(`
          INSERT INTO configurations (key, value, description)
          VALUES (?, ?, ?)
        `);
        
        insertDefault.run(
          'threshold',
          '30',
          'Threshold de umidade do solo em porcentagem. Abaixo deste valor, o atuador é acionado.'
        );
        
        console.log('✓ Configuração padrão inserida: threshold = 30%');
      }
      
      // Cria índice para melhor performance em buscas por key
      this.db.exec('CREATE INDEX IF NOT EXISTS idx_config_key ON configurations(key)');
      
    } catch (error) {
      console.error('✗ Erro ao criar tabelas:', error);
      throw error;
    }
  }
  
  /**
   * Retorna a instância do banco de dados
   * 
   * @returns {Database} Instância do banco de dados
   * @throws {Error} Se o banco não foi inicializado
   */
  getDatabase() {
    if (!this.db) {
      throw new Error('Banco de dados não foi inicializado. Chame initialize() primeiro.');
    }
    return this.db;
  }
  
  /**
   * Fecha a conexão com o banco de dados
   * Importante chamar antes de encerrar a aplicação
   */
  close() {
    if (this.db) {
      this.db.close();
      console.log('✓ Conexão com banco de dados fechada');
      this.db = null;
    }
  }
}

// Exporta instância única (Singleton)
export default new DatabaseManager();
