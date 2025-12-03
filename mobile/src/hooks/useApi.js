import { useState, useEffect, useCallback } from 'react';
import ApiService from '../services/ApiService';

export const useApi = (apiFunction, dependencies = [], immediate = true) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  const execute = useCallback(async (...args) => {
    try {
      setLoading(true);
      setError(null);
      const result = await apiFunction(...args);
      setData(result);
      return result;
    } catch (err) {
      setError(err.message || 'Erro desconhecido');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [apiFunction]);

  useEffect(() => {
    if (immediate) {
      execute();
    }
  }, dependencies);

  return { data, loading, error, execute, refetch: execute };
};

export const useConfig = () => {
  return useApi(() => ApiService.getConfig(), [], true);
};

export const useLogs = (params = {}) => {
  return useApi(() => ApiService.getLogs(params), [JSON.stringify(params)], true);
};

export const useLatestLog = (autoRefresh = false, interval = 60000) => {
  const { data, loading, error, refetch } = useApi(() => ApiService.getLatestLog(), [], true);

  useEffect(() => {
    if (autoRefresh) {
      const intervalId = setInterval(() => refetch(), interval);
      return () => clearInterval(intervalId);
    }
  }, [autoRefresh, interval, refetch]);

  return { data, loading, error, refetch };
};

export const useStatistics = (params = {}) => {
  return useApi(() => ApiService.getStatistics(params), [JSON.stringify(params)], true);
};
