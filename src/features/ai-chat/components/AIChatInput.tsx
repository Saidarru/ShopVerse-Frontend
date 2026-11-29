import React, { useRef, useEffect } from 'react';
import { Send } from 'lucide-react';

interface AIChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (text: string) => void;
  disabled?: boolean;
}

export const AIChatInput: React.FC<AIChatInputProps> = ({
  value,
  onChange,
  onSubmit,
  disabled = false,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-focus input on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSubmit(trimmed);
  };

  const canSubmit = Boolean(value.trim()) && !disabled;

  return (
    <div
      className="border-t border-border/70 bg-card/90 p-3 backdrop-blur-md shrink-0"
      data-testid="ai-chat-input-container"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-end gap-2"
      >
        <div className="relative flex-1">
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            placeholder={disabled ? "Please log in to chat with AI..." : "Ask ShopVerse AI..."}
            aria-label="Ask ShopVerse AI"
            data-testid="ai-chat-textarea"
            className="w-full resize-none rounded-xl border border-input bg-background/80 px-3.5 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-transparent max-h-24 min-h-[38px] leading-relaxed scrollbar-thin disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          aria-label="Send message"
          data-testid="ai-chat-send-button"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-brand-indigo to-brand-violet text-white shadow-sm transition-all duration-200 hover:opacity-95 hover:shadow-md hover:shadow-brand-indigo/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-40 active:scale-95"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
      {/* 
        ShopVerse AI preview banner replaced with live indicator
        Previously:
        <p className="mt-1.5 text-center text-[10px] text-muted-foreground/80 select-none">
          ShopVerse AI preview • Real Spring AI & Gemini integration arriving in Phase 1
        </p>
      */}
      <p className="mt-1.5 text-center text-[10px] text-muted-foreground/80 select-none">
        ShopVerse AI • Powered by Spring AI & Gemini
      </p>
    </div>
  );
};
