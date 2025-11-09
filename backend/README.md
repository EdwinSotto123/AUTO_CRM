# VoiceFlow CRM Backend

Backend API REST para VoiceFlow CRM. Orquesta todos los servicios y expone endpoints para el frontend.

## 🎯 Propósito

Este backend es el **orquestador** que:
- Expone API REST para el frontend
- Coordina entre AI Service y MCPs
- Maneja autenticación de usuarios
- Cachea métricas de analytics
- Procesa comandos en lenguaje natural

## 📡 Endpoints Principales

### Dashboard
- `GET /api/dashboard` - Métricas del dashboard
- `GET /api/dashboard/refresh` - Refrescar métricas

### Contacts
- `GET /api/contacts` - Listar contactos
- `GET /api/contacts/:id` - Obtener contacto
- `POST /api/contacts` - Crear contacto
- `PUT /api/contacts/:id` - Actualizar contacto
- `DELETE /api/contacts/:id` - Eliminar contacto

### Deals
- `GET /api/deals` - Listar deals
- `GET /api/deals/:id` - Obtener deal
- `PUT /api/deals/:id` - Actualizar deal
- `GET /api/deals/by-stage/summary` - Resumen por stage

### Tasks
- `GET /api/tasks` - Listar tareas
- `POST /api/tasks` - Crear tarea
- `PUT /api/tasks/:id` - Actualizar tarea

### Interactions
- `GET /api/interactions` - Listar interacciones
- `GET /api/interactions/:id` - Obtener interacción

### Command Center
- `POST /api/command` - Procesar comando de texto
- `POST /api/command/voice` - Procesar comando de voz

### Search
- `POST /api/search` - Búsqueda inteligente con AI
- `GET /api/search?q=query` - Búsqueda simple

### Channels
- `GET /api/channels` - Estado de canales
- `POST /api/channels/gmail/connect` - Conectar Gmail
- `POST /api/channels/whatsapp/connect` - Conectar WhatsApp
- `POST /api/channels/meet/connect` - Conectar Meet

### Analytics
- `GET /api/analytics/advanced` - Métricas avanzadas
- `GET /api/analytics/anomalies` - Detectar anomalías
- `POST /api/analytics/refresh` - Refrescar métricas

## 🚀 Despliegue

### Local
```bash
cd backend
npm install
cp .env.example .env
# Editar .env con tus URLs de servicios
npm run dev
```

### Cloud Run
```bash
cd backend
gcloud run deploy voiceflow-crm-backend \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars-file .env.yaml
```

## 🔗 Integración con Servicios

```
Frontend (React)
      ↓ HTTP REST
Backend API (Node.js)
      ↓
   ┌──┴──┬──────┬─────────┬──────────┐
   ↓     ↓      ↓         ↓          ↓
AI     Analytics  MCP    BigQuery  Firestore
Service  Service  Servers
```

## 🔒 Autenticación

En desarrollo, el auth está deshabilitado. En producción:

```javascript
// Headers requeridos
Authorization: Bearer <JWT_TOKEN>
```

## 📊 Ejemplo de Uso

```javascript
// Obtener dashboard
const response = await fetch('http://localhost:8080/api/dashboard', {
  headers: {
    'Authorization': 'Bearer YOUR_TOKEN'
  }
});

const data = await response.json();
console.log(data.metrics);

// Procesar comando
const commandResponse = await fetch('http://localhost:8080/api/command', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer YOUR_TOKEN'
  },
  body: JSON.stringify({
    command: 'Muestra todos los deals mayores a $50k'
  })
});

const result = await commandResponse.json();
console.log(result.result);
```

## 🧪 Testing

```bash
# Health check
curl http://localhost:8080/health

# Dashboard
curl http://localhost:8080/api/dashboard

# Contacts
curl http://localhost:8080/api/contacts?limit=10

# Command
curl -X POST http://localhost:8080/api/command \
  -H "Content-Type: application/json" \
  -d '{"command": "Dame información del deal con TechCorp"}'
```

## 📦 Dependencias

- `express` - Framework web
- `@google-cloud/firestore` - Base de datos en tiempo real
- `@google-cloud/bigquery` - Analytics
- `axios` - HTTP client para servicios
- `jsonwebtoken` - Autenticación JWT
- `helmet` - Seguridad
- `cors` - CORS
- `express-rate-limit` - Rate limiting

## Licencia

MIT
