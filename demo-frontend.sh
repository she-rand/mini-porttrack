#!/bin/bash

echo "🎪 DEMO FRONTEND - Mini PortTrack"
echo "================================="
echo ""

echo "🚀 1. Levantando stack completo..."
docker-compose -f docker-compose.monitoring.yml up -d

echo "⏳ 2. Esperando servicios..."
sleep 15

echo "📊 3. URLs disponibles:"
echo "   🌐 Frontend Dashboard: http://localhost:8080"
echo "   🔗 API Backend:        http://localhost:3000"
echo "   📈 Grafana:            http://localhost:3001"
echo "   🔍 Prometheus:         http://localhost:9090"
echo ""

echo "🎯 4. Generando datos de prueba..."
curl -s -X POST http://localhost:3000/api/ships \
  -H "Content-Type: application/json" \
  -d '{"name":"Demo Ship 1","type":"Cargo","status":"Docked","berth":"A1"}' > /dev/null

curl -s -X POST http://localhost:3000/api/ships \
  -H "Content-Type: application/json" \
  -d '{"name":"Demo Ship 2","type":"Container","status":"Anchored"}' > /dev/null

echo "✅ Demo listo!"
echo ""
echo "👉 Abre tu navegador en: http://localhost:8080"
echo "💡 El dashboard se actualiza automáticamente cada 10 segundos"
