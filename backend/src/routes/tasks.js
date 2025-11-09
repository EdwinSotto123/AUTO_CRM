import express from 'express';
import * as bigquery from '../services/bigquery.js';
import * as firestore from '../services/firestore.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { status = 'pending', limit = 50 } = req.query;
    
    const query = `
      SELECT t.*, c.name as contact_name, c.company, d.title as deal_title
      FROM \`crm_data.tasks\` t
      LEFT JOIN \`crm_data.contacts\` c ON t.contact_id = c.contact_id
      LEFT JOIN \`crm_data.deals\` d ON t.deal_id = d.deal_id
      WHERE t.status = @status
      ORDER BY 
        CASE t.priority
          WHEN 'urgent' THEN 1
          WHEN 'high' THEN 2
          WHEN 'medium' THEN 3
          WHEN 'low' THEN 4
        END,
        t.due_date ASC
      LIMIT ${limit}
    `;
    
    const tasks = await bigquery.executeQuery(query, { status });
    
    res.json({ success: true, count: tasks.length, tasks });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const taskData = {
      task_id: `task_${Date.now()}`,
      ...req.body,
      status: 'pending',
      created_at: new Date().toISOString()
    };
    
    await bigquery.insertRows('tasks', [taskData]);
    await firestore.createDocument('tasks', taskData, taskData.task_id);
    
    res.json({ success: true, task: taskData });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    if (updates.status === 'completed') {
      updates.completed_at = new Date().toISOString();
    }
    
    await firestore.updateDocument('tasks', id, updates);
    
    res.json({ success: true, taskId: id, updates });
  } catch (error) {
    next(error);
  }
});

export default router;
