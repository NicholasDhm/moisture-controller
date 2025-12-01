/**
 * ================================================================================
 * SISTEMA DE CONTROLE DE UMIDADE DO SOLO
 * Projeto Final - Desenvolvimento de Sistemas Móveis e Embarcados - UFSC
 * ================================================================================
 * 
 * DESCRIÇÃO:
 * Este firmware controla um sistema de irrigação baseado em leitura de sensor
 * de umidade do solo. Conecta-se ao backend via Wi-Fi para:
 * - Buscar parâmetros de configuração (threshold de umidade)
 * - Enviar logs de leitura periodicamente
 * - Controlar atuador (LED/relé) baseado na umidade medida
 * 
 * HARDWARE SUPORTADO:
 * - ESP8266 (NodeMCU, Wemos D1 Mini)
 * - ESP32 (DevKit, WROOM)
 * 
 * COMPONENTES:
 * - Sensor de umidade do solo (analógico)
 * - LED ou Relé como atuador
 * 
 * AUTOR: Sistema Embarcado UFSC
 * DATA: 2025
 * ================================================================================
 */

#include <ESP8266WiFi.h>      // Biblioteca Wi-Fi para ESP8266
#include <ESP8266HTTPClient.h> // Cliente HTTP para ESP8266
#include <WiFiClient.h>        // Cliente Wi-Fi genérico
#include <ArduinoJson.h>       // Biblioteca para manipulação de JSON

// Se estiver usando ESP32, descomente as linhas abaixo e comente as de ESP8266:
// #include <WiFi.h>
// #include <HTTPClient.h>

// ================================================================================
// CONFIGURAÇÕES DE REDE WI-FI
// ================================================================================
// IMPORTANTE: Altere para suas credenciais Wi-Fi
const char* WIFI_SSID = "SEU_WIFI_AQUI";          // Nome da rede Wi-Fi
const char* WIFI_PASSWORD = "SUA_SENHA_AQUI";    // Senha da rede Wi-Fi

// ================================================================================
// CONFIGURAÇÕES DO BACKEND
// ================================================================================
// URL do API Gateway (ajuste conforme seu ambiente)
const char* API_GATEWAY_URL = "http://192.168.1.100:3000"; // IP do computador rodando o backend

// Endpoints da API
const char* CONFIG_ENDPOINT = "/config";  // GET para buscar threshold
const char* LOG_ENDPOINT = "/log";        // POST para enviar dados

// ================================================================================
// CONFIGURAÇÕES DE HARDWARE
// ================================================================================
// Pinos de conexão (ajuste conforme sua montagem)
const int SENSOR_PIN = A0;        // Pino analógico do sensor de umidade
const int ACTUATOR_PIN = D1;      // Pino digital do atuador (LED/Relé)
                                  // Para ESP32, use GPIO numbers (ex: 2, 4, 5)

// ================================================================================
// PARÂMETROS DE OPERAÇÃO
// ================================================================================
const unsigned long READ_INTERVAL = 60000;      // Intervalo de leitura: 60 segundos (1 minuto)
const unsigned long CONFIG_UPDATE_INTERVAL = 300000; // Atualiza config a cada 5 minutos
const int SENSOR_MAX_VALUE = 1023;              // Valor máximo do ADC (10 bits para ESP8266)
                                                // Para ESP32 use 4095 (12 bits)

// ================================================================================
// VARIÁVEIS GLOBAIS
// ================================================================================
int humidityThreshold = 30;          // Threshold padrão: 30% (será atualizado do backend)
unsigned long lastReadTime = 0;      // Timestamp da última leitura do sensor
unsigned long lastConfigUpdate = 0;  // Timestamp da última atualização de config
bool actuatorState = false;          // Estado atual do atuador (false = desligado)

// ================================================================================
// SETUP - INICIALIZAÇÃO DO SISTEMA
// ================================================================================
void setup() {
  // Inicializa comunicação serial para debug
  Serial.begin(115200);
  delay(100);
  
  Serial.println("\n\n================================================================================");
  Serial.println("SISTEMA DE CONTROLE DE UMIDADE DO SOLO");
  Serial.println("UFSC - Sistemas Móveis e Embarcados");
  Serial.println("================================================================================\n");
  
  // Configura os pinos de hardware
  pinMode(ACTUATOR_PIN, OUTPUT);    // Define pino do atuador como saída
  digitalWrite(ACTUATOR_PIN, LOW);  // Garante que inicia desligado
  
  // Conecta à rede Wi-Fi
  connectToWiFi();
  
  // Busca configuração inicial do backend
  fetchConfiguration();
  
  Serial.println("\n✓ Sistema inicializado com sucesso!");
  Serial.println("✓ Iniciando monitoramento de umidade...\n");
}

// ================================================================================
// LOOP PRINCIPAL - EXECUÇÃO CONTÍNUA
// ================================================================================
void loop() {
  unsigned long currentTime = millis();
  
  // Verifica se é hora de atualizar a configuração do backend
  if (currentTime - lastConfigUpdate >= CONFIG_UPDATE_INTERVAL) {
    fetchConfiguration();
    lastConfigUpdate = currentTime;
  }
  
  // Verifica se é hora de fazer nova leitura do sensor
  if (currentTime - lastReadTime >= READ_INTERVAL) {
    // Lê o sensor de umidade
    int humidityPercentage = readMoistureSensor();
    
    // Aplica lógica de controle
    controlActuator(humidityPercentage);
    
    // Envia dados para o backend
    sendDataToBackend(humidityPercentage);
    
    lastReadTime = currentTime;
  }
  
  // Pequeno delay para não sobrecarregar o processador
  delay(100);
}

// ================================================================================
// FUNÇÃO: CONECTAR AO WI-FI
// ================================================================================
/**
 * Estabelece conexão com a rede Wi-Fi configurada.
 * Tenta reconectar automaticamente em caso de falha.
 */
void connectToWiFi() {
  Serial.print("Conectando ao Wi-Fi: ");
  Serial.println(WIFI_SSID);
  
  // Inicia a conexão Wi-Fi
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  WiFi.mode(WIFI_STA); // Modo Station (cliente)
  
  int attemptCount = 0;
  const int MAX_ATTEMPTS = 30; // 30 segundos de timeout
  
  // Aguarda conexão (máximo 30 segundos)
  while (WiFi.status() != WL_CONNECTED && attemptCount < MAX_ATTEMPTS) {
    delay(1000);
    Serial.print(".");
    attemptCount++;
  }
  
  // Verifica se conectou com sucesso
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n✓ Wi-Fi conectado com sucesso!");
    Serial.print("✓ Endereço IP: ");
    Serial.println(WiFi.localIP());
    Serial.print("✓ Intensidade do sinal: ");
    Serial.print(WiFi.RSSI());
    Serial.println(" dBm\n");
  } else {
    Serial.println("\n✗ Falha na conexão Wi-Fi!");
    Serial.println("✗ Verifique as credenciais e tente novamente.\n");
    // Em produção, você pode adicionar retry automático ou modo AP para configuração
  }
}

// ================================================================================
// FUNÇÃO: LER SENSOR DE UMIDADE
// ================================================================================
/**
 * Lê o sensor de umidade do solo e converte para porcentagem.
 * 
 * IMPORTANTE: A conversão depende do tipo de sensor:
 * - Sensores capacitivos: valores altos = seco, valores baixos = úmido
 * - Sensores resistivos: valores altos = úmido, valores baixos = seco
 * 
 * Esta implementação assume sensor capacitivo (mais comum).
 * Ajuste a lógica se necessário.
 * 
 * @return Porcentagem de umidade (0-100%)
 */
int readMoistureSensor() {
  // Faz múltiplas leituras para estabilizar o valor
  const int NUM_READINGS = 10;
  long sum = 0;
  
  for (int i = 0; i < NUM_READINGS; i++) {
    sum += analogRead(SENSOR_PIN);
    delay(10); // Pequeno delay entre leituras
  }
  
  // Calcula média das leituras
  int averageReading = sum / NUM_READINGS;
  
  // Converte para porcentagem
  // Para sensor capacitivo típico:
  // - Ar (seco): ~600-1023
  // - Água (úmido): ~200-400
  // Valores de calibração (ajuste conforme seu sensor específico):
  const int DRY_VALUE = 1023;   // Valor quando completamente seco
  const int WET_VALUE = 300;    // Valor quando completamente úmido
  
  // Mapeia para porcentagem (0% = seco, 100% = úmido)
  int humidityPercentage = map(averageReading, DRY_VALUE, WET_VALUE, 0, 100);
  
  // Limita entre 0 e 100
  humidityPercentage = constrain(humidityPercentage, 0, 100);
  
  // Log para debug
  Serial.println("┌─────────────────────────────────────");
  Serial.println("│ LEITURA DO SENSOR");
  Serial.println("├─────────────────────────────────────");
  Serial.print("│ Valor bruto: ");
  Serial.println(averageReading);
  Serial.print("│ Umidade: ");
  Serial.print(humidityPercentage);
  Serial.println("%");
  Serial.print("│ Threshold: ");
  Serial.print(humidityThreshold);
  Serial.println("%");
  Serial.println("└─────────────────────────────────────\n");
  
  return humidityPercentage;
}

// ================================================================================
// FUNÇÃO: CONTROLAR ATUADOR
// ================================================================================
/**
 * Controla o atuador (LED/Relé) baseado na umidade medida.
 * 
 * LÓGICA:
 * - Se umidade < threshold: LIGA atuador (precisa irrigar)
 * - Se umidade >= threshold: DESLIGA atuador (umidade adequada)
 * 
 * @param currentHumidity Umidade atual em porcentagem
 */
void controlActuator(int currentHumidity) {
  bool shouldActivate = currentHumidity < humidityThreshold;
  
  // Atualiza estado do atuador apenas se houve mudança
  if (shouldActivate != actuatorState) {
    actuatorState = shouldActivate;
    digitalWrite(ACTUATOR_PIN, actuatorState ? HIGH : LOW);
    
    Serial.println("┌─────────────────────────────────────");
    Serial.println("│ MUDANÇA DE ESTADO DO ATUADOR");
    Serial.println("├─────────────────────────────────────");
    Serial.print("│ Novo estado: ");
    Serial.println(actuatorState ? "LIGADO (irrigando)" : "DESLIGADO");
    Serial.print("│ Motivo: Umidade ");
    Serial.print(currentHumidity);
    Serial.print("% ");
    Serial.print(shouldActivate ? "<" : ">=");
    Serial.print(" Threshold ");
    Serial.print(humidityThreshold);
    Serial.println("%");
    Serial.println("└─────────────────────────────────────\n");
  }
}

// ================================================================================
// FUNÇÃO: BUSCAR CONFIGURAÇÃO DO BACKEND
// ================================================================================
/**
 * Faz requisição GET para buscar o threshold de umidade configurado no backend.
 * Formato esperado do JSON: {"threshold": 30}
 */
void fetchConfiguration() {
  // Verifica conexão Wi-Fi
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("✗ Wi-Fi desconectado. Tentando reconectar...");
    connectToWiFi();
    return;
  }
  
  Serial.println("→ Buscando configuração do backend...");
  
  WiFiClient client;
  HTTPClient http;
  
  // Monta a URL completa
  String url = String(API_GATEWAY_URL) + String(CONFIG_ENDPOINT);
  
  // Inicia requisição HTTP
  http.begin(client, url);
  http.addHeader("Content-Type", "application/json");
  
  // Faz requisição GET
  int httpResponseCode = http.GET();
  
  // Processa resposta
  if (httpResponseCode == 200) {
    String response = http.getString();
    
    // Parse do JSON
    StaticJsonDocument<200> doc;
    DeserializationError error = deserializeJson(doc, response);
    
    if (!error) {
      // Extrai o threshold do JSON
      int newThreshold = doc["threshold"] | humidityThreshold; // Usa valor atual como padrão
      
      if (newThreshold != humidityThreshold) {
        Serial.println("✓ Configuração atualizada!");
        Serial.print("  Threshold anterior: ");
        Serial.print(humidityThreshold);
        Serial.println("%");
        Serial.print("  Novo threshold: ");
        Serial.print(newThreshold);
        Serial.println("%\n");
        
        humidityThreshold = newThreshold;
      } else {
        Serial.println("✓ Configuração verificada (sem mudanças)\n");
      }
    } else {
      Serial.print("✗ Erro ao fazer parse do JSON: ");
      Serial.println(error.c_str());
    }
  } else {
    Serial.print("✗ Erro HTTP ao buscar config: ");
    Serial.println(httpResponseCode);
    Serial.println("  (Usando threshold atual)");
  }
  
  http.end();
}

// ================================================================================
// FUNÇÃO: ENVIAR DADOS PARA O BACKEND
// ================================================================================
/**
 * Envia dados de leitura do sensor para o backend via POST.
 * 
 * Formato do JSON enviado:
 * {
 *   "timestamp": 1234567890,
 *   "humidity": 45,
 *   "status": "normal"
 * }
 * 
 * @param humidity Valor de umidade em porcentagem
 */
void sendDataToBackend(int humidity) {
  // Verifica conexão Wi-Fi
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("✗ Wi-Fi desconectado. Dados não enviados.");
    return;
  }
  
  Serial.println("→ Enviando dados para o backend...");
  
  WiFiClient client;
  HTTPClient http;
  
  // Monta a URL completa
  String url = String(API_GATEWAY_URL) + String(LOG_ENDPOINT);
  
  // Prepara o JSON com os dados
  StaticJsonDocument<200> doc;
  doc["timestamp"] = millis() / 1000; // Timestamp em segundos desde inicialização
  doc["humidity"] = humidity;
  
  // Define status baseado no threshold
  if (humidity < humidityThreshold - 10) {
    doc["status"] = "critical";  // Crítico: muito abaixo do threshold
  } else if (humidity < humidityThreshold) {
    doc["status"] = "low";       // Baixo: abaixo do threshold
  } else {
    doc["status"] = "normal";    // Normal: acima do threshold
  }
  
  // Adiciona estado do atuador
  doc["actuator"] = actuatorState ? "on" : "off";
  
  // Serializa JSON para string
  String jsonPayload;
  serializeJson(doc, jsonPayload);
  
  // Inicia requisição HTTP POST
  http.begin(client, url);
  http.addHeader("Content-Type", "application/json");
  
  // Envia requisição
  int httpResponseCode = http.POST(jsonPayload);
  
  // Processa resposta
  if (httpResponseCode == 200 || httpResponseCode == 201) {
    Serial.println("✓ Dados enviados com sucesso!");
    Serial.print("  Payload: ");
    Serial.println(jsonPayload);
  } else {
    Serial.print("✗ Erro ao enviar dados. HTTP Code: ");
    Serial.println(httpResponseCode);
    if (httpResponseCode > 0) {
      Serial.print("  Resposta: ");
      Serial.println(http.getString());
    }
  }
  
  Serial.println();
  http.end();
}

// ================================================================================
// FIM DO CÓDIGO
// ================================================================================
