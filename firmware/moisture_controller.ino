// Monitor de Plantas - ESP8266
// Threshold controlado pelo App Mobile

#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClient.h>
#include <ArduinoJson.h>

// Configuracoes de rede
const char* WIFI_SSID = "INTELBRAS";
const char* WIFI_PASSWORD = "marilagoa";
const char* SERVER_URL = "http://192.168.1.143:3000";

// Intervalos
const unsigned long INTERVALO_LEITURA = 1000;   // 1s
const unsigned long INTERVALO_CONFIG = 10000;   // 10s

// Pinos
#define SENSOR_UMIDADE A0
#define LED_VERMELHO D5
#define LED_AZUL D6
#define BOTAO_IRRIGAR D7
#define LED_VERDE D9

// Variaveis globais
int umidade = 0;
int threshold = 30;
bool irrigando = false;
bool botao_anterior = HIGH;
unsigned long ultima_leitura = 0;
unsigned long ultima_config = 0;

WiFiClient wifiClient;

void setup() {
  Serial.begin(9600);
  Serial.println("\n== MONITOR DE PLANTAS ==\n");

  pinMode(LED_VERDE, OUTPUT);
  pinMode(LED_VERMELHO, OUTPUT);
  pinMode(LED_AZUL, OUTPUT);
  pinMode(BOTAO_IRRIGAR, INPUT_PULLUP);

  testarLEDs();
  conectarWiFi();

  if (WiFi.status() == WL_CONNECTED) {
    buscarConfig();
  }

  Serial.println("Sistema pronto!\n");
}

void loop() {
  unsigned long agora = millis();

  if (WiFi.status() != WL_CONNECTED) {
    conectarWiFi();
  }

  lerSensor();
  verificarBotao();
  atualizarLEDs();

  if (agora - ultima_leitura >= INTERVALO_LEITURA) {
    enviarLog();
    ultima_leitura = agora;
  }

  if (agora - ultima_config >= INTERVALO_CONFIG) {
    buscarConfig();
    ultima_config = agora;
  }

  delay(100);
}

void conectarWiFi() {
  Serial.print("Conectando WiFi");
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int tentativas = 0;
  while (WiFi.status() != WL_CONNECTED && tentativas < 30) {
    delay(500);
    Serial.print(".");
    tentativas++;
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("Falha WiFi!");
  }
}

void buscarConfig() {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  http.begin(wifiClient, String(SERVER_URL) + "/config");
  http.setTimeout(5000);

  int httpCode = http.GET();
  if (httpCode == 200) {
    StaticJsonDocument<200> doc;
    deserializeJson(doc, http.getString());
    int novo = doc["threshold"];
    if (novo != threshold) {
      threshold = novo;
      Serial.print("Threshold: ");
      Serial.println(threshold);
    }
  }
  http.end();
}

void enviarLog() {
  if (WiFi.status() != WL_CONNECTED) return;

  // Define status baseado no threshold
  String status;
  if (umidade >= threshold) status = "normal";
  else if (umidade >= threshold / 2) status = "low";
  else status = "critical";

  StaticJsonDocument<200> doc;
  doc["humidity"] = umidade;
  doc["status"] = status;
  doc["actuator"] = irrigando ? "on" : "off";

  String json;
  serializeJson(doc, json);

  Serial.print("Umidade: ");
  Serial.print(umidade);
  Serial.print("% | Threshold: ");
  Serial.print(threshold);
  Serial.print("% | ");
  Serial.println(status);

  HTTPClient http;
  http.begin(wifiClient, String(SERVER_URL) + "/log");
  http.addHeader("Content-Type", "application/json");
  http.setTimeout(5000);
  http.POST(json);
  http.end();
}

void lerSensor() {
  int soma = 0;
  for (int i = 0; i < 3; i++) {
    soma += analogRead(SENSOR_UMIDADE);
    delay(10);
  }
  int raw = soma / 3;

  // Calibracao: ajuste 300/1024 conforme seu sensor
  umidade = map(raw, 300, 1024, 0, 100);
  umidade = constrain(umidade, 0, 100);
}

void verificarBotao() {
  bool atual = digitalRead(BOTAO_IRRIGAR);

  // Detecta borda de descida (botao pressionado)
  if (botao_anterior == HIGH && atual == LOW) {
    irrigando = !irrigando;
    Serial.print("Irrigacao: ");
    Serial.println(irrigando ? "ON" : "OFF");
    delay(200); // debounce
  }
  botao_anterior = atual;
}

void atualizarLEDs() {
  digitalWrite(LED_AZUL, irrigando ? HIGH : LOW);

  if (umidade >= threshold) {
    digitalWrite(LED_VERDE, HIGH);
    digitalWrite(LED_VERMELHO, LOW);
  } else {
    digitalWrite(LED_VERDE, LOW);
    digitalWrite(LED_VERMELHO, HIGH);
  }
}

void testarLEDs() {
  Serial.println("Testando LEDs...");

  digitalWrite(LED_VERDE, HIGH);
  delay(500);
  digitalWrite(LED_VERDE, LOW);

  digitalWrite(LED_VERMELHO, HIGH);
  delay(500);
  digitalWrite(LED_VERMELHO, LOW);

  digitalWrite(LED_AZUL, HIGH);
  delay(500);
  digitalWrite(LED_AZUL, LOW);

  Serial.println("OK!");
}
