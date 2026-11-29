import React from 'react';
import { Bot, MessageSquare } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/Tooltip';

interface AIChatButtonProps {
  isOpen: boolean;
  isMinimized: boolean;
  onClick: () => void;
}

export const AIChatButton: React.FC<AIChatButtonProps> = ({
  isOpen,
  isMinimized,
  onClick,
}) => {
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={onClick}
            aria-label="ShopVerse AI Assistant"
            aria-expanded={isOpen && !isMinimized}
            data-testid="ai-chat-floating-button"
            className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-brand-indigo via-brand-violet to-brand-cyan text-white shadow-lg shadow-brand-indigo/35 transition-all duration-300 hover:scale-105 hover:shadow-xl hover:shadow-brand-indigo/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-95 select-none pb-[env(safe-area-inset-bottom)] pr-[env(safe-area-inset-right)] motion-reduce:transition-none"
          >
            {/* Pulsing Status Dot */}
            <span
              className="absolute top-1 right-1 flex h-3 w-3"
              aria-hidden="true"
            >
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-background" />
            </span>

            {/* Modern Bot Icon */}
            {isOpen && !isMinimized ? (
              <MessageSquare className="h-6 w-6 transition-transform duration-200" aria-hidden="true" />
            ) : (
              <Bot className="h-7 w-7 transition-transform duration-200" aria-hidden="true" />
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent side="left" className="font-medium text-xs">
          ShopVerse AI Assistant
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
