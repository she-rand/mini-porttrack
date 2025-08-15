#!/bin/bash
echo "🎪 DEMO - Mini PortTrack Monitoring Stack"
echo "========================================"
echo ""

echo "🚢 1. PortTrack API funcionando:"
curl -s http://localhost:3000/health | jq '.status, .ships_count'
echo ""

echo "📊 2. Métricas en tiempo real:"
curl -s http://localhost:3000/metrics | grep -E "(ships_total|http_requests)" | head -3
echo ""

echo "📈 3. Interfaces disponibles:"
echo "   • Grafana Dashboard: http://localhost:3001 (admin/admin123)"
echo "   • Prometheus: http://localhost:9090"
echo "   • AlertManager: http://localhost:9093"
echo ""

echo "🎯 4. Generando tráfico de demo..."
for i in {1..5}; do
  curl -s http://localhost:3000/api/ships > /dev/null
  echo "   Request $i enviado..."
  sleep 1
done

echo ""
echo "✅ Demo completado! Ve a Grafana para ver los dashboards."
