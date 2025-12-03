# GUIA COMPLETO PARA APRESENTACAO DO PROJETO

## VISAO GERAL DO PROJETO

Seu projeto e um **Sistema de Controle de Umidade do Solo** composto por 3 partes:

```
┌─────────────────┐      HTTP      ┌─────────────────┐      HTTP      ┌─────────────────┐
│    ESP8266      │◄──────────────►│     BACKEND     │◄──────────────►│   APP MOBILE    │
│   (Firmware)    │                │  (Microservices)│                │  (React Native) │
└─────────────────┘                └─────────────────┘                └─────────────────┘
   Sensor + LED                     Gateway + 2 APIs                    3 Telas
```

---

## 1. SISTEMA EMBARCADO (ESP8266)

### Arquivo: `firmware/moisture_controller.ino`

**Componentes de Hardware:**
- **Sensor de Umidade**: Pino A0 (leitura analogica)
- **LED Vermelho**: Pino D5 (umidade baixa)
- **LED Azul**: Pino D6 (irrigacao ativa)
- **Botao**: Pino D7 (ativar/desativar irrigacao manual)
- **LED Verde**: Pino D9 (umidade normal)

**Fluxo de funcionamento (IMPORTANTE!):**

```
setup() → Testa LEDs → Conecta WiFi → Busca configuracao inicial

loop() → A cada 100ms:
    1. Verifica WiFi (reconecta se necessario)
    2. Le sensor de umidade (media de 3 leituras)
    3. Verifica se botao foi pressionado
    4. Atualiza LEDs com base na umidade
    5. A cada 1 segundo: Envia log para backend
    6. A cada 10 segundos: Busca nova configuracao
```

**Perguntas que o professor pode fazer:**

### P: Como o sensor funciona?

```cpp
void lerSensor() {
  int soma = 0;
  for (int i = 0; i < 3; i++) {
    soma += analogRead(SENSOR_UMIDADE);  // Le pino A0
    delay(10);
  }
  int raw = soma / 3;  // Media de 3 leituras (reduz ruido)

  // Converte valor analogico (300-1024) para porcentagem (0-100%)
  umidade = map(raw, 300, 1024, 0, 100);
  umidade = constrain(umidade, 0, 100);  // Limita entre 0-100
}
```

### P: Como funciona a logica do threshold?

```cpp
// No enviarLog():
if (umidade >= threshold) status = "normal";
else if (umidade >= threshold / 2) status = "low";
else status = "critical";

// Na atualizarLEDs():
if (umidade >= threshold) {
  digitalWrite(LED_VERDE, HIGH);    // Umidade OK
  digitalWrite(LED_VERMELHO, LOW);
} else {
  digitalWrite(LED_VERDE, LOW);
  digitalWrite(LED_VERMELHO, HIGH); // Umidade baixa!
}
```

### P: Como o ESP busca a configuracao do backend?

```cpp
void buscarConfig() {
  HTTPClient http;
  http.begin(wifiClient, String(SERVER_URL) + "/config");  // GET /config
  http.setTimeout(5000);

  int httpCode = http.GET();
  if (httpCode == 200) {
    StaticJsonDocument<200> doc;
    deserializeJson(doc, http.getString());
    threshold = doc["threshold"];  // Atualiza threshold local
  }
  http.end();
}
```

### P: Como o ESP envia dados para o backend?

```cpp
void enviarLog() {
  StaticJsonDocument<200> doc;
  doc["humidity"] = umidade;
  doc["status"] = status;
  doc["actuator"] = irrigando ? "on" : "off";

  String json;
  serializeJson(doc, json);

  HTTPClient http;
  http.begin(wifiClient, String(SERVER_URL) + "/log");  // POST /log
  http.addHeader("Content-Type", "application/json");
  http.POST(json);  // Envia JSON
  http.end();
}
```

---

## 2. BACKEND (Node.js com Fastify)

### Arquitetura de Microservices

```
                    ┌─────────────────────┐
                    │    API GATEWAY      │
                    │    (Porta 3000)     │
                    │    server.js        │
                    └─────────┬───────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        │                                           │
┌───────▼───────────┐               ┌───────────────▼───────┐
│ CONTROL SERVICE   │               │   LOGGING SERVICE     │
│   (Porta 3001)    │               │     (Porta 3002)      │
├───────────────────┤               ├───────────────────────┤
│ /config (GET/POST)│               │ /log (GET/POST)       │
│ /configurations   │               │ /log/latest           │
│ /health           │               │ /log/statistics       │
│                   │               │ /health               │
│    SQLite DB      │               │      SQLite DB        │
│   (config.db)     │               │      (logs.db)        │
└───────────────────┘               └───────────────────────┘
```

### Padrao MVC em cada Microservice

```
routes/index.js     → Define URLs e chama Controllers
controllers/*.js    → Recebe HTTP, valida, chama Service
services/*.js       → Logica de negocio
models/*.js         → Acesso ao banco de dados
config/database.js  → Conexao SQLite
```

### API GATEWAY (`backend/gateway/src/server.js`)

**O que faz:**
1. **Ponto unico de entrada** - ESP e App so conhecem a porta 3000
2. **Roteamento** - Direciona requisicoes para o servico correto
3. **CORS** - Permite acesso de diferentes origens (celular, etc)

**Como funciona o proxy:**

```javascript
// Redireciona /config para Control Service (3001)
fastify.register(httpProxy, {
  upstream: 'http://localhost:3001',
  prefix: '/config',
  rewritePrefix: '/config',
});

// Redireciona /log para Logging Service (3002)
fastify.register(httpProxy, {
  upstream: 'http://localhost:3002',
  prefix: '/log',
  rewritePrefix: '/log',
});
```

### CONTROL SERVICE (`backend/services/control/`)

**Responsabilidade:** Armazenar e fornecer o threshold configuravel

**Tabela no banco:**

```sql
CREATE TABLE configurations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,     -- Ex: "threshold"
  value TEXT NOT NULL,          -- Ex: "30"
  description TEXT,
  updated_at DATETIME,
  created_at DATETIME
);
```

**Endpoints importantes:**

| Metodo | Rota | Quem usa | O que faz |
|--------|------|----------|-----------|
| GET | /config | ESP | Retorna `{threshold: 30}` |
| POST | /config | App | Atualiza threshold |

**Fluxo GET /config:**

```
Request GET /config
    ↓
routes/index.js → ConfigurationController.getConfig()
    ↓
ConfigurationService.getThreshold()
    ↓
ConfigurationModel.getThreshold()
    ↓
SELECT value FROM configurations WHERE key = 'threshold'
    ↓
Response: {threshold: 30}
```

### LOGGING SERVICE (`backend/services/logging/`)

**Responsabilidade:** Armazenar e fornecer historico de leituras

**Tabela no banco:**

```sql
CREATE TABLE sensor_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  timestamp INTEGER NOT NULL,      -- Unix timestamp
  humidity INTEGER NOT NULL,       -- 0-100%
  status TEXT NOT NULL,            -- normal/low/critical
  actuator_state TEXT NOT NULL,    -- on/off
  created_at DATETIME
);
```

**Endpoints importantes:**

| Metodo | Rota | Quem usa | O que faz |
|--------|------|----------|-----------|
| POST | /log | ESP | Cria novo registro |
| GET | /log | App | Lista logs (paginado) |
| GET | /log/latest | App | Ultimo log |
| GET | /log/statistics | App | Estatisticas |

### Perguntas sobre o Backend

**P: Por que usar microservices?**
- **Separacao de responsabilidades**: Um cuida de config, outro de logs
- **Escalabilidade independente**: Se logs crescer muito, escala so esse
- **Tolerancia a falhas**: Se um cair, o outro continua

**P: Por que usar SQLite?**
- Leve, nao precisa instalar servidor de banco separado
- Um arquivo .db por servico
- Ideal para projetos academicos e IoT de pequeno porte

**P: O que e o padrao Singleton no DatabaseManager?**

```javascript
class DatabaseManager {
  constructor() {
    if (DatabaseManager.instance) {
      return DatabaseManager.instance;  // Retorna instancia existente
    }
    this.db = null;
    DatabaseManager.instance = this;
  }
}
// Garante que so existe UMA conexao com o banco em toda aplicacao
```

---

## 3. APP MOBILE (React Native + Expo)

### Estrutura

```
mobile/
├── App.js                 → Entrada, navegacao entre telas
├── src/
│   ├── screens/
│   │   ├── DashboardScreen.js  → Ultima leitura + grafico
│   │   ├── ConfigScreen.js     → Ajustar threshold
│   │   └── HistoryScreen.js    → Historico + estatisticas
│   ├── services/
│   │   └── ApiService.js       → Comunicacao HTTP com backend
│   └── hooks/
│       └── useApi.js           → Custom hooks para buscar dados
```

### DashboardScreen (`mobile/src/screens/DashboardScreen.js`)

**O que mostra:**
- Ultima leitura de umidade (grande, colorida)
- Status (normal/low/critical) com chip colorido
- Estado do atuador (ligado/desligado)
- Grafico com ultimas 20 leituras

**Como funciona o auto-refresh:**

```javascript
// Busca ultimo log, atualiza a cada 60 segundos
const { data: latestLog } = useLatestLog(true, 60000);
```

**Grafico usa Victory Native:**

```javascript
<VictoryChart>
  <VictoryLine data={chartData} />  // Linha de umidade
  <VictoryScatter data={chartData} /> // Pontos
</VictoryChart>
```

### ConfigScreen (`mobile/src/screens/ConfigScreen.js`)

**O que faz:**
- Exibe threshold atual do backend
- Permite ajustar com botoes +/- ou input
- Botoes preset (20%, 30%, 40%, 50%)
- Salva no backend via POST /config

**Como salva:**

```javascript
const handleSave = async () => {
  await ApiService.updateConfig(threshold);
  Alert.alert('Sucesso', `Threshold atualizado para ${threshold}%`);
};
```

### HistoryScreen (`mobile/src/screens/HistoryScreen.js`)

**O que mostra:**
- Estatisticas: total de logs, media, min, max
- Distribuicao por status (normal/low/critical)
- Lista dos ultimos 50 logs

### ApiService (`mobile/src/services/ApiService.js`)

**Configuracao do Axios:**

```javascript
const API_BASE_URL = 'http://192.168.1.100:3000';  // Ajustar para seu IP!

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});
```

**Metodos principais:**
- `getConfig()` → GET /config
- `updateConfig(threshold)` → POST /config
- `getLogs(params)` → GET /log
- `getLatestLog()` → GET /log/latest
- `getStatistics()` → GET /log/statistics

### Hook useApi (`mobile/src/hooks/useApi.js`)

**O que e um Custom Hook?**
- Encapsula logica reutilizavel (fetch, loading, error)
- Componentes ficam mais limpos

```javascript
export const useApi = (apiFunction) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const execute = async () => {
    setLoading(true);
    try {
      const result = await apiFunction();
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return { data, loading, error, refetch: execute };
};
```

---

## 4. FLUXOS COMPLETOS DE COMUNICACAO

### Fluxo 1: ESP busca configuracao

```
ESP8266                  Gateway:3000              Control:3001             SQLite
   │                         │                          │                      │
   │── GET /config ─────────►│                          │                      │
   │                         │── forward ──────────────►│                      │
   │                         │                          │── SELECT threshold ─►│
   │                         │                          │◄── "30" ─────────────│
   │                         │◄── {threshold: 30} ──────│                      │
   │◄── {threshold: 30} ─────│                          │                      │
```

### Fluxo 2: ESP envia leitura

```
ESP8266                  Gateway:3000              Logging:3002             SQLite
   │                         │                          │                      │
   │── POST /log ───────────►│                          │                      │
   │   {humidity:45,         │── forward ──────────────►│                      │
   │    status:"normal",     │                          │── INSERT log ───────►│
   │    actuator:"off"}      │                          │◄── ok ───────────────│
   │                         │◄── 201 Created ──────────│                      │
   │◄── 201 Created ─────────│                          │                      │
```

### Fluxo 3: App altera threshold

```
App Mobile               Gateway:3000              Control:3001             SQLite
   │                         │                          │                      │
   │── POST /config ────────►│                          │                      │
   │   {threshold: 45}       │── forward ──────────────►│                      │
   │                         │                          │── UPDATE threshold ─►│
   │                         │                          │◄── ok ───────────────│
   │                         │◄── {message: "ok"} ──────│                      │
   │◄── {message: "ok"} ─────│                          │                      │
   │                         │                          │                      │
   │  (Proximo ciclo do ESP busca nova config e aplica)                        │
```

---

## 5. PONTUACAO E CRITERIOS DE AVALIACAO

| Subsistema | Funcionalidade | Pontos | Onde esta no codigo |
|------------|----------------|--------|---------------------|
| **Sistema Embarcado** | Leitura do sensor | 1.0 | `lerSensor()` em moisture_controller.ino:152 |
| | Controle do atuador | 1.0 | `atualizarLEDs()` em moisture_controller.ino:178 |
| | Config via backend | 1.0 | `buscarConfig()` em moisture_controller.ino:99 |
| | Envio para backend | 1.0 | `enviarLog()` em moisture_controller.ino:120 |
| **App Mobile** | Leitura do backend | 1.0 | ApiService.js (todos metodos GET) |
| | Visualizacao dados | 1.0 | DashboardScreen.js, HistoryScreen.js |
| | Config do embarcado | 1.0 | ConfigScreen.js + ApiService.updateConfig() |
| **Backend** | Config do embarcado | 1.0 | Control Service inteiro |
| | Receb. dados ESP | 1.0 | POST /log em Logging Service |
| | Envio para app | 1.0 | GET /log, GET /log/latest, GET /log/statistics |

---

## 6. PERGUNTAS FREQUENTES NA APRESENTACAO

**P: Por que usar API Gateway?**
- Ponto unico de entrada (ESP e App so precisam conhecer um endereco)
- Centraliza CORS, logging, e futuramente autenticacao
- Facilita adicionar novos servicos sem alterar clientes

**P: Como o ESP sabe quando irrigar?**
```
Se umidade < threshold → status = critical/low → LED vermelho
Se umidade >= threshold → status = normal → LED verde
```

**P: O que acontece se o backend cair?**
- ESP continua funcionando com ultimo threshold conhecido
- Funcoes `buscarConfig()` e `enviarLog()` verificam WiFi antes
- App mostra erro e botao "Tentar Novamente"

**P: Por que usar Fastify ao inves de Express?**
- Mais rapido (benchmark)
- Validacao de schema embutida
- Melhor suporte a TypeScript
- Plugins oficiais (proxy, cors, etc)

**P: Como funciona a paginacao no GET /log?**

```javascript
GET /log?limit=50&offset=0
// Retorna logs 1-50

GET /log?limit=50&offset=50
// Retorna logs 51-100

Response: {
  logs: [...],
  pagination: {
    total: 150,
    limit: 50,
    offset: 0,
    hasMore: true
  }
}
```

**P: O que e timestamp Unix?**
- Segundos desde 01/01/1970
- `Math.floor(Date.now() / 1000)` em JS
- Facilita comparacoes e armazenamento

---

## 7. COMO RODAR O PROJETO (para demonstracao)

**Terminal 1 - Control Service:**
```bash
cd backend/services/control
npm install
npm start
# Roda em http://localhost:3001
```

**Terminal 2 - Logging Service:**
```bash
cd backend/services/logging
npm install
npm start
# Roda em http://localhost:3002
```

**Terminal 3 - API Gateway:**
```bash
cd backend/gateway
npm install
npm start
# Roda em http://localhost:3000
```

**Terminal 4 - App Mobile:**
```bash
cd mobile
npm install
npm start
# Escaneie QR code com Expo Go no celular
```

**Firmware:**
1. Abra Arduino IDE
2. Ajuste WIFI_SSID, WIFI_PASSWORD e SERVER_URL
3. Upload para ESP8266

---

## 8. RESUMO PARA MEMORIZAR

```
ESP8266 (C++):
- Le sensor A0 → converte 0-100%
- Compara com threshold → atualiza LEDs
- GET /config a cada 10s → atualiza threshold
- POST /log a cada 1s → envia leitura

Backend (Node.js):
- Gateway (3000) → roteia para servicos
- Control (3001) → CRUD de configuracoes (threshold)
- Logging (3002) → CRUD de logs (historico)
- SQLite → banco de dados local

App (React Native):
- Dashboard → ultima leitura + grafico
- Config → ajustar threshold
- History → estatisticas + lista de logs
- Axios → comunicacao HTTP
- Custom Hooks → gerenciar estado de requisicoes
```

---

## 9. REFERENCIAS DOS ARQUIVOS

### Sistema Embarcado
- `firmware/moisture_controller.ino` - Codigo principal do ESP8266

### Backend
- `backend/gateway/src/server.js` - API Gateway
- `backend/services/control/src/server.js` - Control Service
- `backend/services/control/src/controllers/ConfigurationController.js`
- `backend/services/control/src/services/ConfigurationService.js`
- `backend/services/control/src/models/ConfigurationModel.js`
- `backend/services/control/src/config/database.js`
- `backend/services/control/src/routes/index.js`
- `backend/services/logging/src/server.js` - Logging Service
- `backend/services/logging/src/controllers/LogController.js`
- `backend/services/logging/src/services/LogService.js`
- `backend/services/logging/src/models/LogModel.js`
- `backend/services/logging/src/routes/index.js`

### App Mobile
- `mobile/App.js` - Entrada do app
- `mobile/src/screens/DashboardScreen.js` - Tela principal
- `mobile/src/screens/ConfigScreen.js` - Configuracao
- `mobile/src/screens/HistoryScreen.js` - Historico
- `mobile/src/services/ApiService.js` - Comunicacao HTTP
- `mobile/src/hooks/useApi.js` - Custom hooks

---

**Boa sorte na apresentacao!**
