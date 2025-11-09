import express from 'express';
import * as bigquery from '../services/bigquery.js';
import * as firestore from '../services/firestore.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { stage, limit = 100 } = req.query;
    
    let query = `
      SELECT d.*, c.name as contact_name, c.company, c.email
      FROM \`crm_data.deals\` d
      LEFT JOIN \`crm_data.contacts\` c ON d.contact_id = c.contact_id
    `;
    
    if (stage) {
      query += ` WHERE d.stage = @stage`;
    }
    
    query += ` ORDER BY d.created_at DESC LIMIT ${limit}`;
    
    const deals = await bigquery.executeQuery(query, stage ? { stage } : {});
    
    res.json({ success: true, count: deals.length, deals });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const query = `
      SELECT d.*, c.name as contact_name, c.company, c.email,
        ARRAY_AGG(STRUCT(i.interaction_id, i.timestamp, i.type, i.summary) ORDER BY i.timestamp DESC) as interactions
      FROM \`crm_data.deals\` d
      LEFT JOIN \`crm_data.contacts\` c ON d.contact_id = c.contact_id
      LEFT JOIN \`crm_data.interactions\` i ON d.deal_id = i.deal_id
      WHERE d.deal_id = @dealId
      GROUP BY d.deal_id, d.contact_id, d.title, d.value, d.currency, d.stage, d.probability, d.deadline, d.description, d.created_at, d.updated_at, d.closed_at, d.source, c.name, c.company, c.email
    `;
    
    const results = await bigquery.executeQuery(query, { dealId: id });
    
    if (results.length === 0) {
      return res.status(404).json({ error: 'Deal not found' });
    }
    
    res.json({ success: true, deal: results[0] });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body, updated_at: new Date().toISOString() };
    
    await firestore.updateDocument('deals', id, updates);
    
    res.json({ success: true, dealId: id, updates });
  } catch (error) {
    next(error);
  }
});

router.get('/by-stage/summary', async (req, res, next) => {
  try {
    const query = `
      SELECT 
        stage,
        COUNT(*) as count,
        SUM(value) as total_value,
        AVG(probability) as avg_probability
      FROM \`crm_data.deals\`
      WHERE stage NOT IN ('closed_won', 'closed_lost')
      GROUP BY stage
    `;
    
    const results = await bigquery.executeQuery(query);
    
    res.json({ success: true, stages: results });
  } catch (error) {
    next(error);
  }
});

export default router;
