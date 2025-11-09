#!/bin/bash

# Script de despliegue para Backend API

PROJECT_ID="your-project-id"
REGION="us-central1"
SERVICE_NAME="voiceflow-crm-backend"

echo "🚀 Desplegando VoiceFlow CRM Backend..."

gcloud run deploy $SERVICE_NAME \
  --source . \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated \
  --project $PROJECT_ID \
  --set-env-vars \
    PROJECT_ID=$PROJECT_ID,\
    DATASET_ID=crm_data,\
    NODE_ENV=production,\
    JWT_SECRET=$JWT_SECRET,\
    AI_SERVICE_URL=$AI_SERVICE_URL,\
    ANALYTICS_SERVICE_URL=$ANALYTICS_SERVICE_URL,\
    GMAIL_MCP_URL=$GMAIL_MCP_URL,\
    MEET_MCP_URL=$MEET_MCP_URL,\
    FIRESTORE_MCP_URL=$FIRESTORE_MCP_URL,\
    BIGQUERY_MCP_URL=$BIGQUERY_MCP_URL,\
    FRONTEND_URL=$FRONTEND_URL \
  --max-instances=10 \
  --memory=1Gi \
  --timeout=60s

BACKEND_URL=$(gcloud run services describe $SERVICE_NAME --region $REGION --format='value(status.url)' --project $PROJECT_ID)

echo ""
echo "✅ Backend desplegado exitosamente!"
echo "🔗 URL: $BACKEND_URL"
echo ""
echo "Configura esta URL en el frontend:"
echo "REACT_APP_API_URL=$BACKEND_URL"
