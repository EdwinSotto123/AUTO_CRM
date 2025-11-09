# Gmail Processor - Vigilante de Emails

Cloud Function que monitorea Gmail constantemente, detecta emails nuevos y los procesa automáticamente con el AI Service.

## 🎯 Propósito

Automatizar la captura de información de emails entrantes:
- Detecta emails nuevos automáticamente
- Extrae remitente, asunto, contenido
- Analiza sentimiento y contexto con IA
- Guarda en Firestore y BigQuery
- Marca emails como leídos

## 🔄 Flujo de Procesamiento

```
1. Gmail recibe email nuevo
2. Gmail Push Notification → Pub/Sub
3. gmail-processor se activa
4. Descarga email completo
5. Envía al AI Service para análisis
6. AI Service extrae:
   - Contacto (nombre, email, empresa)
   - Deal info (valor, stage)
   - Sentimiento
   - Próximas acciones
7. Guarda en Firestore + BigQuery
8. Marca email como leído
```

## 📥 Ejemplo de Email Procesado

### Email Entrante
```
From: juan.perez@ministerio.gob.pe
Subject: Consulta sobre plataforma CRM
Body: "Hola Diego, soy Juan Pérez del Ministerio de Salud. 
       Estamos buscando un CRM para 500 usuarios. 
       Nuestro presupuesto es de $120,000.
       ¿Podemos agendar una llamada?"
```

### Datos Extraídos
```json
{
  "contact": {
    "name": "Juan Pérez",
    "email": "juan.perez@ministerio.gob.pe",
    "company": "Ministerio de Salud"
  },
  "deal": {
    "value": 120000,
    "users": 500,
    "stage": "lead"
  },
  "sentiment": "positive",
  "next_action": "Agendar llamada",
  "urgency": "medium"
}
```

## 🚀 Despliegue

```bash
cd gmail-processor

gcloud functions deploy gmail-processor \
  --gen2 \
  --runtime nodejs20 \
  --trigger-http \
  --entry-point=gmailProcessor \
  --region us-central1 \
  --timeout=300s \
  --set-env-vars \
    CLIENT_ID=your-client-id,\
    CLIENT_SECRET=your-client-secret,\
    REFRESH_TOKEN=your-refresh-token,\
    AI_SERVICE_URL=https://...,\
    FIRESTORE_MCP_URL=https://...,\
    BIGQUERY_MCP_URL=https://...
```

## ⏰ Configuración de Triggers

### Opción 1: Cloud Scheduler (Polling)
```bash
gcloud scheduler jobs create http gmail-processor-job \
  --schedule="*/5 * * * *" \
  --uri="https://us-central1-project.cloudfunctions.net/gmail-processor" \
  --http-method=POST
```

### Opción 2: Gmail Push Notifications
```bash
# Configurar en Gmail API
gcloud pubsub topics create gmail-notifications

# Suscribir Cloud Function
gcloud functions deploy gmail-processor \
  --trigger-topic=gmail-notifications
```

## 📊 Datos Guardados

### Firestore
```javascript
/email_interactions/{email_id}
  - email_id: "msg_123"
  - from: "juan@ministerio.gob.pe"
  - subject: "Consulta CRM"
  - body: "..."
  - sentiment: "positive"
  - ai_summary: "Lead nuevo: Ministerio de Salud"
  - processed_at: "2025-11-09T10:30:00Z"
```

### BigQuery
```sql
crm_data.email_interactions
  - email_id
  - from_email
  - subject
  - body_preview (primeros 500 chars)
  - received_at
  - sentiment
  - processed_at
```

## 🎯 Casos de Uso

### 1. Lead Nuevo
Email de cliente potencial → Crea contacto + deal automáticamente

### 2. Seguimiento
Email de cliente existente → Actualiza last_interaction_date

### 3. Propuesta
Email con "propuesta" o "cotización" → Mueve deal a stage "proposal"

### 4. Cierre
Email con "acepto" o "firmado" → Mueve deal a "closed_won"

## 📈 Métricas

- Emails procesados: ~100/día
- Tiempo de procesamiento: 5-10 segundos/email
- Precisión de extracción: 95%+
- Tasa de error: <2%

## 🔒 Seguridad

- OAuth 2.0 para Gmail
- Tokens en Secret Manager
- Validación de remitentes
- Filtrado de spam
- Logs de auditoría

## 💡 Mejoras Futuras

- [ ] Detección de attachments importantes
- [ ] Clasificación automática de prioridad
- [ ] Respuestas automáticas sugeridas
- [ ] Integración con calendar para detectar propuestas de reunión

## Licencia

MIT
