import React, { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary';

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return (
    // Previous configuration: bottom-right toast positioning
    // <Toaster
    //   theme={resolvedTheme}
    //   richColors
    //   closeButton
    //   duration={5000}
    //   position="bottom-right"
    //   visibleToasts={4}
    //   toastOptions={{
    //     className: 'rounded-xl border border-border shadow-lg',
    //   }}
    // />
    // Updated configuration: top-right positioning while strictly preserving closeButton, 5s duration, non-blocking UX & stacking
    <Toaster
      theme={resolvedTheme}
      richColors
      closeButton
      duration={5000}
      position="top-right"
      visibleToasts={4}
      toastOptions={{
        className: 'rounded-xl border border-border shadow-lg',
      }}
    />
  );
}

interface ProvidersProps {
  children: React.ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 5, // 5 minutes
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider defaultTheme="system" storageKey="shopverse-theme">
          <AuthProvider>
            {children}
            <ThemedToaster />
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
