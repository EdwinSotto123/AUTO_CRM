#!/bin/bash

# Script de despliegue para Analytics Service

PROJECT_ID="your-project-id"
REGION="us-central1"
FUNCTION_NAME="analytics-service"

echo "Desplegando Analytics Service..."

gcloud functions deploy $FUNCTION_NAME \
  --gen2 \
  --runtime=python311 \
  --region=$REGION \
  --source=. \
  --entry-point=analytics_service \
  --trigger-http \
  --allow-unauthenticated \
  --timeout=300s \
  --memory=512MB \
  --set-env-vars \
    PROJECT_ID=$PROJECT_ID,\
    DATASET_ID=crm_data

echo "Despliegue completado!"
echo "URL: https://$REGION-$PROJECT_ID.cloudfunctions.net/$FUNCTION_NAME"

echo ""
echo "Configurando Cloud Scheduler para ejecución periódica..."

# Crear job de Cloud Scheduler (cada hora)
gcloud scheduler jobs create http analytics-refresh-hourly \
  --location=$REGION \
  --schedule="0 * * * *" \
  --uri="https://$REGION-$PROJECT_ID.cloudfunctions.net/$FUNCTION_NAME?action=refresh" \
  --http-method=GET \
  --description="Refresh analytics metrics every hour"

echo "Cloud Scheduler configurado!"
