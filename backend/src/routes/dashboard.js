import express from 'express';
import axios from 'axios';
import { SERVICES } from '../config/services.js';
import * as firestore from '../services/firestore.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    // Obtener métricas desde analytics-service o Firestore cache
    const metricsDoc = await firestore.getDocument('analytics', 'dashboard_metrics');
    
    if (metricsDoc && isRecent(metricsDoc.calculated_at)) {
      return res.json({ success: true, metrics: metricsDoc });
    }
    
    // Si no hay cache o está viejo, llamar a analytics-service
    const response = await axios.get(`${SERVICES.ANALYTICS_SERVICE}?action=dashboard`);
    res.json(response.data);
  } catch (error) {
    next(error);
  }
});

router.get('/refresh', async (req, res, next) => {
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
