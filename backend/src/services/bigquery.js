/**
 * BigQuery Service
 */

import { BigQuery } from '@google-cloud/bigquery';
import { GOOGLE_CLOUD } from '../config/services.js';

const bigquery = new BigQuery({ projectId: GOOGLE_CLOUD.PROJECT_ID });
const DATASET_ID = GOOGLE_CLOUD.DATASET_ID;

export const executeQuery = async (sql, parameters = {}) => {
  const options = {
    query: sql,
    params: parameters,
    location: 'US'
  };

  const [job] = await bigquery.createQueryJob(options);
  const [rows] = await job.getQueryResults();
  
  return rows;
};

export const insertRows = async (tableId, rows) => {
  await bigquery
    .dataset(DATASET_ID)
    .table(tableId)
    .insert(rows);
  
  return { success: true, inserted: rows.length };
};

export const getTableData = async (tableId, limit = 100) => {
  const query = `SELECT * FROM \`${GOOGLE_CLOUD.PROJECT_ID}.${DATASET_ID}.${tableId}\` LIMIT ${limit}`;
  return await executeQuery(query);
};
