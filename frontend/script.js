// Configuración de la API
const API_BASE = window.location.origin;
const REFRESH_INTERVAL = 10000; // 10 segundos

// Estado global de la aplicación
const appState = {
    ships: [],
    filteredShips: [],
    lastUpdate: null,
    systemStatus: 'checking',
    filters: {
        status: '',
        type: ''
    }
};

// Inicialización de la aplicación
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚢 Iniciando Mini PortTrack Dashboard...');
    
    initializeApp();
    setupEventListeners();
    startAutoRefresh();
});

// Inicializar aplicación
async function initializeApp() {
    showLoading(true);
    
    try {
        await Promise.all([
            loadShips(),
            loadMetrics(),
            checkSystemHealth()
        ]);
        
        showToast('Sistema iniciado correctamente', 'success');
    } catch (error) {
        console.error('Error iniciando aplicación:', error);
        showToast('Error al iniciar el sistema', 'error');
    } finally {
        showLoading(false);
    }
}

// Configurar event listeners
function setupEventListeners() {
    // Formulario de agregar barco
    document.getElementById('ship-form').addEventListener('submit', handleShipSubmit);
    
    // Filtros
    document.getElementById('status-filter').addEventListener('change', applyFilters);
    document.getElementById('type-filter').addEventListener('change', applyFilters);
    
    // Teclas de acceso rápido
    document.addEventListener('keydown', handleKeyboardShortcuts);
    
    // Visibilidad de la página
    document.addEventListener('visibilitychange', handleVisibilityChange);
}

// Cargar barcos desde la API
async function loadShips() {
    try {
        const response = await fetch(`${API_BASE}/api/ships`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        const ships = await response.json();
        appState.ships = ships;
        appState.lastUpdate = new Date();
        
        applyFilters();
        updateShipsChangeIndicator();
        
        console.log(`📊 Cargados ${ships.length} barcos`);
    } catch (error) {
        console.error('Error cargando barcos:', error);
        displayError('Error al cargar la lista de barcos');
    }
}

// Mostrar barcos en la interfaz
function displayShips(ships) {
    const container = document.getElementById('ships-list');
    
    if (!ships || ships.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-ship" style="font-size: 3em; color: #ddd; margin-bottom: 15px;"></i>
                <h3>No hay barcos en el puerto</h3>
                <p>Agrega algunos barcos usando el formulario o carga datos de demostración.</p>
                <button onclick="addSampleShips()" class="btn-outline">
                    <i class="fas fa-magic"></i> Agregar Datos Demo
                </button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = ships.map(ship => createShipCard(ship)).join('');
}

// Crear tarjeta de barco
function createShipCard(ship) {
    const createdDate = ship.created_at ? new Date(ship.created_at).toLocaleDateString() : 'N/A';
    const typeIcon = getShipTypeIcon(ship.type);
    
    return `
        <div class="ship-card" data-ship-id="${ship.id}">
            <div class="ship-info">
                <h4>${typeIcon} ${ship.name}</h4>
                <p><strong>Tipo:</strong> ${ship.type}</p>
                <div class="ship-meta">
                    <span><i class="fas fa-map-marker-alt"></i> ${ship.berth || 'Sin muelle asignado'}</span>
                    <span><i class="fas fa-calendar"></i> ${createdDate}</span>
                    <span><i class="fas fa-hashtag"></i> ID: ${ship.id}</span>
                </div>
            </div>
            <div class="ship-actions">
                <span class="status-badge status-${ship.status.toLowerCase()}">${ship.status}</span>
                <div class="action-buttons" style="margin-top: 10px;">
                    <button onclick="editShip(${ship.id})" class="btn-secondary" style="padding: 6px 12px; font-size: 12px;">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="deleteShip(${ship.id})" class="btn-secondary" style="padding: 6px 12px; font-size: 12px; margin-left: 5px;">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Obtener icono según tipo de barco
function getShipTypeIcon(type) {
    const icons = {
        'Cargo': '🚛',
        'Container': '📦',
        'Tanker': '⛽',
        'Passenger': '👥'
    };
    return icons[type] || '🚢';
}

// Cargar métricas del sistema
async function loadMetrics() {
    try {
        const response = await fetch(`${API_BASE}/metrics`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        const data = await response.json();
        updateMetricsDisplay(data);
        
    } catch (error) {
        console.error('Error cargando métricas:', error);
        // No mostrar error aquí, es menos crítico
    }
}

// Actualizar visualización de métricas
function updateMetricsDisplay(data) {
    // Métricas principales
    if (data.business_metrics) {
        const bm = data.business_metrics;
        updateElementText('total-ships', bm.total_ships || 0);
        updateElementText('docked-ships', bm.docked_ships || 0);
        updateElementText('anchored-ships', bm.anchored_ships || 0);
        updateElementText('berth-utilization', `${(bm.berth_utilization_percent || 0).toFixed(1)}%`);
        
        // Actualizar indicador de utilización
        const utilization = bm.berth_utilization_percent || 0;
        const utilStatus = document.getElementById('util-status');
        if (utilStatus) {
            if (utilization > 80) {
                utilStatus.textContent = 'Alta';
                utilStatus.style.color = '#e74c3c';
            } else if (utilization > 50) {
                utilStatus.textContent = 'Media';
                utilStatus.style.color = '#f39c12';
            } else {
                utilStatus.textContent = 'Baja';
                utilStatus.style.color = '#27ae60';
            }
        }
    }
    
    // Métricas técnicas
    if (data.technical_metrics) {
        const tm = data.technical_metrics;
        updateElementText('total-requests', tm.http_requests_total || 0);
        updateElementText('avg-response', `${tm.http_request_duration_avg_ms || 0}ms`);
        updateElementText('system-uptime', formatUptime(tm.system_uptime_seconds || 0));
        
        // Calcular tasa de error
        const errorRate = tm.http_requests_total > 0 
            ? ((tm.http_requests_failed_total || 0) / tm.http_requests_total * 100).toFixed(2)
            : 0;
        updateElementText('error-rate', `${errorRate}%`);
    }
}

// Verificar salud del sistema
async function checkSystemHealth() {
    try {
        const response = await fetch(`${API_BASE}/health`);
        const health = await response.json();
        
        updateSystemStatus(health.status === 'healthy' ? 'healthy' : 'error');
        
        if (health.uptime_seconds) {
            updateElementText('system-uptime', formatUptime(health.uptime_seconds));
        }
        
    } catch (error) {
        console.error('Error verificando salud:', error);
        updateSystemStatus('error');
    }
}

// Actualizar estado del sistema
function updateSystemStatus(status) {
    appState.systemStatus = status;
    
    const statusElement = document.getElementById('system-status');
    const healthDot = document.getElementById('health-dot');
    const healthText = document.getElementById('health-text');
    
    if (statusElement) {
        switch (status) {
            case 'healthy':
                statusElement.textContent = 'Sistema Operativo ✅';
                statusElement.style.color = '#27ae60';
                break;
            case 'error':
                statusElement.textContent = 'Sistema con Problemas ❌';
                statusElement.style.color = '#e74c3c';
                break;
            default:
                statusElement.textContent = 'Verificando Sistema...';
                statusElement.style.color = '#f39c12';
        }
    }
    
    if (healthDot) {
        healthDot.className = `indicator-dot ${status}`;
    }
    
    if (healthText) {
        healthText.textContent = status === 'healthy' 
            ? 'Sistema operativo' 
            : status === 'error' 
            ? 'Sistema con problemas'
            : 'Verificando...';
    }
}

// Manejar envío del formulario
async function handleShipSubmit(event) {
    event.preventDefault();
    
    const formData = getFormData();
    if (!validateFormData(formData)) return;
    
    showLoading(true);
    
    try {
        const response = await fetch(`${API_BASE}/api/ships`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Error del servidor');
        }
        
        const newShip = await response.json();
        
        // Actualizar estado local
        appState.ships.push(newShip);
        
        // Limpiar formulario
        document.getElementById('ship-form').reset();
        
        // Refrescar vista
        await Promise.all([loadShips(), loadMetrics()]);
        
        showToast(`Barco "${newShip.name}" agregado exitosamente`, 'success');
        
    } catch (error) {
        console.error('Error agregando barco:', error);
        showToast(error.message || 'Error al agregar barco', 'error');
    } finally {
        showLoading(false);
    }
}

// Obtener datos del formulario
function getFormData() {
    return {
        name: document.getElementById('ship-name').value.trim(),
        type: document.getElementById('ship-type').value,
        status: document.getElementById('ship-status').value,
        berth: document.getElementById('ship-berth').value.trim() || null
    };
}

// Validar datos del formulario
function validateFormData(data) {
    if (!data.name) {
        showToast('El nombre del barco es requerido', 'error');
        return false;
    }
    
    if (!data.type) {
        showToast('El tipo de barco es requerido', 'error');
        return false;
    }
    
    if (!data.status) {
        showToast('El estado del barco es requerido', 'error');
        return false;
    }
    
    return true;
}

// Aplicar filtros
function applyFilters() {
    const statusFilter = document.getElementById('status-filter').value;
    const typeFilter = document.getElementById('type-filter').value;
    
    appState.filters = { status: statusFilter, type: typeFilter };
    
    let filtered = [...appState.ships];
    
    if (statusFilter) {
        filtered = filtered.filter(ship => ship.status === statusFilter);
    }
    
    if (typeFilter) {
        filtered = filtered.filter(ship => ship.type === typeFilter);
    }
    
    appState.filteredShips = filtered;
    displayShips(filtered);
    
    // Actualizar contador
    const totalShips = appState.ships.length;
    const filteredCount = filtered.length;
    
    if (totalShips !== filteredCount) {
        showToast(`Mostrando ${filteredCount} de ${totalShips} barcos`, 'info');
    }
}

// Editar barco
async function editShip(shipId) {
    const ship = appState.ships.find(s => s.id === shipId);
    if (!ship) return;
    
    // Llenar formulario con datos existentes
    document.getElementById('ship-name').value = ship.name;
    document.getElementById('ship-type').value = ship.type;
    document.getElementById('ship-status').value = ship.status;
    document.getElementById('ship-berth').value = ship.berth || '';
    
    // Scrollear al formulario
    document.querySelector('.add-ship-section').scrollIntoView({ behavior: 'smooth' });
    
    showToast(`Editando: ${ship.name}`, 'info');
}

// Eliminar barco
async function deleteShip(shipId) {
    const ship = appState.ships.find(s => s.id === shipId);
    if (!ship) return;
    
    if (!confirm(`¿Estás seguro de eliminar "${ship.name}"?`)) return;
    
    showLoading(true);
    
    try {
        const response = await fetch(`${API_BASE}/api/ships/${shipId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) throw new Error('Error al eliminar');
        
        // Actualizar estado local
        appState.ships = appState.ships.filter(s => s.id !== shipId);
        
        // Refrescar vista
        await Promise.all([loadShips(), loadMetrics()]);
        
        showToast(`Barco "${ship.name}" eliminado`, 'success');
        
    } catch (error) {
        console.error('Error eliminando barco:', error);
        showToast('Error al eliminar barco', 'error');
    } finally {
        showLoading(false);
    }
}

// Agregar barcos de muestra
async function addSampleShips() {
    const sampleShips = [
        { name: "Atlantic Explorer", type: "Container", status: "Docked", berth: "A1" },
        { name: "Pacific Star", type: "Cargo", status: "Anchored", berth: null },
        { name: "Ocean Breeze", type: "Passenger", status: "Arriving", berth: "B5" },
        { name: "Cargo Master 2000", type: "Cargo", status: "Departing", berth: "C3" },
        { name: "Fuel Transporter", type: "Tanker", status: "Docked", berth: "D2" }
    ];
    
    showLoading(true);
    
    try {
        for (const ship of sampleShips) {
            await fetch(`${API_BASE}/api/ships`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(ship)
            });
        }
        
        await Promise.all([loadShips(), loadMetrics()]);
        showToast(`${sampleShips.length} barcos de demostración agregados`, 'success');
        
    } catch (error) {
        console.error('Error agregando barcos de muestra:', error);
        showToast('Error al agregar barcos de muestra', 'error');
    } finally {
        showLoading(false);
    }
}

// Limpiar todos los barcos
async function clearAllShips() {
    if (!confirm('¿Estás seguro de eliminar TODOS los barcos?')) return;
    
    showLoading(true);
    
    try {
        const deletePromises = appState.ships.map(ship => 
            fetch(`${API_BASE}/api/ships/${ship.id}`, { method: 'DELETE' })
        );
        
        await Promise.all(deletePromises);
        await Promise.all([loadShips(), loadMetrics()]);
        
        showToast('Todos los barcos eliminados', 'success');
        
    } catch (error) {
        console.error('Error limpiando barcos:', error);
        showToast('Error al eliminar barcos', 'error');
    } finally {
        showLoading(false);
    }
}

// Exportar datos
function exportData() {
    const data = {
        ships: appState.ships,
        exportedAt: new Date().toISOString(),
        totalShips: appState.ships.length
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `porttrack-data-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast('Datos exportados correctamente', 'success');
}

// Atajos de teclado
function handleKeyboardShortcuts(event) {
    if (event.ctrlKey || event.metaKey) {
        switch (event.key) {
            case 'r':
                event.preventDefault();
                loadShips();
                break;
            case 'n':
                event.preventDefault();
                document.getElementById('ship-name').focus();
                break;
            case 'e':
                event.preventDefault();
                exportData();
                break;
        }
    }
    
    if (event.key === 'F5') {
        event.preventDefault();
        initializeApp();
    }
}

// Manejar cambio de visibilidad
function handleVisibilityChange() {
    if (document.hidden) {
        console.log('🔍 Página oculta - pausando actualizaciones');
    } else {
        console.log('👁️ Página visible - reanudando actualizaciones');
        initializeApp();
    }
}

// Auto-refresh
function startAutoRefresh() {
    setInterval(async () => {
        if (!document.hidden && appState.systemStatus === 'healthy') {
            try {
                await Promise.all([loadShips(), loadMetrics(), checkSystemHealth()]);
                console.log('🔄 Auto-refresh completado');
            } catch (error) {
                console.error('Error en auto-refresh:', error);
            }
        }
    }, REFRESH_INTERVAL);
}

// Utilidades
function updateElementText(id, text) {
    const element = document.getElementById(id);
    if (element) element.textContent = text;
}

function formatUptime(seconds) {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
}

function updateShipsChangeIndicator() {
    const changeElement = document.getElementById('ships-change');
    if (changeElement && appState.lastUpdate) {
        const timeDiff = Math.floor((Date.now() - appState.lastUpdate) / 1000);
        changeElement.textContent = `Actualizado hace ${timeDiff}s`;
    }
}

function showLoading(show) {
    const spinner = document.getElementById('loading-spinner');
    if (spinner) {
        spinner.style.display = show ? 'flex' : 'none';
    }
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const messageElement = document.getElementById('toast-message');
    
    if (toast && messageElement) {
        messageElement.textContent = message;
        toast.className = `toast ${type}`;
        toast.style.display = 'block';
        
        setTimeout(() => {
            toast.style.display = 'none';
        }, 4000);
    }
    
    console.log(`📢 ${type.toUpperCase()}: ${message}`);
}

function hideToast() {
    const toast = document.getElementById('toast');
    if (toast) toast.style.display = 'none';
}

function displayError(message) {
    const container = document.getElementById('ships-list');
    container.innerHTML = `
        <div class="error-state">
            <i class="fas fa-exclamation-triangle" style="font-size: 3em; color: #e74c3c; margin-bottom: 15px;"></i>
            <h3>Error de Conexión</h3>
            <p>${message}</p>
            <button onclick="loadShips()" class="btn-primary">
                <i class="fas fa-retry"></i> Reintentar
            </button>
        </div>
    `;
}

// Alias para compatibilidad
window.loadShips = loadShips;
window.filterShips = applyFilters;
window.addSampleShips = addSampleShips;
window.clearAllShips = clearAllShips;
window.exportData = exportData;
window.editShip = editShip;
window.deleteShip = deleteShip;
window.hideToast = hideToast;

console.log('🚢 Mini PortTrack Dashboard cargado correctamente');