import express from 'express';
import axios from 'axios';
import { SERVICES } from '../config/services.js';
import * as firestore from '../services/firestore.js';

const router = express.Router();

// Obtener métricas avanzadas
router.get('/advanced', async (req, res, next) => {
  try {
    const metricsDoc = await firestore.getDocument('analytics', 'advanced_metrics');
    
    if (metricsDoc && isRecent(metricsDoc.calculated_at)) {
      return res.json({ success: true, metrics: metricsDoc });
    }
    
    const response = await axios.get(`${SERVICES.ANALYTICS_SERVICE}?action=advanced`);
    res.json(response.data);
  } catch (error) {
    next(error);
  }
});

// Obtener anomalías
router.get('/anomalies', async (req, res, next) => {
  try {
    const anomaliesDoc = await firestore.getDocument('analytics', 'anomalies');
    
    if (anomaliesDoc && isRecent(anomaliesDoc.detected_at, 30)) {
      return res.json({ success: true, result: anomaliesDoc });
    }
    
    const response = await axios.get(`${SERVICES.ANALYTICS_SERVICE}?action=anomalies`);
    res.json(response.data);
  } catch (error) {
    next(error);
  }
});

// Refrescar todas las métricas
router.post('/refresh', async (req, res, next) => {
  try {
    const response = await axios.get(`${SERVICES.ANALYTICS_SERVICE}?action=refresh`);
    res.json(response.data);
  } catch (error) {
    next(error);
  }
});

function isRecent(timestamp, maxAgeMinutes = 60) {
  if (!timestamp) return false;
  const age = Date.now() - new Date(timestamp).getTime();
  return age < maxAgeMinutes * 60 * 1000;
}

export default router;
