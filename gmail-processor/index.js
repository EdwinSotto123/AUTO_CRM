import functions from '@google-cloud/functions-framework';
import { google } from 'googleapis';
import axios from 'axios';

const oauth2Client = new google.auth.OAuth2(
  process.env.CLIENT_ID,
  process.env.CLIENT_SECRET,
  process.env.REDIRECT_URI
);

oauth2Client.setCredentials({
  refresh_token: process.env.REFRESH_TOKEN
});

const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

const AI_SERVICE_URL = process.env.AI_SERVICE_URL;
const FIRESTORE_MCP_URL = process.env.FIRESTORE_MCP_URL;
const BIGQUERY_MCP_URL = process.env.BIGQUERY_MCP_URL;

// Función que se ejecuta periódicamente o con trigger
functions.http('gmailProcessor', async (req, res) => {
  try {
    console.log('Gmail Processor started');

    // Obtener emails no leídos
    const response = await gmail.users.messages.list({
      userId: 'me',
      q: 'is:unread',
      maxResults: 10
    });

    const messages = response.data.messages || [];

    if (messages.length === 0) {
      return res.json({ success: true, processed: 0, message: 'No new emails' });
    }

    const processedEmails = [];

    for (const message of messages) {
      try {
        const email = await gmail.users.messages.get({
          userId: 'me',
          id: message.id,
          format: 'full'
        });

        const emailData = parseEmail(email.data);
        
        // Enviar al AI Service para análisis
        const aiResponse = await axios.post(AI_SERVICE_URL, {
          type: 'text',
          content: `Email de: ${emailData.from}\nAsunto: ${emailData.subject}\n\nContenido:\n${emailData.body}`,
          metadata: {
            source: 'email',
            email: emailData.from,
            subject: emailData.subject,
            timestamp: emailData.date,
            emailId: message.id
          }
        });

        // Extraer sentimiento y datos del análisis de IA
        const analysis = aiResponse.data;

        // Guardar en Firestore
        await axios.post(FIRESTORE_MCP_URL, {
          method: 'create',
          params: {
            collection: 'email_interactions',
            data: {
              email_id: message.id,
              from: emailData.from,
              subject: emailData.subject,
              body: emailData.body,
              date: emailData.date,
              sentiment: analysis.sentiment || 'neutral',
              ai_summary: analysis.result,
              processed_at: new Date().toISOString()
            }
          }
        });

        // Guardar en BigQuery
        await axios.post(BIGQUERY_MCP_URL, {
          method: 'insert',
          params: {
            datasetId: 'crm_data',
            tableId: 'email_interactions',
            rows: [{
              email_id: message.id,
              from_email: emailData.from,
              subject: emailData.subject,
              body_preview: emailData.body.substring(0, 500),
              received_at: emailData.date,
              sentiment: analysis.sentiment || 'neutral',
              processed_at: new Date().toISOString()
            }]
          }
        });

        // Marcar como leído
        await gmail.users.messages.modify({
          userId: 'me',
          id: message.id,
          requestBody: {
            removeLabelIds: ['UNREAD']
          }
        });

        processedEmails.push({
          id: message.id,
          from: emailData.from,
          subject: emailData.subject,
          sentiment: analysis.sentiment
        });

      } catch (error) {
        console.error(`Error processing email ${message.id}:`, error.message);
      }
    }

    res.json({
      success: true,
      processed: processedEmails.length,
      emails: processedEmails
    });

  } catch (error) {
    console.error('Gmail Processor error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

function parseEmail(email) {
  const headers = email.payload.headers;
  const getHeader = (name) => headers.find(h => h.name === name)?.value || '';

  let body = '';
  if (email.payload.body?.data) {
    body = Buffer.from(email.payload.body.data, 'base64').toString('utf-8');
  } else if (email.payload.parts) {
    const textPart = email.payload.parts.find(p => p.mimeType === 'text/plain');
    if (textPart?.body?.data) {
      body = Buffer.from(textPart.body.data, 'base64').toString('utf-8');
    }
  }

  return {
    from: getHeader('From'),
    subject: getHeader('Subject'),
    date: getHeader('Date'),
    body: body.substring(0, 5000) // Limitar tamaño
  };
}

export { gmailProcessor: functions.http('gmailProcessor') };
