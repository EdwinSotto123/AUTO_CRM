# AutoCRM

Sistema de gestión de relaciones con clientes que se actualiza automáticamente usando inteligencia artificial. Captura y procesa comunicaciones de Gmail, WhatsApp y Google Meet para mantener el CRM actualizado sin intervención manual.

## Descripción

AutoCRM analiza tus comunicaciones diarias y extrae información relevante automáticamente: contactos, oportunidades de negocio, tareas y sentimiento de las conversaciones. El sistema usa IA multimodal para procesar texto, audio y video.

## Arquitectura

```
Frontend (React + TypeScript)
    ↓
Backend API (Node.js + Express)
    ↓
AI Service (Python + Google Gemini)
    ↓
MCP Servers (Gmail, Meet, Firestore, BigQuery)
    ↓
Google Cloud (Firestore, BigQuery, Storage)
```

## Componentes Principales

### Frontend

**Dashboard**
- Métricas de negocio en tiempo real
- Pipeline de ventas visualizado
- Interacciones recientes
- Tareas pendientes

**Contacts**
- Base de datos de contactos
- Historial de interacciones
- Valor de pipeline por contacto
- Análisis de sentimiento

**Deals**
- Pipeline visual tipo Kanban
- Drag & drop entre etapas
- Filtros por valor y etapa
- Estadísticas de conversión

**Tasks**
- Gestión de tareas
- Organización por fecha y prioridad
- Vinculación a deals y contactos
- Marcado de completadas

**Interactions**
- Timeline de comunicaciones
- Filtros por canal y sentimiento
- Resúmenes generados por IA
- Transcripciones de audio/video

**Command Center**
- Interfaz conversacional
- Comandos en lenguaje natural
- Procesamiento de voz
- Ejecución de acciones

### Backend

**API REST**
- Endpoints CRUD para todas las entidades
- Autenticación JWT
- Rate limiting
- Error handling

**Servicios**

`ai-service-multimodal`
- Procesa texto, audio y video
- Extrae información estructurada
- Genera resúmenes automáticos
- Análisis de sentimiento
- Tecnología: Python, Google Gemini, Speech-to-Text

`analytics-service`
- Calcula métricas agregadas
- Detecta anomalías
- Genera reportes
- Tecnología: Python, BigQuery

`gmail-processor`
- Monitorea Gmail vía webhooks
- Extrae contenido de emails
- Detecta nuevos contactos
- Tecnología: Node.js, Gmail API

`meet-processor`
- Procesa grabaciones de Google Meet
- Transcribe reuniones
- Extrae action items
- Tecnología: Node.js, Google Drive API

`wspp-service`
- Recibe mensajes de WhatsApp
- Procesa voice notes
- Integración con Twilio
- Tecnología: Node.js, Twilio API

### MCP Servers

Conectores especializados que permiten al AI Service interactuar con servicios externos:

`gmail-mcp`
- Envía emails
- Busca conversaciones
- Crea borradores

`meet-mcp`
- Agenda reuniones
- Crea Meet links
- Consulta disponibilidad

`firestore-mcp`
- Lee/escribe datos
- Notificaciones en tiempo real
- Gestión de estados

`bigquery-mcp`
- Ejecuta queries SQL
- Inserta/actualiza registros
- Análisis de datos

## Canales Soportados

### Gmail
- Detección automática de emails entrantes y salientes
- Extracción de contactos y deals
- Análisis de sentimiento
- Generación de resúmenes
- Envío de emails desde Command Center

### WhatsApp Business
- Recepción de mensajes de texto
- Procesamiento de voice notes
- Respuestas automáticas
- Consultas al CRM vía chat

### Google Meet
- Transcripción automática de reuniones
- Identificación de participantes
- Extracción de action items
- Análisis de decisiones tomadas

## Flujo de Datos

### Ejemplo: Email Entrante

1. Email llega a Gmail
2. Gmail envía webhook a `gmail-processor`
3. `gmail-processor` extrae contenido
4. `ai-service` analiza con Gemini:
   - Identifica contacto (nuevo o existente)
   - Detecta oportunidad de negocio
   - Extrae valor y etapa del deal
   - Analiza sentimiento
   - Identifica próximas acciones
5. `bigquery-mcp` guarda datos estructurados
6. `firestore-mcp` notifica al frontend
7. Dashboard se actualiza en tiempo real

**Tiempo total:** ~30 segundos

### Ejemplo: Comando de Voz

1. Usuario presiona micrófono en Command Center
2. Frontend captura audio
3. Backend envía a `ai-service`
4. Speech-to-Text transcribe audio
5. Gemini interpreta comando
6. `ai-service` ejecuta acción (ej: crear tarea)
7. Frontend muestra confirmación

## Instalación

### Requisitos

- Node.js 18+
- Python 3.11+
- Google Cloud Project
- Cuenta de Gmail
- WhatsApp Business API (opcional)

### Backend

```bash
cd backend
npm install
cp .env.example .env
# Configurar variables de entorno
npm run dev
```

Variables de entorno requeridas:
```bash
PORT=8080
PROJECT_ID=your-gcp-project
DATASET_ID=crm_data
AI_SERVICE_URL=https://your-ai-service-url
JWT_SECRET=your-secret-key
FRONTEND_URL=http://localhost:5173
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Variables de entorno:
```bash
VITE_API_URL=http://localhost:8080
```

### AI Service

```bash
cd ai-service-multimodal
pip install -r requirements.txt
python main.py
```

Variables de entorno:
```bash
GOOGLE_CLOUD_PROJECT=your-project-id
GEMINI_API_KEY=your-api-key
```

## Uso

### Conectar Gmail

1. Ir a Settings
2. Click en "Connect Gmail"
3. Autorizar acceso con Google OAuth
4. Configurar frecuencia de sincronización

### Conectar WhatsApp

1. Obtener cuenta de WhatsApp Business API
2. Configurar webhook de Twilio
3. En Settings, ingresar credenciales
4. Verificar conexión

### Usar Command Center

**Comandos de texto:**
```
"Muestra todos los deals mayores a $50k"
"Crea una tarea para llamar a Juan mañana"
"Envía un email a María sobre la demo"
"¿Cuál es mi pipeline este mes?"
```

**Comandos de voz:**
- Presionar icono de micrófono
- Hablar naturalmente
- El sistema transcribe y ejecuta

### Crear Contacto Manualmente

```bash
POST /api/contacts
{
  "name": "Juan Pérez",
  "email": "juan@empresa.com",
  "company": "Empresa SA",
  "phone": "+51 999 999 999"
}
```

### Crear Deal

```bash
POST /api/deals
{
  "name": "Implementación CRM",
  "company": "Empresa SA",
  "value": 50000,
  "stage": "lead",
  "probability": 30,
  "contactId": "contact-id",
  "expectedCloseDate": "2025-12-31"
}
```

## Ejemplos de Uso

### Escenario 1: Email de Cliente Nuevo

**Email recibido:**
```
De: juan@ministerio.gob
Asunto: Consulta sobre CRM

Hola, soy Juan del Ministerio de Salud.
Buscamos un CRM para 500 usuarios.
Presupuesto: $120,000
¿Podemos agendar una llamada?
```

**Resultado automático:**
- Contacto creado: Juan Pérez - Ministerio de Salud
- Deal creado: $120,000 en etapa "Lead"
- Tarea creada: "Agendar llamada con Juan"
- Interacción registrada con sentimiento positivo
- Dashboard actualizado en tiempo real

### Escenario 2: Consulta por WhatsApp

**Usuario envía:**
```
"Dame información del deal con TechCorp"
```

**Respuesta automática:**
```
📊 Deal: TechCorp (María González)
💰 Valor: $75,000
📈 Stage: Demo
📅 Última interacción: Hace 8 meses
😊 Sentiment: Positive
📝 Resumen: "Discussed pricing and implementation"
⚡ Próxima acción: Follow up about contract terms
```

### Escenario 3: Reunión de Google Meet

**Después de reunión:**
- Video transcrito automáticamente
- Participantes identificados
- Resumen generado: "Product demo - impressed with features"
- Action items extraídos: "Agendar demo técnica"
- Tareas creadas automáticamente
- Sentimiento analizado: Positivo

## API Endpoints

### Contacts
```
GET    /api/contacts
POST   /api/contacts
GET    /api/contacts/:id
PUT    /api/contacts/:id
DELETE /api/contacts/:id
```

### Deals
```
GET    /api/deals
POST   /api/deals
GET    /api/deals/:id
PUT    /api/deals/:id
DELETE /api/deals/:id
```

### Tasks
```
GET    /api/tasks
POST   /api/tasks
PUT    /api/tasks/:id
DELETE /api/tasks/:id
```

### Interactions
```
GET    /api/interactions
POST   /api/interactions
GET    /api/interactions/:id
```

### Command Center
```
POST   /api/command
POST   /api/command/voice
```

### Search
```
POST   /api/search
```

## Despliegue

### Google Cloud Functions

```bash
# AI Service
cd ai-service-multimodal
gcloud functions deploy ai-service-multimodal \
  --runtime python311 \
  --trigger-http \
  --allow-unauthenticated

# Gmail Processor
cd gmail-processor
gcloud functions deploy gmail-processor \
  --runtime nodejs18 \
  --trigger-topic gmail-events

# Meet Processor
cd meet-processor
gcloud functions deploy meet-processor \
  --runtime nodejs18 \
  --trigger-topic meet-events
```

### Cloud Run (Backend)

```bash
cd backend
gcloud run deploy voiceflow-backend \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

### Vercel (Frontend)

```bash
cd frontend
vercel deploy --prod
```

## Tecnologías

**Frontend:**
- React 18
- TypeScript
- Tailwind CSS
- Shadcn/ui
- React Hook Form
- Recharts

**Backend:**
- Node.js
- Express
- JWT
- Axios

**AI & ML:**
- Google Gemini Pro
- Vertex AI
- Speech-to-Text API
- Video Intelligence API

**Base de Datos:**
- Google BigQuery (analytics)
- Firestore (real-time)
- Cloud Storage (media)

**Integraciones:**
- Gmail API
- Google Calendar API
- Google Drive API
- Twilio API (WhatsApp)

## Estructura del Proyecto

```
AutoCRM/
├── frontend/                 # React app
│   ├── src/
│   │   ├── components/      # UI components
│   │   ├── pages/           # Page components
│   │   ├── lib/             # API client
│   │   └── hooks/           # React hooks
│   └── package.json
├── backend/                  # Node.js API
│   ├── src/
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   ├── middleware/      # Auth, error handling
│   │   └── config/          # Configuration
│   └── package.json
├── ai-service-multimodal/   # Python AI service
│   ├── main.py
│   ├── requirements.txt
│   └── utils/
├── gmail-processor/         # Gmail integration
├── meet-processor/          # Meet integration
├── wspp-service/            # WhatsApp integration
├── gmail-mcp-server/        # Gmail MCP
├── meet-mcp-server/         # Meet MCP
├── firestore-mcp-server/    # Firestore MCP
└── bigquery-mcp-server/     # BigQuery MCP
```

## Seguridad

- Autenticación JWT
- OAuth 2.0 para integraciones
- Tokens encriptados en Secret Manager
- Rate limiting en API
- CORS configurado
- Validación de inputs
- Sanitización de datos

## Limitaciones

- WhatsApp requiere cuenta Business API (no gratuita)
- Gmail tiene límites de API (10,000 requests/día)
- Gemini Pro tiene límites de tokens
- Transcripción de video puede tardar varios minutos
- Real-time updates requieren conexión estable


## Licencia

MIT

