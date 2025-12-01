/**
 * ================================================================================
 * DASHBOARD SCREEN - Mobile App
 * ================================================================================
 * 
 * Tela principal do app que exibe:
 * - Última leitura do sensor
 * - Status do sistema
 * - Gráfico de histórico recente
 * 
 * AUTOR: Mobile App UFSC
 * ================================================================================
 */

import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, RefreshControl, Alert } from 'react-native';
import { Card, Title, Paragraph, ActivityIndicator, Button, Chip, Divider } from 'react-native-paper';
import { VictoryChart, VictoryLine, VictoryTheme, VictoryAxis, VictoryScatter } from 'victory-native';
import { useLatestLog, useLogs, useConfig } from '../hooks/useApi';

/**
 * Componente DashboardScreen
 */
const DashboardScreen = () => {
  const [refreshing, setRefreshing] = useState(false);
  
  // Busca último log com auto-refresh a cada 60 segundos
  const { 
    data: latestLog, 
    loading: latestLoading, 
    error: latestError, 
    refetch: refetchLatest 
  } = useLatestLog(true, 60000);
  
  // Busca últimos 20 logs para o gráfico
  const { 
    data: logsData, 
    loading: logsLoading, 
    error: logsError, 
    refetch: refetchLogs 
  } = useLogs({ limit: 20 });
  
  // Busca configuração atual
  const { 
    data: config, 
    loading: configLoading, 
    refetch: refetchConfig 
  } = useConfig();
  
  /**
   * Função para atualizar todos os dados
   */
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refetchLatest(),
        refetchLogs(),
        refetchConfig()
      ]);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível atualizar os dados');
    } finally {
      setRefreshing(false);
    }
  };
  
  /**
   * Prepara dados para o gráfico
   */
  const prepareChartData = () => {
    if (!logsData?.logs || logsData.logs.length === 0) return [];
    
    // Inverte a ordem para mostrar do mais antigo ao mais recente
    const sortedLogs = [...logsData.logs].reverse();
    
    return sortedLogs.map((log, index) => ({
      x: index + 1,
      y: log.humidity,
      timestamp: log.timestamp
    }));
  };
  
  /**
   * Retorna cor baseada no status
   */
  const getStatusColor = (status) => {
    switch (status) {
      case 'critical': return '#F44336';
      case 'low': return '#FF9800';
      case 'normal': return '#4CAF50';
      default: return '#9E9E9E';
    }
  };
  
  /**
   * Retorna texto do status em português
   */
  const getStatusText = (status) => {
    switch (status) {
      case 'critical': return 'Crítico';
      case 'low': return 'Baixo';
      case 'normal': return 'Normal';
      default: return 'Desconhecido';
    }
  };
  
  /**
   * Formata timestamp para data/hora legível
   */
  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleString('pt-BR');
  };
  
  const chartData = prepareChartData();
  const threshold = config?.threshold || 30;
  
  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Card de Última Leitura */}
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.cardTitle}>Última Leitura</Title>
          
          {latestLoading && !latestLog ? (
            <ActivityIndicator animating={true} size="large" style={styles.loader} />
          ) : latestError ? (
            <View style={styles.errorContainer}>
              <Paragraph style={styles.errorText}>{latestError}</Paragraph>
              <Button mode="contained" onPress={refetchLatest} style={styles.retryButton}>
                Tentar Novamente
              </Button>
            </View>
          ) : latestLog ? (
            <>
              {/* Valor de Umidade */}
              <View style={styles.humidityContainer}>
                <Title style={styles.humidityValue}>{latestLog.humidity}%</Title>
                <Paragraph style={styles.humidityLabel}>Umidade do Solo</Paragraph>
              </View>
              
              <Divider style={styles.divider} />
              
              {/* Informações Adicionais */}
              <View style={styles.infoRow}>
                <View style={styles.infoItem}>
                  <Paragraph style={styles.infoLabel}>Status:</Paragraph>
                  <Chip 
                    style={[styles.statusChip, { backgroundColor: getStatusColor(latestLog.status) }]}
                    textStyle={styles.chipText}
                  >
                    {getStatusText(latestLog.status)}
                  </Chip>
                </View>
                
                <View style={styles.infoItem}>
                  <Paragraph style={styles.infoLabel}>Atuador:</Paragraph>
                  <Chip 
                    style={[styles.statusChip, { 
                      backgroundColor: latestLog.actuator_state === 'on' ? '#2196F3' : '#9E9E9E' 
                    }]}
                    textStyle={styles.chipText}
                  >
                    {latestLog.actuator_state === 'on' ? 'Ligado' : 'Desligado'}
                  </Chip>
                </View>
              </View>
              
              <View style={styles.infoRow}>
                <View style={styles.infoItem}>
                  <Paragraph style={styles.infoLabel}>Threshold:</Paragraph>
                  <Paragraph style={styles.infoValue}>{threshold}%</Paragraph>
                </View>
                
                <View style={styles.infoItem}>
                  <Paragraph style={styles.infoLabel}>Horário:</Paragraph>
                  <Paragraph style={styles.infoValue}>
                    {new Date(latestLog.timestamp * 1000).toLocaleTimeString('pt-BR')}
                  </Paragraph>
                </View>
              </View>
            </>
          ) : (
            <Paragraph style={styles.noDataText}>Nenhum dado disponível</Paragraph>
          )}
        </Card.Content>
      </Card>
      
      {/* Card de Gráfico */}
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.cardTitle}>Histórico Recente (Últimas 20 Leituras)</Title>
          
          {logsLoading && !logsData ? (
            <ActivityIndicator animating={true} size="large" style={styles.loader} />
          ) : logsError ? (
            <View style={styles.errorContainer}>
              <Paragraph style={styles.errorText}>{logsError}</Paragraph>
              <Button mode="contained" onPress={refetchLogs} style={styles.retryButton}>
                Tentar Novamente
              </Button>
            </View>
          ) : chartData.length > 0 ? (
            <View style={styles.chartContainer}>
              <VictoryChart 
                theme={VictoryTheme.material}
                height={250}
                padding={{ top: 20, bottom: 40, left: 50, right: 20 }}
              >
                {/* Eixo X */}
                <VictoryAxis
                  label="Leituras"
                  style={{
                    axisLabel: { fontSize: 12, padding: 30 },
                    tickLabels: { fontSize: 10 }
                  }}
                />
                
                {/* Eixo Y */}
                <VictoryAxis
                  dependentAxis
                  label="Umidade (%)"
                  style={{
                    axisLabel: { fontSize: 12, padding: 40 },
                    tickLabels: { fontSize: 10 }
                  }}
                  domain={[0, 100]}
                />
                
                {/* Linha do gráfico */}
                <VictoryLine
                  data={chartData}
                  style={{
                    data: { stroke: "#4CAF50", strokeWidth: 2 },
                  }}
                  interpolation="natural"
                />
                
                {/* Pontos no gráfico */}
                <VictoryScatter
                  data={chartData}
                  size={4}
                  style={{
                    data: { fill: "#4CAF50" }
                  }}
                />
              </VictoryChart>
              
              <Paragraph style={styles.chartLegend}>
                Linha verde: Nível de umidade | Threshold: {threshold}%
              </Paragraph>
            </View>
          ) : (
            <Paragraph style={styles.noDataText}>
              Nenhum dado disponível para exibir no gráfico
            </Paragraph>
          )}
        </Card.Content>
      </Card>
      
      {/* Botão de Refresh Manual */}
      <Button 
        mode="contained" 
        onPress={onRefresh}
        style={styles.refreshButton}
        icon="refresh"
        loading={refreshing}
      >
        Atualizar Dados
      </Button>
    </ScrollView>
  );
};

/**
 * Estilos do componente
 */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    padding: 16,
  },
  card: {
    marginBottom: 16,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 12,
  },
  loader: {
    marginVertical: 20,
  },
  errorContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  errorText: {
    color: '#F44336',
    textAlign: 'center',
    marginBottom: 12,
  },
  retryButton: {
    marginTop: 8,
  },
  humidityContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  humidityValue: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  humidityLabel: {
    fontSize: 16,
    color: '#757575',
    marginTop: 4,
  },
  divider: {
    marginVertical: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 8,
  },
  infoItem: {
    flex: 1,
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 12,
    color: '#757575',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#212121',
  },
  statusChip: {
    marginTop: 4,
  },
  chipText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 12,
  },
  chartContainer: {
    marginTop: 8,
  },
  chartLegend: {
    fontSize: 12,
    color: '#757575',
    textAlign: 'center',
    marginTop: 8,
  },
  noDataText: {
    textAlign: 'center',
    color: '#9E9E9E',
    paddingVertical: 20,
  },
  refreshButton: {
    marginVertical: 16,
  },
});

export default DashboardScreen;
