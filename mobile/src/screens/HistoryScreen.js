import React, { useState } from 'react';
import { StyleSheet, View, ScrollView, FlatList, RefreshControl } from 'react-native';
import { Card, Title, Paragraph, List, Chip, ActivityIndicator, Button, Divider } from 'react-native-paper';
import { useLogs, useStatistics } from '../hooks/useApi';

const HistoryScreen = () => {
  const [refreshing, setRefreshing] = useState(false);
  const [limit] = useState(50);
  
  // Busca logs
  const { 
    data: logsData, 
    loading: logsLoading, 
    error: logsError, 
    refetch: refetchLogs 
  } = useLogs({ limit });
  
  // Busca estatísticas
  const { 
    data: stats, 
    loading: statsLoading, 
    refetch: refetchStats 
  } = useStatistics();
  
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchLogs(), refetchStats()]);
    } finally {
      setRefreshing(false);
    }
  };
  
  const getStatusColor = (status) => {
    switch (status) {
      case 'critical': return '#F44336';
      case 'low': return '#FF9800';
      case 'normal': return '#4CAF50';
      default: return '#9E9E9E';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'critical': return 'Crítico';
      case 'low': return 'Baixo';
      case 'normal': return 'Normal';
      default: return status;
    }
  };
  
  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleString('pt-BR');
  };
  
  const renderLogItem = ({ item }) => (
    <Card style={styles.logCard}>
      <Card.Content style={styles.logCardContent}>
        <View style={styles.logLeft}>
          <List.Icon icon="water" color={getStatusColor(item.status)} />
        </View>
        <View style={styles.logCenter}>
          <Paragraph style={styles.logTitle}>{item.humidity}% de umidade</Paragraph>
          <Paragraph style={styles.logDate}>{formatTimestamp(item.timestamp)}</Paragraph>
        </View>
        <View style={styles.logRight}>
          <Chip
            style={[styles.statusChipItem, { backgroundColor: getStatusColor(item.status) }]}
            textStyle={styles.chipTextItem}
          >
            {getStatusLabel(item.status)}
          </Chip>
          <Chip
            style={[styles.actuatorChip, {
              backgroundColor: item.actuator_state === 'on' ? '#2196F3' : '#757575',
            }]}
            textStyle={styles.chipTextItem}
          >
            {item.actuator_state === 'on' ? 'Ligado' : 'Deslig.'}
          </Chip>
        </View>
      </Card.Content>
    </Card>
  );
  
  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Card de Estatísticas */}
      {stats && (
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.cardTitle}>Estatísticas Gerais</Title>
            
            {statsLoading && !stats ? (
              <ActivityIndicator animating={true} size="small" />
            ) : (
              <>
                <View style={styles.statsGrid}>
                  <View style={styles.statItem}>
                    <Paragraph style={styles.statLabel}>Total de Logs</Paragraph>
                    <Title style={styles.statValue}>{stats.total_logs}</Title>
                  </View>
                  
                  <View style={styles.statItem}>
                    <Paragraph style={styles.statLabel}>Média</Paragraph>
                    <Title style={styles.statValue}>{stats.avg_humidity?.toFixed(1)}%</Title>
                  </View>
                </View>
                
                <View style={styles.statsGrid}>
                  <View style={styles.statItem}>
                    <Paragraph style={styles.statLabel}>Mínima</Paragraph>
                    <Title style={styles.statValue}>{stats.min_humidity}%</Title>
                  </View>
                  
                  <View style={styles.statItem}>
                    <Paragraph style={styles.statLabel}>Máxima</Paragraph>
                    <Title style={styles.statValue}>{stats.max_humidity}%</Title>
                  </View>
                </View>
                
                <Divider style={styles.divider} />
                
                <Title style={styles.subTitle}>Distribuição por Status</Title>
                <View style={styles.statusGrid}>
                  <View style={styles.statusItem}>
                    <Chip style={[styles.statusChip, { backgroundColor: '#4CAF50' }]} textStyle={styles.chipText}>
                      Normal: {stats.status_distribution?.normal || 0}
                    </Chip>
                  </View>
                  <View style={styles.statusItem}>
                    <Chip style={[styles.statusChip, { backgroundColor: '#FF9800' }]} textStyle={styles.chipText}>
                      Baixo: {stats.status_distribution?.low || 0}
                    </Chip>
                  </View>
                  <View style={styles.statusItem}>
                    <Chip style={[styles.statusChip, { backgroundColor: '#F44336' }]} textStyle={styles.chipText}>
                      Crítico: {stats.status_distribution?.critical || 0}
                    </Chip>
                  </View>
                </View>
              </>
            )}
          </Card.Content>
        </Card>
      )}
      
      {/* Lista de Logs */}
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.cardTitle}>Histórico de Leituras</Title>
          <Paragraph style={styles.subtitle}>
            Últimas {limit} leituras registradas
          </Paragraph>
          
          {logsLoading && !logsData ? (
            <ActivityIndicator animating={true} size="large" style={styles.loader} />
          ) : logsError ? (
            <View style={styles.errorContainer}>
              <Paragraph style={styles.errorText}>{logsError}</Paragraph>
              <Button mode="contained" onPress={refetchLogs} style={styles.retryButton}>
                Tentar Novamente
              </Button>
            </View>
          ) : logsData?.logs && logsData.logs.length > 0 ? (
            <FlatList
              data={logsData.logs}
              renderItem={renderLogItem}
              keyExtractor={(item) => item.id.toString()}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
              ListFooterComponent={
                logsData.pagination?.hasMore ? (
                  <Paragraph style={styles.moreDataText}>
                    Mostrando {logsData.logs.length} de {logsData.pagination.total} registros
                  </Paragraph>
                ) : null
              }
            />
          ) : (
            <Paragraph style={styles.noDataText}>
              Nenhum log encontrado
            </Paragraph>
          )}
        </Card.Content>
      </Card>
      
      {/* Botão de Refresh */}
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
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13,
    color: '#757575',
    marginBottom: 16,
  },
  subTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#424242',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 8,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  statLabel: {
    fontSize: 13,
    color: '#757575',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  divider: {
    marginVertical: 16,
  },
  statusGrid: {
    marginVertical: 8,
  },
  statusItem: {
    marginVertical: 4,
  },
  statusChip: {
    alignSelf: 'flex-start',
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
  logCard: {
    elevation: 1,
    marginVertical: 4,
  },
  logCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  logLeft: {
    marginRight: 8,
  },
  logCenter: {
    flex: 1,
  },
  logTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 2,
  },
  logDate: {
    fontSize: 12,
    color: '#757575',
  },
  logRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  statusChipItem: {
    marginBottom: 4,
  },
  actuatorChip: {
  },
  chipTextItem: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  noDataText: {
    textAlign: 'center',
    color: '#9E9E9E',
    paddingVertical: 20,
  },
  moreDataText: {
    textAlign: 'center',
    color: '#757575',
    fontSize: 12,
    marginTop: 16,
  },
  refreshButton: {
    marginVertical: 16,
  },
});

export default HistoryScreen;
