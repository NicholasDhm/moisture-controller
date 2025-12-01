/**
 * ================================================================================
 * USE API HOOK - Mobile App
 * ================================================================================
 * 
 * Hook personalizado para gerenciar chamadas à API.
 * Implementa loading states, error handling e data caching.
 * 
 * AUTOR: Mobile App UFSC
 * ================================================================================
 */

import { useState, useEffect, useCallback } from 'react';
import ApiService from '../services/ApiService';

/**
 * Hook para buscar dados da API
 * 
 * @param {Function} apiFunction - Função da API a ser chamada
 * @param {Array} dependencies - Dependências para reexecutar
 * @param {boolean} immediate - Se deve executar imediatamente
 * @returns {Object} { data, loading, error, refetch }
 */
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
  
  return {
    data,
    loading,
    error,
    execute,
    refetch: execute
  };
};

/**
 * Hook para buscar configuração
 */
export const useConfig = () => {
  return useApi(() => ApiService.getConfig(), [], true);
};

/**
 * Hook para buscar logs
 */
export const useLogs = (params = {}) => {
  return useApi(() => ApiService.getLogs(params), [JSON.stringify(params)], true);
};

/**
 * Hook para buscar último log
 */
export const useLatestLog = (autoRefresh = false, interval = 60000) => {
  const { data, loading, error, refetch } = useApi(
    () => ApiService.getLatestLog(),
    [],
    true
  );
  
  useEffect(() => {
    if (autoRefresh) {
      const intervalId = setInterval(() => {
        refetch();
      }, interval);
      
      return () => clearInterval(intervalId);
    }
  }, [autoRefresh, interval, refetch]);
  
  return { data, loading, error, refetch };
};

/**
 * Hook para buscar estatísticas
 */
export const useStatistics = (params = {}) => {
  return useApi(() => ApiService.getStatistics(params), [JSON.stringify(params)], true);
};
