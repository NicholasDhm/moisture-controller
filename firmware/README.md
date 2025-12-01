# Firmware - Sistema de Controle de Umidade

## 📋 Descrição

Firmware para ESP8266/ESP32 que monitora a umidade do solo e controla um sistema de irrigação automaticamente.

## 🔧 Hardware Necessário

- **Microcontrolador**: ESP8266 (NodeMCU, Wemos D1 Mini) ou ESP32 (DevKit)
- **Sensor**: Sensor de umidade do solo (analógico)
- **Atuador**: LED ou Relé de 5V
- **Alimentação**: USB ou fonte 5V

## 📐 Esquema de Conexão

### Para ESP8266 (NodeMCU):
```
Sensor de Umidade:
  VCC  → 3.3V
  GND  → GND
  A0   → A0 (pino analógico)

LED/Relé:
  Sinal → D1 (GPIO5)
  VCC   → 5V (para relé) ou 3.3V (para LED com resistor)
  GND   → GND
```

### Para ESP32:
```
Sensor de Umidade:
  VCC  → 3.3V
  GND  → GND
  A0   → GPIO34 (ou outro pino ADC)

LED/Relé:
  Sinal → GPIO2 (ou outro pino digital)
  VCC   → 5V/3.3V
  GND   → GND
```

## 📚 Bibliotecas Necessárias

Instale via Arduino IDE (Sketch → Include Library → Manage Libraries):

1. **ESP8266WiFi** (para ESP8266) ou **WiFi** (para ESP32) - já incluída
2. **ESP8266HTTPClient** (para ESP8266) ou **HTTPClient** (para ESP32) - já incluída
3. **ArduinoJson** versão 6.x - [instalar manualmente](https://arduinojson.org/)

## ⚙️ Configuração

### 1. Configure o Wi-Fi

Edite no arquivo `moisture_controller.ino`:

```cpp
const char* WIFI_SSID = "NomeDaSuaRedeWiFi";
const char* WIFI_PASSWORD = "SuaSenhaWiFi";
```

### 2. Configure o Backend

Ajuste o IP do computador onde o backend está rodando:

```cpp
const char* API_GATEWAY_URL = "http://192.168.1.100:3000";
```

**Como descobrir seu IP:**
- Windows: `ipconfig` no CMD
- Mac/Linux: `ifconfig` ou `ip addr` no Terminal

### 3. Ajuste os Pinos (se necessário)

```cpp
const int SENSOR_PIN = A0;        // Pino do sensor
const int ACTUATOR_PIN = D1;      // Pino do atuador
```

### 4. Calibre o Sensor

Teste seu sensor específico e ajuste os valores:

```cpp
const int DRY_VALUE = 1023;   // Valor no ar (seco)
const int WET_VALUE = 300;    // Valor na água (úmido)
```

**Como calibrar:**
1. Carregue o código
2. Abra o Serial Monitor (115200 baud)
3. Anote o valor quando o sensor está no ar (seco)
4. Anote o valor quando o sensor está na água (úmido)
5. Atualize os valores no código

## 🚀 Como Carregar

### Arduino IDE:

1. Instale o Arduino IDE
2. Adicione suporte ao ESP:
   - ESP8266: File → Preferences → Additional Boards URLs:
     ```
     http://arduino.esp8266.com/stable/package_esp8266com_index.json
     ```
   - ESP32: 
     ```
     https://dl.espressif.com/dl/package_esp32_index.json
     ```
3. Tools → Board → Board Manager → Instale "ESP8266" ou "ESP32"
4. Selecione a placa: Tools → Board → "NodeMCU 1.0" ou "ESP32 Dev Module"
5. Selecione a porta: Tools → Port → (porta USB conectada)
6. Clique em Upload (seta →)

### PlatformIO:

```ini
[env:nodemcuv2]
platform = espressif8266
board = nodemcuv2
framework = arduino
lib_deps = 
    bblanchon/ArduinoJson@^6.21.0
```

## 🔍 Monitoramento

Abra o Serial Monitor (115200 baud) para ver:
- Status da conexão Wi-Fi
- Leituras do sensor
- Estados do atuador
- Comunicação com o backend

## 🐛 Troubleshooting

### Não conecta ao Wi-Fi:
- Verifique SSID e senha
- Certifique-se que é rede 2.4GHz (ESP não suporta 5GHz)
- Aproxime o ESP do roteador

### Erro ao enviar dados:
- Verifique se o backend está rodando
- Confirme o IP correto do backend
- Teste ping para o IP do backend

### Leituras estranhas do sensor:
- Verifique conexões
- Calibre o sensor
- Tente outro pino analógico

### Atuador não liga:
- Verifique pino configurado
- Para relé, pode precisar de transistor/optoacoplador
- Teste com LED primeiro

## 📊 Lógica de Funcionamento

```
1. Conecta ao Wi-Fi
2. Busca threshold do backend (GET /config)
3. A cada 60 segundos:
   - Lê sensor de umidade
   - Se umidade < threshold → Liga atuador
   - Se umidade >= threshold → Desliga atuador
   - Envia dados ao backend (POST /log)
4. A cada 5 minutos:
   - Atualiza configuração do backend
```

## 📈 Formato dos Dados

### GET /config (recebe):
```json
{
  "threshold": 30
}
```

### POST /log (envia):
```json
{
  "timestamp": 1234567,
  "humidity": 45,
  "status": "normal",
  "actuator": "off"
}
```

## 🔐 Segurança

⚠️ **ATENÇÃO**: Este código é para ambiente de desenvolvimento/acadêmico.

Para produção, considere:
- Autenticação de API (tokens)
- Conexão HTTPS/TLS
- Não hardcode credenciais (use Wi-Fi Manager)
- OTA (Over-The-Air) updates

## 📝 Licença

Projeto acadêmico - UFSC 2025
