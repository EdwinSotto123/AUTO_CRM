/**
 * Calendar MCP Server - Official MCP Protocol
 * Exposes Google Calendar/Meet operations as MCP tools via SSE
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import express from 'express';
import { google } from 'googleapis';
import 'dotenv/config';

const app = express();
const PORT = process.env.PORT || 8080;
app.use(express.json());

const oauth2Client = new google.auth.OAuth2(
  process.env.CLIENT_ID,
  process.env.CLIENT_SECRET,
  process.env.REDIRECT_URI
);
oauth2Client.setCredentials({ refresh_token: process.env.REFRESH_TOKEN });

const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
const CALENDAR_ID = process.env.CALENDAR_ID || 'primary';
const TIMEZONE = process.env.TIMEZONE || 'America/Mexico_City';

class CalendarMCPServer {
  constructor() {
    this.server = new Server(
      { name: 'calendar-mcp-server', version: '1.0.0' },
      { capabilities: { tools: {} } }
    );
    this.setupToolHandlers();
  }

  setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: 'schedule_meeting',
          description: 'Schedule a new meeting with Google Meet',
          inputSchema: {
            type: 'object',
            properties: {
              summary: { type: 'string', description: 'Meeting title' },
              startTime: { type: 'string', description: 'Start time (ISO 8601)' },
              endTime: { type: 'string', description: 'End time (ISO 8601)' },
              attendees: { type: 'array', items: { type: 'string' }, description: 'Attendee emails' },
              description: { type: 'string', description: 'Meeting description' }
            },
            required: ['summary', 'startTime', 'endTime']
          }
        },
        {
          name: 'cancel_meeting',
          description: 'Cancel an existing meeting',
          inputSchema: {
            type: 'object',
            properties: {
              eventId: { type: 'string', description: 'Event ID' },
              sendNotifications: { type: 'boolean', default: true },
              cancellationMessage: { type: 'string' }
            },
            required: ['eventId']
          }
        },
        {
          name: 'postpone_meeting',
          description: 'Postpone/reschedule a meeting',
          inputSchema: {
            type: 'object',
            properties: {
              eventId: { type: 'string' },
              newStartTime: { type: 'string' },
              newEndTime: { type: 'string' },
              sendNotifications: { type: 'boolean', default: true },
              message: { type: 'string' }
            },
            required: ['eventId', 'newStartTime', 'newEndTime']
          }
        },
        {
          name: 'list_events',
          description: 'List calendar events',
          inputSchema: {
            type: 'object',
            properties: {
              timeMin: { type: 'string', description: 'Start time filter' },
              timeMax: { type: 'string', description: 'End time filter' },
              maxResults: { type: 'number', default: 10 }
            }
          }
        }
      ]
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;
      try {
        switch (name) {
          case 'schedule_meeting': return await this.scheduleMeeting(args);
          case 'cancel_meeting': return await this.cancelMeeting(args);
          case 'postpone_meeting': return await this.postponeMeeting(args);
          case 'list_events': return await this.listEvents(args);
          default: throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
      }
    });
  }

  async scheduleMeeting(args) {
    const { summary, startTime, endTime, attendees = [], description } = args;
    const event = {
      summary,
      description,
      start: { dateTime: startTime, timeZone: TIMEZONE },
      end: { dateTime: endTime, timeZone: TIMEZONE },
      attendees: attendees.map(email => ({ email })),
      conferenceData: {
        createRequest: { requestId: `meet-${Date.now()}`, conferenceSolutionKey: { type: 'hangoutsMeet' } }
      }
    };

    const response = await calendar.events.insert({
      calendarId: CALENDAR_ID,
      resource: event,
      conferenceDataVersion: 1,
      sendUpdates: 'all'
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          eventId: response.data.id,
          meetLink: response.data.hangoutLink,
          htmlLink: response.data.htmlLink
        }, null, 2)
      }]
    };
  }

  async cancelMeeting(args) {
    const { eventId, sendNotifications = true } = args;
    await calendar.events.delete({
      calendarId: CALENDAR_ID,
      eventId,
      sendUpdates: sendNotifications ? 'all' : 'none'
    });

    return {
      content: [{ type: 'text', text: JSON.stringify({ success: true, message: 'Meeting cancelled' }) }]
    };
  }

  async postponeMeeting(args) {
    const { eventId, newStartTime, newEndTime, sendNotifications = true } = args;
    const event = await calendar.events.get({ calendarId: CALENDAR_ID, eventId });
    
    event.data.start = { dateTime: newStartTime, timeZone: TIMEZONE };
    event.data.end = { dateTime: newEndTime, timeZone: TIMEZONE };

    const response = await calendar.events.update({
      calendarId: CALENDAR_ID,
      eventId,
      resource: event.data,
      sendUpdates: sendNotifications ? 'all' : 'none'
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ success: true, eventId: response.data.id, updated: true }, null, 2)
      }]
    };
  }

  async listEvents(args) {
    const { timeMin = new Date().toISOString(), timeMax, maxResults = 10 } = args;
    const response = await calendar.events.list({
      calendarId: CALENDAR_ID,
      timeMin,
      timeMax,
      maxResults: parseInt(maxResults),
      singleEvents: true,
      orderBy: 'startTime'
    });

    const events = response.data.items.map(e => ({
      id: e.id,
      summary: e.summary,
      start: e.start.dateTime || e.start.date,
      end: e.end.dateTime || e.end.date,
      meetLink: e.hangoutLink,
      attendees: e.attendees?.map(a => a.email) || []
    }));

    return {
      content: [{ type: 'text', text: JSON.stringify({ count: events.length, events }, null, 2) }]
    };
  }
}

const mcpServer = new CalendarMCPServer();

app.get('/', (req, res) => {
  res.json({ name: 'calendar-mcp-server', version: '1.0.0', protocol: 'MCP', transport: 'SSE' });
});

app.get('/sse', async (req, res) => {
  const transport = new SSEServerTransport('/message', res);
  await mcpServer.server.connect(transport);
});

app.post('/message', async (req, res) => res.status(200).end());

app.listen(PORT, () => console.log(`Calendar MCP Server on port ${PORT}`));
