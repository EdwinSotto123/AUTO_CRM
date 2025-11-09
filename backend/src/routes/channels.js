import express from 'express';
import * as firestore from '../services/firestore.js';
import axios from 'axios';

const router = express.Router();

// Obtener estado de todos los canales
router.get('/', async (req, res, next) => {
  try {
    const channels = await firestore.getDocument('settings', 'channels');
    
    res.json({
      success: true,
      channels: channels || {
        gmail: { connected: false },
        whatsapp: { connected: false },
        meet: { connected: false }
      }
    });
  } catch (error) {
    next(error);
  }
});

// Conectar Gmail
router.post('/gmail/connect', async (req, res, next) => {
  try {
    const { code } = req.body;
    
    // Aquí iría la lógica de OAuth2
    // Por ahora, solo guardamos el estado
    
    await firestore.updateDocument('settings', 'channels', {
      gmail: {
        connected: true,
        email: req.user.email,
        last_sync: new Date().toISOString(),
        auto_process: true,
        frequency: 'every_5_minutes'
      }
    });
    
    res.json({
      success: true,
      message: 'Gmail connected successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Desconectar Gmail
router.post('/gmail/disconnect', async (req, res, next) => {
  try {
    await firestore.updateDocument('settings', 'channels', {
      gmail: { connected: false }
    });
    
    res.json({
      success: true,
      message: 'Gmail disconnected'
    });
  } catch (error) {
    next(error);
  }
});

// Conectar WhatsApp
router.post('/whatsapp/connect', async (req, res, next) => {
  try {
    const { phone_number, api_key } = req.body;
    
    // Validar credenciales con Twilio
    // Por ahora, solo guardamos
    
    await firestore.updateDocument('settings', 'channels', {
      whatsapp: {
        connected: true,
        phone_number,
        last_message: new Date().toISOString()
      }
    });
    
    res.json({
      success: true,
      message: 'WhatsApp connected successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Conectar Google Meet
router.post('/meet/connect', async (req, res, next) => {
  try {
    const { code } = req.body;
    
    // OAuth2 con Google
    
    await firestore.updateDocument('settings', 'channels', {
      meet: {
        connected: true,
        recording_to: 'Google Drive',
        last_meeting: new Date().toISOString(),
        auto_transcribe: true,
        auto_extract_action_items: true
      }
    });
    
    res.json({
      success: true,
      message: 'Google Meet connected successfully'
    });
  } catch (error) {
    next(error);
  }
});

export default router;
