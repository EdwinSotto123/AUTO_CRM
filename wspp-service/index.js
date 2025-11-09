const express = require('express');
const { Storage } = require('@google-cloud/storage');
const axios = require('axios');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 8080;

app.use(bodyParser.json());

// Configuración de GCS
const storage = new Storage();
const bucketName = process.env.BUCKET_NAME;
const bucket = storage.bucket(bucketName);

// Configuración de WhatsApp
const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;
const AI_SERVICE_URL = process.env.AI_SERVICE_URL;

const WHATSAPP_API_URL = `https://graph.facebook.com/v18.0/${PHONE_NUMBER_ID}/messages`;

// Health check
app.get('/', (req, res) => {
  res.json({ 
    status: 'WhatsApp Server running', 
    version: '1.0.0',
    bucket: bucketName 
  });
});

// Verificación del webhook de WhatsApp
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    console.log('Webhook verified');
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

// Recibir mensajes de WhatsApp
app.post('/webhook', async (req, res) => {
  try {
    const body = req.body;

    if (body.object === 'whatsapp_business_account') {
      for (const entry of body.entry) {
        for (const change of entry.changes) {
          if (change.field === 'messages') {
            const value = change.value;
            
            if (value.messages) {
              for (const message of value.messages) {
                await processMessage(message, value.contacts?.[0], value.metadata);
              }
            }
          }
        }
      }
    }

    res.sendStatus(200);
  } catch (error) {
    console.error('Error processing webhook:', error);
    res.sendStatus(500);
  }
});

// Procesar mensaje
async function processMessage(message, contact, metadata) {
  try {
    const messageData = {
      messageId: message.id,
      from: message.from,
      timestamp: new Date(parseInt(message.timestamp) * 1000).toISOString(),
      type: message.type,
      content: extractMessageContent(message),
      metadata: {
        profile_name: contact?.profile?.name || 'Unknown',
        phone_number_id: metadata?.phone_number_id
      }
    };

    let processedContent = null;
    let mediaUrl = null;

    // Procesar según tipo de mensaje
    if (message.type === 'text') {
      processedContent = message.text.body;
    } else if (['audio', 'video', 'image'].includes(message.type)) {
      // Descargar media y guardar en bucket
      mediaUrl = await downloadAndSaveMedia(message);
      messageData.mediaUrl = mediaUrl;
    }

    // Guardar metadata en GCS
    await saveToGCS(messageData);

    // Enviar al AI Service para procesamiento
    if (AI_SERVICE_URL) {
      await sendToAIService(messageData, processedContent, mediaUrl);
    }

    console.log('Message processed:', messageData.messageId);
  } catch (error) {
    console.error('Error processing message:', error);
  }
}

// Extraer contenido del mensaje según tipo
function extractMessageContent(message) {
  switch (message.type) {
    case 'text':
      return { body: message.text.body };
    case 'image':
      return { 
        id: message.image.id,
        mime_type: message.image.mime_type,
        caption: message.image.caption
      };
    case 'audio':
      return { 
        id: message.audio.id,
        mime_type: message.audio.mime_type
      };
    case 'video':
      return { 
        id: message.video.id,
        mime_type: message.video.mime_type,
        caption: message.video.caption
      };
    case 'document':
      return { 
        id: message.document.id,
        mime_type: message.document.mime_type,
        filename: message.document.filename
      };
    case 'location':
      return {
        latitude: message.location.latitude,
        longitude: message.location.longitude,
        name: message.location.name,
        address: message.location.address
      };
    default:
      return { raw: message };
  }
}

// Guardar mensaje en GCS
async function saveToGCS(messageData) {
  const date = new Date(messageData.timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  const fileName = `messages/${year}/${month}/${day}/msg_${messageData.messageId}.json`;
  const file = bucket.file(fileName);

  await file.save(JSON.stringify(messageData, null, 2), {
    contentType: 'application/json',
    metadata: {
      cacheControl: 'no-cache'
    }
  });

  console.log(`Message saved to GCS: ${fileName}`);
}

// Descargar y guardar media en bucket
async function downloadAndSaveMedia(message) {
  try {
    let mediaId;
    let mediaType;

    if (message.type === 'audio') {
      mediaId = message.audio.id;
      mediaType = 'audio';
    } else if (message.type === 'video') {
      mediaId = message.video.id;
      mediaType = 'video';
    } else if (message.type === 'image') {
      mediaId = message.image.id;
      mediaType = 'image';
    }

    // Obtener URL del media desde WhatsApp API
    const mediaResponse = await axios.get(
      `https://graph.facebook.com/v18.0/${mediaId}`,
      {
        headers: { 'Authorization': `Bearer ${WHATSAPP_TOKEN}` }
      }
    );

    const mediaUrl = mediaResponse.data.url;

    // Descargar el archivo
    const fileResponse = await axios.get(mediaUrl, {
      headers: { 'Authorization': `Bearer ${WHATSAPP_TOKEN}` },
      responseType: 'arraybuffer'
    });

    // Guardar en bucket
    const fileName = `whatsapp/${mediaType}/${message.id}_${Date.now()}.${getExtension(message)}`;
    const file = bucket.file(fileName);

    await file.save(Buffer.from(fileResponse.data), {
      metadata: {
        contentType: getContentType(message),
        metadata: {
          messageId: message.id,
          from: message.from,
          timestamp: message.timestamp
        }
      }
    });

    console.log(`Media saved to GCS: ${fileName}`);
    return `gs://${bucketName}/${fileName}`;

  } catch (error) {
    console.error('Error downloading media:', error.message);
    return null;
  }
}

// Enviar al AI Service
async function sendToAIService(messageData, textContent, mediaUrl) {
  try {
    const payload = {
      type: messageData.type === 'text' ? 'text' : messageData.type,
      content: textContent || mediaUrl,
      metadata: {
        source: 'whatsapp',
        phone: messageData.from,
        profile_name: messageData.metadata.profile_name,
        timestamp: messageData.timestamp,
        messageId: messageData.messageId
      }
    };

    const response = await axios.post(AI_SERVICE_URL, payload, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 60000 // 60 segundos para procesamiento de video
    });

    console.log('AI Service response:', response.data);

    // Enviar respuesta al usuario por WhatsApp
    if (response.data.result) {
      await sendWhatsAppMessage(messageData.from, response.data.result);
    }

  } catch (error) {
    console.error('Error sending to AI Service:', error.message);
    // Enviar mensaje de error al usuario
    await sendWhatsAppMessage(
      messageData.from, 
      '⚠️ Hubo un error procesando tu mensaje. Por favor intenta de nuevo.'
    );
  }
}

// Enviar mensaje de WhatsApp
async function sendWhatsAppMessage(to, message) {
  try {
    await axios.post(WHATSAPP_API_URL, {
      messaging_product: 'whatsapp',
      to: to,
      type: 'text',
      text: { body: message }
    }, {
      headers: {
        'Authorization': `Bearer ${WHATSAPP_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    console.log(`Message sent to ${to}`);
  } catch (error) {
    console.error('Error sending WhatsApp message:', error.message);
  }
}

function getExtension(message) {
  if (message.type === 'audio') return 'mp3';
  if (message.type === 'video') return 'mp4';
  if (message.type === 'image') return 'jpg';
  return 'bin';
}

function getContentType(message) {
  if (message.type === 'audio') return 'audio/mpeg';
  if (message.type === 'video') return 'video/mp4';
  if (message.type === 'image') return 'image/jpeg';
  return 'application/octet-stream';
}

// Enviar mensaje de WhatsApp
app.post('/send', async (req, res) => {
  try {
    const { to, message, type = 'text' } = req.body;

    if (!to || !message) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields: to, message' 
      });
    }

    const payload = {
      messaging_product: 'whatsapp',
      to: to,
      type: type,
      text: { body: message }
    };

    const response = await axios.post(WHATSAPP_API_URL, payload, {
      headers: {
        'Authorization': `Bearer ${WHATSAPP_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });

    res.json({ 
      success: true, 
      messageId: response.data.messages[0].id 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.response?.data || error.message 
    });
  }
});

// Listar mensajes del bucket
app.get('/messages', async (req, res) => {
  try {
    const { limit = 10, prefix = 'messages/' } = req.query;
    
    const [files] = await bucket.getFiles({
      prefix: prefix,
      maxResults: parseInt(limit)
    });

    const messages = await Promise.all(
      files.map(async (file) => {
        const [content] = await file.download();
        return JSON.parse(content.toString());
      })
    );

    res.json({ success: true, count: messages.length, messages });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`WhatsApp Server listening on port ${PORT}`);
});
