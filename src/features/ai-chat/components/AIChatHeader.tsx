import React from 'react';
import { Bot, Minus, X, History, Plus } from 'lucide-react';

interface AIChatHeaderProps {
  onMinimize: () => void;
  onClose: () => void;
  onToggleSidebar?: () => void;
  onNewChat?: () => void;
  isSidebarOpen?: boolean;
}

export const AIChatHeader: React.FC<AIChatHeaderProps> = ({
  onMinimize,
  onClose,
  onToggleSidebar,
  onNewChat,
  isSidebarOpen = false,
}) => {
  return (
    <div
      className="flex items-center justify-between border-b border-border/70 bg-card/80 px-3.5 py-2.5 backdrop-blur-md select-none shrink-0 gap-2"
      data-testid="ai-chat-header"
    >
      {/* Bot Icon & Identity - Preserved ShopVerse Bot Identity */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-indigo via-brand-violet to-brand-cyan text-white shadow-sm">
          <Bot className="h-4.5 w-4.5" aria-hidden="true" />
          <span
            className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-card"
            aria-hidden="true"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 leading-none">
            <h3
              className="text-sm font-semibold text-foreground truncate"
              data-testid="ai-chat-bot-name"
            >
              ShopVerse AI
            </h3>
            <span className="shrink-0 rounded-full bg-brand-indigo/10 px-1.5 py-0.2 text-[9px] font-semibold text-brand-indigo uppercase tracking-wider">
              BETA
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
            Your shopping assistant
          </p>
        </div>
      </div>

      {/* Action Controls with Meaningful Tooltips */}
      <div className="flex items-center gap-0.5 shrink-0">
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            title="Chat history"
            aria-label="Chat history"
            data-testid="ai-chat-toggle-sidebar"
            className={`rounded-lg p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isSidebarOpen
                ? 'bg-brand-indigo/15 text-brand-indigo'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            }`}
          >
            <History className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        {onNewChat && (
          <button
            type="button"
            onClick={onNewChat}
            title="New chat"
            aria-label="New chat"
            data-testid="ai-chat-header-new-btn"
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          onClick={onMinimize}
          title="Minimize chat"
          aria-label="Minimize chat"
          data-testid="ai-chat-minimize-button"
          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onClose}
          title="Close chat"
          aria-label="Close chat"
          data-testid="ai-chat-close-button"
          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
