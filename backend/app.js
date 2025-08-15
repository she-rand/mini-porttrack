const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const app = express();
const PORT = process.env.PORT || 3000;

// Métricas globales
const metrics = {
  http_requests_total: 0,
  http_requests_failed: 0,
  ships_total: 0,
  ships_docked: 0,
  ships_anchored: 0,
  request_duration_ms: [],
  startup_time: Date.now()
};

// Middleware de métricas
app.use((req, res, next) => {
  const start = Date.now();
  metrics.http_requests_total++;
  
  const originalSend = res.send;
  res.send = function(data) {
    const duration = Date.now() - start;
    metrics.request_duration_ms.push(duration);
    
    // Mantener solo últimas 1000 mediciones
    if (metrics.request_duration_ms.length > 1000) {
      metrics.request_duration_ms.shift();
    }
    
    if (res.statusCode >= 400) {
      metrics.http_requests_failed++;
    }
    
    console.log(`${res.statusCode} ${req.method} ${req.path} - ${duration}ms`);
    return originalSend.call(this, data);
  };
  
  next();
});

app.use(helmet());
app.use(cors());
app.use(express.json());

// Base de datos en memoria
let ships = [
  { id: 1, name: "Cargo Master", type: "Cargo", status: "Docked", berth: "A1" },
  { id: 2, name: "Ocean Explorer", type: "Container", status: "Anchored", berth: null },
  { id: 3, name: "Port Runner", type: "Tanker", status: "Departing", berth: "B3" }
];

// Actualizar métricas de ships
function updateShipMetrics() {
  metrics.ships_total = ships.length;
  metrics.ships_docked = ships.filter(s => s.status === 'Docked').length;
  metrics.ships_anchored = ships.filter(s => s.status === 'Anchored').length;
}
updateShipMetrics();

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    ships_count: ships.length
  });
});

// Métricas en formato Prometheus
app.get('/metrics', (req, res) => {
  const uptime = process.uptime();
  const memUsage = process.memoryUsage();
  const avgDuration = metrics.request_duration_ms.length > 0 
    ? metrics.request_duration_ms.reduce((a, b) => a + b) / metrics.request_duration_ms.length 
    : 0;

  const prometheusMetrics = `
# HELP porttrack_ships_total Total number of ships in port
# TYPE porttrack_ships_total gauge
porttrack_ships_total ${metrics.ships_total}

# HELP porttrack_ships_docked Number of docked ships
# TYPE porttrack_ships_docked gauge
porttrack_ships_docked ${metrics.ships_docked}

# HELP porttrack_ships_anchored Number of anchored ships
# TYPE porttrack_ships_anchored gauge
porttrack_ships_anchored ${metrics.ships_anchored}

# HELP porttrack_berth_utilization_percent Berth utilization percentage
# TYPE porttrack_berth_utilization_percent gauge
porttrack_berth_utilization_percent ${(metrics.ships_docked / 10) * 100}

# HELP porttrack_http_requests_total Total HTTP requests
# TYPE porttrack_http_requests_total counter
porttrack_http_requests_total ${metrics.http_requests_total}

# HELP porttrack_http_requests_failed_total Failed HTTP requests
# TYPE porttrack_http_requests_failed_total counter
porttrack_http_requests_failed_total ${metrics.http_requests_failed}

# HELP porttrack_http_request_duration_ms Average request duration
# TYPE porttrack_http_request_duration_ms gauge
porttrack_http_request_duration_ms ${avgDuration}

# HELP porttrack_uptime_seconds Application uptime in seconds
# TYPE porttrack_uptime_seconds gauge
porttrack_uptime_seconds ${uptime}

# HELP porttrack_memory_usage_bytes Memory usage in bytes
# TYPE porttrack_memory_usage_bytes gauge
porttrack_memory_usage_bytes ${memUsage.heapUsed}
`;

  res.set('Content-Type', 'text/plain');
  res.send(prometheusMetrics.trim());
});

// Ships API
app.get('/api/ships', (req, res) => {
  res.json(ships);
});

app.post('/api/ships', (req, res) => {
  const { name, type, status, berth } = req.body;
  
  if (!name || !type || !status) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  const newShip = {
    id: Math.max(...ships.map(s => s.id), 0) + 1,
    name, type, status, berth: berth || null
  };
  
  ships.push(newShip);
  updateShipMetrics();
  
  res.status(201).json(newShip);
});

app.put('/api/ships/:id', (req, res) => {
  const shipIndex = ships.findIndex(s => s.id === parseInt(req.params.id));
  if (shipIndex === -1) return res.status(404).json({ error: 'Ship not found' });
  
  ships[shipIndex] = { ...ships[shipIndex], ...req.body };
  updateShipMetrics();
  
  res.json(ships[shipIndex]);
});

app.delete('/api/ships/:id', (req, res) => {
  const shipIndex = ships.findIndex(s => s.id === parseInt(req.params.id));
  if (shipIndex === -1) return res.status(404).json({ error: 'Ship not found' });
  
  ships.splice(shipIndex, 1);
  updateShipMetrics();
  
  res.status(204).send();
});

app.listen(PORT, () => {
  console.log(`🚢 Mini PortTrack API running on port ${PORT}`);
  console.log(`📊 Metrics: http://localhost:${PORT}/metrics`);
});

module.exports = app;