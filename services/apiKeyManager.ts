const API_KEY_STORAGE_KEY = 'gemini_api_key';

export const apiKeyManager = {
  getApiKey: (): string | null => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(API_KEY_STORAGE_KEY);
    }
    return null;
  },

  setApiKey: (apiKey: string): void => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(API_KEY_STORAGE_KEY, apiKey);
    }
  },

  removeApiKey: (): void => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(API_KEY_STORAGE_KEY);
    }
  },

  hasApiKey: (): boolean => {
    return !!apiKeyManager.getApiKey();
  }
};