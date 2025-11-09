# Analytics Service - VoiceFlow CRM

Servicio de análisis que calcula métricas agregadas, detecta anomalías y genera insights para el dashboard del CRM.

## 🎯 Propósito

Este servicio es el **reportero** del CRM. Ejecuta queries complejas en BigQuery para calcular:
- Métricas del dashboard (Active Deals, Pipeline, Win Rate)
- Conversiones entre stages
- Velocidad del pipeline
- Deals en riesgo
- Anomalías y alertas

## 📊 Métricas Calculadas

### Dashboard Metrics
- **Active Deals**: Número de deals no cerrados
- **Total Pipeline**: Valor total de oportunidades activas
- **Win Rate**: Porcentaje de deals ganados (últimos 90 días)
- **Tasks Due Today**: Tareas que vencen hoy
- **Recent Interactions**: Últimas 10 comunicaciones
- **Deals by Stage**: Distribución por etapa del embudo
- **Pipeline Trend**: Evolución del pipeline (últimos 30 días)
- **Action Items**: Tareas priorizadas

### Advanced Metrics
- **Conversion Rates**: Tasas de conversión entre stages
- **Pipeline Velocity**: Días promedio para cerrar deals
- **At Risk Deals**: Deals sin contacto por 14+ días
- **Top Performers**: Contactos y empresas con mayor valor

### Anomalies
- Pipeline bajó > 20% en un día
- Muchos deals inactivos (5+)
- Deals estancados en un stage

## 🚀 Endpoints

### GET /?action=dashboard
Obtener métricas del dashboard

```bash
curl https://[REGION]-[PROJECT].cloudfunctions.net/analytics-service?action=dashboard
```

**Respuesta:**
```json
{
  "success": true,
  "metrics": {
    "active_deals": 7,
    "total_pipeline": {
      "total_value": 595000,
      "deal_count": 7,
      "avg_deal_size": 85000
    },
    "win_rate": {
      "win_rate": 13.0,
      "won": 1,
      "lost": 2,
      "total": 10
    },
    "tasks_due_today": 3,
    "deals_by_stage": {
      "lead": {"count": 2, "total_value": 200000},
      "qualified": {"count": 2, "total_value": 205000},
      "demo": {"count": 2, "total_value": 130000}
    },
    "pipeline_trend": [
      {"date": "2025-11-01", "pipeline_value": 500000, "deal_count": 5},
      {"date": "2025-11-02", "pipeline_value": 550000, "deal_count": 6}
    ]
  }
}
```

### GET /?action=advanced
Obtener métricas avanzadas

```bash
curl https://[REGION]-[PROJECT].cloudfunctions.net/analytics-service?action=advanced
```

**Respuesta:**
```json
{
  "success": true,
  "metrics": {
    "conversion_rates": {
      "lead_to_qualified": 45.5,
      "qualified_to_demo": 60.0,
      "demo_to_proposal": 75.0
    },
    "pipeline_velocity": {
      "avg_days_to_close": 45.5,
      "min_days": 15,
      "max_days": 90
    },
    "at_risk_deals": [
      {
        "deal_id": "deal_123",
        "title": "TechCorp Implementation",
        "value": 75000,
        "days_since_contact": 21
      }
    ]
  }
}
```

### GET /?action=anomalies
Detectar anomalías

```bash
curl https://[REGION]-[PROJECT].cloudfunctions.net/analytics-service?action=anomalies
```

**Respuesta:**
```json
{
  "success": true,
  "result": {
    "anomalies": [
      {
        "type": "pipeline_drop",
        "severity": "high",
        "message": "Pipeline bajó 25.3% el 2025-11-08",
        "change_pct": -25.3
      },
      {
        "type": "inactive_deals",
        "severity": "medium",
        "message": "7 deals sin contacto por 14+ días",
        "count": 7
      }
    ],
    "count": 2
  }
}
```

### GET /?action=refresh
Refrescar todas las métricas (usado por Cloud Scheduler)

```bash
curl https://[REGION]-[PROJECT].cloudfunctions.net/analytics-service?action=refresh
```

## ⏰ Ejecución Automática

El servicio se ejecuta automáticamente cada hora via Cloud Scheduler:

```bash
# Configurado en deploy.sh
gcloud scheduler jobs create http analytics-refresh-hourly \
  --schedule="0 * * * *" \
  --uri="https://[REGION]-[PROJECT].cloudfunctions.net/analytics-service?action=refresh"
```

## 💾 Cache en Firestore

Las métricas se guardan en Firestore para acceso rápido:

```
/analytics/
  /dashboard_metrics
    - active_deals: 7
    - total_pipeline: {...}
    - calculated_at: "2025-11-09T10:00:00Z"
  
  /advanced_metrics
    - conversion_rates: {...}
    - pipeline_velocity: {...}
    - calculated_at: "2025-11-09T10:00:00Z"
  
  /anomalies
    - anomalies: [...]
    - detected_at: "2025-11-09T10:00:00Z"
```

El frontend puede leer directamente de Firestore para obtener métricas actualizadas sin llamar a BigQuery.

## 🔄 Flujo de Datos

```
Cloud Scheduler (cada hora)
         ↓
analytics-service?action=refresh
         ↓
Ejecuta queries en BigQuery
         ↓
Calcula métricas agregadas
         ↓
Guarda en Firestore
         ↓
Frontend lee de Firestore (tiempo real)
```

## 📈 Queries SQL Principales

### Win Rate
```sql
SELECT 
  COUNT(CASE WHEN stage = 'closed_won' THEN 1 END) * 100.0 / COUNT(*) as win_rate
FROM crm_data.deals
WHERE created_at >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 90 DAY);
```

### Pipeline Trend
```sql
SELECT 
  DATE(created_at) as date,
  SUM(value) as pipeline_value,
  COUNT(*) as deal_count
FROM crm_data.deals
WHERE created_at >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)
GROUP BY date
ORDER BY date;
```

### At Risk Deals
```sql
WITH last_interactions AS (
  SELECT deal_id, MAX(timestamp) as last_interaction
  FROM crm_data.interactions
  GROUP BY deal_id
)
SELECT d.*, DATE_DIFF(CURRENT_DATE(), DATE(li.last_interaction), DAY) as days_since_contact
FROM crm_data.deals d
LEFT JOIN last_interactions li ON d.deal_id = li.deal_id
WHERE d.stage NOT IN ('closed_won', 'closed_lost')
  AND DATE_DIFF(CURRENT_DATE(), DATE(li.last_interaction), DAY) >= 14;
```

## 🚀 Despliegue

```bash
cd analytics-service

# Instalar dependencias localmente (opcional)
pip install -r requirements.txt

# Desplegar
chmod +x deploy.sh
./deploy.sh
```

## 🧪 Testing Local

```bash
# Ejecutar localmente
functions-framework --target=analytics_service --debug

# Probar endpoints
curl http://localhost:8080?action=dashboard
curl http://localhost:8080?action=advanced
curl http://localhost:8080?action=anomalies
```

## 📊 Métricas de Rendimiento

- Tiempo de cálculo: 2-5 segundos
- Frecuencia de actualización: Cada hora
- Cache en Firestore: Acceso < 100ms
- Queries BigQuery: Optimizadas con índices

## 🔒 Seguridad

- Service Account con permisos de solo lectura en BigQuery
- Permisos de escritura en Firestore
- Rate limiting configurado
- Logs completos para auditoría

## 💡 Uso desde Backend API

```javascript
// Obtener métricas del dashboard
const response = await axios.get(
  'https://[REGION]-[PROJECT].cloudfunctions.net/analytics-service?action=dashboard'
);

const metrics = response.data.metrics;

// O leer directamente de Firestore (más rápido)
const doc = await firestore.collection('analytics').doc('dashboard_metrics').get();
const metrics = doc.data();
```

## Licencia

MIT
