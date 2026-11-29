import React, { useState } from 'react';
import { Plus, MessageSquare, Trash2, Edit2, Check, X, PanelLeftClose, AlertCircle } from 'lucide-react';
import { ConversationDetail } from '@/api/aiCustomerApi';

interface AIChatSidebarProps {
  isOpen: boolean;
  conversations: ConversationDetail[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onRenameConversation: (id: string, newTitle: string) => Promise<void>;
  onArchiveConversation: (id: string) => Promise<void>;
  onCloseSidebar: () => void;
  isLoading?: boolean;
}

export const AIChatSidebar: React.FC<AIChatSidebarProps> = ({
  isOpen,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onRenameConversation,
  onArchiveConversation,
  onCloseSidebar,
  isLoading = false,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleStartRename = (conv: ConversationDetail, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditTitle(conv.title);
    setConfirmDeleteId(null);
  };

  const handleSaveRename = async (id: string, e: React.MouseEvent | React.FormEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!editTitle.trim() || isSubmitting) return;

    try {
      setIsSubmitting(true);
      await onRenameConversation(id, editTitle.trim());
      setEditingId(null);
      setEditTitle('');
    } catch {
      // Error handled by parent toast or error state
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(null);
    setEditTitle('');
  };

  const handleStartDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDeleteId(id);
    setEditingId(null);
  };

  const handleConfirmDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);
      await onArchiveConversation(id);
      setConfirmDeleteId(null);
    } catch {
      // Error handled by parent
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDeleteId(null);
  };

  const formatTimestamp = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return `${diffDays}d ago`;
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  };

  return (
    <aside
      aria-label="Conversation History"
      data-testid="ai-chat-sidebar"
      className="absolute inset-0 z-30 flex flex-col bg-card/95 backdrop-blur-md border-r border-border/80 text-card-foreground animate-in fade-in slide-in-from-left duration-200"
    >
      {/* Sidebar Header */}
      <div className="flex items-center justify-between border-b border-border/70 px-4 py-3 bg-muted/30">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-brand-indigo" aria-hidden="true" />
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" data-testid="ai-chat-history-heading">
            Chat History ({conversations.length})
          </h4>
        </div>
        <button
          type="button"
          onClick={onCloseSidebar}
          aria-label="Close conversation history"
          data-testid="ai-chat-sidebar-close"
          className="rounded-lg p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
        >
          <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* New Chat Action Button */}
      <div className="p-3 border-b border-border/50">
        <button
          type="button"
          onClick={() => {
            onNewConversation();
            onCloseSidebar();
          }}
          data-testid="ai-chat-new-conversation-btn"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2 text-xs font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Conversations List */}
      <div
        className="flex-1 overflow-y-auto px-2 py-2 space-y-1.5 scrollbar-thin scrollbar-thumb-muted-foreground/20"
        data-testid="ai-chat-conversation-list"
      >
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 text-center text-xs text-muted-foreground">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-brand-indigo border-t-transparent mb-2" />
            <p>Loading chats...</p>
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center text-xs text-muted-foreground">
            <MessageSquare className="h-8 w-8 text-muted-foreground/40 mb-2" aria-hidden="true" />
            <p className="font-medium text-foreground">No conversation history</p>
            <p className="mt-1 text-[11px]">Start a new chat to begin exploring ShopVerse with AI.</p>
          </div>
        ) : (
          conversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            const isEditing = editingId === conv.id;
            const isConfirmingDelete = confirmDeleteId === conv.id;

            return (
              <div
                key={conv.id}
                data-testid={`conversation-item-${conv.id}`}
                onClick={() => {
                  if (!isEditing && !isConfirmingDelete) {
                    onSelectConversation(conv.id);
                    onCloseSidebar();
                  }
                }}
                className={`group relative flex flex-col gap-1 rounded-xl p-2.5 text-xs transition-colors cursor-pointer border ${
                  isActive
                    ? 'bg-brand-indigo/10 border-brand-indigo/30 text-foreground font-medium shadow-xs'
                    : 'bg-card/40 border-transparent text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                }`}
              >
                {/* Delete Confirmation Overlay */}
                {isConfirmingDelete ? (
                  <div
                    className="flex items-center justify-between gap-1 p-1 bg-destructive/10 rounded-lg text-destructive"
                    data-testid={`confirm-delete-${conv.id}`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-medium">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Archive chat?</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => handleConfirmDelete(conv.id, e)}
                        disabled={isSubmitting}
                        aria-label="Confirm archive"
                        data-testid={`confirm-archive-btn-${conv.id}`}
                        className="rounded p-1 text-destructive hover:bg-destructive/20 transition-colors"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelDelete}
                        aria-label="Cancel archive"
                        className="rounded p-1 text-muted-foreground hover:bg-accent transition-colors"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ) : isEditing ? (
                  /* Rename Inline Form */
                  <form
                    onSubmit={(e) => handleSaveRename(conv.id, e)}
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1 w-full"
                    data-testid={`rename-form-${conv.id}`}
                  >
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      maxLength={255}
                      autoFocus
                      data-testid={`rename-input-${conv.id}`}
                      className="flex-1 rounded-lg border border-brand-indigo bg-background px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-indigo"
                    />
                    <button
                      type="submit"
                      disabled={!editTitle.trim() || isSubmitting}
                      aria-label="Save title"
                      data-testid={`save-rename-btn-${conv.id}`}
                      className="rounded p-1 text-brand-indigo hover:bg-brand-indigo/10 disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelRename}
                      aria-label="Cancel rename"
                      className="rounded p-1 text-muted-foreground hover:bg-accent"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </form>
                ) : (
                  /* Normal Conversation Item View */
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="truncate font-medium text-xs leading-tight flex-1"
                        title={conv.title}
                        data-testid={`conversation-title-${conv.id}`}
                      >
                        {conv.title || 'Untitled Chat'}
                      </span>

                      {/* Action buttons (Rename & Archive) */}
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={(e) => handleStartRename(conv, e)}
                          aria-label={`Rename ${conv.title}`}
                          data-testid={`rename-btn-${conv.id}`}
                          className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                        >
                          <Edit2 className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleStartDelete(conv.id, e)}
                          aria-label={`Archive ${conv.title}`}
                          data-testid={`archive-btn-${conv.id}`}
                          className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-muted-foreground/75">
                      <span>{formatTimestamp(conv.updatedAt || conv.createdAt)}</span>
                      {conv.messages && conv.messages.length > 0 && (
                        <span>{conv.messages.length} msgs</span>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
