# WhatsApp Service - Canal Conversacional

Servicio Cloud Run que recibe mensajes de WhatsApp (texto, audio, video), los procesa y envía al AI Service para análisis automático.

## 🎯 Propósito

Interfaz conversacional del CRM que permite:
- Enviar notas de voz después de reuniones
- Pedir información ("¿Qué stage está el deal de TechCorp?")
- Comandos rápidos ("Agenda reunión con María mañana 3pm")
- Compartir videos/audios de llamadas con clientes

## 🔄 Flujo Completo

```
Usuario envía mensaje → Twilio → whatsapp-service → AI Service → Respuesta
                                        ↓
                                   GCS Bucket
                                        ↓
                                  Firestore + BigQuery
```

## 📥 Tipos de Mensajes Soportados

### Texto
```
"Acabo de hablar con Juan del Ministerio, 
interesados en 500 usuarios, presupuesto $120k"
```

### Audio (Voice Notes)
- Descarga automática
- Guarda en GCS
- Transcribe con Speech-to-Text
- Analiza con AI Service

### Video
- Descarga y almacena
- Extrae audio
- Análisis visual opcional
- Procesa con AI Service

### Imágenes
- Guarda en GCS
- OCR para extraer texto
- Análisis de contenido

## 🚀 Despliegue

```bash
cd wspp-service

gcloud run deploy wspp-service \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars \
    VERIFY_TOKEN=your-verify-token,\
    WHATSAPP_TOKEN=your-whatsapp-token,\
    PHONE_NUMBER_ID=your-phone-id,\
    BUCKET_NAME=voiceflow-crm-whatsapp,\
    AI_SERVICE_URL=https://us-central1-project.cloudfunctions.net/ai-service-multimodal
```

## 🔗 Configuración de Twilio

1. Crear cuenta en Twilio
2. Configurar WhatsApp Business API
3. Configurar webhook:
   ```
   URL: https://your-service.run.app/webhook
   Method: POST
   ```

## 📤 Endpoints

### GET /webhook
Verificación de webhook de WhatsApp

### POST /webhook
Recibir mensajes de WhatsApp

### POST /send
Enviar mensaje programático

```bash
curl -X POST https://your-service.run.app/send \
  -H "Content-Type: application/json" \
  -d '{
    "to": "51987654321",
    "message": "✅ Lead guardado exitosamente"
  }'
```

### GET /messages
Listar mensajes almacenados

## 💬 Ejemplos de Conversación

### Guardar Lead
```
Usuario: "Hablé con María de TechCorp, interesados en demo, 
         presupuesto $75k"

Bot: "✅ Lead guardado: María - TechCorp ($75k)
      📅 Tarea creada: Agendar demo
      ¿Necesitas que prepare la presentación?"
```

### Consultar Información
```
Usuario: "Dame info del deal con Banco Continental"

Bot: "📊 Deal: Banco Continental (Diego López)
      💰 Valor: $80,000
      📈 Stage: Negotiation
      📅 Última interacción: Hace 3 días
      😊 Sentiment: Positive
      
      ¿Quieres que haga seguimiento?"
```

### Agendar Reunión
```
Usuario: "Agenda reunión con Carlos para el lunes 10am"

Bot: "✅ Reunión agendada:
      📅 Lunes 11 Nov, 10:00 AM
      👤 Carlos Rodríguez
      🔗 Meet: https://meet.google.com/xxx
      📧 Invitación enviada"
```

## 🎤 Procesamiento de Audio

```javascript
// Flujo interno
1. Recibe audio de Twilio
2. Descarga desde Twilio CDN
3. Guarda en gs://bucket/whatsapp/audio/msg_xxx.mp3
4. Envía al AI Service:
   {
     type: 'audio',
     content: 'gs://bucket/whatsapp/audio/msg_xxx.mp3',
     metadata: {
       source: 'whatsapp',
       phone: '+51987654321',
       duration: 120
     }
   }
5. AI Service transcribe y analiza
6. Responde al usuario
```

## 📊 Estructura en GCS

```
gs://voiceflow-crm-whatsapp/
  ├── messages/
  │   ├── 2024/11/09/
  │   │   ├── msg_123.json
  │   │   └── msg_124.json
  ├── whatsapp/
  │   ├── audio/
  │   │   ├── msg_123_audio.mp3
  │   │   └── msg_124_audio.mp3
  │   ├── video/
  │   │   └── msg_125_video.mp4
  │   └── image/
  │       └── msg_126_image.jpg
```

## 🔒 Seguridad

- Valida token de verificación de WhatsApp
- HTTPS obligatorio
- Rate limiting por usuario
- Validación de tipos de archivo
- Límite de tamaño de archivos

## 📈 Métricas

- Tiempo de respuesta: 2-5 segundos (texto)
- Tiempo de respuesta: 10-15 segundos (audio)
- Tiempo de respuesta: 30-60 segundos (video)
- Disponibilidad: 99.9%

## Licencia

MIT
