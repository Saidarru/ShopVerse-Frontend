import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AIChatWidget, isAIChatHiddenOnRoute } from '@/features/ai-chat';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/features/cart/hooks/useCart';
import { aiCustomerApi } from '@/api/aiCustomerApi';

vi.mock('@/hooks/useAuth');
vi.mock('@/features/cart/hooks/useCart');
vi.mock('@/api/aiCustomerApi', () => ({
  aiCustomerApi: {
    sendChatMessage: vi.fn(),
    getActiveConversation: vi.fn().mockResolvedValue(null),
    getConversationById: vi.fn().mockResolvedValue(null),
    listConversations: vi.fn().mockResolvedValue([]),
    createConversation: vi.fn().mockImplementation((title?: string) =>
      Promise.resolve({
        id: 'new-conv-id',
        title: title || 'New Chat',
        agentType: 'CUSTOMER',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [],
      })
    ),
    renameConversation: vi.fn().mockImplementation((id: string, title: string) =>
      Promise.resolve({
        id,
        title,
        agentType: 'CUSTOMER',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [],
      })
    ),
    archiveConversation: vi.fn().mockResolvedValue(undefined),
  },
}));

function renderWidget(route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="*" element={<AIChatWidget />} />
      </Routes>
    </MemoryRouter>
  );
}

function renderCustomerLayout(route = '/') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <CustomerLayout>
          <div data-testid="page-content">Storefront Page Content</div>
        </CustomerLayout>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('ShopVerse AI Floating Chatbot UI Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    (useAuth as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      user: { id: 1, email: 'shopper@shopverse.io', name: 'Alice Shopper', role: 'ROLE_USER' },
      isAuthenticated: true,
      isAdmin: false,
      logout: vi.fn(),
    });
    (useCart as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      cart: { id: 10, items: [], totalItems: 0, subtotal: 0 },
      totalItems: 0,
      isLoading: false,
    });
    vi.mocked(aiCustomerApi.renameConversation).mockImplementation((id: string, title: string) =>
      Promise.resolve({
        id,
        title,
        agentType: 'CUSTOMER',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [],
      })
    );
    vi.mocked(aiCustomerApi.sendChatMessage).mockResolvedValue({
      conversationId: 'cust-conv-1',
      response: 'Yes, we have high-quality mechanical keyboards with RGB and blue switches!',
      role: 'assistant',
      cached: false,
      sources: ['Product Catalog'],
      createdAt: new Date().toISOString(),
    });
  });

  describe('1. Floating Button Visibility & Route Boundaries', () => {
    it('renders floating AI assistant button on customer storefront pages', () => {
      const customerRoutes = [
        '/',
        '/catalog',
        '/products/101',
        '/cart',
        '/checkout',
        '/orders',
        '/orders/ORD-12345',
        '/account/addresses',
        '/profile',
      ];

      customerRoutes.forEach((route) => {
        expect(isAIChatHiddenOnRoute(route)).toBe(false);
      });

      renderWidget('/');
      const button = screen.getByTestId('ai-chat-floating-button');
      expect(button).toBeInTheDocument();
      expect(button).toHaveAttribute('aria-label', 'ShopVerse AI Assistant');
    });

    it('hides floating button on login and registration authentication pages', () => {
      const authRoutes = ['/login', '/register', '/forgot-password', '/reset-password'];

      authRoutes.forEach((route) => {
        expect(isAIChatHiddenOnRoute(route)).toBe(true);
        const { unmount } = renderWidget(route);
        expect(screen.queryByTestId('ai-chat-floating-button')).not.toBeInTheDocument();
        unmount();
      });
    });

    it('hides floating button on admin console routes and unauthorized page', () => {
      const adminRoutes = [
        '/admin',
        '/admin/dashboard',
        '/admin/users',
        '/admin/products',
        '/admin/orders',
        '/admin/health',
        '/admin/audit',
        '/unauthorized',
      ];

      adminRoutes.forEach((route) => {
        expect(isAIChatHiddenOnRoute(route)).toBe(true);
        const { unmount } = renderWidget(route);
        expect(screen.queryByTestId('ai-chat-floating-button')).not.toBeInTheDocument();
        unmount();
      });
    });

    it('integrates seamlessly inside CustomerLayout on customer routes', () => {
      renderCustomerLayout('/catalog');
      expect(screen.getByTestId('page-content')).toBeInTheDocument();
      expect(screen.getByTestId('ai-chat-floating-button')).toBeInTheDocument();
    });
  });

  describe('2. Chat Panel Opening, Closing, and Minimizing', () => {
    it('opens chat panel when clicking the floating launcher button', async () => {
      const user = userEvent.setup();
      renderWidget('/');

      // Initially closed
      expect(screen.queryByTestId('ai-chat-panel')).not.toBeInTheDocument();

      // Click launcher
      const launcher = screen.getByTestId('ai-chat-floating-button');
      await user.click(launcher);

      // Panel is now visible
      const panel = screen.getByTestId('ai-chat-panel');
      expect(panel).toBeInTheDocument();
      expect(screen.getByTestId('ai-chat-header')).toBeInTheDocument();
      expect(screen.getByText('ShopVerse AI')).toBeInTheDocument();
      expect(screen.getByText('Your shopping assistant')).toBeInTheDocument();
      expect(screen.getByTestId('ai-chat-welcome-state')).toBeInTheDocument();
    });

    it('closes the chat panel when clicking the close button', async () => {
      const user = userEvent.setup();
      renderWidget('/');

      // Open panel
      await user.click(screen.getByTestId('ai-chat-floating-button'));
      expect(screen.getByTestId('ai-chat-panel')).toBeInTheDocument();

      // Click close button
      const closeBtn = screen.getByTestId('ai-chat-close-button');
      await user.click(closeBtn);

      // Panel is closed
      expect(screen.queryByTestId('ai-chat-panel')).not.toBeInTheDocument();
    });

    it('minimizes and reopens while preserving session input state', async () => {
      const user = userEvent.setup();
      renderWidget('/');

      // Open panel
      await user.click(screen.getByTestId('ai-chat-floating-button'));
      const input = screen.getByTestId('ai-chat-textarea');
      await user.type(input, 'Drafting a question about warranty');

      // Click minimize button
      const minimizeBtn = screen.getByTestId('ai-chat-minimize-button');
      await user.click(minimizeBtn);

      // Panel is minimized (hidden)
      expect(screen.queryByTestId('ai-chat-panel')).not.toBeInTheDocument();

      // Re-click launcher button to reopen
      await user.click(screen.getByTestId('ai-chat-floating-button'));

      // Panel reopened and draft text is preserved
      expect(screen.getByTestId('ai-chat-panel')).toBeInTheDocument();
      const reopenedInput = screen.getByTestId('ai-chat-textarea') as HTMLTextAreaElement;
      expect(reopenedInput.value).toBe('Drafting a question about warranty');
    });
  });

  describe('3. Suggested Prompts and Message Input', () => {
    it('populates the input correctly when clicking suggested prompt chips', async () => {
      const user = userEvent.setup();
      renderWidget('/');

      await user.click(screen.getByTestId('ai-chat-floating-button'));
      const textarea = screen.getByTestId('ai-chat-textarea') as HTMLTextAreaElement;

      // Click prompt 1
      const prompt1 = screen.getByTestId('suggested-prompt-find-products-under--2-000');
      await user.click(prompt1);
      expect(textarea.value).toBe('Find products under ₹2,000');

      // Click prompt 4
      const prompt4 = screen.getByTestId('suggested-prompt-where-is-my-order-');
      await user.click(prompt4);
      expect(textarea.value).toBe('Where is my order?');
    });

    it('disables submit when input is empty and submits on send button click', async () => {
      const user = userEvent.setup();
      renderWidget('/');

      await user.click(screen.getByTestId('ai-chat-floating-button'));
      const sendButton = screen.getByTestId('ai-chat-send-button');
      const textarea = screen.getByTestId('ai-chat-textarea');

      // Empty input -> button disabled
      expect(sendButton).toBeDisabled();

      // Type whitespace -> still disabled
      await user.type(textarea, '   ');
      expect(sendButton).toBeDisabled();

      // Type valid message
      await user.clear(textarea);
      await user.type(textarea, 'Do you have mechanical keyboards?');
      expect(sendButton).toBeEnabled();

      // Send message
      await user.click(sendButton);

      // User message rendered
      expect(screen.getAllByText('Do you have mechanical keyboards?').length).toBeGreaterThanOrEqual(1);

      // Clear input after submit
      expect((textarea as HTMLTextAreaElement).value).toBe('');

      // Live assistant response rendered
      await waitFor(() => {
        expect(
          screen.getByText(/Yes, we have high-quality mechanical keyboards/i)
        ).toBeInTheDocument();
        expect(screen.getAllByText(/Product Catalog/i).length).toBeGreaterThanOrEqual(1);
      });
    });

    it('submits on Enter key and allows new lines on Shift+Enter', async () => {
      const user = userEvent.setup();
      renderWidget('/');

      await user.click(screen.getByTestId('ai-chat-floating-button'));
      const textarea = screen.getByTestId('ai-chat-textarea');

      // Shift+Enter should NOT submit (no chat message bubbles added)
      await user.type(textarea, 'Line 1{Shift>}{Enter}{/Shift}Line 2');
      expect((textarea as HTMLTextAreaElement).value).toContain('Line 1\nLine 2');
      expect(screen.queryByTestId(/^chat-message-/)).not.toBeInTheDocument();

      // Normal Enter submits
      await user.type(textarea, '{Enter}');
      expect(screen.getByTestId(/^chat-message-user-/)).toBeInTheDocument();
      expect(screen.getByTestId(/^chat-message-user-/)).toHaveTextContent(/Line 1\s+Line 2/);
    });

    it('minimizes the panel when pressing the Escape key', async () => {
      const user = userEvent.setup();
      renderWidget('/');

      await user.click(screen.getByTestId('ai-chat-floating-button'));
      expect(screen.getByTestId('ai-chat-panel')).toBeInTheDocument();

      await user.keyboard('{Escape}');
      expect(screen.queryByTestId('ai-chat-panel')).not.toBeInTheDocument();
    });
  });

  describe('4. Theme and UI Integrity', () => {
    it('renders with accessible aria labels and semantic tokens', async () => {
      const user = userEvent.setup();
      renderWidget('/');

      const button = screen.getByTestId('ai-chat-floating-button');
      expect(button).toHaveAttribute('aria-label', 'ShopVerse AI Assistant');

      await user.click(button);
      const panel = screen.getByTestId('ai-chat-panel');
      expect(panel).toHaveAttribute('role', 'dialog');
      expect(panel).toHaveAttribute('aria-label', 'ShopVerse AI Assistant');
      expect(screen.getByTestId('ai-chat-textarea')).toHaveAttribute(
        'placeholder',
        'Ask ShopVerse AI...'
      );
    });
  });

  describe('5. Authentication State and Conversation History Persistence', () => {
    it('shows login prompt and disables input when unauthenticated', async () => {
      (useAuth as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
        user: null,
        isAuthenticated: false,
        isAdmin: false,
        logout: vi.fn(),
      });

      const user = userEvent.setup();
      renderWidget('/');

      await user.click(screen.getByTestId('ai-chat-floating-button'));
      expect(screen.getByTestId('ai-chat-login-prompt')).toBeInTheDocument();
      expect(screen.getByText('Please log in to use the ShopVerse AI assistant.')).toBeInTheDocument();
      expect(screen.getByTestId('ai-chat-textarea')).toBeDisabled();
      expect(screen.getByTestId('ai-chat-send-button')).toBeDisabled();
    });

    it('restores historical conversation turns when active conversation exists', async () => {
      vi.mocked(aiCustomerApi.getActiveConversation).mockResolvedValueOnce({
        id: 'persisted-conv-123',
        title: 'Customer Inquiry',
        agentType: 'CUSTOMER',
        createdAt: '2026-11-16T10:00:00Z',
        updatedAt: '2026-11-16T10:05:00Z',
        messages: [
          { role: 'user', content: 'What is your return policy?', createdAt: '2026-11-16T10:00:00Z' },
          { role: 'assistant', content: 'ShopVerse offers a 30-day hassle-free return policy.', createdAt: '2026-11-16T10:00:05Z' },
        ],
      });

      const user = userEvent.setup();
      renderWidget('/');

      await user.click(screen.getByTestId('ai-chat-floating-button'));

      await waitFor(() => {
        expect(screen.getByText('What is your return policy?')).toBeInTheDocument();
        expect(screen.getByText('ShopVerse offers a 30-day hassle-free return policy.')).toBeInTheDocument();
      });
    });
  });

  describe('6. Multi-Conversation Lifecycle Suite (Package B)', () => {
    it('opens and closes the conversation history sidebar', async () => {
      const user = userEvent.setup();
      renderWidget('/');

      await user.click(screen.getByTestId('ai-chat-floating-button'));
      expect(screen.getByTestId('ai-chat-panel')).toBeInTheDocument();

      const toggleBtn = screen.getByTestId('ai-chat-toggle-sidebar');
      expect(toggleBtn).toBeInTheDocument();

      // Open sidebar
      await user.click(toggleBtn);
      expect(screen.getByTestId('ai-chat-sidebar')).toBeInTheDocument();
      expect(screen.getByTestId('ai-chat-history-heading')).toHaveTextContent(/Chat History/i);

      // Close via close button in sidebar
      await user.click(screen.getByTestId('ai-chat-sidebar-close'));
      expect(screen.queryByTestId('ai-chat-sidebar')).not.toBeInTheDocument();
    });

    it('renders conversation history list and switches conversation turns', async () => {
      const mockList = [
        {
          id: 'conv-1',
          title: 'Mechanical Keyboards Chat',
          agentType: 'CUSTOMER',
          createdAt: '2026-11-18T10:00:00Z',
          updatedAt: '2026-11-18T10:05:00Z',
          messages: [
            { role: 'user', content: 'Do you have tactile switches?', createdAt: '2026-11-18T10:00:00Z' },
            { role: 'assistant', content: 'Yes, we have Brown switch keyboards.', createdAt: '2026-11-18T10:00:05Z' },
          ],
        },
        {
          id: 'conv-2',
          title: 'Shipping Inquiries',
          agentType: 'CUSTOMER',
          createdAt: '2026-11-18T09:00:00Z',
          updatedAt: '2026-11-18T09:05:00Z',
          messages: [
            { role: 'user', content: 'How fast is express delivery?', createdAt: '2026-11-18T09:00:00Z' },
            { role: 'assistant', content: 'Express delivery takes 1-2 business days.', createdAt: '2026-11-18T09:00:05Z' },
          ],
        },
      ];

      vi.mocked(aiCustomerApi.listConversations).mockResolvedValue(mockList);
      vi.mocked(aiCustomerApi.getConversationById).mockImplementation((id: string) => {
        const found = mockList.find((c) => c.id === id);
        return Promise.resolve(found || null);
      });

      const user = userEvent.setup();
      renderWidget('/');

      await user.click(screen.getByTestId('ai-chat-floating-button'));

      // Initial active conversation (conv-1) should be loaded
      await waitFor(() => {
        expect(screen.getByText('Do you have tactile switches?')).toBeInTheDocument();
        expect(screen.getByText('Yes, we have Brown switch keyboards.')).toBeInTheDocument();
      });

      // Open sidebar
      await user.click(screen.getByTestId('ai-chat-toggle-sidebar'));
      expect(screen.getByTestId('conversation-item-conv-1')).toBeInTheDocument();
      expect(screen.getByTestId('conversation-item-conv-2')).toBeInTheDocument();

      // Click second conversation
      await user.click(screen.getByTestId('conversation-item-conv-2'));

      // Verify second conversation's messages are loaded
      await waitFor(() => {
        expect(screen.getByText('How fast is express delivery?')).toBeInTheDocument();
        expect(screen.getByText('Express delivery takes 1-2 business days.')).toBeInTheDocument();
      });
    });

    it('creates a new conversation and resets messages on New Chat click', async () => {
      vi.mocked(aiCustomerApi.createConversation).mockResolvedValueOnce({
        id: 'brand-new-conv',
        title: 'New Chat',
        agentType: 'CUSTOMER',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [],
      });

      const user = userEvent.setup();
      renderWidget('/');

      await user.click(screen.getByTestId('ai-chat-floating-button'));

      // Click New Chat button in header
      const newChatBtn = screen.getByTestId('ai-chat-header-new-btn');
      await user.click(newChatBtn);

      await waitFor(() => {
        expect(aiCustomerApi.createConversation).toHaveBeenCalled();
      });

      // Messages should be cleared for fresh conversation
      expect(screen.queryByTestId(/^chat-message-/)).not.toBeInTheDocument();
    });

    it('renames a conversation and updates title in list and header', async () => {
      const mockConv = {
        id: 'rename-conv-1',
        title: 'Old Title',
        agentType: 'CUSTOMER',
        createdAt: '2026-11-18T10:00:00Z',
        updatedAt: '2026-11-18T10:05:00Z',
        messages: [],
      };

      vi.mocked(aiCustomerApi.listConversations).mockResolvedValue([mockConv]);
      vi.mocked(aiCustomerApi.getConversationById).mockResolvedValue(mockConv);
      vi.mocked(aiCustomerApi.renameConversation).mockResolvedValueOnce({
        ...mockConv,
        title: 'Fresh Renamed Title',
      });

      const user = userEvent.setup();
      renderWidget('/');

      await user.click(screen.getByTestId('ai-chat-floating-button'));
      await user.click(screen.getByTestId('ai-chat-toggle-sidebar'));

      // Trigger rename
      const renameBtn = screen.getByTestId('rename-btn-rename-conv-1');
      await user.click(renameBtn);

      const renameInput = screen.getByTestId('rename-input-rename-conv-1');
      await user.clear(renameInput);
      await user.type(renameInput, 'Fresh Renamed Title');

      await user.click(screen.getByTestId('save-rename-btn-rename-conv-1'));

      await waitFor(() => {
        expect(aiCustomerApi.renameConversation).toHaveBeenCalledWith('rename-conv-1', 'Fresh Renamed Title');
        expect(screen.getByTestId('conversation-title-rename-conv-1')).toHaveTextContent('Fresh Renamed Title');
        expect(screen.getByTestId('ai-chat-header-title')).toHaveTextContent('Fresh Renamed Title');
      });
    });

    it('guards against late responses when user switches conversations mid-flight', async () => {
      let resolveChatPromise: (res: any) => void;
      const delayedChat = new Promise((resolve) => {
        resolveChatPromise = resolve;
      });
      vi.mocked(aiCustomerApi.sendChatMessage).mockImplementationOnce(() => delayedChat as any);

      const mockList = [
        { id: 'conv-a', title: 'Chat A', agentType: 'CUSTOMER', createdAt: '2026-11-18T10:00:00Z', updatedAt: '2026-11-18T10:00:00Z', messages: [] },
        { id: 'conv-b', title: 'Chat B', agentType: 'CUSTOMER', createdAt: '2026-11-18T09:00:00Z', updatedAt: '2026-11-18T09:00:00Z', messages: [] },
      ];
      vi.mocked(aiCustomerApi.listConversations).mockResolvedValue(mockList);
      vi.mocked(aiCustomerApi.getConversationById).mockImplementation((id: string) => {
        const found = mockList.find((c) => c.id === id);
        return Promise.resolve(found || null);
      });

      const user = userEvent.setup();
      renderWidget('/');

      await user.click(screen.getByTestId('ai-chat-floating-button'));
      const textarea = screen.getByTestId('ai-chat-textarea');
      await user.type(textarea, 'Question for Chat A');
      await user.click(screen.getByTestId('ai-chat-send-button'));

      // Switch conversation to Chat B before delayed response resolves
      await user.click(screen.getByTestId('ai-chat-toggle-sidebar'));
      await user.click(screen.getByTestId('conversation-item-conv-b'));

      // Now resolve the late response from Chat A
      resolveChatPromise!({
        conversationId: 'conv-a',
        response: 'Late response for Chat A',
        role: 'assistant',
        createdAt: new Date().toISOString(),
      });

      // The active view is Chat B, so late response for Chat A must NOT appear
      await waitFor(() => {
        expect(screen.queryByText('Late response for Chat A')).not.toBeInTheDocument();
      });
    });

    it('archives a conversation with confirmation and removes from list', async () => {
      const mockConv = {
        id: 'archive-conv-1',
        title: 'Temporary Chat',
        agentType: 'CUSTOMER',
        createdAt: '2026-11-18T10:00:00Z',
        updatedAt: '2026-11-18T10:05:00Z',
        messages: [],
      };

      vi.mocked(aiCustomerApi.listConversations).mockResolvedValue([mockConv]);
      vi.mocked(aiCustomerApi.getConversationById).mockResolvedValue(mockConv);

      const user = userEvent.setup();
      renderWidget('/');

      await user.click(screen.getByTestId('ai-chat-floating-button'));
      await user.click(screen.getByTestId('ai-chat-toggle-sidebar'));

      // Click archive button
      const archiveBtn = screen.getByTestId('archive-btn-archive-conv-1');
      await user.click(archiveBtn);

      // Confirmation overlay appears
      expect(screen.getByTestId('confirm-delete-archive-conv-1')).toBeInTheDocument();
      expect(screen.getByText('Archive chat?')).toBeInTheDocument();

      // Confirm archive
      await user.click(screen.getByTestId('confirm-archive-btn-archive-conv-1'));

      await waitFor(() => {
        expect(aiCustomerApi.archiveConversation).toHaveBeenCalledWith('archive-conv-1');
        expect(screen.queryByTestId('conversation-item-archive-conv-1')).not.toBeInTheDocument();
      });
    });
  });

  describe('5. Package B UI Restoration & Multi-Chat Features', () => {
    it('preserves ShopVerse AI brand identity, BETA pill, and action tooltips in header', async () => {
      const user = userEvent.setup();
      renderWidget('/');

      await user.click(screen.getByTestId('ai-chat-floating-button'));

      expect(screen.getByTestId('ai-chat-bot-name')).toHaveTextContent('ShopVerse AI');
      expect(screen.getByText('BETA')).toBeInTheDocument();
      expect(screen.getByText('Your shopping assistant')).toBeInTheDocument();

      // Tooltips / accessible labels
      expect(screen.getByLabelText('Chat history')).toBeInTheDocument();
      expect(screen.getByLabelText('New chat')).toBeInTheDocument();
      expect(screen.getByLabelText('Minimize chat')).toBeInTheDocument();
      expect(screen.getByLabelText('Close chat')).toBeInTheDocument();
    });

    it('renders conversation title in sub-header with customer inline rename capability', async () => {
      const mockConv = {
        id: 'active-conv-123',
        title: 'Initial Gaming Laptops Chat',
        agentType: 'CUSTOMER',
        createdAt: '2026-11-19T08:00:00Z',
        updatedAt: '2026-11-19T08:00:00Z',
        messages: [],
      };
      vi.mocked(aiCustomerApi.listConversations).mockResolvedValue([mockConv]);
      vi.mocked(aiCustomerApi.getConversationById).mockResolvedValue(mockConv);

      const user = userEvent.setup();
      renderWidget('/');

      await user.click(screen.getByTestId('ai-chat-floating-button'));

      await waitFor(() => {
        expect(screen.getByTestId('ai-chat-header-title')).toHaveTextContent('Initial Gaming Laptops Chat');
      });

      const renameButton = screen.getByTestId('ai-chat-rename-button');
      expect(renameButton).toBeInTheDocument();
      await user.click(renameButton);

      const titleInput = screen.getByTestId('ai-chat-title-input');
      expect(titleInput).toBeInTheDocument();
      await user.clear(titleInput);
      await user.type(titleInput, 'Renamed Gaming Chat');

      const saveBtn = screen.getByTestId('ai-chat-save-title-btn');
      await user.click(saveBtn);

      await waitFor(() => {
        expect(aiCustomerApi.renameConversation).toHaveBeenCalledWith('active-conv-123', 'Renamed Gaming Chat');
        expect(screen.getByTestId('ai-chat-header-title')).toHaveTextContent('Renamed Gaming Chat');
      });
    });

    it('displays timestamps below messages and subtle Like/Dislike feedback on assistant messages', async () => {
      const mockConv = {
        id: 'feedback-conv',
        title: 'Support Session',
        agentType: 'CUSTOMER',
        createdAt: '2026-11-19T08:30:00Z',
        updatedAt: '2026-11-19T08:30:00Z',
        messages: [
          {
            role: 'user',
            content: 'How do I return an item?',
            createdAt: '2026-11-19T08:31:00Z',
          },
          {
            role: 'assistant',
            content: 'You can return any item within 30 days of delivery.',
            createdAt: '2026-11-19T08:31:05Z',
          },
        ],
      };
      vi.mocked(aiCustomerApi.listConversations).mockResolvedValue([mockConv]);
      vi.mocked(aiCustomerApi.getConversationById).mockResolvedValue(mockConv);

      const user = userEvent.setup();
      renderWidget('/');

      await user.click(screen.getByTestId('ai-chat-floating-button'));

      await waitFor(() => {
        expect(screen.getByText('How do I return an item?')).toBeInTheDocument();
        expect(screen.getByText('You can return any item within 30 days of delivery.')).toBeInTheDocument();
      });

      // Timestamps exist for both messages
      expect(screen.getByTestId('message-timestamp-restored-feedback-conv-0')).toBeInTheDocument();
      expect(screen.getByTestId('message-timestamp-restored-feedback-conv-1')).toBeInTheDocument();

      // Feedback buttons on assistant message
      const likeBtn = screen.getByTestId('feedback-like-restored-feedback-conv-1');
      const dislikeBtn = screen.getByTestId('feedback-dislike-restored-feedback-conv-1');
      expect(likeBtn).toBeInTheDocument();
      expect(dislikeBtn).toBeInTheDocument();

      // Click like
      await user.click(likeBtn);
      expect(likeBtn).toHaveClass('text-emerald-500');

      // Click dislike toggles dislike
      await user.click(dislikeBtn);
      expect(dislikeBtn).toHaveClass('text-rose-500');
      expect(likeBtn).not.toHaveClass('text-emerald-500');

      // STRICT PROHIBITION: Ensure no edit or regenerate buttons exist
      expect(screen.queryByLabelText(/edit message/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/regenerate/i)).not.toBeInTheDocument();
      expect(screen.queryByTestId(/regenerate-btn/i)).not.toBeInTheDocument();
    });

    it('renders right-side message reference rail for citations with popover previews', async () => {
      const mockConv = {
        id: 'sources-conv',
        title: 'Policy Consultation',
        agentType: 'CUSTOMER',
        createdAt: '2026-11-19T08:40:00Z',
        updatedAt: '2026-11-19T08:40:00Z',
        messages: [],
      };
      vi.mocked(aiCustomerApi.listConversations).mockResolvedValue([mockConv]);
      vi.mocked(aiCustomerApi.getConversationById).mockResolvedValue(mockConv);
      vi.mocked(aiCustomerApi.renameConversation).mockImplementation((id: string, title: string) =>
      Promise.resolve({
        id,
        title,
        agentType: 'CUSTOMER',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [],
      })
    );
    vi.mocked(aiCustomerApi.sendChatMessage).mockResolvedValue({
        conversationId: 'sources-conv',
        response: 'Our standard return window is 30 days with full refund.',
        role: 'assistant',
        cached: false,
        sources: ['ShopVerse Return and Refund Policy (POLICY)', 'Shipping Terms [FAQ]'],
        createdAt: new Date().toISOString(),
      });

      const user = userEvent.setup();
      renderWidget('/');

      await user.click(screen.getByTestId('ai-chat-floating-button'));
      const textarea = screen.getByTestId('ai-chat-textarea');
      await user.type(textarea, 'What is your refund policy?');
      await user.click(screen.getByTestId('ai-chat-send-button'));

      await waitFor(() => {
        expect(screen.getByText('Our standard return window is 30 days with full refund.')).toBeInTheDocument();
      });

      // Reference rail rendered
      const railItem = screen.getAllByTestId(/rail-item-/)[0];
      expect(railItem).toBeInTheDocument();
      expect(railItem).toHaveTextContent('ShopVerse Return and Refund Policy');

      // Hover / focus shows popover preview
      await user.hover(railItem);
      await waitFor(() => {
        expect(screen.getAllByTestId(/rail-popover-/)[0]).toBeInTheDocument();
        expect(screen.getByText('POLICY')).toBeInTheDocument();
        expect(screen.getByText(/Retrieved source reference: ShopVerse Return and Refund Policy/i)).toBeInTheDocument();
      });

      // Keyboard Escape key dismisses popover
      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByTestId(/rail-popover-/)).not.toBeInTheDocument();
      });
    });

    it('wipes conversation state and clears localStorage on account switch or logout', async () => {
      localStorage.setItem('shopverse_active_customer_conv_id', 'alice-active-session');

      const mockConv = {
        id: 'alice-active-session',
        title: "Alice's Secret Cart Chat",
        agentType: 'CUSTOMER',
        createdAt: '2026-11-19T08:00:00Z',
        updatedAt: '2026-11-19T08:00:00Z',
        messages: [{ role: 'user', content: 'Alice Private Note', createdAt: '2026-11-19T08:00:00Z' }],
      };
      vi.mocked(aiCustomerApi.listConversations).mockResolvedValue([mockConv]);
      vi.mocked(aiCustomerApi.getConversationById).mockResolvedValue(mockConv);

      const user = userEvent.setup();
      const { rerender } = renderWidget('/');

      await user.click(screen.getByTestId('ai-chat-floating-button'));

      await waitFor(() => {
        expect(screen.getByText("Alice's Secret Cart Chat")).toBeInTheDocument();
      });

      // Switch user to Bob (different account)
      (useAuth as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
        user: { id: 2, email: 'bob@shopverse.io', name: 'Bob Shopper', role: 'ROLE_USER' },
        isAuthenticated: true,
        isAdmin: false,
        logout: vi.fn(),
      });

      rerender(
        <MemoryRouter initialEntries={['/']}>
          <Routes>
            <Route path="*" element={<AIChatWidget />} />
          </Routes>
        </MemoryRouter>
      );

      // Verify localStorage was wiped and Alice's messages are no longer present
      expect(localStorage.getItem('shopverse_active_customer_conv_id')).toBeNull();
      expect(screen.queryByText('Alice Private Note')).not.toBeInTheDocument();
    });
  });
});
