"""
MCP Client para conectar con servidores MCP en Cloud Run
"""

import asyncio
import logging
from typing import Dict, Any, List
import httpx
from mcp import ClientSession, StdioServerParameters
from mcp.client.sse import sse_client

logger = logging.getLogger(__name__)


class MCPClientManager:
    """Gestor de conexiones a servidores MCP"""
    
    def __init__(self, server_urls: Dict[str, str]):
        """
        Args:
            server_urls: Dict con URLs de servidores MCP
                Ejemplo: {
                    'gmail': 'https://gmail-mcp-server-xxx.run.app',
                    'calendar': 'https://calendar-mcp-server-xxx.run.app'
                }
        """
        self.server_urls = server_urls
        self.sessions = {}
        self.tools_cache = {}
    
    async def connect(self, server_name: str) -> ClientSession:
        """Conectar a un servidor MCP"""
        if server_name in self.sessions:
            return self.sessions[server_name]
        
        url = self.server_urls.get(server_name)
        if not url:
            raise ValueError(f"Server {server_name} not configured")
        
        logger.info(f"Connecting to MCP server: {server_name} at {url}")
        
        try:
            # Conectar via SSE
            read, write = await sse_client(url)
            session = ClientSession(read, write)
            
            # Inicializar sesión
            await session.initialize()
            
            # Cachear tools disponibles
            tools_response = await session.list_tools()
            self.tools_cache[server_name] = [
                {
                    'name': tool.name,
                    'description': tool.description,
                    'inputSchema': tool.inputSchema
                }
                for tool in tools_response.tools
            ]
            
            self.sessions[server_name] = session
            logger.info(f"Connected to {server_name}, {len(self.tools_cache[server_name])} tools available")
            
            return session
        
        except Exception as e:
            logger.error(f"Error connecting to {server_name}: {e}")
            raise
    
    async def call_tool(self, server_name: str, tool_name: str, arguments: Dict[str, Any]) -> Any:
        """
        Llamar a un tool de un servidor MCP
        
        Args:
            server_name: Nombre del servidor ('gmail', 'calendar', etc)
            tool_name: Nombre del tool ('send_email', 'list_emails', etc)
            arguments: Argumentos del tool
        
        Returns:
            Resultado del tool
        """
        try:
            session = await self.connect(server_name)
            
            logger.info(f"Calling tool {tool_name} on {server_name} with args: {arguments}")
            
            result = await session.call_tool(tool_name, arguments)
            
            # Extraer contenido de la respuesta
            if result.content and len(result.content) > 0:
                content = result.content[0]
                if hasattr(content, 'text'):
                    import json
                    return json.loads(content.text)
            
            return result
        
        except Exception as e:
            logger.error(f"Error calling tool {tool_name}: {e}")
            raise
    
    async def get_available_tools(self, server_name: str) -> List[Dict[str, Any]]:
        """Obtener lista de tools disponibles de un servidor"""
        if server_name not in self.tools_cache:
            await self.connect(server_name)
        
        return self.tools_cache.get(server_name, [])
    
    async def close(self, server_name: str = None):
        """Cerrar conexión a servidor(es)"""
        if server_name:
            if server_name in self.sessions:
                # Las sesiones MCP se cierran automáticamente con el context manager
                del self.sessions[server_name]
                logger.info(f"Closed connection to {server_name}")
        else:
            # Cerrar todas las conexiones
            self.sessions.clear()
            logger.info("Closed all MCP connections")


# Funciones helper para usar en tools del agente

async def mcp_send_email(mcp_manager: MCPClientManager, to: str, subject: str, body: str, is_html: bool = False) -> Dict[str, Any]:
    """Enviar email via MCP Gmail server"""
    return await mcp_manager.call_tool('gmail', 'send_email', {
        'to': to,
        'subject': subject,
        'body': body,
        'isHtml': is_html
    })


async def mcp_list_emails(mcp_manager: MCPClientManager, max_results: int = 10, query: str = '') -> Dict[str, Any]:
    """Listar emails via MCP Gmail server"""
    return await mcp_manager.call_tool('gmail', 'list_emails', {
        'maxResults': max_results,
        'query': query
    })


async def mcp_search_emails(mcp_manager: MCPClientManager, query: str = None, from_email: str = None, 
                           subject: str = None, max_results: int = 20) -> Dict[str, Any]:
    """Buscar emails via MCP Gmail server"""
    args = {'maxResults': max_results}
    if query:
        args['query'] = query
    if from_email:
        args['from'] = from_email
    if subject:
        args['subject'] = subject
    
    return await mcp_manager.call_tool('gmail', 'search_emails', args)


async def mcp_schedule_meeting(mcp_manager: MCPClientManager, summary: str, start_time: str, 
                               end_time: str, attendees: List[str], description: str = None) -> Dict[str, Any]:
    """Agendar reunión via MCP Calendar server"""
    return await mcp_manager.call_tool('calendar', 'schedule', {
        'summary': summary,
        'startTime': start_time,
        'endTime': end_time,
        'attendees': attendees,
        'description': description
    })


# Ejemplo de uso
async def example_usage():
    """Ejemplo de cómo usar el MCP client"""
    
    # Configurar URLs de servidores MCP
    mcp_manager = MCPClientManager({
        'gmail': 'https://gmail-mcp-server-xxx.run.app',
        'calendar': 'https://calendar-mcp-server-xxx.run.app'
    })
    
    try:
        # Listar tools disponibles
        gmail_tools = await mcp_manager.get_available_tools('gmail')
        print(f"Gmail tools: {[t['name'] for t in gmail_tools]}")
        
        # Enviar email
        result = await mcp_send_email(
            mcp_manager,
            to='user@example.com',
            subject='Test from MCP',
            body='Hello from MCP client!'
        )
        print(f"Email sent: {result}")
        
        # Listar emails
        emails = await mcp_list_emails(mcp_manager, max_results=5, query='is:unread')
        print(f"Found {emails['count']} unread emails")
        
    finally:
        await mcp_manager.close()


if __name__ == '__main__':
    asyncio.run(example_usage())
