import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, Alert } from 'react-native';
import { Card, Title, Paragraph, Button, ActivityIndicator, Text, HelperText, IconButton, TextInput } from 'react-native-paper';
import { useConfig } from '../hooks/useApi';
import ApiService from '../services/ApiService';

const ConfigScreen = () => {
  const [threshold, setThreshold] = useState(30);
  const [saving, setSaving] = useState(false);
  
  // Busca configuração atual
  const { data: config, loading, error, refetch } = useConfig();
  
  useEffect(() => {
    if (config?.threshold !== undefined) {
      setThreshold(config.threshold);
    }
  }, [config]);
  
  const handleSave = async () => {
    try {
      setSaving(true);
      
      await ApiService.updateConfig(threshold);
      
      Alert.alert(
        'Sucesso',
        `Threshold atualizado para ${threshold}%`,
        [{ text: 'OK', onPress: () => refetch() }]
      );
    } catch (error) {
      Alert.alert(
        'Erro',
        error.message || 'Não foi possível atualizar a configuração',
        [{ text: 'OK' }]
      );
    } finally {
      setSaving(false);
    }
  };
  
  const handleCancel = () => {
    if (config?.threshold !== undefined) {
      setThreshold(config.threshold);
    }
  };
  
  const hasChanged = config?.threshold !== undefined && config.threshold !== threshold;
  
  const getHumidityDescription = (value) => {
    if (value < 20) return 'Muito Seco';
    if (value < 40) return 'Seco';
    if (value < 60) return 'Moderado';
    if (value < 80) return 'Úmido';
    return 'Muito Úmido';
  };
  
  const getThresholdColor = (value) => {
    if (value < 30) return '#F44336';
    if (value < 50) return '#FF9800';
    return '#4CAF50';
  };
  
  return (
    <ScrollView style={styles.container}>
      {/* Card de Configuração */}
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.cardTitle}>Threshold de Umidade</Title>
          <Paragraph style={styles.description}>
            Defina o nível mínimo de umidade do solo. Quando a umidade cair abaixo deste valor,
            o sistema acionará automaticamente o atuador (bomba/irrigação).
          </Paragraph>
          
          {loading && !config ? (
            <ActivityIndicator animating={true} size="large" style={styles.loader} />
          ) : error ? (
            <View style={styles.errorContainer}>
              <Paragraph style={styles.errorText}>{error}</Paragraph>
              <Button mode="contained" onPress={refetch} style={styles.retryButton}>
                Tentar Novamente
              </Button>
            </View>
          ) : (
            <>
              {/* Valor Atual */}
              <View style={styles.valueContainer}>
                <Text style={[styles.valueText, { color: getThresholdColor(threshold) }]}>
                  {threshold}%
                </Text>
                <Text style={styles.descriptionText}>
                  {getHumidityDescription(threshold)}
                </Text>
              </View>
              
              {/* Threshold Control */}
              <View style={styles.sliderContainer}>
                <View style={styles.controlRow}>
                  <IconButton
                    icon="minus-circle"
                    iconColor="#4CAF50"
                    size={40}
                    onPress={() => setThreshold(Math.max(0, threshold - 5))}
                    disabled={threshold <= 0}
                  />
                  <View style={styles.inputContainer}>
                    <View style={styles.numberContainer}>
                      <TextInput
                        style={styles.thresholdInput}
                        value={String(threshold)}
                        onChangeText={(text) => {
                          const num = parseInt(text, 10);
                          if (!isNaN(num) && num >= 0 && num <= 100) {
                            setThreshold(num);
                          } else if (text === '') {
                            setThreshold(0);
                          }
                        }}
                        keyboardType="numeric"
                        mode="flat"
                        underlineColor="transparent"
                        activeUnderlineColor="transparent"
                      />
                    </View>
                    <View style={styles.percentContainer}>
                      <Text style={styles.percentSymbol}>%</Text>
                    </View>
                  </View>
                  <IconButton
                    icon="plus-circle"
                    iconColor="#4CAF50"
                    size={40}
                    onPress={() => setThreshold(Math.min(100, threshold + 5))}
                    disabled={threshold >= 100}
                  />
                </View>

                {/* Quick presets */}
                <View style={styles.presetRow}>
                  {[20, 30, 40, 50].map((value) => (
                    <Button
                      key={value}
                      mode={threshold === value ? "contained" : "outlined"}
                      compact
                      style={styles.presetButton}
                      onPress={() => setThreshold(value)}
                    >
                      {value}%
                    </Button>
                  ))}
                </View>
              </View>
              
              {/* Informações Adicionais */}
              <Card style={styles.infoCard}>
                <Card.Content>
                  <Title style={styles.infoTitle}>Como Funciona?</Title>
                  <Paragraph style={styles.infoParagraph}>
                    • <Text style={styles.boldText}>Abaixo do threshold:</Text> O atuador será LIGADO
                  </Paragraph>
                  <Paragraph style={styles.infoParagraph}>
                    • <Text style={styles.boldText}>Acima do threshold:</Text> O atuador será DESLIGADO
                  </Paragraph>
                  <Paragraph style={styles.infoParagraph}>
                    • <Text style={styles.boldText}>Valor recomendado:</Text> 30-40% para a maioria das plantas
                  </Paragraph>
                </Card.Content>
              </Card>
              
              {/* Indicador de mudança */}
              {hasChanged && (
                <HelperText type="info" visible={true} style={styles.helperText}>
                  Você tem alterações não salvas
                </HelperText>
              )}
              
              {/* Botões de Ação */}
              <View style={styles.buttonContainer}>
                <Button
                  mode="outlined"
                  onPress={handleCancel}
                  style={[styles.button, styles.cancelButton]}
                  disabled={!hasChanged || saving}
                >
                  Cancelar
                </Button>
                
                <Button
                  mode="contained"
                  onPress={handleSave}
                  style={[styles.button, styles.saveButton]}
                  loading={saving}
                  disabled={!hasChanged || saving}
                >
                  Salvar
                </Button>
              </View>
              
              {/* Configuração Atual Salva */}
              {config?.threshold !== undefined && (
                <View style={styles.currentConfigContainer}>
                  <Text style={styles.currentConfigLabel}>Configuração Atual (Salva):</Text>
                  <Text style={styles.currentConfigValue}>{config.threshold}%</Text>
                </View>
              )}
            </>
          )}
        </Card.Content>
      </Card>
      
      {/* Card de Informações sobre a API */}
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.cardTitle}>Informações de Conexão</Title>
          <Paragraph style={styles.apiInfo}>
            <Text style={styles.boldText}>API Gateway:</Text>{'\n'}
            {ApiService.getBaseUrl()}
          </Paragraph>
          <Paragraph style={styles.apiInfo}>
            <Text style={styles.boldText}>Endpoint:</Text>{'\n'}
            POST /config
          </Paragraph>
          <Button
            mode="outlined"
            onPress={refetch}
            style={styles.testConnectionButton}
            icon="lan-connect"
          >
            Testar Conexão
          </Button>
        </Card.Content>
      </Card>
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
  description: {
    fontSize: 14,
    color: '#757575',
    lineHeight: 20,
    marginBottom: 20,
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
  valueContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  valueText: {
    fontSize: 64,
    fontWeight: 'bold',
  },
  descriptionText: {
    fontSize: 16,
    color: '#757575',
    marginTop: 8,
  },
  sliderContainer: {
    marginVertical: 20,
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#4CAF50',
    borderRadius: 8,
    width: 100,
    height: 50,
  },
  numberContainer: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  thresholdInput: {
    backgroundColor: 'transparent',
    fontSize: 18,
    textAlign: 'right',
    height: 45,
    paddingRight: 0,
    marginRight: 0,
  },
  percentContainer: {
    width: 25,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  percentSymbol: {
    fontSize: 18,
    fontWeight: '600',
    color: '#424242',
  },
  presetRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
    gap: 8,
  },
  presetButton: {
    minWidth: 60,
  },
  infoCard: {
    backgroundColor: '#E8F5E9',
    marginVertical: 16,
    elevation: 0,
  },
  infoTitle: {
    fontSize: 16,
    color: '#2E7D32',
    marginBottom: 8,
  },
  infoParagraph: {
    fontSize: 13,
    color: '#424242',
    lineHeight: 20,
    marginVertical: 4,
  },
  boldText: {
    fontWeight: 'bold',
  },
  helperText: {
    fontSize: 12,
    textAlign: 'center',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  button: {
    flex: 1,
    marginHorizontal: 4,
  },
  cancelButton: {
    borderColor: '#9E9E9E',
  },
  saveButton: {
    backgroundColor: '#4CAF50',
  },
  currentConfigContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  currentConfigLabel: {
    fontSize: 13,
    color: '#757575',
  },
  currentConfigValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  apiInfo: {
    fontSize: 13,
    color: '#616161',
    marginVertical: 8,
    lineHeight: 20,
  },
  testConnectionButton: {
    marginTop: 12,
  },
});

export default ConfigScreen;
