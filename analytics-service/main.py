"""
Analytics Service - VoiceFlow CRM
Calcula métricas agregadas y detecta anomalías
"""

import os
import json
import logging
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional

import functions_framework
from flask import Request, jsonify

from google.cloud import bigquery
from google.cloud import firestore

# Configuración
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

PROJECT_ID = os.getenv('PROJECT_ID')
DATASET_ID = os.getenv('DATASET_ID', 'crm_data')

# Clientes
bq_client = bigquery.Client(project=PROJECT_ID)
firestore_client = firestore.Client(project=PROJECT_ID)


# ============================================================================
# MÉTRICAS DEL DASHBOARD
# ============================================================================

def calculate_active_deals() -> int:
    """Calcular número de deals activos (no cerrados)"""
    query = f"""
        SELECT COUNT(*) as count
        FROM `{PROJECT_ID}.{DATASET_ID}.deals`
        WHERE stage NOT IN ('closed_won', 'closed_lost')
    """
    
    result = bq_client.query(query).result()
    row = next(result)
    return row.count


def calculate_total_pipeline() -> Dict[str, Any]:
    """Calcular valor total del pipeline"""
    query = f"""
        SELECT 
            SUM(value) as total_value,
            COUNT(*) as deal_count,
            AVG(value) as avg_deal_size
        FROM `{PROJECT_ID}.{DATASET_ID}.deals`
        WHERE stage NOT IN ('closed_won', 'closed_lost')
    """
    
    result = bq_client.query(query).result()
    row = next(result)
    
    return {
        'total_value': float(row.total_value or 0),
        'deal_count': int(row.deal_count or 0),
        'avg_deal_size': float(row.avg_deal_size or 0)
    }


def calculate_win_rate() -> Dict[str, Any]:
    """Calcular win rate (últimos 90 días)"""
    query = f"""
        SELECT 
            COUNT(CASE WHEN stage = 'closed_won' THEN 1 END) as won,
            COUNT(CASE WHEN stage = 'closed_lost' THEN 1 END) as lost,
            COUNT(*) as total
        FROM `{PROJECT_ID}.{DATASET_ID}.deals`
        WHERE created_at >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 90 DAY)
    """
    
    result = bq_client.query(query).result()
    row = next(result)
    
    total = row.total or 0
    won = row.won or 0
    lost = row.lost or 0
    
    win_rate = (won / total * 100) if total > 0 else 0
    
    return {
        'win_rate': round(win_rate, 1),
        'won': won,
        'lost': lost,
        'total': total
    }


def get_tasks_due_today() -> int:
    """Obtener tareas que vencen hoy"""
    query = f"""
        SELECT COUNT(*) as count
        FROM `{PROJECT_ID}.{DATASET_ID}.tasks`
        WHERE due_date = CURRENT_DATE()
          AND status = 'pending'
    """
    
    result = bq_client.query(query).result()
    row = next(result)
    return row.count


def get_recent_interactions(limit: int = 10) -> List[Dict[str, Any]]:
    """Obtener últimas interacciones"""
    query = f"""
        SELECT 
            i.interaction_id,
            i.timestamp,
            i.type,
            i.source,
            i.summary,
            i.sentiment,
            c.name as contact_name,
            c.company
        FROM `{PROJECT_ID}.{DATASET_ID}.interactions` i
        LEFT JOIN `{PROJECT_ID}.{DATASET_ID}.contacts` c 
            ON i.contact_id = c.contact_id
        ORDER BY i.timestamp DESC
        LIMIT {limit}
    """
    
    result = bq_client.query(query).result()
    
    interactions = []
    for row in result:
        interactions.append({
            'id': row.interaction_id,
            'timestamp': row.timestamp.isoformat(),
            'type': row.type,
            'source': row.source,
            'summary': row.summary,
            'sentiment': row.sentiment,
            'contact_name': row.contact_name,
            'company': row.company
        })
    
    return interactions


def get_deals_by_stage() -> Dict[str, Any]:
    """Obtener deals agrupados por stage"""
    query = f"""
        SELECT 
            stage,
            COUNT(*) as count,
            SUM(value) as total_value,
            AVG(probability) as avg_probability
        FROM `{PROJECT_ID}.{DATASET_ID}.deals`
        WHERE stage NOT IN ('closed_won', 'closed_lost')
        GROUP BY stage
        ORDER BY 
            CASE stage
                WHEN 'lead' THEN 1
                WHEN 'qualified' THEN 2
                WHEN 'demo' THEN 3
                WHEN 'proposal' THEN 4
                WHEN 'negotiation' THEN 5
                ELSE 6
            END
    """
    
    result = bq_client.query(query).result()
    
    stages = {}
    for row in result:
        stages[row.stage] = {
            'count': row.count,
            'total_value': float(row.total_value or 0),
            'avg_probability': float(row.avg_probability or 0)
        }
    
    return stages


def get_pipeline_trend(days: int = 30) -> List[Dict[str, Any]]:
    """Obtener tendencia del pipeline"""
    query = f"""
        SELECT 
            DATE(created_at) as date,
            SUM(value) as pipeline_value,
            COUNT(*) as deal_count
        FROM `{PROJECT_ID}.{DATASET_ID}.deals`
        WHERE created_at >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL {days} DAY)
        GROUP BY date
        ORDER BY date
    """
    
    result = bq_client.query(query).result()
    
    trend = []
    for row in result:
        trend.append({
            'date': row.date.isoformat(),
            'pipeline_value': float(row.pipeline_value or 0),
            'deal_count': row.deal_count
        })
    
    return trend


def get_action_items() -> List[Dict[str, Any]]:
    """Obtener action items priorizados"""
    query = f"""
        SELECT 
            t.task_id,
            t.title,
            t.description,
            t.due_date,
            t.priority,
            t.status,
            c.name as contact_name,
            c.company,
            d.title as deal_title,
            d.value as deal_value
        FROM `{PROJECT_ID}.{DATASET_ID}.tasks` t
        LEFT JOIN `{PROJECT_ID}.{DATASET_ID}.contacts` c 
            ON t.contact_id = c.contact_id
        LEFT JOIN `{PROJECT_ID}.{DATASET_ID}.deals` d 
            ON t.deal_id = d.deal_id
        WHERE t.status = 'pending'
        ORDER BY 
            CASE t.priority
                WHEN 'urgent' THEN 1
                WHEN 'high' THEN 2
                WHEN 'medium' THEN 3
                WHEN 'low' THEN 4
                ELSE 5
            END,
            t.due_date ASC
        LIMIT 10
    """
    
    result = bq_client.query(query).result()
    
    tasks = []
    for row in result:
        is_overdue = row.due_date < datetime.now().date() if row.due_date else False
        
        tasks.append({
            'id': row.task_id,
            'title': row.title,
            'description': row.description,
            'due_date': row.due_date.isoformat() if row.due_date else None,
            'priority': row.priority,
            'status': row.status,
            'is_overdue': is_overdue,
            'contact_name': row.contact_name,
            'company': row.company,
            'deal_title': row.deal_title,
            'deal_value': float(row.deal_value) if row.deal_value else None
        })
    
    return tasks


# ============================================================================
# MÉTRICAS AVANZADAS
# ============================================================================

def calculate_conversion_rates() -> Dict[str, float]:
    """Calcular tasas de conversión entre stages"""
    query = f"""
        WITH stage_counts AS (
            SELECT 
                stage,
                COUNT(*) as count
            FROM `{PROJECT_ID}.{DATASET_ID}.deals`
            GROUP BY stage
        )
        SELECT * FROM stage_counts
    """
    
    result = bq_client.query(query).result()
    
    stage_counts = {}
    for row in result:
        stage_counts[row.stage] = row.count
    
    # Calcular conversiones
    conversions = {}
    stages = ['lead', 'qualified', 'demo', 'proposal', 'negotiation', 'closed_won']
    
    for i in range(len(stages) - 1):
        current = stages[i]
        next_stage = stages[i + 1]
        
        current_count = stage_counts.get(current, 0)
        next_count = stage_counts.get(next_stage, 0)
        
        if current_count > 0:
            conversion = (next_count / current_count) * 100
            conversions[f'{current}_to_{next_stage}'] = round(conversion, 1)
    
    return conversions


def calculate_pipeline_velocity() -> Dict[str, Any]:
    """Calcular velocidad del pipeline (días promedio para cerrar)"""
    query = f"""
        SELECT 
            AVG(DATE_DIFF(closed_at, created_at, DAY)) as avg_days_to_close,
            MIN(DATE_DIFF(closed_at, created_at, DAY)) as min_days,
            MAX(DATE_DIFF(closed_at, created_at, DAY)) as max_days
        FROM `{PROJECT_ID}.{DATASET_ID}.deals`
        WHERE stage = 'closed_won'
          AND closed_at IS NOT NULL
          AND created_at >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 90 DAY)
    """
    
    result = bq_client.query(query).result()
    row = next(result)
    
    return {
        'avg_days_to_close': float(row.avg_days_to_close or 0),
        'min_days': int(row.min_days or 0),
        'max_days': int(row.max_days or 0)
    }


def detect_at_risk_deals() -> List[Dict[str, Any]]:
    """Detectar deals en riesgo (sin contacto por 14+ días)"""
    query = f"""
        WITH last_interactions AS (
            SELECT 
                deal_id,
                MAX(timestamp) as last_interaction
            FROM `{PROJECT_ID}.{DATASET_ID}.interactions`
            GROUP BY deal_id
        )
        SELECT 
            d.deal_id,
            d.title,
            d.value,
            d.stage,
            c.name as contact_name,
            c.company,
            li.last_interaction,
            DATE_DIFF(CURRENT_DATE(), DATE(li.last_interaction), DAY) as days_since_contact
        FROM `{PROJECT_ID}.{DATASET_ID}.deals` d
        LEFT JOIN `{PROJECT_ID}.{DATASET_ID}.contacts` c 
            ON d.contact_id = c.contact_id
        LEFT JOIN last_interactions li 
            ON d.deal_id = li.deal_id
        WHERE d.stage NOT IN ('closed_won', 'closed_lost')
          AND (
              li.last_interaction IS NULL 
              OR DATE_DIFF(CURRENT_DATE(), DATE(li.last_interaction), DAY) >= 14
          )
        ORDER BY d.value DESC
        LIMIT 10
    """
    
    result = bq_client.query(query).result()
    
    at_risk = []
    for row in result:
        at_risk.append({
            'deal_id': row.deal_id,
            'title': row.title,
            'value': float(row.value),
            'stage': row.stage,
            'contact_name': row.contact_name,
            'company': row.company,
            'last_interaction': row.last_interaction.isoformat() if row.last_interaction else None,
            'days_since_contact': row.days_since_contact
        })
    
    return at_risk


def get_top_performers() -> Dict[str, Any]:
    """Obtener top contactos y empresas por valor"""
    query = f"""
        SELECT 
            c.contact_id,
            c.name,
            c.company,
            COUNT(DISTINCT d.deal_id) as deal_count,
            SUM(d.value) as total_value,
            COUNT(DISTINCT i.interaction_id) as interaction_count
        FROM `{PROJECT_ID}.{DATASET_ID}.contacts` c
        LEFT JOIN `{PROJECT_ID}.{DATASET_ID}.deals` d 
            ON c.contact_id = d.contact_id
        LEFT JOIN `{PROJECT_ID}.{DATASET_ID}.interactions` i 
            ON c.contact_id = i.contact_id
        GROUP BY c.contact_id, c.name, c.company
        HAVING total_value > 0
        ORDER BY total_value DESC
        LIMIT 10
    """
    
    result = bq_client.query(query).result()
    
    performers = []
    for row in result:
        performers.append({
            'contact_id': row.contact_id,
            'name': row.name,
            'company': row.company,
            'deal_count': row.deal_count,
            'total_value': float(row.total_value or 0),
            'interaction_count': row.interaction_count
        })
    
    return performers


def detect_anomalies() -> List[Dict[str, Any]]:
    """Detectar anomalías en el pipeline"""
    anomalies = []
    
    # Anomalía 1: Pipeline bajó significativamente
    query = f"""
        WITH daily_pipeline AS (
            SELECT 
                DATE(created_at) as date,
                SUM(value) as pipeline_value
            FROM `{PROJECT_ID}.{DATASET_ID}.deals`
            WHERE created_at >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 7 DAY)
            GROUP BY date
            ORDER BY date
        )
        SELECT 
            date,
            pipeline_value,
            LAG(pipeline_value) OVER (ORDER BY date) as prev_value
        FROM daily_pipeline
    """
    
    result = bq_client.query(query).result()
    
    for row in result:
        if row.prev_value and row.pipeline_value:
            change_pct = ((row.pipeline_value - row.prev_value) / row.prev_value) * 100
            
            if change_pct < -20:
                anomalies.append({
                    'type': 'pipeline_drop',
                    'severity': 'high',
                    'message': f'Pipeline bajó {abs(change_pct):.1f}% el {row.date}',
                    'date': row.date.isoformat(),
                    'change_pct': round(change_pct, 1)
                })
    
    # Anomalía 2: Muchos deals sin actividad
    at_risk_count = len(detect_at_risk_deals())
    if at_risk_count > 5:
        anomalies.append({
            'type': 'inactive_deals',
            'severity': 'medium',
            'message': f'{at_risk_count} deals sin contacto por 14+ días',
            'count': at_risk_count
        })
    
    return anomalies


# ============================================================================
# CLOUD FUNCTION HANDLERS
# ============================================================================

@functions_framework.http
def analytics_service(request: Request):
    """
    Cloud Function principal para analytics
    """
    # CORS
    if request.method == 'OPTIONS':
        headers = {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST',
            'Access-Control-Allow-Headers': 'Content-Type',
        }
        return ('', 204, headers)
    
    headers = {'Access-Control-Allow-Origin': '*'}
    
    try:
        # Obtener parámetro de acción
        action = request.args.get('action', 'dashboard')
        
        if action == 'dashboard':
            return get_dashboard_metrics(request, headers)
        elif action == 'advanced':
            return get_advanced_metrics(request, headers)
        elif action == 'anomalies':
            return get_anomalies(request, headers)
        elif action == 'refresh':
            return refresh_all_metrics(request, headers)
        else:
            return jsonify({'error': f'Unknown action: {action}'}), 400, headers
    
    except Exception as e:
        logger.error(f"Error in analytics_service: {e}", exc_info=True)
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500, headers


def get_dashboard_metrics(request: Request, headers: dict):
    """Obtener métricas del dashboard"""
    logger.info("Calculating dashboard metrics...")
    
    metrics = {
        'active_deals': calculate_active_deals(),
        'total_pipeline': calculate_total_pipeline(),
        'win_rate': calculate_win_rate(),
        'tasks_due_today': get_tasks_due_today(),
        'recent_interactions': get_recent_interactions(10),
        'deals_by_stage': get_deals_by_stage(),
        'pipeline_trend': get_pipeline_trend(30),
        'action_items': get_action_items(),
        'calculated_at': datetime.now().isoformat()
    }
    
    # Guardar en Firestore para cache
    doc_ref = firestore_client.collection('analytics').document('dashboard_metrics')
    doc_ref.set(metrics)
    
    logger.info("Dashboard metrics calculated successfully")
    return jsonify({
        'success': True,
        'metrics': metrics
    }), 200, headers


def get_advanced_metrics(request: Request, headers: dict):
    """Obtener métricas avanzadas"""
    logger.info("Calculating advanced metrics...")
    
    metrics = {
        'conversion_rates': calculate_conversion_rates(),
        'pipeline_velocity': calculate_pipeline_velocity(),
        'at_risk_deals': detect_at_risk_deals(),
        'top_performers': get_top_performers(),
        'calculated_at': datetime.now().isoformat()
    }
    
    # Guardar en Firestore
    doc_ref = firestore_client.collection('analytics').document('advanced_metrics')
    doc_ref.set(metrics)
    
    logger.info("Advanced metrics calculated successfully")
    return jsonify({
        'success': True,
        'metrics': metrics
    }), 200, headers


def get_anomalies(request: Request, headers: dict):
    """Detectar anomalías"""
    logger.info("Detecting anomalies...")
    
    anomalies = detect_anomalies()
    
    result = {
        'anomalies': anomalies,
        'count': len(anomalies),
        'detected_at': datetime.now().isoformat()
    }
    
    # Guardar en Firestore
    doc_ref = firestore_client.collection('analytics').document('anomalies')
    doc_ref.set(result)
    
    logger.info(f"Detected {len(anomalies)} anomalies")
    return jsonify({
        'success': True,
        'result': result
    }), 200, headers


def refresh_all_metrics(request: Request, headers: dict):
    """Refrescar todas las métricas (llamado por Cloud Scheduler)"""
    logger.info("Refreshing all metrics...")
    
    # Dashboard metrics
    dashboard = {
        'active_deals': calculate_active_deals(),
        'total_pipeline': calculate_total_pipeline(),
        'win_rate': calculate_win_rate(),
        'tasks_due_today': get_tasks_due_today(),
        'recent_interactions': get_recent_interactions(10),
        'deals_by_stage': get_deals_by_stage(),
        'pipeline_trend': get_pipeline_trend(30),
        'action_items': get_action_items(),
        'calculated_at': datetime.now().isoformat()
    }
    
    # Advanced metrics
    advanced = {
        'conversion_rates': calculate_conversion_rates(),
        'pipeline_velocity': calculate_pipeline_velocity(),
        'at_risk_deals': detect_at_risk_deals(),
        'top_performers': get_top_performers(),
        'calculated_at': datetime.now().isoformat()
    }
    
    # Anomalies
    anomalies = {
        'anomalies': detect_anomalies(),
        'detected_at': datetime.now().isoformat()
    }
    
    # Guardar todo en Firestore
    firestore_client.collection('analytics').document('dashboard_metrics').set(dashboard)
    firestore_client.collection('analytics').document('advanced_metrics').set(advanced)
    firestore_client.collection('analytics').document('anomalies').set(anomalies)
    
    logger.info("All metrics refreshed successfully")
    return jsonify({
        'success': True,
        'message': 'All metrics refreshed',
        'timestamp': datetime.now().isoformat()
    }), 200, headers
