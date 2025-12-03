# ESP8266 - Configuracao e Integracao com Backend

## Arquitetura do Sistema

```
ESP8266 ─────────────────────┐
                             │
App Mobile ──────────────────┼────> Gateway (porta 3000)
                             │              │
                             │              ├──> Control Service (3001)
                             │              │    - GET /config (buscar threshold)
                             │              │
                             │              └──> Logging Service (3002)
                             │                   - POST /log (enviar leitura)
```

## O que esse codigo faz?

1. **Le o sensor de umidade** a cada 1 segundo
2. **Envia os dados pro backend** (POST /log) a cada 1 segundo
3. **Busca o threshold do app** (GET /config) a cada 10 segundos
4. **Controla os LEDs:**
   - Verde = umidade OK (>= threshold)
   - Vermelho = precisa regar (< threshold)
   - Azul = botao de irrigar pressionado
5. **Botao de irrigar** = liga/desliga o LED azul (simula bomba d'agua)

**Nao precisa mais dos botoes de threshold!** O valor vem do app mobile.

---

## Codigo Completo para ESP8266

```cpp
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
```

## Passos para Configurar

### 1. Instalar Bibliotecas na Arduino IDE

Abra a Arduino IDE, va em **Sketch > Include Library > Manage Libraries** e instale:

- `ArduinoJson` (by Benoit Blanchon) - versao 6.x
- `ESP8266WiFi` (ja vem com o core do ESP8266)
- `ESP8266HTTPClient` (ja vem com o core do ESP8266)

### 2. Configurar Board ESP8266

1. Va em **File > Preferences**
2. Em "Additional Boards Manager URLs", adicione:
   ```
   http://arduino.esp8266.com/stable/package_esp8266com_index.json
   ```
3. Va em **Tools > Board > Boards Manager**
4. Busque "esp8266" e instale
5. Selecione sua board: **Tools > Board > ESP8266 Boards > NodeMCU 1.0**

### 3. Descobrir o IP do seu Computador

**Windows:**
```bash
ipconfig
```
Procure por "IPv4 Address" (ex: 192.168.15.10)

**Mac/Linux:**
```bash
ifconfig
# ou
ip addr
```

### 4. Configurar o Codigo

Altere estas linhas no codigo:

```cpp
const char* WIFI_SSID = "NOME_DA_SUA_REDE";
const char* WIFI_PASSWORD = "SENHA_DA_SUA_REDE";
const char* SERVER_URL = "http://SEU_IP_AQUI:3000";
```

### 5. Iniciar o Backend

Antes de ligar o ESP8266, inicie os servicos:

```bash
# Terminal 1 - Gateway
cd backend/gateway
npm start

# Terminal 2 - Control Service
cd backend/services/control
npm start

# Terminal 3 - Logging Service
cd backend/services/logging
npm start
```

### 6. Upload e Teste

1. Conecte o ESP8266 via USB
2. Selecione a porta correta em **Tools > Port**
3. Clique em **Upload**
4. Abra o **Serial Monitor** (115200 baud)
5. Voce deve ver:
   ```
   === MONITOR DE PLANTAS ESP8266 ===
   Testando LEDs...
   LEDs OK!
   Conectando ao WiFi: SUA_REDE
   ....
   Conectado! IP: 192.168.15.XX
   Buscando config: http://192.168.15.10:3000/config
   Resposta: {"threshold":30}
   ```

## Esquema de Conexoes (Simplificado)

```
                    ESP8266 NodeMCU
                   ┌───────────────┐
                   │               │
  Sensor Umidade ──┤ A0            │
                   │               │
   LED Vermelho ───┤ D5    (solo seco)
      LED Azul ────┤ D6    (irrigando)
 Botao Irrigar ────┤ D7            │
    LED Verde ─────┤ D9    (solo OK)
                   │               │
           GND ────┤ GND           │
           3.3V ───┤ 3V3           │
                   └───────────────┘
```

**Componentes necessarios:**
- 1x Sensor de umidade do solo
- 3x LEDs (verde, vermelho, azul)
- 3x Resistores 220-330 ohm (para os LEDs)
- 1x Botao (push button)
- Jumpers e protoboard

**Conexoes:**

| Componente | Pino ESP8266 |
|------------|--------------|
| Sensor VCC | 3.3V |
| Sensor GND | GND |
| Sensor OUT | A0 |
| LED Vermelho (+) | D5 |
| LED Azul (+) | D6 |
| LED Verde (+) | D9 |
| Todos LEDs (-) | GND (via resistor) |
| Botao (um lado) | D7 |
| Botao (outro lado) | GND |

## Fluxo de Dados

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│   ESP8266                              Backend              │
│                                                             │
│   ┌─────────┐    A cada 1 segundo     ┌─────────────┐      │
│   │ Sensor  │ ──────POST /log───────> │ Logging     │      │
│   │ Umidade │    humidity, status,    │ Service     │      │
│   └─────────┘    actuator             │ (salva BD)  │      │
│                                        └─────────────┘      │
│                                                             │
│   ┌─────────┐    A cada 10 segundos   ┌─────────────┐      │
│   │Threshold│ <─────GET /config────── │ Control     │      │
│   │ (local) │    { threshold: 40 }    │ Service     │      │
│   └─────────┘                         └─────────────┘      │
│                                              ▲              │
│   ┌─────────┐                                │              │
│   │  LEDs   │                          POST /config        │
│   │ Verde   │  umidade >= threshold         │              │
│   │Vermelho │  umidade < threshold     ┌─────────┐         │
│   │  Azul   │  botao pressionado       │   App   │         │
│   └─────────┘                          │ Mobile  │         │
│                                        └─────────┘         │
└─────────────────────────────────────────────────────────────┘
```

**Resumo:**
1. ESP le sensor e envia pro backend a cada 1 segundo
2. Backend salva no banco de dados
3. App mostra historico e estatisticas
4. Usuario muda threshold no App
5. ESP busca novo threshold a cada 10 segundos
6. LEDs mudam automaticamente baseado no threshold

## Troubleshooting

### "WiFi FALHOU"
- Verifique SSID e senha (case sensitive!)
- Aproxime o ESP8266 do roteador
- Reinicie o roteador

### "Erro HTTP: -1"
- Backend nao esta rodando
- IP errado no SERVER_URL
- Firewall bloqueando porta 3000

### "Erro HTTP: 404"
- Verifique se o Gateway esta rodando (porta 3000)
- Teste manualmente: `curl http://SEU_IP:3000/config`

### "Erro HTTP: 503"
- Control ou Logging service nao esta rodando
- Verifique os 3 terminais do backend

### Leitura de umidade sempre 0% ou 100%
- Calibre os valores em `map(raw, 300, 1024, 0, 100)`
- Teste o sensor: mergulhe na agua e veja o valor raw

## Testando sem ESP8266

Use curl para simular o ESP8266:

```bash
# Buscar config
curl http://localhost:3000/config

# Enviar log
curl -X POST http://localhost:3000/log \
  -H "Content-Type: application/json" \
  -d '{"humidity": 45, "status": "normal", "actuator": "off"}'

# Ver logs
curl http://localhost:3000/log

# Alterar threshold
curl -X POST http://localhost:3000/config \
  -H "Content-Type: application/json" \
  -d '{"threshold": 40}'
```
