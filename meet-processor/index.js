import functions from '@google-cloud/functions-framework';
import { google } from 'googleapis';
import { Storage } from '@google-cloud/storage';
import axios from 'axios';

const oauth2Client = new google.auth.OAuth2(
  process.env.CLIENT_ID,
  process.env.CLIENT_SECRET,
  process.env.REDIRECT_URI
);

oauth2Client.setCredentials({
  refresh_token: process.env.REFRESH_TOKEN
});

const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
const storage = new Storage();

const AI_SERVICE_URL = process.env.AI_SERVICE_URL;
const BUCKET_NAME = process.env.BUCKET_NAME;
const FIRESTORE_MCP_URL = process.env.FIRESTORE_MCP_URL;
const BIGQUERY_MCP_URL = process.env.BIGQUERY_MCP_URL;

// Procesar reunión finalizada
functions.http('meetProcessor', async (req, res) => {
  try {
    const { eventId, recordingUrl } = req.body;

    if (!eventId) {
      return res.status(400).json({ error: 'Missing eventId' });
    }

    console.log(`Processing meeting: ${eventId}`);

    // Obtener detalles del evento
    const event = await calendar.events.get({
      calendarId: 'primary',
      eventId
    });

    const eventData = event.data;
    let videoAnalysis = null;

    // Si hay grabación, procesarla
    if (recordingUrl) {
      console.log('Processing recording...');
      
      // Descargar y guardar en bucket
      const videoPath = await downloadAndSaveRecording(recordingUrl, eventId);
      
      // Enviar al AI Service para análisis
      const aiResponse = await axios.post(AI_SERVICE_URL, {
        type: 'video',
        content: videoPath,
        metadata: {
          source: 'meeting',
          eventId,
          summary: eventData.summary,
          attendees: eventData.attendees?.map(a => a.email),
          startTime: eventData.start.dateTime,
          endTime: eventData.end.dateTime
        }
      });

      videoAnalysis = aiResponse.data;
    }

    // Construir datos de la reunión
    const meetingData = {
      meeting_id: `meeting_${eventId}`,
      event_id: eventId,
      title: eventData.summary,
      description: eventData.description,
      start_time: eventData.start.dateTime,
      end_time: eventData.end.dateTime,
      duration_minutes: calculateDuration(eventData.start.dateTime, eventData.end.dateTime),
      attendees: eventData.attendees?.map(a => ({
        email: a.email,
        name: a.displayName,
        responseStatus: a.responseStatus
      })) || [],
      meet_link: eventData.hangoutLink,
      recording_url: recordingUrl || null,
      ai_summary: videoAnalysis?.result || null,
      ai_analysis: videoAnalysis?.mediaAnalysis || null,
      processed_at: new Date().toISOString()
    };

    // Si no hay grabación, analizar solo los metadatos
    if (!recordingUrl) {
      const prompt = `Reunión: ${eventData.summary}
Descripción: ${eventData.description || 'N/A'}
Asistentes: ${eventData.attendees?.map(a => a.email).join(', ')}
Duración: ${meetingData.duration_minutes} minutos

Analiza esta reunión y extrae:
1. ¿Con qué cliente fue?
2. ¿Qué acuerdos se mencionaron en la descripción?
3. ¿Cuáles son los próximos pasos?`;

      const aiResponse = await axios.post(AI_SERVICE_URL, {
        type: 'text',
        content: prompt,
        metadata: {
          source: 'meeting',
          eventId
        }
      });

      meetingData.ai_summary = aiResponse.data.result;
    }

    // Guardar en Firestore
    await axios.post(FIRESTORE_MCP_URL, {
      method: 'create',
      params: {
        collection: 'meetings',
        documentId: meetingData.meeting_id,
        data: meetingData
      }
    });

    // Guardar en BigQuery
    await axios.post(BIGQUERY_MCP_URL, {
      method: 'insert',
      params: {
        datasetId: 'crm_data',
        tableId: 'meetings',
        rows: [{
          meeting_id: meetingData.meeting_id,
          event_id: eventId,
          title: meetingData.title,
          start_time: meetingData.start_time,
          duration_minutes: meetingData.duration_minutes,
          attendees_count: meetingData.attendees.length,
          has_recording: !!recordingUrl,
          processed_at: meetingData.processed_at
        }]
      }
    });

    res.json({
      success: true,
      meetingId: meetingData.meeting_id,
      summary: meetingData.ai_summary,
      hasRecording: !!recordingUrl
    });

  } catch (error) {
    console.error('Meet Processor error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

async function downloadAndSaveRecording(url, eventId) {
  const response = await axios.get(url, { responseType: 'stream' });
  const fileName = `recordings/meeting_${eventId}_${Date.now()}.mp4`;
  const file = storage.bucket(BUCKET_NAME).file(fileName);

  await new Promise((resolve, reject) => {
    response.data
      .pipe(file.createWriteStream())
      .on('finish', resolve)
      .on('error', reject);
  });

  return `gs://${BUCKET_NAME}/${fileName}`;
}

function calculateDuration(start, end) {
  const startTime = new Date(start);
  const endTime = new Date(end);
  return Math.round((endTime - startTime) / 1000 / 60);
}

export { meetProcessor: functions.http('meetProcessor') };
