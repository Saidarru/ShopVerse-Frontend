import React, { useState, useEffect } from 'react';
import { Edit2, Check, X, MessageSquare } from 'lucide-react';
import { AIChatHeader } from './AIChatHeader';
import { AIChatMessages } from './AIChatMessages';
import { AIChatInput } from './AIChatInput';
import { AIChatSidebar } from './AIChatSidebar';
import { ChatMessage } from '../types/chatTypes';
import { ConversationDetail } from '@/api/aiCustomerApi';

interface AIChatPanelProps {
  isOpen: boolean;
  messages: ChatMessage[];
  inputValue: string;
  onInputChange: (value: string) => void;
  onSubmitMessage: (text: string) => void;
  onSelectPrompt: (prompt: string) => void;
  onMinimize: () => void;
  onClose: () => void;
  isLoading?: boolean;
  isAuthenticated?: boolean;
  onLogin?: () => void;
  conversations?: ConversationDetail[];
  activeConversationId?: string | null;
  currentTitle?: string;
  onSelectConversation?: (id: string) => void;
  onNewConversation?: () => void;
  onRenameConversation?: (id: string, newTitle: string) => Promise<void>;
  onArchiveConversation?: (id: string) => Promise<void>;
  isConversationsLoading?: boolean;
}

export const AIChatPanel: React.FC<AIChatPanelProps> = ({
  isOpen,
  messages,
  inputValue,
  onInputChange,
  onSubmitMessage,
  onSelectPrompt,
  onMinimize,
  onClose,
  isLoading = false,
  isAuthenticated = true,
  onLogin,
  conversations = [],
  activeConversationId = null,
  currentTitle,
  onSelectConversation = () => {},
  onNewConversation = () => {},
  onRenameConversation = async () => {},
  onArchiveConversation = async () => {},
  isConversationsLoading = false,
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitleText, setEditTitleText] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);

  // Sync edit title with current title
  useEffect(() => {
    if (!isEditingTitle) {
      setEditTitleText(currentTitle || '');
    }
  }, [currentTitle, isEditingTitle]);

  // Listen for Escape key to close sidebar first or cancel editing or minimize chat panel
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isEditingTitle) {
          setIsEditingTitle(false);
        } else if (isSidebarOpen) {
          setIsSidebarOpen(false);
        } else {
          onMinimize();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSidebarOpen, isEditingTitle, onMinimize]);

  const handleStartRename = () => {
    setEditTitleText(currentTitle || 'New Chat');
    setIsEditingTitle(true);
  };

  const handleCancelRename = () => {
    setIsEditingTitle(false);
    setEditTitleText(currentTitle || '');
  };

  const handleSaveRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversationId || !editTitleText.trim() || isRenaming) return;

    try {
      setIsRenaming(true);
      await onRenameConversation(activeConversationId, editTitleText.trim());
      setIsEditingTitle(false);
    } catch {
      // Error handled by parent
    } finally {
      setIsRenaming(false);
    }
  };

  if (!isOpen) return null;

  const displayTitle = currentTitle || 'New Chat';

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="ShopVerse AI Assistant"
      data-testid="ai-chat-panel"
      className="fixed z-40 flex flex-col bg-card/95 text-card-foreground shadow-2xl backdrop-blur-md border border-border/80 transition-all duration-200 overflow-hidden
        /* Mobile: responsive bottom sheet / near-full-screen */
        inset-x-2 bottom-2 top-16 rounded-2xl pb-[env(safe-area-inset-bottom)]
        /* Desktop: fixed bottom-right floating window */
        sm:inset-auto sm:bottom-24 sm:right-6 sm:w-[400px] sm:h-[580px] sm:max-h-[calc(100vh-7rem)] sm:rounded-2xl sm:pb-0
        animate-in fade-in slide-in-from-bottom-4 motion-reduce:animate-none"
    >
      {/* Header - ShopVerse AI BETA */}
      <AIChatHeader
        onMinimize={onMinimize}
        onClose={onClose}
        onToggleSidebar={isAuthenticated ? () => setIsSidebarOpen((prev) => !prev) : undefined}
        onNewChat={isAuthenticated ? onNewConversation : undefined}
        isSidebarOpen={isSidebarOpen}
      />

      {/* Sub-Header: Current Conversation Title & Customer Rename */}
      <div
        className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-3.5 py-1.5 text-xs select-none shrink-0 gap-2 min-h-[34px]"
        data-testid="ai-chat-conversation-title-bar"
      >
        {isEditingTitle ? (
          <form onSubmit={handleSaveRename} className="flex items-center gap-1.5 flex-1 min-w-0">
            <input
              type="text"
              value={editTitleText}
              onChange={(e) => setEditTitleText(e.target.value)}
              className="flex-1 min-w-0 bg-background border border-primary/50 rounded px-2 py-0.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              autoFocus
              maxLength={100}
              placeholder="Enter conversation title..."
              data-testid="ai-chat-title-input"
            />
            <button
              type="submit"
              disabled={isRenaming || !editTitleText.trim()}
              className="p-1 rounded text-primary hover:bg-primary/10 disabled:opacity-50"
              title="Save title"
              aria-label="Save title"
              data-testid="ai-chat-save-title-btn"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleCancelRename}
              className="p-1 rounded text-muted-foreground hover:bg-muted"
              title="Cancel rename"
              aria-label="Cancel rename"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        ) : (
          <>
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <MessageSquare className="w-3 h-3 text-brand-indigo shrink-0" aria-hidden="true" />
              <span
                className="font-medium text-foreground truncate"
                title={displayTitle}
                data-testid="ai-chat-header-title"
              >
                {displayTitle}
              </span>
            </div>
            {isAuthenticated && activeConversationId && (
              <button
                type="button"
                onClick={handleStartRename}
                className="text-xs text-brand-indigo hover:text-brand-indigo/80 font-medium ml-2 shrink-0 flex items-center gap-1 transition-colors hover:underline"
                title="Rename chat"
                aria-label="Rename chat"
                data-testid="ai-chat-rename-button"
              >
                <Edit2 className="w-3 h-3" />
                <span>Rename</span>
              </button>
            )}
          </>
        )}
      </div>

      {/* Relative container holding sidebar and chat area */}
      <div className="relative flex-1 flex flex-col overflow-hidden">
        {/* Multi-conversation History Sidebar */}
        {isAuthenticated && (
          <AIChatSidebar
            isOpen={isSidebarOpen}
            conversations={conversations}
            activeConversationId={activeConversationId}
            onSelectConversation={onSelectConversation}
            onNewConversation={onNewConversation}
            onRenameConversation={onRenameConversation}
            onArchiveConversation={onArchiveConversation}
            onCloseSidebar={() => setIsSidebarOpen(false)}
            isLoading={isConversationsLoading}
          />
        )}

        {/* Messages / Welcome State */}
        <AIChatMessages
          messages={messages}
          onSelectPrompt={onSelectPrompt}
          isLoading={isLoading}
          isAuthenticated={isAuthenticated}
          onLogin={onLogin}
        />

        {/* Input Area */}
        <AIChatInput
          value={inputValue}
          onChange={onInputChange}
          onSubmit={onSubmitMessage}
          disabled={isLoading || !isAuthenticated}
        />
      </div>
    </div>
  );
};
