import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';
import type { ProductCardData } from '@/features/ai-chat/types/chatTypes';

export interface CustomerChatResponse {
  conversationId: string;
  response: string;
  role: string;
  createdAt: string;
  cached: boolean;
  sources: string[];
  products?: ProductCardData[];
}

export interface ConversationMessage {
  role: string;
  content: string;
  createdAt: string;
  products?: ProductCardData[];
}

export interface ConversationDetail {
  id: string;
  title: string;
  agentType: string;
  createdAt: string;
  updatedAt: string;
  messages: ConversationMessage[];
}

export const aiCustomerApi = {
  /**
   * Dispatches a customer chat query to the live ShopVerse AI assistant (Spring AI + Gemini).
   * Routed via Spring Cloud Gateway to ai-service (POST /api/v1/ai/chat).
   * Flags retrySafe: true to allow silent session renewal on 401.
   */
  sendChatMessage: async (
    message: string,
    conversationId?: string | null
  ): Promise<CustomerChatResponse> => {
    // Set timeout: 50000 (50s) to exceed Spring Cloud Gateway's 45s response-timeout,
    // ensuring the browser cleanly receives Gateway's structured 504 Gateway Timeout
    // response instead of racing with a premature client-side Axios ECONNABORTED error.
    const response = await apiClient.post<CustomerChatResponse>(
      API_ENDPOINTS.AI.CHAT,
      { message: message.trim(), conversationId: conversationId || null },
      { retrySafe: true, timeout: 50000 }
    );
    return response.data;
  },

  /**
   * Fetches the user's latest active conversation and historical message turns
   * so conversation state persists seamlessly across browser reloads.
   * Returns null if no active conversation exists (e.g. 204 No Content).
   */
  getActiveConversation: async (): Promise<ConversationDetail | null> => {
    try {
      const response = await apiClient.get<ConversationDetail>(
        API_ENDPOINTS.AI.CONVERSATIONS.ACTIVE,
        { retrySafe: true }
      );
      if (response.status === 204 || !response.data || !response.data.id) {
        return null;
      }
      return response.data;
    } catch {
      return null;
    }
  },

  /**
   * Fetches a specific conversation by ID with its messages.
   */
  getConversationById: async (id: string): Promise<ConversationDetail | null> => {
    try {
      const response = await apiClient.get<ConversationDetail>(
        API_ENDPOINTS.AI.CONVERSATIONS.BY_ID(id),
        { retrySafe: true }
      );
      return response.data || null;
    } catch {
      return null;
    }
  },

  /**
   * Lists all active customer conversations for the authenticated user, ordered newest first.
   */
  listConversations: async (): Promise<ConversationDetail[]> => {
    try {
      const response = await apiClient.get<ConversationDetail[]>(
        API_ENDPOINTS.AI.CONVERSATIONS.LIST,
        { retrySafe: true }
      );
      return Array.isArray(response.data) ? response.data : [];
    } catch {
      return [];
    }
  },

  /**
   * Creates a new customer AI conversation session without requiring an initial message.
   */
  createConversation: async (title?: string): Promise<ConversationDetail> => {
    const payload = title && title.trim() ? { title: title.trim() } : {};
    const response = await apiClient.post<ConversationDetail>(
      API_ENDPOINTS.AI.CONVERSATIONS.CREATE,
      payload,
      { retrySafe: true }
    );
    return response.data;
  },

  /**
   * Renames an existing customer conversation.
   */
  renameConversation: async (id: string, title: string): Promise<ConversationDetail> => {
    const response = await apiClient.patch<ConversationDetail>(
      API_ENDPOINTS.AI.CONVERSATIONS.RENAME(id),
      { title: title.trim() },
      { retrySafe: true }
    );
    return response.data;
  },

  /**
   * Archives (soft-deletes) an existing customer conversation session.
   */
  archiveConversation: async (id: string): Promise<void> => {
    await apiClient.delete(
      API_ENDPOINTS.AI.CONVERSATIONS.DELETE(id),
      { retrySafe: true }
    );
  },
};

