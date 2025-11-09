import express from 'express';
import { processCommand, processAudio } from '../services/aiService.js';
import { Storage } from '@google-cloud/storage';
import multer from 'multer';

const router = express.Router();
const storage = new Storage();
const upload = multer({ storage: multer.memoryStorage() });

// Procesar comando de texto
router.post('/', async (req, res, next) => {
  try {
    const { command } = req.body;
    
    if (!command) {
      return res.status(400).json({ error: 'Command is required' });
    }
    
    const result = await processCommand(command, req.user.id);
    
    res.json({
      success: true,
      result: result.result,
      actions: result.actions || []
    });
  } catch (error) {
    next(error);
  }
});

// Procesar comando de voz
router.post('/voice', upload.single('audio'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Audio file is required' });
    }
    
    // Subir audio a GCS
    const bucketName = process.env.BUCKET_NAME || 'voiceflow-crm-media';
    const fileName = `commands/audio_${Date.now()}.${req.file.mimetype.split('/')[1]}`;
    const file = storage.bucket(bucketName).file(fileName);
    
    await file.save(req.file.buffer, {
      metadata: {
        contentType: req.file.mimetype
      }
    });
    
    const audioUrl = `gs://${bucketName}/${fileName}`;
    
    // Procesar con AI Service
    const result = await processAudio(audioUrl, {
      userId: req.user.id,
      source: 'command_center'
    });
    
    res.json({
      success: true,
      result: result.result,
      actions: result.actions || [],
      audioUrl
    });
  } catch (error) {
    next(error);
  }
});

export default router;
