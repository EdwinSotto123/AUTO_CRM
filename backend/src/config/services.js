/**
 * Services Configuration
 */

export const SERVICES = {
  AI_SERVICE: process.env.AI_SERVICE_URL,
  ANALYTICS_SERVICE: process.env.ANALYTICS_SERVICE_URL,
  WSPP_SERVICE: process.env.WSPP_SERVICE_URL,
  GMAIL_PROCESSOR: process.env.GMAIL_PROCESSOR_URL,
  MEET_PROCESSOR: process.env.MEET_PROCESSOR_URL,
  
  // MCP Servers
  MCP: {
    GMAIL: process.env.GMAIL_MCP_URL,
    MEET: process.env.MEET_MCP_URL,
    FIRESTORE: process.env.FIRESTORE_MCP_URL,
    BIGQUERY: process.env.BIGQUERY_MCP_URL
  }
};

export const GOOGLE_CLOUD = {
  PROJECT_ID: process.env.PROJECT_ID,
  DATASET_ID: process.env.DATASET_ID || 'crm_data'
};
