import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AIChatButton } from './AIChatButton';
import { AIChatPanel } from './AIChatPanel';
import { ChatMessage } from '../types/chatTypes';
import { aiCustomerApi, ConversationDetail } from '@/api/aiCustomerApi';
import { useAuth } from '@/hooks/useAuth';

/**
 * Route prefixes where the floating AI chat assistant must be hidden.
 * Enforces strict isolation away from authentication and administrative contexts.
 */
const HIDDEN_ROUTE_PREFIXES = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/admin',
  '/unauthorized',
];

const ACTIVE_CONV_STORAGE_KEY = 'shopverse_active_customer_conv_id';

export const isAIChatHiddenOnRoute = (pathname: string): boolean => {
  return HIDDEN_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
};

export const AIChatWidget: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ConversationDetail[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isConversationsLoading, setIsConversationsLoading] = useState(false);
  const [hasLoadedActiveConv, setHasLoadedActiveConv] = useState(false);

  // Ref tracking the user ID to ensure conversations are strictly account-scoped
  const prevUserIdRef = useRef<number | string | undefined>(user?.id);

  // Ref tracking the actively displayed conversation ID to prevent cross-conversation race conditions
  const activeConversationIdRef = useRef<string | null>(conversationId);
  useEffect(() => {
    activeConversationIdRef.current = conversationId;
  }, [conversationId]);

  // Clear conversation state immediately when user logs out or switches accounts
  useEffect(() => {
    if (prevUserIdRef.current !== user?.id) {
      prevUserIdRef.current = user?.id;
      setConversationId(null);
      setConversations([]);
      setMessages([]);
      setHasLoadedActiveConv(false);
      try {
        localStorage.removeItem(ACTIVE_CONV_STORAGE_KEY);
      } catch {
        // Ignore localStorage errors
      }
    }
  }, [user?.id]);

  useEffect(() => {
    if (!isAuthenticated) {
      setConversationId(null);
      setConversations([]);
      setMessages([]);
      setHasLoadedActiveConv(false);
      try {
        localStorage.removeItem(ACTIVE_CONV_STORAGE_KEY);
      } catch {
        // Ignore localStorage errors
      }
    }
  }, [isAuthenticated]);

  // Load and restore customer conversation history across browser reloads
  useEffect(() => {
    if (isAuthenticated && isOpen && !hasLoadedActiveConv) {
      let isSubscribed = true;
      setIsConversationsLoading(true);

      const fetchList = typeof aiCustomerApi.listConversations === 'function'
        ? aiCustomerApi.listConversations()
        : Promise.resolve([]);

      fetchList
        .then(async (list) => {
          if (!isSubscribed) return;
          const safeList = Array.isArray(list) ? list : [];
          setConversations(safeList);

          const savedId = (() => {
            try {
              return localStorage.getItem(ACTIVE_CONV_STORAGE_KEY);
            } catch {
              return null;
            }
          })();

          let targetConv: ConversationDetail | null = null;

          if (savedId && safeList.some((c) => c.id === savedId) && typeof aiCustomerApi.getConversationById === 'function') {
            targetConv = await aiCustomerApi.getConversationById(savedId);
          } else if (safeList.length > 0 && typeof aiCustomerApi.getConversationById === 'function') {
            targetConv = await aiCustomerApi.getConversationById(safeList[0].id);
          } else if (typeof aiCustomerApi.getActiveConversation === 'function') {
            // Fall back to active conversation endpoint
            targetConv = await aiCustomerApi.getActiveConversation();
          }

          if (!isSubscribed) return;

          if (targetConv && targetConv.id) {
            setConversationId(targetConv.id);
            try {
              localStorage.setItem(ACTIVE_CONV_STORAGE_KEY, targetConv.id);
            } catch {
              // Ignore localStorage errors
            }

            if (targetConv.messages && targetConv.messages.length > 0) {
              const restored: ChatMessage[] = targetConv.messages.map((m, idx) => ({
                id: `restored-${targetConv.id}-${idx}`,
                sender: m.role.toLowerCase() === 'user' ? 'user' : 'assistant',
                text: m.content,
                timestamp: m.createdAt,
              }));
              setMessages(restored);
            } else {
              setMessages([]);
            }
          }
        })
        .catch(() => {
          // Fallback to empty fresh session on failure
        })
        .finally(() => {
          if (isSubscribed) {
            setIsConversationsLoading(false);
            setHasLoadedActiveConv(true);
          }
        });

      return () => {
        isSubscribed = false;
      };
    }
  }, [isAuthenticated, isOpen, hasLoadedActiveConv]);

  const handleToggle = () => {
    if (!isOpen) {
      setIsOpen(true);
      setIsMinimized(false);
    } else if (isMinimized) {
      setIsMinimized(false);
    } else {
      setIsMinimized(true);
    }
  };

  const handleMinimize = () => {
    setIsMinimized(true);
  };

  const handleClose = () => {
    setIsOpen(false);
    setIsMinimized(false);
  };

  const handleSelectPrompt = (prompt: string) => {
    setInputValue(prompt);
  };

  const handleLoginRedirect = () => {
    handleClose();
    navigate('/login');
  };

  // Switch to an existing conversation
  const handleSelectConversation = useCallback(async (id: string) => {
    if (id === conversationId) return;

    setConversationId(id);
    activeConversationIdRef.current = id;
    try {
      localStorage.setItem(ACTIVE_CONV_STORAGE_KEY, id);
    } catch {
      // Ignore localStorage errors
    }

    setMessages([]);
    setIsLoading(true);

    try {
      const conv = await aiCustomerApi.getConversationById(id);
      // Guard against race conditions if user switched conversations while fetching
      if (activeConversationIdRef.current !== id) return;

      if (conv && conv.messages && conv.messages.length > 0) {
        const restored: ChatMessage[] = conv.messages.map((m, idx) => ({
          id: `restored-${conv.id}-${idx}`,
          sender: m.role.toLowerCase() === 'user' ? 'user' : 'assistant',
          text: m.content,
          timestamp: m.createdAt,
        }));
        setMessages(restored);
      } else {
        setMessages([]);
      }
    } catch {
      // Silent error fallback
    } finally {
      if (activeConversationIdRef.current === id) {
        setIsLoading(false);
      }
    }
  }, [conversationId]);

  // Create a new empty conversation session
  const handleNewConversation = useCallback(async () => {
    setIsLoading(true);
    setMessages([]);
    try {
      const newConv = typeof aiCustomerApi.createConversation === 'function'
        ? await aiCustomerApi.createConversation()
        : {
            id: `conv-${Date.now()}`,
            title: 'New Chat',
            agentType: 'CUSTOMER',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            messages: [],
          };
      setConversationId(newConv.id);
      activeConversationIdRef.current = newConv.id;
      setConversations((prev) => [newConv, ...prev.filter((c) => c.id !== newConv.id)]);
      try {
        localStorage.setItem(ACTIVE_CONV_STORAGE_KEY, newConv.id);
      } catch {
        // Ignore localStorage errors
      }
    } catch {
      // Fallback: clear ID to trigger fresh session on next message
      setConversationId(null);
      activeConversationIdRef.current = null;
      try {
        localStorage.removeItem(ACTIVE_CONV_STORAGE_KEY);
      } catch {
        // Ignore localStorage errors
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Rename a conversation session
  const handleRenameConversation = useCallback(async (id: string, newTitle: string) => {
    const updated = typeof aiCustomerApi.renameConversation === 'function'
      ? await aiCustomerApi.renameConversation(id, newTitle)
      : { id, title: newTitle, updatedAt: new Date().toISOString() };
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title: updated.title, updatedAt: updated.updatedAt } : c))
    );
  }, []);

  // Archive (soft-delete) a conversation session
  const handleArchiveConversation = useCallback(async (id: string) => {
    if (typeof aiCustomerApi.archiveConversation === 'function') {
      await aiCustomerApi.archiveConversation(id);
    }
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (conversationId === id) {
        if (remaining.length > 0) {
          handleSelectConversation(remaining[0].id);
        } else {
          handleNewConversation();
        }
      }
      return remaining;
    });
  }, [conversationId, handleSelectConversation, handleNewConversation]);

  const handleSubmitMessage = async (text: string) => {
    const userMsgId = `user-${Date.now()}`;
    const userMessage: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      text,
      timestamp: new Date().toISOString(),
    };

    const targetConversationId = conversationId;
    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      if (!isAuthenticated) {
        const authWarningMessage: ChatMessage = {
          id: `auth-notice-${Date.now()}`,
          sender: 'assistant',
          text: 'Please log in to use the ShopVerse AI assistant.',
          timestamp: new Date().toISOString(),
          isError: true,
        };
        setMessages((prev) => [...prev, authWarningMessage]);
        return;
      }

      const res = await aiCustomerApi.sendChatMessage(text, targetConversationId || undefined);

      // Guard: Ignore response if user switched to another conversation mid-flight
      const isStillTarget =
        activeConversationIdRef.current === targetConversationId ||
        (targetConversationId === null && activeConversationIdRef.current === res.conversationId);

      if (res.conversationId) {
        setConversationId(res.conversationId);
        activeConversationIdRef.current = res.conversationId;
        try {
          localStorage.setItem(ACTIVE_CONV_STORAGE_KEY, res.conversationId);
        } catch {
          // Ignore localStorage errors
        }

        // Refresh or add to conversation list
        setConversations((prev) => {
          const exists = prev.find((c) => c.id === res.conversationId);
          if (exists) {
            // Update title if it was "New Chat" and auto-updated by server
            const newTitle = text.length > 50 ? `${text.substring(0, 47)}...` : text;
            const updatedTitle =
              exists.title === 'New Chat' || !exists.title ? newTitle : exists.title;
            return prev.map((c) =>
              c.id === res.conversationId
                ? { ...c, title: updatedTitle, updatedAt: new Date().toISOString() }
                : c
            );
          } else {
            const newTitle = text.length > 50 ? `${text.substring(0, 47)}...` : text;
            const newEntry: ConversationDetail = {
              id: res.conversationId,
              title: newTitle,
              agentType: 'CUSTOMER',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              messages: [],
            };
            return [newEntry, ...prev];
          }
        });
      }

      if (!isStillTarget) {
        // Late response for previous conversation; drop from active view
        return;
      }

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: res.response || 'No response returned from the assistant.',
        timestamp: res.createdAt || new Date().toISOString(),
        sources: res.sources,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: unknown) {
      // If user switched away during error, don't show error in the new conversation
      if (activeConversationIdRef.current !== targetConversationId) return;

      const axiosError = err as { response?: { status?: number; data?: { detail?: string; message?: string } } };
      let errorText = 'Unable to connect to ShopVerse AI assistant. Please try again shortly.';

      if (axiosError?.response?.status === 401) {
        errorText = 'Your session has expired or you are not logged in. Please log in to continue chatting.';
      } else if (axiosError?.response?.status === 503) {
        errorText = 'The AI assistant is temporarily unavailable. Please try again shortly.';
      } else if (axiosError?.response?.data?.detail) {
        errorText = axiosError.response.data.detail;
      } else if (axiosError?.response?.data?.message) {
        errorText = axiosError.response.data.message;
      }

      const errorMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        sender: 'assistant',
        text: errorText,
        timestamp: new Date().toISOString(),
        isError: true,
      };

      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const currentTitle = conversations.find((c) => c.id === conversationId)?.title;

  // Self-guard: Do not render on administrative, authentication, or unauthorized routes
  if (isAIChatHiddenOnRoute(location.pathname)) {
    return null;
  }

  return (
    <>
      {/* Floating Launcher Button */}
      <AIChatButton
        isOpen={isOpen}
        isMinimized={isMinimized}
        onClick={handleToggle}
      />

      {/* Floating Chat Panel */}
      <AIChatPanel
        isOpen={isOpen && !isMinimized}
        messages={messages}
        inputValue={inputValue}
        onInputChange={setInputValue}
        onSubmitMessage={handleSubmitMessage}
        onSelectPrompt={handleSelectPrompt}
        onMinimize={handleMinimize}
        onClose={handleClose}
        isLoading={isLoading}
        isAuthenticated={isAuthenticated}
        onLogin={handleLoginRedirect}
        conversations={conversations}
        activeConversationId={conversationId}
        currentTitle={currentTitle}
        onSelectConversation={handleSelectConversation}
        onNewConversation={handleNewConversation}
        onRenameConversation={handleRenameConversation}
        onArchiveConversation={handleArchiveConversation}
        isConversationsLoading={isConversationsLoading}
      />
    </>
  );
};

