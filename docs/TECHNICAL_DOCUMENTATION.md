# Documentação Técnica Completa - Sistema de Controle de Umidade

## 1. Visão Geral da Arquitetura

### 1.1 Padrões Arquiteturais

O sistema foi desenvolvido seguindo os seguintes padrões e princípios:

**Microservices Architecture**
- Separação clara de responsabilidades
- Comunicação via HTTP/REST
- Bancos de dados independentes
- Deploy e escalabilidade independentes

**API Gateway Pattern**
- Ponto único de entrada para clientes
- Roteamento transparente
- Facilita adição de features (auth, rate limiting, caching)

**Layered Architecture** (MVC Expandido)
```
┌─────────────────────────────────────────┐
│         PRESENTATION LAYER              │
│  Controllers (HTTP Request Handlers)    │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│         SERVICE LAYER                   │
│  Business Logic & Orchestration         │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│         DATA ACCESS LAYER               │
│  Models & Database Operations           │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│         DATABASE                        │
│  SQLite (Control & Logging)             │
└─────────────────────────────────────────┘
```

### 1.2 Decisões Técnicas

**Por que Node.js + Fastify?**
- Performance superior ao Express
- Validação de schema nativa
- TypeScript-ready (facilita migração futura)
- Ecossistema maduro

**Por que SQLite?**
- Zero configuração
- Suficiente para aplicações IoT de médio porte
- Backup simples (apenas um arquivo)
- Ideal para prototipagem e produção acadêmica

**Por que React Native + Expo?**
- Desenvolvimento cross-platform
- Hot reload para desenvolvimento rápido
- Não necessita Xcode/Android Studio
- Deploy simplificado

**Por que ESP8266/ESP32?**
- Wi-Fi integrado
- Baixo custo
- Grande comunidade
- Fácil programação via Arduino IDE

---

## 2. Estrutura de Dados

### 2.1 Control Service - Database Schema

```sql
-- Tabela: configurations
CREATE TABLE configurations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  description TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_config_key ON configurations(key);

-- Dados iniciais
INSERT INTO configurations (key, value, description) VALUES (
  'threshold',
  '30',
  'Threshold de umidade do solo em porcentagem'
);
```

**Justificativa:**
- `key` UNIQUE garante apenas um threshold por vez
- `value` como TEXT permite flexibilidade (números, strings, JSON)
- Timestamps para auditoria

### 2.2 Logging Service - Database Schema

```sql
-- Tabela: sensor_logs
CREATE TABLE sensor_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  timestamp INTEGER NOT NULL,
  humidity INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'normal',
  actuator_state TEXT NOT NULL DEFAULT 'off',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  CHECK (humidity >= 0 AND humidity <= 100),
  CHECK (status IN ('normal', 'low', 'critical')),
  CHECK (actuator_state IN ('on', 'off'))
);

-- Índices para performance
CREATE INDEX idx_logs_timestamp ON sensor_logs(timestamp DESC);
CREATE INDEX idx_logs_status ON sensor_logs(status);
CREATE INDEX idx_logs_created_at ON sensor_logs(created_at DESC);
```

**Justificativa:**
- `timestamp` como INTEGER (Unix timestamp) para performance
- CHECKs constraints garantem integridade dos dados
- Índices otimizam queries de busca e ordenação
- `created_at` para timestamp do servidor (auditoria)

---

## 3. API Reference Completa

### 3.1 Control Service API

**Base URL**: `http://localhost:3001`

#### GET /config
Busca threshold atual (usado pelo ESP).

**Request:**
```http
GET /config HTTP/1.1
```

**Response 200:**
```json
{
  "threshold": 30
}
```

---

#### POST /config
Atualiza threshold (usado pelo App Mobile).

**Request:**
```http
POST /config HTTP/1.1
Content-Type: application/json

{
  "threshold": 45
}
```

**Response 200:**
```json
{
  "message": "Threshold atualizado com sucesso",
  "data": {
    "threshold": 45,
    "updated_at": "2025-11-30T10:30:00.000Z"
  }
}
```

**Response 400** (Validação):
```json
{
  "error": "Bad Request",
  "message": "Threshold deve ser um número entre 0 e 100"
}
```

---

#### GET /configurations
Lista todas as configurações (admin).

**Response 200:**
```json
{
  "count": 1,
  "data": [
    {
      "id": 1,
      "key": "threshold",
      "value": 30,
      "description": "Threshold de umidade...",
      "updated_at": "2025-11-30T10:00:00.000Z",
      "created_at": "2025-11-30T09:00:00.000Z"
    }
  ]
}
```

---

#### GET /health
Health check do serviço.

**Response 200:**
```json
{
  "status": "ok",
  "service": "control-service",
  "timestamp": "2025-11-30T10:30:00.000Z"
}
```

---

### 3.2 Logging Service API

**Base URL**: `http://localhost:3002`

#### POST /log
Cria novo log (usado pelo ESP).

**Request:**
```http
POST /log HTTP/1.1
Content-Type: application/json

{
  "timestamp": 1701345600,
  "humidity": 45,
  "status": "normal",
  "actuator": "off"
}
```

**Response 201:**
```json
{
  "message": "Log criado com sucesso",
  "data": {
    "id": 1,
    "timestamp": 1701345600,
    "humidity": 45,
    "status": "normal",
    "actuator_state": "off",
    "created_at": "2025-11-30T10:30:00.000Z"
  }
}
```

**Response 400:**
```json
{
  "error": "Bad Request",
  "message": "Campo 'humidity' é obrigatório"
}
```

---

#### GET /log
Busca logs com filtros (usado pelo App).

**Query Parameters:**
- `limit` (number, default: 100): Máximo de registros
- `offset` (number, default: 0): Offset para paginação
- `status` (string): Filtrar por status (normal, low, critical)
- `startDate` (number): Timestamp Unix inicial
- `endDate` (number): Timestamp Unix final

**Request:**
```http
GET /log?limit=20&offset=0 HTTP/1.1
```

**Response 200:**
```json
{
  "logs": [
    {
      "id": 1,
      "timestamp": 1701345600,
      "humidity": 45,
      "status": "normal",
      "actuator_state": "off",
      "created_at": "2025-11-30T10:00:00.000Z"
    },
    ...
  ],
  "pagination": {
    "total": 150,
    "limit": 20,
    "offset": 0,
    "hasMore": true
  }
}
```

---

#### GET /log/latest
Busca último log registrado.

**Response 200:**
```json
{
  "id": 150,
  "timestamp": 1701349200,
  "humidity": 42,
  "status": "normal",
  "actuator_state": "off",
  "created_at": "2025-11-30T11:00:00.000Z"
}
```

**Response 404:**
```json
{
  "error": "Not Found",
  "message": "Nenhum log encontrado"
}
```

---

#### GET /log/statistics
Busca estatísticas dos logs.

**Query Parameters:**
- `startDate` (number): Timestamp inicial
- `endDate` (number): Timestamp final

**Response 200:**
```json
{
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

#### DELETE /log/cleanup
Remove logs mais antigos que X dias (admin).

**Query Parameters:**
- `days` (number, required): Dias de retenção

**Request:**
```http
DELETE /log/cleanup?days=30 HTTP/1.1
```

**Response 200:**
```json
{
  "message": "25 logs deletados com sucesso",
  "deleted_count": 25
}
```

---

### 3.3 API Gateway

**Base URL**: `http://localhost:3000`

O Gateway roteia todas as requisições para os microservices apropriados.

#### Roteamento

| Prefixo | Destino | Descrição |
|---------|---------|-----------|
| `/config*` | Control Service | Configurações |
| `/configurations*` | Control Service | CRUD admin |
| `/log*` | Logging Service | Logs |
| `/health` | Gateway | Health do gateway |
| `/health/control` | Control Service | Health do control |
| `/health/logging` | Logging Service | Health do logging |
| `/health/all` | Todos | Health agregado |

#### GET /
Informações do gateway.

**Response 200:**
```json
{
  "name": "Moisture Controller API Gateway",
  "version": "1.0.0",
  "description": "Gateway para o sistema...",
  "services": {
    "control": {
      "url": "http://localhost:3001",
      "endpoints": [...]
    },
    "logging": {
      "url": "http://localhost:3002",
      "endpoints": [...]
    }
  },
  "health": {...}
}
```

---

## 4. Firmware ESP - Especificações

### 4.1 Configurações Ajustáveis

```cpp
// Wi-Fi
const char* WIFI_SSID = "...";
const char* WIFI_PASSWORD = "...";

// Backend
const char* API_GATEWAY_URL = "http://192.168.1.100:3000";

// Hardware
const int SENSOR_PIN = A0;        // Pino do sensor
const int ACTUATOR_PIN = D1;      // Pino do atuador

// Timing
const unsigned long READ_INTERVAL = 60000;           // 1 minuto
const unsigned long CONFIG_UPDATE_INTERVAL = 300000; // 5 minutos

// Calibração do Sensor
const int DRY_VALUE = 1023;   // Valor no ar
const int WET_VALUE = 300;    // Valor na água
```

### 4.2 Máquina de Estados

```
┌─────────────────────────────────────────────────────────┐
│                    FIRMWARE STATE MACHINE               │
└─────────────────────────────────────────────────────────┘

      [POWER ON]
           │
           ▼
    ┌──────────────┐
    │  INITIALIZE  │
    │  - Setup I/O │
    │  - WiFi      │
    │  - Fetch CFG │
    └──────┬───────┘
           │
           ▼
    ┌──────────────┐
    │  MAIN LOOP   │◄──────────────┐
    └──────┬───────┘               │
           │                       │
           ├───[Every 60s]────────►│
           │                       │
           ▼                       │
    ┌──────────────┐               │
    │  READ SENSOR │               │
    └──────┬───────┘               │
           │                       │
           ▼                       │
    ┌──────────────┐               │
    │ APPLY LOGIC  │               │
    │ if < thresh  │               │
    │   → ON       │               │
    │ else         │               │
    │   → OFF      │               │
    └──────┬───────┘               │
           │                       │
           ▼                       │
    ┌──────────────┐               │
    │  SEND DATA   │               │
    │  POST /log   │               │
    └──────┬───────┘               │
           │                       │
           ├───[Every 5min]────────┤
           │                       │
           ▼                       │
    ┌──────────────┐               │
    │ UPDATE CONFIG│               │
    │  GET /config │               │
    └──────┬───────┘               │
           │                       │
           └───────────────────────┘
```

### 4.3 Formato de Comunicação

**GET /config Response:**
```json
{
  "threshold": 30
}
```

**POST /log Request:**
```json
{
  "timestamp": 1701345600,
  "humidity": 45,
  "status": "normal",
  "actuator": "off"
}
```

**Determinação do Status:**
```cpp
if (humidity < threshold - 10) {
  status = "critical";
} else if (humidity < threshold) {
  status = "low";
} else {
  status = "normal";
}
```

---

## 5. Mobile App - Componentes

### 5.1 Estrutura de Navegação

```
App.js (Root)
  │
  ├── BottomNavigation
  │     │
  │     ├── DashboardScreen
  │     │     ├── LastReadingCard
  │     │     └── ChartCard
  │     │
  │     ├── ConfigScreen
  │     │     ├── ThresholdSlider
  │     │     └── SaveButton
  │     │
  │     └── HistoryScreen
  │           ├── StatisticsCard
  │           └── LogsList
  │
  └── Providers
        ├── PaperProvider (UI)
        └── ApiService (HTTP)
```

### 5.2 Custom Hooks

**useApi(apiFunction, dependencies, immediate)**
- Hook genérico para chamadas à API
- Gerencia loading, error, data states
- Suporta refresh manual

**useConfig()**
- Hook específico para configuração
- Auto-fetch no mount

**useLogs(params)**
- Hook para buscar logs
- Suporta filtros via params

**useLatestLog(autoRefresh, interval)**
- Hook para último log
- Auto-refresh opcional

**useStatistics(params)**
- Hook para estatísticas
- Suporta filtro de período

### 5.3 Fluxo de Dados

```
┌─────────────────────────────────────────────────────────┐
│                    DATA FLOW - MOBILE                   │
└─────────────────────────────────────────────────────────┘

    User Action
        │
        ▼
┌──────────────────┐
│   React Screen   │
│   (Component)    │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│   Custom Hook    │
│   (useApi)       │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│   ApiService     │
│   (Axios)        │
└────────┬─────────┘
         │
         ▼ HTTP
┌──────────────────┐
│   API Gateway    │
│   (Backend)      │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│   Microservice   │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│    Database      │
└──────────────────┘
```

---

## 6. Considerações de Produção

### 6.1 Segurança

**Implementar em produção:**
- [ ] HTTPS/TLS (Let's Encrypt)
- [ ] Autenticação JWT
- [ ] Rate limiting (fastify-rate-limit)
- [ ] CORS específico por domínio
- [ ] Sanitização de inputs
- [ ] Proteção contra SQL injection (já mitigado com prepared statements)
- [ ] Secrets em variáveis de ambiente (não hardcoded)

### 6.2 Escalabilidade

**Para crescimento:**
- [ ] Migrar SQLite → PostgreSQL/MongoDB
- [ ] Load balancer na frente do Gateway
- [ ] Horizontal scaling dos microservices
- [ ] Cache com Redis
- [ ] Message queue para logs (RabbitMQ/Kafka)
- [ ] CDN para assets do app

### 6.3 Monitoramento

**Ferramentas recomendadas:**
- [ ] Prometheus + Grafana (métricas)
- [ ] ELK Stack (logs centralizados)
- [ ] Sentry (error tracking)
- [ ] Uptime monitoring (Pingdom/UptimeRobot)
- [ ] APM (Application Performance Monitoring)

### 6.4 Deployment

**Opções:**
- **Backend**: Docker + Docker Compose, Kubernetes, Heroku, AWS/GCP
- **Mobile**: Expo EAS Build → Google Play/App Store
- **ESP**: OTA updates via ESP8266httpUpdate

---

## 7. Testes Automatizados (Futuro)

### 7.1 Backend

```javascript
// Exemplo: test/control.test.js
describe('Control Service', () => {
  it('should get threshold', async () => {
    const response = await request(app).get('/config');
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('threshold');
  });
  
  it('should update threshold', async () => {
    const response = await request(app)
      .post('/config')
      .send({ threshold: 40 });
    expect(response.status).toBe(200);
    expect(response.body.data.threshold).toBe(40);
  });
});
```

### 7.2 Mobile

```javascript
// Exemplo: __tests__/DashboardScreen.test.js
import { render, waitFor } from '@testing-library/react-native';
import DashboardScreen from '../src/screens/DashboardScreen';

test('renders dashboard with data', async () => {
  const { getByText } = render(<DashboardScreen />);
  await waitFor(() => {
    expect(getByText(/Última Leitura/i)).toBeTruthy();
  });
});
```

---

## 8. Manutenção e Evolução

### 8.1 Boas Práticas Implementadas

✅ **Clean Code**
- Nomes descritivos
- Funções pequenas e focadas
- Comentários explicativos
- Separação de responsabilidades

✅ **DRY (Don't Repeat Yourself)**
- Código reutilizável
- Helpers e utilities
- Custom hooks no mobile

✅ **SOLID Principles**
- Single Responsibility (cada classe/módulo tem um propósito)
- Open/Closed (extensível sem modificar código existente)
- Dependency Inversion (abstrações, não implementações concretas)

✅ **Error Handling**
- Try-catch em todas operações críticas
- Mensagens de erro descritivas
- Logs estruturados
- Fallbacks e valores padrão

✅ **Documentação**
- Comentários em português para código acadêmico
- JSDoc para funções complexas
- README detalhado
- API documentation (Swagger quando em dev)

### 8.2 Roadmap de Melhorias

**Versão 2.0:**
- [ ] Múltiplos dispositivos/zonas
- [ ] Dashboard web (React)
- [ ] Machine Learning para previsão de irrigação
- [ ] Integração com previsão do tempo

**Versão 2.1:**
- [ ] Relatórios PDF/Excel
- [ ] Alertas via email/SMS
- [ ] Modo offline no mobile
- [ ] PWA (Progressive Web App)

**Versão 2.2:**
- [ ] Controle por voz (Alexa/Google Assistant)
- [ ] Integração com IFTTT
- [ ] Gamificação (economia de água)
- [ ] Compartilhamento social

---

## 9. Referências Técnicas

### 9.1 Documentações Oficiais

- [Fastify Documentation](https://www.fastify.io/docs/latest/)
- [React Native Documentation](https://reactnative.dev/docs/getting-started)
- [Expo Documentation](https://docs.expo.dev/)
- [Arduino ESP8266 Core](https://arduino-esp8266.readthedocs.io/)
- [Victory Charts](https://formidable.com/open-source/victory/docs/native/)

### 9.2 Padrões e Arquitetura

- [Microservices Pattern](https://microservices.io/patterns/microservices.html)
- [API Gateway Pattern](https://microservices.io/patterns/apigateway.html)
- [Repository Pattern](https://martinfowler.com/eaaCatalog/repository.html)
- [Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)

---

**Documento criado em: 30/11/2025**  
**Versão do Sistema: 1.0.0**  
**Projeto Acadêmico - UFSC**
