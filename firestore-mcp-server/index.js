/**
 * Firestore MCP Server - Official MCP Protocol
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import express from 'express';
import { Firestore, FieldValue } from '@google-cloud/firestore';
import 'dotenv/config';

const app = express();
const PORT = process.env.PORT || 8080;
app.use(express.json());

const firestore = new Firestore({ projectId: process.env.PROJECT_ID });

class FirestoreMCPServer {
  constructor() {
    this.server = new Server(
      { name: 'firestore-mcp-server', version: '1.0.0' },
      { capabilities: { tools: {} } }
    );
    this.setupToolHandlers();
  }

  setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: 'create_document',
          description: 'Create a new document in Firestore',
          inputSchema: {
            type: 'object',
            properties: {
              collection: { type: 'string' },
              documentId: { type: 'string' },
              data: { type: 'object' }
            },
            required: ['collection', 'data']
          }
        },
        {
          name: 'read_document',
          description: 'Read a document from Firestore',
          inputSchema: {
            type: 'object',
            properties: {
              collection: { type: 'string' },
              documentId: { type: 'string' }
            },
            required: ['collection', 'documentId']
          }
        },
        {
          name: 'update_document',
          description: 'Update a document in Firestore',
          inputSchema: {
            type: 'object',
            properties: {
              collection: { type: 'string' },
              documentId: { type: 'string' },
              data: { type: 'object' },
              merge: { type: 'boolean', default: true }
            },
            required: ['collection', 'documentId', 'data']
          }
        },
        {
          name: 'delete_document',
          description: 'Delete a document from Firestore',
          inputSchema: {
            type: 'object',
            properties: {
              collection: { type: 'string' },
              documentId: { type: 'string' }
            },
            required: ['collection', 'documentId']
          }
        },
        {
          name: 'query_documents',
          description: 'Query documents with filters',
          inputSchema: {
            type: 'object',
            properties: {
              collection: { type: 'string' },
              where: { type: 'array', items: { type: 'array' } },
              orderBy: { type: 'string' },
              limit: { type: 'number', default: 10 }
            },
            required: ['collection']
          }
        }
      ]
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;
      try {
        switch (name) {
          case 'create_document': return await this.createDocument(args);
          case 'read_document': return await this.readDocument(args);
          case 'update_document': return await this.updateDocument(args);
          case 'delete_document': return await this.deleteDocument(args);
          case 'query_documents': return await this.queryDocuments(args);
          default: throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
      }
    });
  }

  async createDocument(args) {
    const { collection, documentId, data } = args;
    const docRef = documentId 
      ? firestore.collection(collection).doc(documentId)
      : firestore.collection(collection).doc();

    await docRef.set({
      ...data,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp()
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ success: true, id: docRef.id, path: docRef.path }, null, 2)
      }]
    };
  }

  async readDocument(args) {
    const { collection, documentId } = args;
    const doc = await firestore.collection(collection).doc(documentId).get();

    if (!doc.exists) {
      throw new Error('Document not found');
    }

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ id: doc.id, data: doc.data() }, null, 2)
      }]
    };
  }

  async updateDocument(args) {
    const { collection, documentId, data, merge = true } = args;
    const docRef = firestore.collection(collection).doc(documentId);

    if (merge) {
      await docRef.set({ ...data, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    } else {
      await docRef.update({ ...data, updatedAt: FieldValue.serverTimestamp() });
    }

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ success: true, id: docRef.id, updated: true }, null, 2)
      }]
    };
  }

  async deleteDocument(args) {
    const { collection, documentId } = args;
    await firestore.collection(collection).doc(documentId).delete();

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ success: true, deleted: true }, null, 2)
      }]
    };
  }

  async queryDocuments(args) {
    const { collection, where = [], orderBy, limit = 10 } = args;
    let query = firestore.collection(collection);

    where.forEach(([field, operator, value]) => {
      query = query.where(field, operator, value);
    });

    if (orderBy) {
      const [field, direction = 'asc'] = Array.isArray(orderBy) ? orderBy : [orderBy];
      query = query.orderBy(field, direction);
    }

    if (limit) {
      query = query.limit(limit);
    }

    const snapshot = await query.get();
    const documents = [];
    snapshot.forEach(doc => {
      documents.push({ id: doc.id, data: doc.data() });
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ count: documents.length, documents }, null, 2)
      }]
    };
  }
}

const mcpServer = new FirestoreMCPServer();

app.get('/', (req, res) => {
  res.json({ name: 'firestore-mcp-server', version: '1.0.0', protocol: 'MCP', transport: 'SSE' });
});

app.get('/sse', async (req, res) => {
  const transport = new SSEServerTransport('/message', res);
  await mcpServer.server.connect(transport);
});

app.post('/message', async (req, res) => res.status(200).end());

app.listen(PORT, () => console.log(`Firestore MCP Server on port ${PORT}`));
