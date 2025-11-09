// Simple localStorage wrapper for demo purposes
// In production, replace with Supabase or backend API

const STORAGE_KEYS = {
  CONTACTS: 'crm_contacts',
  DEALS: 'crm_deals',
  TASKS: 'crm_tasks',
  INTERACTIONS: 'crm_interactions',
};

export const storage = {
  get: <T,>(key: string): T[] => {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Storage get error:', error);
      return [];
    }
  },

  set: <T,>(key: string, data: T[]): void => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      console.error('Storage set error:', error);
    }
  },

  add: <T extends { id: string }>(key: string, item: T): void => {
    const items = storage.get<T>(key);
    items.push(item);
    storage.set(key, items);
  },

  update: <T extends { id: string }>(key: string, id: string, updates: Partial<T>): void => {
    const items = storage.get<T>(key);
    const index = items.findIndex(item => item.id === id);
    if (index !== -1) {
      items[index] = { ...items[index], ...updates };
      storage.set(key, items);
    }
  },

  delete: (key: string, id: string): void => {
    const items = storage.get(key);
    const filtered = items.filter((item: any) => item.id !== id);
    storage.set(key, filtered);
  },
};

export { STORAGE_KEYS };
