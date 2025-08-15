#!/bin/bash
echo "🚀 Generando tráfico de prueba..."

# Función para crear barcos aleatorios
create_random_ship() {
  local names=("Ocean Star" "Sea Wolf" "Port Master" "Cargo King" "Wave Runner")
  local types=("Cargo" "Container" "Tanker" "Passenger")
  local statuses=("Docked" "Anchored" "Departing" "Arriving")
  
  local name=${names[$RANDOM % ${#names[@]}]}
  local type=${types[$RANDOM % ${#types[@]}]}
  local status=${statuses[$RANDOM % ${#statuses[@]}]}
  
  curl -s -X POST http://localhost:3000/api/ships \
    -H "Content-Type: application/json" \
    -d "{\"name\":\"$name $RANDOM\",\"type\":\"$type\",\"status\":\"$status\",\"berth\":\"A$((RANDOM % 10 + 1))\"}"
}

# Generar tráfico
for i in {1..20}; do
  # Requests normales
  curl -s http://localhost:3000/api/ships > /dev/null
  curl -s http://localhost:3000/health > /dev/null
  curl -s http://localhost:3000/metrics > /dev/null
  
  # Crear algunos barcos
  if [ $((i % 3)) -eq 0 ]; then
    create_random_ship > /dev/null
  fi
  
  # Generar algunos errores para testing
  if [ $((i % 7)) -eq 0 ]; then
    curl -s http://localhost:3000/api/ships/999 > /dev/null
  fi
  
  echo "📊 Requests enviados: $i/20"
  sleep 1
done

echo "✅ Tráfico de prueba generado!"
echo "📈 Ve a Grafana para ver las métricas: http://localhost:3001"
