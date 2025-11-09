#!/bin/bash

# Script maestro para desplegar todos los servidores MCP en Cloud Run

PROJECT_ID="your-project-id"
REGION="us-central1"

echo "🚀 Desplegando todos los servidores MCP en Cloud Run..."
echo "Project: $PROJECT_ID"
echo "Region: $REGION"
echo ""

# Colores para output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 1. Gmail MCP Server
echo -e "${BLUE}📧 Desplegando Gmail MCP Server...${NC}"
cd gmail-mcp-server
gcloud run deploy gmail-mcp-server \
  --source . \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated \
  --project $PROJECT_ID \
  --set-env-vars CLIENT_ID=$GMAIL_CLIENT_ID,CLIENT_SECRET=$GMAIL_CLIENT_SECRET,REFRESH_TOKEN=$GMAIL_REFRESH_TOKEN

GMAIL_MCP_URL=$(gcloud run services describe gmail-mcp-server --region $REGION --format='value(status.url)' --project $PROJECT_ID)
echo -e "${GREEN}✅ Gmail MCP Server deployed: $GMAIL_MCP_URL${NC}"
echo ""
cd ..

# 2. Calendar MCP Server
echo -e "${BLUE}📅 Desplegando Calendar MCP Server...${NC}"
cd calendar-mcp-server
gcloud run deploy calendar-mcp-server \
  --source . \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated \
  --project $PROJECT_ID \
  --set-env-vars CLIENT_ID=$CALENDAR_CLIENT_ID,CLIENT_SECRET=$CALENDAR_CLIENT_SECRET,REFRESH_TOKEN=$CALENDAR_REFRESH_TOKEN,CALENDAR_ID=primary,TIMEZONE=America/Mexico_City

CALENDAR_MCP_URL=$(gcloud run services describe calendar-mcp-server --region $REGION --format='value(status.url)' --project $PROJECT_ID)
echo -e "${GREEN}✅ Calendar MCP Server deployed: $CALENDAR_MCP_URL${NC}"
echo ""
cd ..

# 3. Firestore MCP Server
echo -e "${BLUE}🔥 Desplegando Firestore MCP Server...${NC}"
cd firestore-mcp-server
gcloud run deploy firestore-mcp-server \
  --source . \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated \
  --project $PROJECT_ID \
  --set-env-vars PROJECT_ID=$PROJECT_ID

FIRESTORE_MCP_URL=$(gcloud run services describe firestore-mcp-server --region $REGION --format='value(status.url)' --project $PROJECT_ID)
echo -e "${GREEN}✅ Firestore MCP Server deployed: $FIRESTORE_MCP_URL${NC}"
echo ""
cd ..

# 4. BigQuery MCP Server
echo -e "${BLUE}📊 Desplegando BigQuery MCP Server...${NC}"
cd bigquery-mcp-server
gcloud run deploy bigquery-mcp-server \
  --source . \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated \
  --project $PROJECT_ID \
  --set-env-vars PROJECT_ID=$PROJECT_ID,DATASET_ID=crm_data

BIGQUERY_MCP_URL=$(gcloud run services describe bigquery-mcp-server --region $REGION --format='value(status.url)' --project $PROJECT_ID)
echo -e "${GREEN}✅ BigQuery MCP Server deployed: $BIGQUERY_MCP_URL${NC}"
echo ""
cd ..

# Resumen
echo ""
echo "========================================="
echo "✅ Todos los servidores MCP desplegados!"
echo "========================================="
echo ""
echo "URLs de los servidores MCP:"
echo "📧 Gmail:     $GMAIL_MCP_URL"
echo "📅 Calendar:  $CALENDAR_MCP_URL"
echo "🔥 Firestore: $FIRESTORE_MCP_URL"
echo "📊 BigQuery:  $BIGQUERY_MCP_URL"
echo ""
echo "Configura estas URLs en ai-service-multimodal/.env:"
echo ""
echo "GMAIL_MCP_URL=$GMAIL_MCP_URL"
echo "CALENDAR_MCP_URL=$CALENDAR_MCP_URL"
echo "FIRESTORE_MCP_URL=$FIRESTORE_MCP_URL"
echo "BIGQUERY_MCP_URL=$BIGQUERY_MCP_URL"
echo ""
echo "Luego despliega el AI Service:"
echo "cd ai-service-multimodal && ./deploy.sh"
