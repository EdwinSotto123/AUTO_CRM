# Gmail MCP Server - Official MCP Protocol

Servidor MCP real que implementa el protocolo oficial de Model Context Protocol para Gmail, desplegable en Cloud Run.

## 🎯 Protocolo MCP Oficial

Este servidor implementa el **protocolo MCP oficial** usando:
- `@modelcontextprotocol/sdk` - SDK oficial de MCP
- **SSE (Server-Sent Events)** transport para comunicación HTTP
- JSON-RPC 2.0 para mensajes
- Schemas Zod para validación

## 🔗 Arquitectura

```
AI Service (Python + MCP Client)
         ↓ HTTP/SSE
Gmail MCP Server (Cloud Run)
         ↓ OAuth2
Gmail API
```

## 🚀 Despliegue en Cloud Run

```bash
cd gmail-mcp-server

# Construir y desplegar
gcloud run deploy gmail-mcp-server \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars \
    CLIENT_ID=xxx,\
    CLIENT_SECRET=xxx,\
    REFRESH_TOKEN=xxx
```

## 📡 Endpoints

### GET /
Health check

### GET /sse
SSE endpoint para conexión MCP

### POST /message
Endpoint para mensajes MCP

## 🛠️ Tools Disponibles

1. **list_emails** - Listar emails del inbox
2. **get_email** - Obtener email específico
3. **send_email** - Enviar email
4. **search_emails** - Búsqueda avanzada
5. **mark_as_read** - Marcar como leído
6. **delete_email** - Eliminar email

## 💻 Uso desde AI Service (Python)

```python
from mcp import ClientSession
from mcp.client.sse import sse_client

# Conectar al servidor MCP en Cloud Run
async with sse_client("https://gmail-mcp-server-xxx.run.app") as (read, write):
    async with ClientSession(read, write) as session:
        # Inicializar
        await session.initialize()
        
        # Listar tools disponibles
        tools = await session.list_tools()
        print(f"Available tools: {[t.name for t in tools.tools]}")
        
        # Llamar tool
        result = await session.call_tool("send_email", {
            "to": "user@example.com",
            "subject": "Test from MCP",
            "body": "Hello from MCP server!"
        })
        
        print(result.content[0].text)
```

## 🧪 Testing Local

```bash
# Instalar dependencias
npm install

# Ejecutar servidor
npm start

# En otra terminal, probar con curl
curl http://localhost:8080/sse
```

## 📦 Dependencias

- `@modelcontextprotocol/sdk` - SDK oficial de MCP
- `googleapis` - Cliente de Gmail API
- `express` - Servidor HTTP
- `zod` - Validación de schemas

## 🔒 Seguridad

- OAuth 2.0 para Gmail
- Tokens en variables de entorno
- HTTPS en Cloud Run
- CORS configurado

## Licencia

MIT
