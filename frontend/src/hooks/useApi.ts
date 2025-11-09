/**
 * React hooks for API calls
 */

import { useState, useEffect, useCallback } from 'react';
import api from '../lib/api';

interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useApi<T>(
  apiCall: () => Promise<any>,
  dependencies: any[] = []
): UseApiState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiCall();
      setData(response);
    } catch (err: any) {
      setError(err.message || 'An error occurred');
      console.error('API Error:', err);
    } finally {
      setLoading(false);
    }
  }, [apiCall]);

  useEffect(() => {
    fetchData();
  }, dependencies);

  return { data, loading, error, refetch: fetchData };
}

// Specific hooks
export function useDashboard() {
  return useApi(() => api.getDashboard(), []);
}

export function useContacts(params?: any) {
  return useApi(() => api.getContacts(params), [JSON.stringify(params)]);
}

export function useContact(id: string) {
  return useApi(() => api.getContact(id), [id]);
}

export function useDeals(params?: any) {
  return useApi(() => api.getDeals(params), [JSON.stringify(params)]);
}

export function useDeal(id: string) {
  return useApi(() => api.getDeal(id), [id]);
}

export function useTasks(params?: any) {
  return useApi(() => api.getTasks(params), [JSON.stringify(params)]);
}

export function useInteractions(params?: any) {
  return useApi(() => api.getInteractions(params), [JSON.stringify(params)]);
}

export function useChannels() {
  return useApi(() => api.getChannels(), []);
}

export function useAdvancedMetrics() {
  return useApi(() => api.getAdvancedMetrics(), []);
}

export function useAnomalies() {
  return useApi(() => api.getAnomalies(), []);
}
