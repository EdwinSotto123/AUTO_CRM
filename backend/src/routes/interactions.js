import express from 'express';
import * as bigquery from '../services/bigquery.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { limit = 50, contactId, dealId, source } = req.query;
    
    let query = `
      SELECT i.*, c.name as contact_name, c.company
      FROM \`crm_data.interactions\` i
      LEFT JOIN \`crm_data.contacts\` c ON i.contact_id = c.contact_id
      WHERE 1=1
    `;
    
    const params = {};
    
    if (contactId) {
      query += ` AND i.contact_id = @contactId`;
      params.contactId = contactId;
    }
    
    if (dealId) {
      query += ` AND i.deal_id = @dealId`;
      params.dealId = dealId;
    }
    
    if (source) {
      query += ` AND i.source = @source`;
      params.source = source;
    }
    
    query += ` ORDER BY i.timestamp DESC LIMIT ${limit}`;
    
    const interactions = await bigquery.executeQuery(query, params);
    
    res.json({ success: true, count: interactions.length, interactions });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const query = `
      SELECT i.*, c.name as contact_name, c.company, c.email
      FROM \`crm_data.interactions\` i
      LEFT JOIN \`crm_data.contacts\` c ON i.contact_id = c.contact_id
      WHERE i.interaction_id = @interactionId
    `;
    
    const results = await bigquery.executeQuery(query, { interactionId: id });
    
    if (results.length === 0) {
      return res.status(404).json({ error: 'Interaction not found' });
    }
    
    res.json({ success: true, interaction: results[0] });
  } catch (error) {
    next(error);
  }
});

export default router;
