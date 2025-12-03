import ConfigurationModel from '../models/ConfigurationModel.js';

class ConfigurationService {
  static async getAllConfigurations() {
    const configurations = ConfigurationModel.getAll();
    return configurations.map(config => ({
      ...config,
      value: this.parseValue(config.value)
    }));
  }

  static async getConfigurationByKey(key) {
    const config = ConfigurationModel.getByKey(key);
    if (!config) return null;

    return { ...config, value: this.parseValue(config.value) };
  }

  static async getThreshold() {
    try {
      return ConfigurationModel.getThreshold();
    } catch (error) {
      return { threshold: 30 }; // valor padrao em caso de erro
    }
  }

  static async createConfiguration(configData) {
    this.validateConfigurationData(configData);
    const created = ConfigurationModel.create(configData);
    return { ...created, value: this.parseValue(created.value) };
  }

  static async updateConfiguration(key, updates) {
    if (key === 'threshold' && updates.value !== undefined) {
      const numValue = parseInt(updates.value, 10);
      if (isNaN(numValue) || numValue < 0 || numValue > 100) {
        throw new Error('Threshold deve ser um numero entre 0 e 100');
      }
    }

    const updated = ConfigurationModel.update(key, updates);
    return { ...updated, value: this.parseValue(updated.value) };
  }

  static async updateThreshold(newValue) {
    const updated = ConfigurationModel.updateThreshold(newValue);
    return {
      threshold: parseInt(updated.value, 10),
      updated_at: updated.updated_at
    };
  }

  static async deleteConfiguration(key) {
    if (key === 'threshold') {
      throw new Error('Nao e permitido deletar threshold');
    }

    const deleted = ConfigurationModel.delete(key);
    if (!deleted) throw new Error('Configuracao nao encontrada');

    return true;
  }

  static validateConfigurationData(configData) {
    if (!configData.key || typeof configData.key !== 'string') {
      throw new Error('Key e obrigatoria e deve ser string');
    }

    if (configData.value === undefined || configData.value === null) {
      throw new Error('Value e obrigatorio');
    }

    if (!/^[a-z][a-z0-9_]*$/.test(configData.key)) {
      throw new Error('Key deve estar em formato snake_case');
    }
  }

  static parseValue(value) {
    const numValue = Number(value);
    if (!isNaN(numValue) && value.trim() !== '') return numValue;
    if (value.toLowerCase() === 'true') return true;
    if (value.toLowerCase() === 'false') return false;
    return value;
  }
}

export default ConfigurationService;
