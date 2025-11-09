#!/bin/bash

# Script de despliegue para AI Service Multimodal

PROJECT_ID="your-project-id"
REGION="us-central1"
FUNCTION_NAME="ai-service-multimodal"

echo "Desplegando AI Service Multimodal con Google ADK..."

gcloud functions deploy $FUNCTION_NAME \
  --gen2 \
  --runtime=python311 \
  --region=$REGION \
  --source=. \
  --entry-point=ai_service \
  --trigger-http \
  --allow-unauthenticated \
  --timeout=540s \
  --memory=2GB \
  --set-env-vars \
    PROJECT_ID=$PROJECT_ID,\
    LOCATION=$REGION,\
    BUCKET_NAME=voiceflow-crm-media,\
    GMAIL_MCP_URL=https://$REGION-$PROJECT_ID.cloudfunctions.net/gmail-mcp,\
    MEET_MCP_URL=https://$REGION-$PROJECT_ID.cloudfunctions.net/meet-mcp,\
    FIRESTORE_MCP_URL=https://$REGION-$PROJECT_ID.cloudfunctions.net/firestore-mcp,\
    BIGQUERY_MCP_URL=https://$REGION-$PROJECT_ID.cloudfunctions.net/bigquery-mcp,\

echo "Despliegue completado!"
echo "URL: https://$REGION-$PROJECT_ID.cloudfunctions.net/$FUNCTION_NAME"
