import express from 'express';
import * as bigquery from '../services/bigquery.js';
import { processCommand } from '../services/aiService.js';

const router = express.Router();

// Búsqueda inteligente con AI
router.post('/', async (req, res, next) => {
  try {
    const { query } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }
    
    // Usar AI Service para interpretar la búsqueda
    const aiResult = await processCommand(`Search: ${query}`, req.user.id);
    
    res.json({
      success: true,
      query,
      result: aiResult.result,
      actions: aiResult.actions || []
    });
  } catch (error) {
    next(error);
  }
});

// Búsqueda simple en todas las tablas
router.get('/', async (req, res, next) => {
  try {
    const { q, limit = 20 } = req.query;
    
    if (!q) {
      return res.status(400).json({ error: 'Query parameter "q" is required' });
    }
    
    const searchTerm = `%${q}%`;
    
    // Buscar en contactos
    const contactsQuery = `
      SELECT 'contact' as type, contact_id as id, name, email, company
      FROM \`crm_data.contacts\`
      WHERE LOWER(name) LIKE LOWER(@search) 
         OR LOWER(email) LIKE LOWER(@search)
         OR LOWER(company) LIKE LOWER(@search)
      LIMIT ${Math.floor(limit / 3)}
    `;
    
    // Buscar en deals
    const dealsQuery = `
      SELECT 'deal' as type, deal_id as id, title as name, CAST(value AS STRING) as email, stage as company
      FROM \`crm_data.deals\`
      WHERE LOWER(title) LIKE LOWER(@search)
      LIMIT ${Math.floor(limit / 3)}
    `;
    
    // Buscar en interacciones
    const interactionsQuery = `
      SELECT 'interaction' as type, interaction_id as id, summary as name, source as email, '' as company
      FROM \`crm_data.interactions\`
      WHERE LOWER(summary) LIKE LOWER(@search) OR LOWER(content) LIKE LOWER(@search)
      LIMIT ${Math.floor(limit / 3)}
    `;
    
    const [contacts, deals, interactions] = await Promise.all([
      bigquery.executeQuery(contactsQuery, { search: searchTerm }),
      bigquery.executeQuery(dealsQuery, { search: searchTerm }),
      bigquery.executeQuery(interactionsQuery, { search: searchTerm })
    ]);
    
    const results = [...contacts, ...deals, ...interactions];
    
    res.json({
      success: true,
      query: q,
      count: results.length,
      results
    });
  } catch (error) {
    next(error);
  }
});

export default router;
