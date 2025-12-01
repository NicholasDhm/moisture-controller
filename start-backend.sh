#!/bin/bash

###############################################################################
# SCRIPT DE INICIALIZAÇÃO DO BACKEND
# 
# Este script automatiza a instalação e inicialização de todos os serviços
# do backend (Control, Logging e API Gateway)
###############################################################################

echo "╔════════════════════════════════════════════════════════════╗"
echo "║    MOISTURE CONTROLLER - Backend Setup e Inicialização    ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Verifica se Node.js está instalado
if ! command -v node &> /dev/null; then
    echo "❌ Node.js não encontrado!"
    echo "Por favor, instale Node.js 18+ de https://nodejs.org"
    exit 1
fi

echo "✅ Node.js $(node --version) encontrado"
echo ""

# Função para instalar dependências e iniciar serviço
start_service() {
    local service_name=$1
    local service_path=$2
    local port=$3
    
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "📦 Configurando $service_name..."
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    
    cd "$service_path" || exit
    
    # Instala dependências se necessário
    if [ ! -d "node_modules" ]; then
        echo "⏳ Instalando dependências..."
        npm install
        if [ $? -ne 0 ]; then
            echo "❌ Erro ao instalar dependências de $service_name"
            exit 1
        fi
    else
        echo "✅ Dependências já instaladas"
    fi
    
    echo ""
    echo "🚀 Iniciando $service_name na porta $port..."
    echo "   (Aguarde alguns segundos para inicialização)"
    echo ""
    
    # Inicia o serviço em background
    npm start &
    
    # Aguarda serviço inicializar
    sleep 3
    
    cd - > /dev/null
}

# Diretório base do projeto
BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$BASE_DIR"

echo "📂 Diretório do projeto: $BASE_DIR"
echo ""

# Inicia Control Service
start_service "Control Service" "$BASE_DIR/backend/services/control" "3001"

# Inicia Logging Service
start_service "Logging Service" "$BASE_DIR/backend/services/logging" "3002"

# Inicia API Gateway
start_service "API Gateway" "$BASE_DIR/backend/gateway" "3000"

echo ""
echo "╔════════════════════════════════════════════════════════════╗"
echo "║                  ✅ BACKEND INICIADO!                      ║"
echo "╠════════════════════════════════════════════════════════════╣"
echo "║  Control Service:  http://localhost:3001                   ║"
echo "║  Logging Service:  http://localhost:3002                   ║"
echo "║  API Gateway:      http://localhost:3000                   ║"
echo "╠════════════════════════════════════════════════════════════╣"
echo "║  Testando conectividade...                                 ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Aguarda um pouco mais para garantir que os serviços iniciaram
sleep 2

# Testa API Gateway
echo "🧪 Testando API Gateway..."
if curl -s http://localhost:3000/health > /dev/null; then
    echo "   ✅ Gateway está respondendo"
else
    echo "   ⚠️  Gateway ainda não respondeu (pode demorar alguns segundos)"
fi

echo ""
echo "🎯 Próximos passos:"
echo "   1. Abra http://localhost:3000 no navegador para ver informações"
echo "   2. Configure o ESP8266/ESP32 com o IP do seu computador"
echo "   3. Inicie o app mobile"
echo ""
echo "📝 Para parar os serviços:"
echo "   - Pressione Ctrl+C nesta janela"
echo "   - Ou execute: pkill -f 'node.*server.js'"
echo ""
echo "Logs dos serviços aparecerão abaixo:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Aguarda indefinidamente (mantém o script rodando)
wait
