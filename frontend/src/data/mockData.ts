/**
 * TypeScript Types for VoiceFlow CRM
 * Solo tipos - sin datos hardcodeados
 */

export interface Contact {
  id: string;
  name: string;
  email: string;
  company: string;
  phone: string;
  avatar?: string;
  tags?: string[];
  source?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Deal {
  id: string;
  name: string;
  company: string;
  value: number;
  stage: 'lead' | 'qualified' | 'demo' | 'proposal' | 'negotiation' | 'closed-won' | 'closed-lost';
  probability: number;
  contactId: string;
  createdAt: Date | string;
  expectedCloseDate: Date | string;
  description?: string;
  tags?: string[];
}

export interface Interaction {
  id: string;
  contactId: string;
  type: 'email' | 'call' | 'whatsapp' | 'meeting';
  date: Date | string;
  sentiment: 'positive' | 'neutral' | 'negative';
  summary: string;
  notes?: string;
  source?: string;
  duration?: number;
}

export interface Task {
  id: string;
  description: string;
  dueDate: Date | string;
  assignee: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  relatedTo?: {
    type: 'contact' | 'deal';
    id: string;
  };
  created_at?: string;
  updated_at?: string;
}

export interface PipelineTrendData {
  date: string;
  value: number;
}

export interface DealsByStageData {
  stage: string;
  count: number;
  value: number;
}
