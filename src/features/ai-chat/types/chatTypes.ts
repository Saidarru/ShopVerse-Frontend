/**
 * ShopVerse AI Assistant — Domain Types & Interfaces
 * Phase: Conversational Shopping & Multi-Turn Intelligence
 * Backend Integration Target: POST /api/v1/ai/chat (Spring AI + Gemini in Backend Phase 1)
 */

export type MessageSender = 'user' | 'assistant' | 'system';

export interface ProductCardData {
  id: number;
  sku: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  category: string;
  stockQuantity: number;
  inStock: boolean;
  imageUrl?: string | null;
  canAddToCart: boolean;
}

export interface ChatMessage {
  id: string;
  sender: MessageSender;
  text: string;
  timestamp: string; // ISO-8601 string
  sources?: string[];
  products?: ProductCardData[];
  isPendingNotice?: boolean;
  isError?: boolean;
}

export interface AIChatState {
  isOpen: boolean;
  isMinimized: boolean;
  messages: ChatMessage[];
  inputValue: string;
  activeConversationId?: string | null;
  isSidebarOpen?: boolean;
}

export interface ConversationSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount?: number;
}

export const SUGGESTED_PROMPTS = [
  'Find products under ₹2,000',
  'Compare two products',
  'Help me find a product',
  'Where is my order?',
] as const;

export type SuggestedPrompt = (typeof SUGGESTED_PROMPTS)[number];
