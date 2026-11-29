import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  User,
  Sparkles,
  Clock,
  BookOpen,
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  Bookmark,
} from 'lucide-react';
import { ChatMessage } from '../types/chatTypes';
import { AISuggestedPrompts } from './AISuggestedPrompts';
import { AIChatProductCard } from './AIChatProductCard';

interface AIChatMessagesProps {
  messages: ChatMessage[];
  onSelectPrompt: (prompt: string) => void;
  isLoading?: boolean;
  isAuthenticated?: boolean;
  onLogin?: () => void;
}

interface ParsedSource {
  title: string;
  sourceType: string;
  excerpt: string;
}

const parseSource = (source: string): ParsedSource => {
  let title = source.trim();
  let excerpt = '';
  let sourceType = 'DOCUMENT';

  // Extract source type if tagged in brackets/parentheses, e.g. (POLICY) or [FAQ]
  const typeMatch = source.match(/[([]([A-Za-z0-9_-]+)[)\]]/);
  if (typeMatch) {
    sourceType = typeMatch[1].toUpperCase();
    title = title.replace(typeMatch[0], '').trim();
  }

  // Extract retrieved excerpt if separated by colon, em-dash, or pipe
  if (title.includes(' — ')) {
    const parts = title.split(' — ');
    title = parts[0].trim();
    excerpt = parts.slice(1).join(' — ').trim();
  } else if (title.includes(' | ')) {
    const parts = title.split(' | ');
    title = parts[0].trim();
    excerpt = parts.slice(1).join(' | ').trim();
  } else if (title.includes(': ') && !title.startsWith('http')) {
    const parts = title.split(': ');
    title = parts[0].trim();
    excerpt = parts.slice(1).join(': ').trim();
  } else {
    // When backend returns document title/identifier, surface the verified source reference without fabricating quotes
    excerpt = `Retrieved source reference: ${title}`;
  }

  return { title, sourceType, excerpt };
};

const formatMessageTime = (isoString?: string): string => {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  } catch {
    return '';
  }
};

export const AIChatMessages: React.FC<AIChatMessagesProps> = ({
  messages,
  onSelectPrompt,
  isLoading = false,
  isAuthenticated = true,
  onLogin,
}) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [feedbackState, setFeedbackState] = useState<Record<string, 'liked' | 'disliked'>>({});
  const [activePopover, setActivePopover] = useState<{ messageId: string; index: number } | null>(
    null
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleToggleFeedback = (messageId: string, type: 'liked' | 'disliked') => {
    setFeedbackState((prev) => ({
      ...prev,
      [messageId]: prev[messageId] === type ? undefined! : type,
    }));
  };

  return (
    <div
      className="flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin"
      data-testid="ai-chat-messages-container"
    >
      {/* Empty / Welcome State */}
      {messages.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center text-center py-6 px-2 space-y-3 animate-in fade-in duration-300 motion-reduce:animate-none"
          data-testid="ai-chat-welcome-state"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-indigo/15 via-brand-violet/15 to-brand-cyan/15 text-brand-indigo border border-brand-indigo/20 shadow-sm">
            <Sparkles className="h-6 w-6" aria-hidden="true" />
          </div>

          <div className="space-y-1 max-w-[280px]">
            <h4 className="text-sm font-semibold text-foreground">
              Hello! How can I help you today?
            </h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              I can help you discover products, compare items, and answer shopping questions across
              the ShopVerse store.
            </p>
          </div>

          {!isAuthenticated && (
            <div
              data-testid="ai-chat-login-prompt"
              className="w-full max-w-[280px] rounded-xl border border-brand-indigo/30 bg-brand-indigo/5 p-3 text-center space-y-2 shadow-xs"
            >
              <p className="text-xs text-muted-foreground font-medium">
                Please log in to use the ShopVerse AI assistant.
              </p>
              {onLogin && (
                <button
                  type="button"
                  onClick={onLogin}
                  className="inline-flex items-center justify-center px-4 py-1.5 text-xs font-semibold rounded-lg bg-brand-indigo text-white hover:bg-brand-indigo/90 transition-colors shadow-xs"
                >
                  Log in
                </button>
              )}
            </div>
          )}

          {/* Suggested Prompts Grid */}
          <AISuggestedPrompts onSelectPrompt={onSelectPrompt} />
        </div>
      ) : (
        /* Message History */
        <div className="space-y-3">
          {messages.map((message) => {
            const isUser = message.sender === 'user';

            if (isUser) {
              return (
                <div
                  key={message.id}
                  data-testid={`chat-message-${message.id}`}
                  data-sender={message.sender}
                  className="flex flex-col items-end gap-1"
                >
                  <div className="flex gap-2 justify-end max-w-[85%]">
                    <div className="rounded-2xl rounded-br-xs bg-gradient-to-r from-brand-indigo via-indigo-600 to-brand-violet px-3.5 py-2.5 text-xs sm:text-sm text-white leading-relaxed shadow-xs">
                      <p className="whitespace-pre-wrap break-words">{message.text}</p>
                    </div>
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground shadow-xs mt-0.5 border border-border/60">
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                  </div>
                  {message.timestamp && (
                    <div className="pr-9">
                      <span
                        data-testid={`message-timestamp-${message.id}`}
                        className="text-[10px] text-muted-foreground/70"
                      >
                        {formatMessageTime(message.timestamp)}
                      </span>
                    </div>
                  )}
                </div>
              );
            }

            // Assistant message
            return (
              <div
                key={message.id}
                data-testid={`chat-message-${message.id}`}
                data-sender={message.sender}
                className="flex flex-col items-start gap-1"
              >
                <div className="flex items-start gap-2 max-w-full w-full">
                  {/* Bot Avatar */}
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-white shadow-xs mt-0.5 ${
                      message.isError
                        ? 'bg-destructive/80'
                        : 'bg-gradient-to-br from-brand-indigo via-brand-violet to-brand-cyan'
                    }`}
                  >
                    {message.isError ? (
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </div>

                  {/* Main message bubble + optional right-side rail */}
                  <div className="flex items-start gap-2 flex-1 min-w-0 max-w-[calc(100%-2.25rem)]">
                    {/* Message Bubble */}
                    <div
                      className={`flex-1 min-w-0 rounded-2xl rounded-bl-xs px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed shadow-xs ${
                        message.isError
                          ? 'border border-destructive/40 bg-destructive/10 text-destructive'
                          : 'border border-border/80 bg-muted/70 text-foreground backdrop-blur-xs'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{message.text}</p>

                      {/* Inline RAG Citations badges */}
                      {message.sources && message.sources.length > 0 && (
                        <div className="mt-2.5 pt-2 border-t border-border/50 space-y-1">
                          <div className="flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground">
                            <BookOpen className="w-3 h-3 text-brand-indigo" aria-hidden="true" />
                            <span>Sources & Evidence:</span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {message.sources.map((src, idx) => (
                              <span
                                key={idx}
                                className="inline-block px-1.5 py-0.5 text-[9px] bg-secondary/80 text-secondary-foreground rounded border border-border/60"
                              >
                                {src}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Structured Product Recommendations Grid */}
                        {message.products && message.products.length > 0 && (
                          <div
                            className="mt-3 pt-2.5 border-t border-border/50 space-y-2"
                            data-testid={`product-recommendations-${message.id}`}
                          >
                            <div className="flex items-center justify-between text-[11px] font-semibold text-foreground">
                              <span className="flex items-center gap-1.5 text-brand-indigo">
                                <Sparkles className="w-3 h-3" aria-hidden="true" />
                                Recommended Products ({message.products.length})
                              </span>
                              <span className="text-[10px] text-muted-foreground font-normal">
                                Click Add to Cart to purchase
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {message.products.map((prod) => (
                                <AIChatProductCard key={prod.id} product={prod} />
                              ))}
                            </div>
                          </div>
                        )}

                        {message.isPendingNotice && (
                        <div className="mt-2 pt-2 border-t border-border/40 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                          <Clock className="w-3 h-3 text-brand-indigo shrink-0" aria-hidden="true" />
                          <span>Live Gemini response will be connected in Phase 1</span>
                        </div>
                      )}
                    </div>

                    {/* Right-Side Message Reference Rail */}
                    {message.sources && message.sources.length > 0 && (
                      <aside
                        aria-label="Citations reference rail"
                        data-testid={`reference-rail-${message.id}`}
                        className="hidden sm:flex flex-col gap-1 w-24 shrink-0 pt-0.5"
                      >
                        <div className="flex items-center gap-1 text-[9px] uppercase tracking-wider font-semibold text-muted-foreground">
                          <Bookmark className="h-2.5 w-2.5 text-brand-indigo" aria-hidden="true" />
                          <span>References</span>
                        </div>

                        <div className="space-y-1">
                          {message.sources.map((src, idx) => {
                            const parsed = parseSource(src);
                            const isPopoverOpen =
                              activePopover?.messageId === message.id &&
                              activePopover?.index === idx;

                            return (
                              <div
                                key={idx}
                                className="relative"
                                onMouseEnter={() =>
                                  setActivePopover({ messageId: message.id, index: idx })
                                }
                                onMouseLeave={() => setActivePopover(null)}
                              >
                                <button
                                  type="button"
                                  tabIndex={0}
                                  role="button"
                                  aria-expanded={isPopoverOpen}
                                  aria-haspopup="dialog"
                                  aria-label={`Source: ${parsed.title}`}
                                  data-testid={`rail-item-${message.id}-${idx}`}
                                  onFocus={() =>
                                    setActivePopover({ messageId: message.id, index: idx })
                                  }
                                  onBlur={() => setActivePopover(null)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Escape') {
                                      setActivePopover(null);
                                    }
                                  }}
                                  className="w-full text-left truncate text-[10px] font-medium px-1.5 py-0.5 rounded bg-card/60 hover:bg-card border border-border/70 hover:border-brand-indigo/40 text-muted-foreground hover:text-foreground transition-all duration-150 block shadow-2xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                >
                                  {parsed.title}
                                </button>

                                {/* Popover Preview on Hover / Focus */}
                                {isPopoverOpen && (
                                  <div
                                    role="tooltip"
                                    data-testid={`rail-popover-${message.id}-${idx}`}
                                    className="absolute right-0 bottom-full mb-1.5 z-50 w-56 rounded-xl border border-border/80 bg-popover/95 p-2.5 text-xs text-popover-foreground shadow-xl backdrop-blur-md animate-in fade-in zoom-in-95 pointer-events-none"
                                  >
                                    <div className="flex items-center justify-between gap-1 pb-1 mb-1 border-b border-border/60">
                                      <span className="font-semibold text-foreground text-[11px] truncate">
                                        {parsed.title}
                                      </span>
                                      <span className="shrink-0 text-[8px] font-bold px-1 py-0.2 rounded bg-brand-indigo/15 text-brand-indigo uppercase tracking-wider">
                                        {parsed.sourceType}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-muted-foreground leading-normal">
                                      {parsed.excerpt}
                                    </p>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </aside>
                    )}
                  </div>
                </div>

                {/* Timestamp & Feedback row (Strictly no message edit/regenerate buttons!) */}
                <div className="flex items-center gap-2 pl-9">
                  {message.timestamp && (
                    <span
                      data-testid={`message-timestamp-${message.id}`}
                      className="text-[10px] text-muted-foreground/70"
                    >
                      {formatMessageTime(message.timestamp)}
                    </span>
                  )}

                  {/* Subtle Like/Dislike Feedback Buttons */}
                  {!message.isError && (
                    <div
                      className="flex items-center gap-0.5"
                      data-testid={`feedback-group-${message.id}`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleFeedback(message.id, 'liked')}
                        aria-label="Helpful response"
                        title="Helpful response"
                        data-testid={`feedback-like-${message.id}`}
                        className={`p-1 rounded-md transition-colors ${
                          feedbackState[message.id] === 'liked'
                            ? 'text-emerald-500 bg-emerald-500/10'
                            : 'text-muted-foreground/60 hover:text-foreground hover:bg-muted/60'
                        }`}
                      >
                        <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleFeedback(message.id, 'disliked')}
                        aria-label="Unhelpful response"
                        title="Unhelpful response"
                        data-testid={`feedback-dislike-${message.id}`}
                        className={`p-1 rounded-md transition-colors ${
                          feedbackState[message.id] === 'disliked'
                            ? 'text-rose-500 bg-rose-500/10'
                            : 'text-muted-foreground/60 hover:text-foreground hover:bg-muted/60'
                        }`}
                      >
                        <ThumbsDown className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Typing Indicator */}
          {isLoading && (
            <div
              data-testid="ai-chat-typing-indicator"
              className="flex gap-2.5 justify-start items-center"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-indigo via-brand-violet to-brand-cyan text-white shadow-xs">
                <Bot className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <div className="rounded-2xl rounded-bl-xs border border-border/80 bg-muted/70 px-4 py-2.5 shadow-xs flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-indigo animate-bounce [animation-delay:-0.3s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-brand-violet animate-bounce [animation-delay:-0.15s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-brand-cyan animate-bounce" />
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      )}
    </div>
  );
};


