import express from 'express';
import * as bigquery from '../services/bigquery.js';
import * as firestore from '../services/firestore.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { limit = 50, offset = 0, search } = req.query;
    
    let query = `
      SELECT 
        c.*,
        COUNT(DISTINCT d.deal_id) as deal_count,
        COUNT(DISTINCT i.interaction_id) as interaction_count,
        SUM(d.value) as total_pipeline_value
      FROM \`crm_data.contacts\` c
      LEFT JOIN \`crm_data.deals\` d ON c.contact_id = d.contact_id
      LEFT JOIN \`crm_data.interactions\` i ON c.contact_id = i.contact_id
    `;
    
    if (search) {
      query += ` WHERE LOWER(c.name) LIKE LOWER(@search) OR LOWER(c.email) LIKE LOWER(@search) OR LOWER(c.company) LIKE LOWER(@search)`;
    }
    
    query += ` GROUP BY c.contact_id, c.name, c.email, c.phone, c.company, c.position, c.created_at, c.last_interaction_date, c.sentiment, c.source
      ORDER BY c.last_interaction_date DESC NULLS LAST
      LIMIT ${limit} OFFSET ${offset}`;
    
    const contacts = await bigquery.executeQuery(query, search ? { search: `%${search}%` } : {});
    
    res.json({ success: true, count: contacts.length, contacts });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const query = `
      SELECT c.*, 
        ARRAY_AGG(STRUCT(d.deal_id, d.title, d.value, d.stage) ORDER BY d.created_at DESC) as deals,
        ARRAY_AGG(STRUCT(i.interaction_id, i.timestamp, i.type, i.summary, i.sentiment) ORDER BY i.timestamp DESC LIMIT 10) as recent_interactions
      FROM \`crm_data.contacts\` c
      LEFT JOIN \`crm_data.deals\` d ON c.contact_id = d.contact_id
      LEFT JOIN \`crm_data.interactions\` i ON c.contact_id = i.contact_id
      WHERE c.contact_id = @contactId
      GROUP BY c.contact_id, c.name, c.email, c.phone, c.company, c.position, c.created_at, c.last_interaction_date, c.sentiment, c.source
    `;
    
    const results = await bigquery.executeQuery(query, { contactId: id });
    
    if (results.length === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }
    
    res.json({ success: true, contact: results[0] });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const contactData = {
      contact_id: `contact_${Date.now()}`,
      ...req.body,
      created_at: new Date().toISOString(),
      source: 'manual'
    };
    
    await bigquery.insertRows('contacts', [contactData]);
    await firestore.createDocument('contacts', contactData, contactData.contact_id);
    
    res.json({ success: true, contact: contactData });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    await firestore.updateDocument('contacts', id, updates);
    
    res.json({ success: true, contactId: id, updates });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    await firestore.deleteDocument('contacts', id);
    
    res.json({ success: true, message: 'Contact deleted' });
  } catch (error) {
    next(error);
  }
});

export default router;
