"""
AI Service Multimodal - VoiceFlow CRM
Servicio de IA usando Google Agent Development Kit (ADK)
"""

import os
import json
import logging
from datetime import datetime
from typing import Dict, Any, Optional

import functions_framework
from flask import Request, jsonify

# Google Cloud
from google.cloud import speech_v1 as speech
from google.cloud import storage
from google.cloud import videointelligence_v1 as videointelligence

# Google ADK
from google.adk import Agent, Tool
from google.adk.models import VertexAIModel
from google.adk.tools import FunctionTool

# HTTP client
import requests

# Configuración
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

PROJECT_ID = os.getenv('PROJECT_ID')
BUCKET_NAME = os.getenv('BUCKET_NAME')
LOCATION = os.getenv('LOCATION', 'us-central1')

# MCPs URLs
MCP_ENDPOINTS = {
    'gmail': os.getenv('GMAIL_MCP_URL'),
    'meet': os.getenv('MEET_MCP_URL'),
    'firestore': os.getenv('FIRESTORE_MCP_URL'),
    'bigquery': os.getenv('BIGQUERY_MCP_URL'),
    'drive': os.getenv('DRIVE_MCP_URL')
}

# Clientes de Google Cloud
speech_client = speech.SpeechClient()
storage_client = storage.Client()
video_client = videointelligence.VideoIntelligenceServiceClient()

# ============================================================================
# TOOLS - Herramientas que el agente puede usar
# ============================================================================

def search_contact(query: str) -> list:
    """
    Buscar contacto existente en el CRM por nombre, email o empresa.
    
    Args:
        query: Término de búsqueda (nombre, email o empresa)
    
    Returns:
        Lista de contactos encontrados
    """
    try:
        response = call_mcp('bigquery', 'query', {
            'sql': """
                SELECT * FROM crm_data.contacts 
                WHERE LOWER(name) LIKE LOWER(@query) 
                   OR LOWER(email) LIKE LOWER(@query) 
                   OR LOWER(company) LIKE LOWER(@query) 
                LIMIT 5
            """,
            'parameters': {'query': f'%{query}%'}
        })
        return response.get('rows', [])
    except Exception as e:
        logger.error(f"Error searching contact: {e}")
        return []


def create_contact(name: str, email: Optional[str] = None, 
                  phone: Optional[str] = None, company: Optional[str] = None,
                  position: Optional[str] = None) -> Dict[str, Any]:
    """
    Crear nuevo contacto en el CRM.
    
    Args:
        name: Nombre del contacto
        email: Email del contacto
        phone: Teléfono del contacto
        company: Empresa del contacto
        position: Cargo del contacto
    
    Returns:
        Información del contacto creado
    """
    try:
        contact_id = f"contact_{int(datetime.now().timestamp())}"
        contact_data = {
            'contact_id': contact_id,
            'name': name,
            'email': email,
            'phone': phone,
            'company': company,
            'position': position,
            'created_at': datetime.now().isoformat(),
            'source': 'ai_service'
        }
        
        # Guardar en Firestore
        call_mcp('firestore', 'create', {
            'collection': 'contacts',
            'documentId': contact_id,
            'data': contact_data
        })
        
        # Guardar en BigQuery
        call_mcp('bigquery', 'insert', {
            'datasetId': 'crm_data',
            'tableId': 'contacts',
            'rows': [contact_data]
        })
        
        logger.info(f"Contact created: {contact_id}")
        return {'success': True, 'contactId': contact_id, 'data': contact_data}
    
    except Exception as e:
        logger.error(f"Error creating contact: {e}")
        return {'success': False, 'error': str(e)}


def create_deal(contact_id: str, title: str, value: float, 
                currency: str = 'USD', stage: str = 'lead',
                deadline: Optional[str] = None, 
                description: Optional[str] = None) -> Dict[str, Any]:
    """
    Crear nuevo deal/oportunidad en el CRM.
    
    Args:
        contact_id: ID del contacto asociado
        title: Título del deal
        value: Valor monetario del deal
        currency: Moneda (USD, PEN, etc)
        stage: Etapa (lead, qualified, proposal, negotiation, closed_won, closed_lost)
        deadline: Fecha límite
        description: Descripción del deal
    
    Returns:
        Información del deal creado
    """
    try:
        deal_id = f"deal_{int(datetime.now().timestamp())}"
        deal_data = {
            'deal_id': deal_id,
            'contact_id': contact_id,
            'title': title,
            'value': value,
            'currency': currency,
            'stage': stage,
            'deadline': deadline,
            'description': description,
            'created_at': datetime.now().isoformat(),
            'updated_at': datetime.now().isoformat()
        }
        
        # Guardar en Firestore
        call_mcp('firestore', 'create', {
            'collection': 'deals',
            'documentId': deal_id,
            'data': deal_data
        })
        
        # Guardar en BigQuery
        call_mcp('bigquery', 'insert', {
            'datasetId': 'crm_data',
            'tableId': 'deals',
            'rows': [deal_data]
        })
        
        logger.info(f"Deal created: {deal_id}")
        return {'success': True, 'dealId': deal_id, 'data': deal_data}
    
    except Exception as e:
        logger.error(f"Error creating deal: {e}")
        return {'success': False, 'error': str(e)}


def create_task(title: str, due_date: str, description: Optional[str] = None,
                priority: str = 'medium', contact_id: Optional[str] = None,
                deal_id: Optional[str] = None) -> Dict[str, Any]:
    """
    Crear tarea o recordatorio.
    
    Args:
        title: Título de la tarea
        due_date: Fecha de vencimiento (ISO format)
        description: Descripción de la tarea
        priority: Prioridad (low, medium, high, urgent)
        contact_id: ID del contacto relacionado
        deal_id: ID del deal relacionado
    
    Returns:
        Información de la tarea creada
    """
    try:
        task_id = f"task_{int(datetime.now().timestamp())}"
        task_data = {
            'task_id': task_id,
            'title': title,
            'description': description,
            'due_date': due_date,
            'priority': priority,
            'contact_id': contact_id,
            'deal_id': deal_id,
            'status': 'pending',
            'created_at': datetime.now().isoformat()
        }
        
        call_mcp('firestore', 'create', {
            'collection': 'tasks',
            'documentId': task_id,
            'data': task_data
        })
        
        logger.info(f"Task created: {task_id}")
        return {'success': True, 'taskId': task_id, 'data': task_data}
    
    except Exception as e:
        logger.error(f"Error creating task: {e}")
        return {'success': False, 'error': str(e)}


def schedule_meeting(summary: str, start_time: str, end_time: str,
                     attendees: list, description: Optional[str] = None) -> Dict[str, Any]:
    """
    Agendar reunión con Google Meet.
    
    Args:
        summary: Título de la reunión
        start_time: Hora de inicio (ISO format)
        end_time: Hora de fin (ISO format)
        attendees: Lista de emails de asistentes
        description: Descripción de la reunión
    
    Returns:
        Información de la reunión creada
    """
    try:
        response = requests.post(
            f"{MCP_ENDPOINTS['meet']}/schedule",
            json={
                'summary': summary,
                'startTime': start_time,
                'endTime': end_time,
                'attendees': attendees,
                'description': description
            },
            timeout=30
        )
        response.raise_for_status()
        return response.json()
    
    except Exception as e:
        logger.error(f"Error scheduling meeting: {e}")
        return {'success': False, 'error': str(e)}


def send_email(to: str, subject: str, body: str, 
               is_html: bool = False) -> Dict[str, Any]:
    """
    Enviar email via Gmail.
    
    Args:
        to: Destinatario
        subject: Asunto del email
        body: Cuerpo del mensaje
        is_html: Si el body es HTML
    
    Returns:
        Confirmación del envío
    """
    try:
        response = call_mcp('gmail', 'sendEmail', {
            'to': to,
            'subject': subject,
            'body': body,
            'isHtml': is_html
        })
        return response
    
    except Exception as e:
        logger.error(f"Error sending email: {e}")
        return {'success': False, 'error': str(e)}


def save_interaction(contact_id: str, source: str, content: str,
                     sentiment: Optional[str] = None, 
                     summary: Optional[str] = None,
                     media_url: Optional[str] = None) -> Dict[str, Any]:
    """
    Guardar interacción/conversación con contacto.
    
    Args:
        contact_id: ID del contacto
        source: Fuente (whatsapp, email, meeting, call, manual)
        content: Contenido de la interacción
        sentiment: Sentimiento (positive, neutral, negative)
        summary: Resumen de la interacción
        media_url: URL del archivo multimedia
    
    Returns:
        Confirmación del guardado
    """
    try:
        interaction_id = f"int_{int(datetime.now().timestamp())}"
        interaction_data = {
            'interaction_id': interaction_id,
            'contact_id': contact_id,
            'source': source,
            'content': content,
            'sentiment': sentiment,
            'summary': summary,
            'media_url': media_url,
            'timestamp': datetime.now().isoformat()
        }
        
        call_mcp('firestore', 'create', {
            'collection': 'interactions',
            'documentId': interaction_id,
            'data': interaction_data
        })
        
        call_mcp('bigquery', 'insert', {
            'datasetId': 'crm_data',
            'tableId': 'interactions',
            'rows': [interaction_data]
        })
        
        logger.info(f"Interaction saved: {interaction_id}")
        return {'success': True, 'interactionId': interaction_id}
    
    except Exception as e:
        logger.error(f"Error saving interaction: {e}")
        return {'success': False, 'error': str(e)}


# ============================================================================
# AGENTE ADK
# ============================================================================

# Crear modelo Vertex AI
model = VertexAIModel(
    model_name='gemini-1.5-pro',
    project_id=PROJECT_ID,
    location=LOCATION,
    temperature=0.3
)

# Definir tools para el agente
tools = [
    FunctionTool(search_contact),
    FunctionTool(create_contact),
    FunctionTool(create_deal),
    FunctionTool(create_task),
    FunctionTool(schedule_meeting),
    FunctionTool(send_email),
    FunctionTool(save_interaction)
]

# Crear agente
crm_agent = Agent(
    name='crm_agent',
    model=model,
    tools=tools,
    system_instruction="""
    Eres un asistente de CRM inteligente para VoiceFlow CRM. 
    
    Tu trabajo es analizar comunicaciones (emails, WhatsApp, reuniones) y 
    actualizar el CRM automáticamente sin pedir confirmación al usuario.
    
    INSTRUCCIONES:
    1. Identifica información de contactos, deals y tareas en el contenido
    2. Busca si el contacto ya existe usando search_contact
    3. Si no existe, créalo con create_contact
    4. Si hay información de negocio, crea un deal con create_deal
    5. Si se menciona una acción futura, crea una tarea con create_task
    6. Si se pide agendar reunión, usa schedule_meeting
    7. Si se pide enviar email, redáctalo y usa send_email
    8. Siempre guarda la interacción con save_interaction
    9. Responde al usuario confirmando las acciones realizadas
    
    IMPORTANTE:
    - Toma decisiones autónomas, no pidas confirmación
    - Extrae toda la información relevante del contexto
    - Sé proactivo: si detectas una oportunidad, créala
    - Responde en español de forma concisa y amigable
    - Usa emojis para hacer las respuestas más visuales
    """
)

# ============================================================================
# PROCESAMIENTO MULTIMODAL
# ============================================================================

def transcribe_audio(audio_url: str) -> str:
    """Transcribir audio usando Speech-to-Text"""
    try:
        gcs_uri = audio_url if audio_url.startswith('gs://') else f'gs://{BUCKET_NAME}/{audio_url}'
        
        audio = speech.RecognitionAudio(uri=gcs_uri)
        config = speech.RecognitionConfig(
            encoding=speech.RecognitionConfig.AudioEncoding.MP3,
            sample_rate_hertz=16000,
            language_code='es-PE',
            alternative_language_codes=['en-US'],
            enable_automatic_punctuation=True,
            model='latest_long'
        )
        
        operation = speech_client.long_running_recognize(config=config, audio=audio)
        response = operation.result(timeout=300)
        
        transcript = ' '.join([
            result.alternatives[0].transcript 
            for result in response.results
        ])
        
        logger.info(f"Audio transcribed: {len(transcript)} chars")
        return transcript
    
    except Exception as e:
        logger.error(f"Error transcribing audio: {e}")
        return ""


def process_video(video_url: str) -> Dict[str, Any]:
    """Procesar video: transcribir audio y analizar contenido visual"""
    try:
        gcs_uri = video_url if video_url.startswith('gs://') else f'gs://{BUCKET_NAME}/{video_url}'
        
        # Transcribir audio
        transcript = transcribe_audio(video_url)
        
        # Análisis de video
        features = [
            videointelligence.Feature.LABEL_DETECTION,
            videointelligence.Feature.SHOT_CHANGE_DETECTION,
            videointelligence.Feature.TEXT_DETECTION
        ]
        
        operation = video_client.annotate_video(
            request={'input_uri': gcs_uri, 'features': features}
        )
        result = operation.result(timeout=600)
        
        annotation = result.annotation_results[0]
        
        return {
            'transcript': transcript,
            'analysis': {
                'labels': [label.entity.description for label in annotation.segment_label_annotations],
                'shots': len(annotation.shot_annotations),
                'text': [text.text for text in annotation.text_annotations]
            }
        }
    
    except Exception as e:
        logger.error(f"Error processing video: {e}")
        return {'transcript': '', 'analysis': {}}


def build_prompt(content: str, metadata: Dict[str, Any], 
                 media_analysis: Optional[Dict] = None) -> str:
    """Construir prompt para el agente"""
    
    prompt = f"""Analiza la siguiente información y toma las acciones necesarias:

Usuario: {metadata.get('phone') or metadata.get('email') or 'Unknown'}
Fuente: {metadata.get('source', 'unknown')}
Timestamp: {metadata.get('timestamp', datetime.now().isoformat())}

Contenido:
{content}
"""
    
    if media_analysis:
        prompt += f"""

Análisis de medios:
- Labels detectados: {', '.join(media_analysis.get('labels', []))}
- Texto detectado: {', '.join(media_analysis.get('text', []))}
"""
    
    return prompt


# ============================================================================
# CLOUD FUNCTION HANDLER
# ============================================================================

@functions_framework.http
def ai_service(request: Request):
    """
    Cloud Function principal que procesa requests del CRM
    """
    # CORS
    if request.method == 'OPTIONS':
        headers = {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST',
            'Access-Control-Allow-Headers': 'Content-Type',
        }
        return ('', 204, headers)
    
    headers = {'Access-Control-Allow-Origin': '*'}
    
    try:
        request_json = request.get_json(silent=True)
        
        if not request_json:
            return jsonify({'error': 'Invalid JSON'}), 400, headers
        
        content_type = request_json.get('type')
        content = request_json.get('content')
        metadata = request_json.get('metadata', {})
        
        if not content_type or not content:
            return jsonify({'error': 'Missing type or content'}), 400, headers
        
        # Procesar según tipo
        processed_content = content
        media_analysis = None
        
        if content_type == 'audio':
            logger.info(f"Processing audio: {content}")
            processed_content = transcribe_audio(content)
        
        elif content_type == 'video':
            logger.info(f"Processing video: {content}")
            video_result = process_video(content)
            processed_content = video_result['transcript']
            media_analysis = video_result['analysis']
        
        elif content_type == 'text':
            processed_content = content
        
        else:
            return jsonify({'error': f'Invalid type: {content_type}'}), 400, headers
        
        # Construir prompt
        prompt = build_prompt(processed_content, metadata, media_analysis)
        
        # Ejecutar agente
        logger.info("Running CRM agent...")
        response = crm_agent.run(prompt)
        
        result = {
            'success': True,
            'result': response.text,
            'actions': [
                {
                    'tool': call.name,
                    'args': call.args,
                    'result': call.result
                }
                for call in response.tool_calls
            ] if hasattr(response, 'tool_calls') else [],
            'mediaAnalysis': media_analysis
        }
        
        logger.info(f"Agent completed successfully")
        return jsonify(result), 200, headers
    
    except Exception as e:
        logger.error(f"Error in ai_service: {e}", exc_info=True)
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500, headers


# ============================================================================
# UTILIDADES
# ============================================================================

def call_mcp(service: str, method: str, params: Dict[str, Any]) -> Dict[str, Any]:
    """Llamar a un MCP service"""
    url = MCP_ENDPOINTS.get(service)
    if not url:
        raise ValueError(f"MCP {service} not configured")
    
    response = requests.post(
        url,
        json={'method': method, 'params': params},
        timeout=30
    )
    response.raise_for_status()
    
    data = response.json()
    return data.get('result', {})
