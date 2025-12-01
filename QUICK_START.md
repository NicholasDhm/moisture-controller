# Guia Rápido de Inicialização

Este documento fornece instruções rápidas para colocar todo o sistema funcionando.

## 🚀 Início Rápido (5 minutos)

### 1. Backend (Terminal 1)

```bash
# Dê permissão de execução ao script
chmod +x start-backend.sh

# Execute o script
./start-backend.sh
```

O script irá:
- ✅ Instalar dependências automaticamente
- ✅ Iniciar Control Service (porta 3001)
- ✅ Iniciar Logging Service (porta 3002)
- ✅ Iniciar API Gateway (porta 3000)

**Verificação**: Abra http://localhost:3000 no navegador

---

### 2. App Mobile (Terminal 2)

```bash
cd mobile

# Instale dependências (primeira vez apenas)
npm install

# Configure o IP da API
# Edite mobile/app.json e ajuste:
# "extra": { "apiUrl": "http://SEU_IP:3000" }

# Inicie o Expo
npm start
```

Escaneie o QR code com o app Expo Go no seu celular.

---

### 3. ESP8266/ESP32

**Hardware:**
- Conecte sensor de umidade no pino A0
- Conecte LED/relé no pino D1

**Software:**
1. Abra `firmware/moisture_controller.ino` no Arduino IDE
2. Configure Wi-Fi:
   ```cpp
   const char* WIFI_SSID = "SeuWiFi";
   const char* WIFI_PASSWORD = "SuaSenha";
   ```
3. Configure IP do backend:
   ```cpp
   const char* API_GATEWAY_URL = "http://192.168.1.100:3000";
   ```
   ⚠️ **Substitua 192.168.1.100 pelo IP do seu computador!**
4. Carregue o código
5. Abra Serial Monitor (115200 baud)

---

## 🔍 Como Descobrir Seu IP

### Windows:
```cmd
ipconfig
```
Procure por "Endereço IPv4" na interface de rede ativa

### macOS/Linux:
```bash
ifconfig
# ou
ip addr show
```
Procure pelo IP que começa com 192.168.x.x ou 10.0.x.x

---

## ✅ Checklist de Verificação

- [ ] Backend rodando (3 serviços)
- [ ] Browser abre http://localhost:3000
- [ ] ESP conectou ao Wi-Fi (veja Serial Monitor)
- [ ] ESP envia dados (veja logs no Serial Monitor)
- [ ] App mobile conectou
- [ ] App mostra dados do sensor

---

## 🐛 Problemas Comuns

### Backend não inicia
```bash
# Verifique se as portas estão livres
lsof -i :3000
lsof -i :3001
lsof -i :3002

# Mate processos se necessário
kill -9 <PID>
```

### ESP não conecta
- Certifique-se que é rede 2.4GHz
- Verifique SSID e senha
- Aproxime do roteador

### App não conecta
- Smartphone e PC devem estar na mesma rede Wi-Fi
- Verifique IP em app.json
- Teste no navegador do celular: http://SEU_IP:3000
- Alternativa: use túnel `npm start -- --tunnel`

---

## 📊 Testando o Sistema

### 1. Teste Backend via cURL:

```bash
# Health check
curl http://localhost:3000/health/all

# Buscar threshold
curl http://localhost:3000/config

# Criar log manualmente
curl -X POST http://localhost:3000/log \
  -H "Content-Type: application/json" \
  -d '{"timestamp": 1701345600, "humidity": 45, "status": "normal", "actuator": "off"}'

# Buscar logs
curl http://localhost:3000/log?limit=10
```

### 2. Teste ESP:
- Veja Serial Monitor
- Deve mostrar:
  - Conexão Wi-Fi
  - Leitura do sensor
  - Envio de dados
  - Resposta do backend

### 3. Teste App:
- Dashboard deve mostrar última leitura
- Gráfico deve aparecer (após algumas leituras)
- Config deve permitir alterar threshold
- Histórico deve listar logs

---

## 📱 Fluxo Completo de Teste

1. **Inicie o backend** → Verifique no browser
2. **Carregue o firmware** → Veja Serial Monitor
3. **Aguarde 1 minuto** → ESP envia primeira leitura
4. **Abra o app** → Veja dados no Dashboard
5. **Altere o threshold no app** → Ex: 40%
6. **Aguarde ESP buscar nova config** → Máx 5 minutos
7. **Molhe o sensor** → Veja umidade subir
8. **Seque o sensor** → Veja atuador ligar

---

## 🎯 Sistema Funcionando

Quando tudo estiver OK, você verá:

**Serial Monitor do ESP:**
```
✓ Wi-Fi conectado
✓ Threshold: 30%
│ Umidade: 45%
✓ Dados enviados com sucesso
```

**Browser (localhost:3000):**
```json
{
  "name": "Moisture Controller API Gateway",
  "version": "1.0.0",
  ...
}
```

**App Mobile:**
- Dashboard mostrando 45% de umidade
- Status: Normal
- Atuador: Desligado
- Gráfico com linha verde

---

## 📞 Precisa de Ajuda?

1. Consulte README.md completo
2. Veja seção Troubleshooting
3. Verifique logs de cada serviço
4. Entre em contato com professor/orientador

---

**Boa sorte com o projeto! 🚀**
