/**
 * Gmail MCP Server - Official MCP Protocol
 * Exposes Gmail operations as MCP tools via SSE transport
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { 
  CallToolRequestSchema,
  ListToolsRequestSchema 
} from '@modelcontextprotocol/sdk/types.js';
import express from 'express';
import { google } from 'googleapis';
import { z } from 'zod';
import 'dotenv/config';

const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.json());

// OAuth2 Configuration
const oauth2Client = new google.auth.OAuth2(
  process.env.CLIENT_ID,
  process.env.CLIENT_SECRET,
  process.env.REDIRECT_URI
);

oauth2Client.setCredentials({
  refresh_token: process.env.REFRESH_TOKEN
});

const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

// ============================================================================
// MCP SERVER SETUP
// ============================================================================

class GmailMCPServer {
  constructor() {
    this.server = new Server(
      {
        name: 'gmail-mcp-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupToolHandlers();
  }

  setupToolHandlers() {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: 'list_emails',
          description: 'List emails from Gmail inbox with optional filters',
          inputSchema: {
            type: 'object',
            properties: {
              maxResults: {
                type: 'number',
                description: 'Maximum number of emails to return (default: 10)',
                default: 10
              },
              query: {
                type: 'string',
                description: 'Gmail search query (e.g., "is:unread", "from:user@example.com")',
                default: ''
              },
              labelIds: {
                type: 'array',
                items: { type: 'string' },
                description: 'Label IDs to filter by',
                default: ['INBOX']
              }
            }
          }
        },
        {
          name: 'get_email',
          description: 'Get a specific email by ID',
          inputSchema: {
            type: 'object',
            properties: {
              id: {
                type: 'string',
                description: 'Email message ID'
              },
              format: {
                type: 'string',
                enum: ['full', 'metadata', 'minimal'],
                description: 'Format of the email data',
                default: 'full'
              }
            },
            required: ['id']
          }
        },
        {
          name: 'send_email',
          description: 'Send an email via Gmail',
          inputSchema: {
            type: 'object',
            properties: {
              to: {
                type: 'string',
                description: 'Recipient email address'
              },
              subject: {
                type: 'string',
                description: 'Email subject'
              },
              body: {
                type: 'string',
                description: 'Email body content'
              },
              cc: {
                type: 'string',
                description: 'CC email addresses (comma-separated)'
              },
              bcc: {
                type: 'string',
                description: 'BCC email addresses (comma-separated)'
              },
              isHtml: {
                type: 'boolean',
                description: 'Whether the body is HTML',
                default: false
              }
            },
            required: ['to', 'subject', 'body']
          }
        },
        {
          name: 'search_emails',
          description: 'Search emails with advanced filters',
          inputSchema: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
                description: 'Custom Gmail search query'
              },
              from: {
                type: 'string',
                description: 'Filter by sender email'
              },
              to: {
                type: 'string',
                description: 'Filter by recipient email'
              },
              subject: {
                type: 'string',
                description: 'Filter by subject keywords'
              },
              hasAttachment: {
                type: 'boolean',
                description: 'Filter emails with attachments'
              },
              maxResults: {
                type: 'number',
                description: 'Maximum results',
                default: 20
              }
            }
          }
        },
        {
          name: 'mark_as_read',
          description: 'Mark an email as read',
          inputSchema: {
            type: 'object',
            properties: {
              id: {
                type: 'string',
                description: 'Email message ID'
              }
            },
            required: ['id']
          }
        },
        {
          name: 'delete_email',
          description: 'Delete an email (move to trash)',
          inputSchema: {
            type: 'object',
            properties: {
              id: {
                type: 'string',
                description: 'Email message ID'
              },
              permanent: {
                type: 'boolean',
                description: 'Permanently delete (true) or move to trash (false)',
                default: false
              }
            },
            required: ['id']
          }
        }
      ]
    }));

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'list_emails':
            return await this.listEmails(args);
          case 'get_email':
            return await this.getEmail(args);
          case 'send_email':
            return await this.sendEmail(args);
          case 'search_emails':
            return await this.searchEmails(args);
          case 'mark_as_read':
            return await this.markAsRead(args);
          case 'delete_email':
            return await this.deleteEmail(args);
          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error.message}`
            }
          ],
          isError: true
        };
      }
    });
  }

  async listEmails(args) {
    const { maxResults = 10, query = '', labelIds = ['INBOX'] } = args;

    const response = await gmail.users.messages.list({
      userId: 'me',
      maxResults: parseInt(maxResults),
      q: query,
      labelIds
    });

    const messages = response.data.messages || [];
    
    const emails = await Promise.all(
      messages.map(async (message) => {
        const email = await gmail.users.messages.get({
          userId: 'me',
          id: message.id,
          format: 'metadata',
          metadataHeaders: ['From', 'To', 'Subject', 'Date']
        });
        
        return this.formatEmailMetadata(email.data);
      })
    );

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({ count: emails.length, emails }, null, 2)
        }
      ]
    };
  }

  async getEmail(args) {
    const { id, format = 'full' } = args;

    const response = await gmail.users.messages.get({
      userId: 'me',
      id,
      format
    });

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(this.formatEmailFull(response.data), null, 2)
        }
      ]
    };
  }

  async sendEmail(args) {
    const { to, subject, body, cc, bcc, isHtml = false } = args;

    const messageParts = [
      `To: ${to}`,
      cc ? `Cc: ${cc}` : '',
      bcc ? `Bcc: ${bcc}` : '',
      `Subject: ${subject}`,
      `Content-Type: ${isHtml ? 'text/html' : 'text/plain'}; charset=utf-8`,
      '',
      body
    ].filter(Boolean).join('\n');

    const encodedMessage = Buffer.from(messageParts)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    const response = await gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw: encodedMessage
      }
    });

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            success: true,
            messageId: response.data.id,
            threadId: response.data.threadId
          }, null, 2)
        }
      ]
    };
  }

  async searchEmails(args) {
    const { query, maxResults = 20, from, to, subject, hasAttachment } = args;

    let searchQuery = query || '';
    
    if (from) searchQuery += ` from:${from}`;
    if (to) searchQuery += ` to:${to}`;
    if (subject) searchQuery += ` subject:${subject}`;
    if (hasAttachment) searchQuery += ' has:attachment';

    return await this.listEmails({ query: searchQuery.trim(), maxResults });
  }

  async markAsRead(args) {
    const { id } = args;

    await gmail.users.messages.modify({
      userId: 'me',
      id,
      requestBody: {
        removeLabelIds: ['UNREAD']
      }
    });

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({ success: true, message: 'Email marked as read' })
        }
      ]
    };
  }

  async deleteEmail(args) {
    const { id, permanent = false } = args;

    if (permanent) {
      await gmail.users.messages.delete({
        userId: 'me',
        id
      });
    } else {
      await gmail.users.messages.trash({
        userId: 'me',
        id
      });
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({ 
            success: true, 
            message: permanent ? 'Email permanently deleted' : 'Email moved to trash' 
          })
        }
      ]
    };
  }

  formatEmailMetadata(email) {
    const headers = email.payload?.headers || [];
    const getHeader = (name) => headers.find(h => h.name === name)?.value || '';

    return {
      id: email.id,
      threadId: email.threadId,
      snippet: email.snippet,
      from: getHeader('From'),
      to: getHeader('To'),
      subject: getHeader('Subject'),
      date: getHeader('Date'),
      labelIds: email.labelIds,
      sizeEstimate: email.sizeEstimate
    };
  }

  formatEmailFull(email) {
    const headers = email.payload?.headers || [];
    const getHeader = (name) => headers.find(h => h.name === name)?.value || '';

    let body = '';
    if (email.payload?.body?.data) {
      body = Buffer.from(email.payload.body.data, 'base64').toString('utf-8');
    } else if (email.payload?.parts) {
      const textPart = email.payload.parts.find(p => p.mimeType === 'text/plain');
      if (textPart?.body?.data) {
        body = Buffer.from(textPart.body.data, 'base64').toString('utf-8');
      }
    }

    return {
      id: email.id,
      threadId: email.threadId,
      labelIds: email.labelIds,
      snippet: email.snippet,
      from: getHeader('From'),
      to: getHeader('To'),
      cc: getHeader('Cc'),
      subject: getHeader('Subject'),
      date: getHeader('Date'),
      body,
      sizeEstimate: email.sizeEstimate
    };
  }
}

// ============================================================================
// EXPRESS SERVER WITH SSE TRANSPORT
// ============================================================================

const mcpServer = new GmailMCPServer();

// Health check
app.get('/', (req, res) => {
  res.json({
    name: 'gmail-mcp-server',
    version: '1.0.0',
    protocol: 'MCP',
    transport: 'SSE',
    status: 'running'
  });
});

// MCP SSE endpoint
app.get('/sse', async (req, res) => {
  console.log('New SSE connection established');
  
  const transport = new SSEServerTransport('/message', res);
  await mcpServer.server.connect(transport);
  
  // Keep connection alive
  req.on('close', () => {
    console.log('SSE connection closed');
  });
});

// MCP message endpoint
app.post('/message', async (req, res) => {
  // This is handled by the SSE transport
  res.status(200).end();
});

app.listen(PORT, () => {
  console.log(`Gmail MCP Server listening on port ${PORT}`);
  console.log(`SSE endpoint: http://localhost:${PORT}/sse`);
});
