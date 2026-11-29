import React from 'react';
import { Sparkles, ArrowUpRight } from 'lucide-react';
import { SUGGESTED_PROMPTS } from '../types/chatTypes';

interface AISuggestedPromptsProps {
  onSelectPrompt: (prompt: string) => void;
}

export const AISuggestedPrompts: React.FC<AISuggestedPromptsProps> = ({ onSelectPrompt }) => {
  return (
    <div className="w-full space-y-2 pt-2" data-testid="ai-suggested-prompts">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
        <Sparkles className="w-3 h-3 text-brand-indigo" aria-hidden="true" />
        <span>Suggested Questions</span>
      </div>

      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onSelectPrompt(prompt)}
            data-testid={`suggested-prompt-${prompt.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`}
            className="group flex items-center justify-between gap-1.5 rounded-xl border border-border/70 bg-card/70 px-3 py-2 text-left text-xs font-medium text-foreground transition-all duration-200 hover:border-brand-indigo/60 hover:bg-accent/80 hover:text-brand-indigo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 active:scale-[0.98]"
          >
            <span className="line-clamp-2 leading-snug">{prompt}</span>
            <ArrowUpRight
              className="w-3.5 h-3.5 shrink-0 text-muted-foreground/60 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-indigo"
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
    </div>
  );
};
