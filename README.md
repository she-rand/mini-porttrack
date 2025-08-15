## 📊 Monitoring Stack (Nivel 3)

### Stack Completo Incluye:
- **Prometheus**: Recolección de métricas
- **Grafana**: Visualización y dashboards
- **AlertManager**: Gestión de alertas
- **Node Exporter**: Métricas del sistema

### Inicio Rápido:
```bash
# Levantar stack completo
docker-compose -f docker-compose.monitoring.yml up -d

# Generar tráfico de prueba
./test-traffic.sh

# Demo rápido
./demo.sh