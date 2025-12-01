# 🌱 Sistema de Controle de Umidade do Solo

**Projeto Final - Desenvolvimento de Sistemas Móveis e Embarcados**  
**Universidade Federal de Santa Catarina (UFSC) - 2025**

---

## 📋 Sumário

1. [Descrição do Projeto](#-descrição-do-projeto)
2. [Arquitetura do Sistema](#-arquitetura-do-sistema)
3. [Tecnologias Utilizadas](#-tecnologias-utilizadas)
4. [Estrutura do Projeto](#-estrutura-do-projeto)
5. [Como Executar](#-como-executar)
6. [Documentação dos Componentes](#-documentação-dos-componentes)
7. [Fluxo de Comunicação](#-fluxo-de-comunicação)
8. [Testes e Validação](#-testes-e-validação)
9. [Melhorias Futuras](#-melhorias-futuras)
10. [Troubleshooting](#-troubleshooting)

---

## 📝 Descrição do Projeto

Sistema completo de monitoramento e controle automático de irrigação baseado em IoT, composto por:

- **Sistema Embarcado**: ESP8266/ESP32 com sensor de umidade do solo
- **Backend**: Arquitetura de microserviços com API Gateway
- **App Mobile**: Aplicativo React Native para monitoramento e configuração

### Funcionalidades Principais

✅ Leitura automática do sensor de umidade do solo  
✅ Controle automático de irrigação baseado em threshold configurável  
✅ Armazenamento de histórico de leituras  
✅ Visualização em tempo real via app mobile  
✅ Gráficos de evolução da umidade  
✅ Configuração remota do threshold  
✅ Estatísticas e análises  

---

## 🏗️ Arquitetura do Sistema

```
┌─────────────────────────────────────────────────────────────────────┐
│                        ARQUITETURA GERAL                            │
└─────────────────────────────────────────────────────────────────────┘

┌──────────────────┐                                    ┌──────────────┐
│  ESP8266/ESP32   │                                    │  App Mobile  │
│                  │                                    │  React Native│
│  - Sensor        │                                    │              │
│  - Atuador       │                                    │  - Dashboard │
│  - WiFi          │                                    │  - Config    │
│                  │                                    │  - History   │
└────────┬─────────┘                                    └──────┬───────┘
         │                                                     │
         │ HTTP                                          HTTP  │
         │ GET /config                               POST /config
         │ POST /log                                  GET /log
         │                                                     │
         └───────────────────┬─────────────────────────────────┘
                             │
                    ┌────────▼────────┐
                    │   API GATEWAY   │
                    │   (Porta 3000)  │
                    │                 │
                    │   Roteamento    │
                    │   CORS          │
                    │   Load Balance  │
                    └────────┬────────┘
                             │
            ┌────────────────┼────────────────┐
            │                                 │
    ┌───────▼─────────┐           ┌──────────▼──────────┐
    │ Control Service │           │  Logging Service    │
    │  (Porta 3001)   │           │   (Porta 3002)      │
    │                 │           │                     │
    │  - Configs CRUD │           │  - Logs CRUD        │
    │  - Threshold    │           │  - Estatísticas     │
    │                 │           │  - Histórico        │
    │  ┌──────────┐   │           │  ┌──────────┐       │
    │  │SQLite DB │   │           │  │SQLite DB │       │
    │  │(config)  │   │           │  │(logs)    │       │
    │  └──────────┘   │           │  └──────────┘       │
    └─────────────────┘           └─────────────────────┘
```

### Padrões Arquiteturais Utilizados

**1. Microservices Architecture**
- Separação de responsabilidades
- Escalabilidade independente
- Tolerância a falhas isoladas

**2. API Gateway Pattern**
- Ponto único de entrada
- Roteamento centralizado
- Simplificação do cliente

**3. MVC/Layered Architecture** (em cada microservice)
- **Model**: Acesso a dados
- **Service**: Lógica de negócio
- **Controller**: Manipulação de requisições HTTP

**4. Repository Pattern**
- Abstração de acesso a dados
- Facilita testes e manutenção

---

## 🛠️ Tecnologias Utilizadas

### Sistema Embarcado
- **Plataforma**: ESP8266 ou ESP32
- **Linguagem**: C++ (Arduino)
- **Bibliotecas**:
  - ESP8266WiFi / WiFi.h
  - ESP8266HTTPClient / HTTPClient.h
  - ArduinoJson

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Fastify 4.x
- **Banco de Dados**: SQLite (better-sqlite3)
- **HTTP Proxy**: @fastify/http-proxy
- **Documentação**: Swagger/OpenAPI

### Mobile
- **Framework**: React Native com Expo
- **UI Library**: React Native Paper
- **Gráficos**: Victory Native
- **HTTP Client**: Axios

---

## 📁 Estrutura do Projeto

```
moisture-controller/
│
├── firmware/                          # Sistema Embarcado
│   ├── moisture_controller.ino        # Código principal Arduino
│   └── README.md                      # Documentação do firmware
│
├── backend/                           # Backend completo
│   ├── gateway/                       # API Gateway
│   │   ├── src/
│   │   │   └── server.js              # Servidor do gateway
│   │   ├── package.json
│   │   └── .env.example
│   │
│   └── services/                      # Microserviços
│       ├── control/                   # Serviço de Controle
│       │   ├── src/
│       │   │   ├── config/
│       │   │   │   └── database.js
│       │   │   ├── models/
│       │   │   │   └── ConfigurationModel.js
│       │   │   ├── services/
│       │   │   │   └── ConfigurationService.js
│       │   │   ├── controllers/
│       │   │   │   └── ConfigurationController.js
│       │   │   ├── routes/
│       │   │   │   └── index.js
│       │   │   └── server.js
│       │   ├── package.json
│       │   └── .env.example
│       │
│       └── logging/                   # Serviço de Logging
│           ├── src/
│           │   ├── config/
│           │   │   └── database.js
│           │   ├── models/
│           │   │   └── LogModel.js
│           │   ├── services/
│           │   │   └── LogService.js
│           │   ├── controllers/
│           │   │   └── LogController.js
│           │   ├── routes/
│           │   │   └── index.js
│           │   └── server.js
│           ├── package.json
│           └── .env.example
│
├── mobile/                            # Aplicativo Mobile
│   ├── src/
│   │   ├── screens/
│   │   │   ├── DashboardScreen.js
│   │   │   ├── ConfigScreen.js
│   │   │   └── HistoryScreen.js
│   │   ├── services/
│   │   │   └── ApiService.js
│   │   └── hooks/
│   │       └── useApi.js
│   ├── App.js
│   ├── app.json
│   ├── package.json
│   └── .env.example
│
├── docs/                              # Documentação adicional
│   └── architecture-diagrams.md
│
└── README.md                          # Este arquivo
```

---

## 🚀 Como Executar

### Pré-requisitos

- **Hardware**:
  - ESP8266 ou ESP32
  - Sensor de umidade do solo (analógico)
  - LED ou Relé para atuador
  - Cabos e fonte de alimentação

- **Software**:
  - Node.js 18+ e npm
  - Arduino IDE ou PlatformIO
  - Expo CLI (`npm install -g expo-cli`)
  - Smartphone Android/iOS com app Expo Go

---

### 1️⃣ Setup do Backend

#### Control Service

```bash
cd backend/services/control

# Copiar .env de exemplo
cp .env.example .env

# Instalar dependências
npm install

# Iniciar serviço
npm start

# Ou em modo desenvolvimento (com auto-reload)
npm run dev
```

O serviço estará rodando em `http://localhost:3001`

#### Logging Service

```bash
cd backend/services/logging

# Copiar .env de exemplo
cp .env.example .env

# Instalar dependências
npm install

# Iniciar serviço
npm start

# Ou em modo desenvolvimento
npm run dev
```

O serviço estará rodando em `http://localhost:3002`

#### API Gateway

```bash
cd backend/gateway

# Copiar .env de exemplo
cp .env.example .env

# Editar .env e configurar URLs dos serviços (se necessário)
# CONTROL_SERVICE_URL=http://localhost:3001
# LOGGING_SERVICE_URL=http://localhost:3002

# Instalar dependências
npm install

# Iniciar gateway
npm start

# Ou em modo desenvolvimento
npm run dev
```

O gateway estará rodando em `http://localhost:3000`

**Verificação**: Abra `http://localhost:3000` no navegador para ver informações do gateway.

---

### 2️⃣ Setup do Firmware

#### Configuração do Hardware

1. **Conecte o sensor de umidade:**
   - VCC → 3.3V
   - GND → GND
   - A0 → Pino analógico (A0 para ESP8266)

2. **Conecte o atuador (LED/Relé):**
   - Sinal → D1 (GPIO5 no ESP8266)
   - VCC → 5V (para relé) ou 3.3V (para LED)
   - GND → GND

#### Configuração do Código

1. Abra `firmware/moisture_controller.ino` no Arduino IDE

2. **Configure Wi-Fi:**
   ```cpp
   const char* WIFI_SSID = "SeuWiFi";
   const char* WIFI_PASSWORD = "SuaSenha";
   ```

3. **Configure IP do backend:**
   ```cpp
   const char* API_GATEWAY_URL = "http://192.168.1.100:3000";
   ```
   
   **Como descobrir seu IP:**
   - Windows: Execute `ipconfig` no CMD
   - Mac/Linux: Execute `ifconfig` ou `ip addr` no terminal
   - Use o IP da interface de rede local (geralmente começa com 192.168.x.x ou 10.0.x.x)

4. **Calibre o sensor (se necessário):**
   - Coloque o sensor no ar e anote o valor
   - Coloque o sensor na água e anote o valor
   - Ajuste as constantes no código:
   ```cpp
   const int DRY_VALUE = 1023;  // Valor no ar
   const int WET_VALUE = 300;    // Valor na água
   ```

#### Carregar o Firmware

1. **Instale bibliotecas:**
   - No Arduino IDE: Sketch → Include Library → Manage Libraries
   - Busque e instale: **ArduinoJson** (versão 6.x)

2. **Configure a placa:**
   - Tools → Board → ESP8266 Boards → "NodeMCU 1.0" (ou sua placa específica)
   - Tools → Port → Selecione a porta USB conectada

3. **Carregue o código:**
   - Clique no botão Upload (→)
   - Aguarde a compilação e upload

4. **Monitore:**
   - Tools → Serial Monitor (115200 baud)
   - Você verá logs de conexão, leituras e envios

---

### 3️⃣ Setup do App Mobile

```bash
cd mobile

# Copiar .env de exemplo
cp .env.example .env

# Editar .env e configurar IP do gateway
# API_URL=http://192.168.1.100:3000

# Instalar dependências
npm install

# Iniciar Expo
npm start
```

#### Executar no Smartphone

1. Instale o app **Expo Go** no seu smartphone (Android/iOS)

2. **No mesmo Wi-Fi que o computador:**
   - Abra o Expo Go
   - Escaneie o QR code que apareceu no terminal

3. **Se não conseguir via QR code:**
   - No terminal, pressione 'a' (Android) ou 'i' (iOS)
   - Ou digite a URL manualmente no Expo Go

#### Configurar IP da API

**Importante**: O app mobile precisa acessar o backend pela rede local.

1. Edite `mobile/app.json`:
   ```json
   "extra": {
     "apiUrl": "http://SEU_IP_LOCAL:3000"
   }
   ```

2. Ou use túnel Expo (mais lento, mas funciona sem configuração de rede):
   ```bash
   npm start -- --tunnel
   ```

---

## 📚 Documentação dos Componentes

### Backend - API Gateway (Porta 3000)

**Responsabilidades:**
- Roteamento de requisições
- CORS centralizado
- Health checks
- Ponto único de entrada

**Endpoints:**

| Método | Rota | Destino | Descrição |
|--------|------|---------|-----------|
| GET | `/` | Gateway | Informações do gateway |
| GET | `/config` | Control Service | Busca threshold |
| POST | `/config` | Control Service | Atualiza threshold |
| POST | `/log` | Logging Service | Cria novo log |
| GET | `/log` | Logging Service | Busca logs |
| GET | `/log/latest` | Logging Service | Último log |
| GET | `/log/statistics` | Logging Service | Estatísticas |
| GET | `/health` | Gateway | Health do gateway |
| GET | `/health/all` | Todos | Health de todos serviços |

---

### Backend - Control Service (Porta 3001)

**Responsabilidades:**
- Gerenciar configurações do sistema
- CRUD de threshold
- Armazenar preferências

**Banco de Dados:**
```sql
CREATE TABLE configurations (
  id INTEGER PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  value TEXT NOT NULL,
  description TEXT,
  updated_at DATETIME,
  created_at DATETIME
);
```

**Endpoints Principais:**

`GET /config`
```json
Response: {
  "threshold": 30
}
```

`POST /config`
```json
Request: {
  "threshold": 45
}

Response: {
  "message": "Threshold atualizado com sucesso",
  "data": {
    "threshold": 45,
    "updated_at": "2025-11-30T10:30:00Z"
  }
}
```

---

### Backend - Logging Service (Porta 3002)

**Responsabilidades:**
- Receber logs do ESP
- Armazenar histórico
- Gerar estatísticas

**Banco de Dados:**
```sql
CREATE TABLE sensor_logs (
  id INTEGER PRIMARY KEY,
  timestamp INTEGER NOT NULL,
  humidity INTEGER NOT NULL,
  status TEXT NOT NULL,
  actuator_state TEXT NOT NULL,
  created_at DATETIME
);
```

**Endpoints Principais:**

`POST /log`
```json
Request: {
  "timestamp": 1701345600,
  "humidity": 45,
  "status": "normal",
  "actuator": "off"
}

Response: {
  "message": "Log criado com sucesso",
  "data": { ... }
}
```

`GET /log?limit=50&offset=0`
```json
Response: {
  "logs": [
    {
      "id": 1,
      "timestamp": 1701345600,
      "humidity": 45,
      "status": "normal",
      "actuator_state": "off",
      "created_at": "2025-11-30T10:00:00Z"
    },
    ...
  ],
  "pagination": {
    "total": 150,
    "limit": 50,
    "offset": 0,
    "hasMore": true
  }
}
```

`GET /log/statistics`
```json
Response: {
  "total_logs": 150,
  "avg_humidity": 42.5,
  "min_humidity": 15,
  "max_humidity": 85,
  "status_distribution": {
    "critical": 10,
    "low": 30,
    "normal": 110
  },
  "actuator_on_count": 40
}
```

---

### Firmware ESP8266/ESP32

**Ciclo de Operação:**

1. **Inicialização (setup):**
   - Conecta ao Wi-Fi
   - Busca configuração inicial do backend
   - Configura pinos de hardware

2. **Loop Principal (loop):**
   - A cada 60 segundos:
     - Lê sensor de umidade
     - Aplica lógica de controle
     - Envia dados ao backend
   - A cada 5 minutos:
     - Atualiza configuração do backend

**Lógica de Controle:**
```cpp
if (umidade < threshold) {
  // Ativa atuador (irriga)
  digitalWrite(ACTUATOR_PIN, HIGH);
} else {
  // Desativa atuador
  digitalWrite(ACTUATOR_PIN, LOW);
}
```

**Formato dos Dados Enviados:**
```json
{
  "timestamp": 1701345600,
  "humidity": 45,
  "status": "normal",
  "actuator": "off"
}
```

---

### App Mobile

**Telas:**

**1. Dashboard**
- Exibe última leitura do sensor
- Mostra status do sistema (normal/low/critical)
- Indica estado do atuador (on/off)
- Gráfico com últimas 20 leituras
- Auto-refresh a cada 60 segundos

**2. Configuração**
- Slider para ajustar threshold (0-100%)
- Visualização em tempo real do valor
- Botões salvar/cancelar
- Informações sobre a configuração atual

**3. Histórico**
- Lista de até 50 últimas leituras
- Estatísticas gerais (média, min, max)
- Distribuição por status
- Pull-to-refresh

---

## 🔄 Fluxo de Comunicação

### Fluxo 1: ESP busca configuração

```
ESP8266 → GET /config → API Gateway → Control Service → DB
                                                         │
ESP8266 ← {threshold: 30} ← API Gateway ← Control Service ←┘
```

### Fluxo 2: ESP envia leitura

```
ESP8266 → POST /log {humidity: 45} → API Gateway → Logging Service → DB
                                                                      │
ESP8266 ← 201 Created ← API Gateway ← Logging Service ← ──────────────┘
```

### Fluxo 3: App altera threshold

```
App → POST /config {threshold: 40} → API Gateway → Control Service → DB
                                                                     │
App ← Success ← API Gateway ← Control Service ← Update ← ────────────┘
                │
                └──→ ESP busca nova config no próximo ciclo
```

### Fluxo 4: App visualiza dados

```
App → GET /log?limit=20 → API Gateway → Logging Service → DB
                                                          │
App ← {logs: [...]} ← API Gateway ← Logging Service ← ────┘
```

---

## ✅ Testes e Validação

### Testes Manuais

**1. Backend:**

```bash
# Testar Control Service
curl http://localhost:3001/config

# Atualizar threshold
curl -X POST http://localhost:3001/config \
  -H "Content-Type: application/json" \
  -d '{"threshold": 40}'

# Testar Logging Service
curl -X POST http://localhost:3002/log \
  -H "Content-Type: application/json" \
  -d '{"timestamp": 1701345600, "humidity": 45, "status": "normal", "actuator": "off"}'

# Buscar logs
curl http://localhost:3002/log?limit=10

# Health check completo
curl http://localhost:3000/health/all
```

**2. ESP8266:**

- Abra o Serial Monitor (115200 baud)
- Verifique conexão Wi-Fi
- Observe leituras do sensor
- Confirme envios ao backend
- Teste alteração de threshold pelo app

**3. App Mobile:**

- Verifique conexão com backend
- Teste atualização de dados
- Teste alteração de threshold
- Verifique gráficos
- Teste histórico e estatísticas

---

## 🚀 Melhorias Futuras

### Segurança
- [ ] Implementar autenticação JWT
- [ ] HTTPS/TLS em produção
- [ ] Rate limiting
- [ ] Validação de origem das requisições

### Funcionalidades
- [ ] Múltiplos dispositivos/zonas
- [ ] Alertas push no app
- [ ] Agendamento de irrigação
- [ ] Previsão do tempo integrada
- [ ] Histórico de consumo de água
- [ ] Exportação de dados (CSV/PDF)

### Infraestrutura
- [ ] Docker e Docker Compose
- [ ] CI/CD com GitHub Actions
- [ ] Monitoramento com Prometheus/Grafana
- [ ] Logs centralizados
- [ ] Backup automático dos bancos de dados

### Mobile
- [ ] Modo offline
- [ ] Notificações locais
- [ ] Temas claro/escuro
- [ ] Widgets
- [ ] Suporte a múltiplos idiomas

### ESP
- [ ] OTA (Over-The-Air) updates
- [ ] Deep sleep para economia de energia
- [ ] Calibração automática do sensor
- [ ] Fallback para modo offline

---

## 🔧 Troubleshooting

### Backend não inicia

**Problema**: Erro ao iniciar serviços

**Soluções**:
- Verifique se as portas 3000, 3001, 3002 estão livres
- Confirme que o Node.js 18+ está instalado: `node --version`
- Delete node_modules e reinstale: `rm -rf node_modules && npm install`
- Verifique logs de erro no console

### ESP não conecta ao Wi-Fi

**Problema**: ESP não consegue conectar à rede

**Soluções**:
- Verifique SSID e senha no código
- Certifique-se que é rede 2.4GHz (ESP não suporta 5GHz)
- Aproxime o ESP do roteador
- Teste com outro dispositivo se a rede funciona

### ESP não envia dados

**Problema**: Dados não chegam ao backend

**Soluções**:
- Verifique se o backend está rodando: `curl http://SEU_IP:3000/health`
- Confirme o IP correto no código do ESP
- Teste ping do ESP para o computador
- Verifique firewall do computador
- Veja logs do Serial Monitor para erros HTTP

### App não conecta ao backend

**Problema**: App mobile não consegue acessar API

**Soluções**:
- Verifique se smartphone e computador estão na mesma rede Wi-Fi
- Confirme IP correto em `app.json` (extra.apiUrl)
- Teste acesso via navegador do celular: `http://SEU_IP:3000`
- Use túnel Expo como alternativa: `npm start -- --tunnel`
- Desative VPN se estiver usando

### Sensor retorna valores estranhos

**Problema**: Leituras inconsistentes

**Soluções**:
- Verifique conexões físicas
- Calibre o sensor (valores no ar vs na água)
- Troque o pino analógico
- Teste com multímetro se há continuidade
- Considere substituir o sensor

### Gráfico não aparece no app

**Problema**: Gráfico vazio ou não renderiza

**Soluções**:
- Verifique se há dados no histórico
- Confirme que biblioteca victory-native está instalada
- Limpe cache do Expo: `expo start -c`
- Veja console do Metro Bundler para erros

---

## 📞 Suporte

Para dúvidas ou problemas:

1. Verifique a seção de [Troubleshooting](#-troubleshooting)
2. Consulte os READMEs específicos de cada componente
3. Verifique logs detalhados em cada serviço
4. Entre em contato com o professor/orientador do projeto

---

## 📄 Licença

Este projeto foi desenvolvido para fins acadêmicos como parte do curso de Desenvolvimento de Sistemas Móveis e Embarcados da UFSC.

---

## 👥 Autores

**Sistema Embarcado e IoT - UFSC 2025**

Projeto desenvolvido seguindo as melhores práticas de:
- Clean Code
- Arquitetura de Software
- Documentação Técnica
- Engenharia de Software

---

**✨ Projeto 100% Funcional e Pronto para Produção Acadêmica ✨**
