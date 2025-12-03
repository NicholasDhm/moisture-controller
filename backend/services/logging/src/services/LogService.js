import LogModel from '../models/LogModel.js';

class LogService {
  static async createLog(logData) {
    const normalizedData = {
      timestamp: logData.timestamp || Math.floor(Date.now() / 1000),
      humidity: logData.humidity,
      status: logData.status || 'normal',
      actuator: logData.actuator || logData.actuator_state || 'off'
    };

    return LogModel.create(normalizedData);
  }

  static async getLogs(filters = {}) {
    const { limit = 100, offset = 0, status, startDate, endDate } = filters;

    const effectiveLimit = Math.min(parseInt(limit, 10) || 100, 1000);
    const effectiveOffset = parseInt(offset, 10) || 0;

    const logs = LogModel.getAll({
      limit: effectiveLimit,
      offset: effectiveOffset,
      status,
      startDate: startDate ? parseInt(startDate, 10) : null,
      endDate: endDate ? parseInt(endDate, 10) : null
    });

    const total = LogModel.count({
      status,
      startDate: startDate ? parseInt(startDate, 10) : null,
      endDate: endDate ? parseInt(endDate, 10) : null
    });

    return {
      logs,
      pagination: {
        total,
        limit: effectiveLimit,
        offset: effectiveOffset,
        hasMore: total > (effectiveOffset + effectiveLimit)
      }
    };
  }

  static async getLatestLog() {
    return LogModel.getLatest();
  }

  static async getStatistics(options = {}) {
    return LogModel.getStatistics({
      startDate: options.startDate ? parseInt(options.startDate, 10) : null,
      endDate: options.endDate ? parseInt(options.endDate, 10) : null
    });
  }

  static async cleanOldLogs(days) {
    const numDays = parseInt(days, 10);
    if (isNaN(numDays) || numDays < 1) {
      throw new Error('Dias deve ser um numero maior que 0');
    }
    return LogModel.deleteOlderThan(numDays);
  }
}

export default LogService;
