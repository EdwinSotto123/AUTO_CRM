/**
 * BigQuery MCP Server - Official MCP Protocol
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import express from 'express';
import { BigQuery } from '@google-cloud/bigquery';
import 'dotenv/config';

const app = express();
const PORT = process.env.PORT || 8080;
app.use(express.json());

const bigquery = new BigQuery({ projectId: process.env.PROJECT_ID });
const DEFAULT_DATASET = process.env.DATASET_ID;

class BigQueryMCPServer {
  constructor() {
    this.server = new Server(
      { name: 'bigquery-mcp-server', version: '1.0.0' },
      { capabilities: { tools: {} } }
    );
    this.setupToolHandlers();
  }

  setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: 'query',
          description: 'Execute a SQL query on BigQuery',
          inputSchema: {
            type: 'object',
            properties: {
              sql: { type: 'string', description: 'SQL query' },
              parameters: { type: 'object', description: 'Query parameters' },
              maxResults: { type: 'number', default: 100 }
            },
            required: ['sql']
          }
        },
        {
          name: 'insert_rows',
          description: 'Insert rows into a BigQuery table',
          inputSchema: {
            type: 'object',
            properties: {
              datasetId: { type: 'string' },
              tableId: { type: 'string' },
              rows: { type: 'array', items: { type: 'object' } }
            },
            required: ['tableId', 'rows']
          }
        },
        {
          name: 'list_tables',
          description: 'List tables in a dataset',
          inputSchema: {
            type: 'object',
            properties: {
              datasetId: { type: 'string' }
            }
          }
        }
      ]
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;
      try {
        switch (name) {
          case 'query': return await this.executeQuery(args);
          case 'insert_rows': return await this.insertRows(args);
          case 'list_tables': return await this.listTables(args);
          default: throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
      }
    });
  }

  async executeQuery(args) {
    const { sql, parameters, maxResults } = args;
    const options = { query: sql, params: parameters };
    if (maxResults) options.maxResults = maxResults;

    const [job] = await bigquery.createQueryJob(options);
    const [rows] = await job.getQueryResults();

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ jobId: job.id, rowCount: rows.length, rows }, null, 2)
      }]
    };
  }

  async insertRows(args) {
    const { datasetId = DEFAULT_DATASET, tableId, rows } = args;
    await bigquery.dataset(datasetId).table(tableId).insert(rows);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ success: true, inserted: rows.length }, null, 2)
      }]
    };
  }

  async listTables(args) {
    const { datasetId = DEFAULT_DATASET } = args || {};
    const [tables] = await bigquery.dataset(datasetId).getTables();

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          count: tables.length,
          tables: tables.map(t => ({ id: t.id, name: t.metadata.friendlyName }))
        }, null, 2)
      }]
    };
  }
}

const mcpServer = new BigQueryMCPServer();

app.get('/', (req, res) => {
  res.json({ name: 'bigquery-mcp-server', version: '1.0.0', protocol: 'MCP', transport: 'SSE' });
});

app.get('/sse', async (req, res) => {
  const transport = new SSEServerTransport('/message', res);
  await mcpServer.server.connect(transport);
});

app.post('/message', async (req, res) => res.status(200).end());

app.listen(PORT, () => console.log(`BigQuery MCP Server on port ${PORT}`));
