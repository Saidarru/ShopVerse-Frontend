import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminAiKnowledgeBasePage } from '@/pages/admin/AdminAiKnowledgeBasePage';
import { aiAdminApi, type AdminDocument } from '@/api/aiAdminApi';

vi.mock('@/api/aiAdminApi', () => ({
  aiAdminApi: {
    getDocuments: vi.fn(),
    uploadDocument: vi.fn(),
    reingestDocument: vi.fn(),
    deleteDocument: vi.fn(),
    testRetrieval: vi.fn(),
  },
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const MOCK_DOCS: AdminDocument[] = [
  {
    id: 'doc-uuid-1',
    sourceIdentifier: 'DOC-return-policy.txt',
    title: 'Return and Refund Policy',
    documentSource: 'POLICY',
    status: 'COMPLETED',
    version: 1,
    chunkCount: 3,
    contentHash: 'hash123',
    errorMessage: null,
    createdAt: '2026-11-15T10:00:00Z',
    updatedAt: '2026-11-15T10:00:00Z',
    lastProcessedAt: '2026-11-15T10:01:00Z',
  },
  {
    id: 'doc-uuid-2',
    sourceIdentifier: 'DOC-custom-rules.md',
    title: 'Custom Engineering Rules',
    documentSource: 'CUSTOM_DOCUMENT',
    status: 'FAILED',
    version: 1,
    chunkCount: 0,
    contentHash: 'hash456',
    errorMessage: 'Embedding generation timeout',
    createdAt: '2026-11-16T12:00:00Z',
    updatedAt: '2026-11-16T12:00:00Z',
    lastProcessedAt: null,
  },
];

describe('AdminAiKnowledgeBasePage — RAG Management & Retrieval Tester', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders fixed header, computed KPIs, and document ledger table', async () => {
    vi.mocked(aiAdminApi.getDocuments).mockResolvedValue(MOCK_DOCS);

    render(
      <MemoryRouter>
        <AdminAiKnowledgeBasePage />
      </MemoryRouter>
    );

    expect(screen.getByText('AI Knowledge Base')).toBeInTheDocument();

    await waitFor(() => {
      // 2 documents, 3 chunks
      expect(screen.getByText('Return and Refund Policy')).toBeInTheDocument();
      expect(screen.getByText('Custom Engineering Rules')).toBeInTheDocument();
      expect(screen.getByText('DOC-return-policy.txt')).toBeInTheDocument();
      expect(screen.getByText('COMPLETED')).toBeInTheDocument();
      expect(screen.getByText('FAILED')).toBeInTheDocument();
    });

    // Verify KPIs
    expect(screen.getByText('Knowledge Documents')).toBeInTheDocument();
    expect(screen.getByText('Qdrant Vector Chunks')).toBeInTheDocument();
    expect(screen.getAllByText('3').length).toBeGreaterThanOrEqual(1);
  });

  it('allows file selection and uploading a new knowledge document', async () => {
    vi.mocked(aiAdminApi.getDocuments).mockResolvedValue([]);
    vi.mocked(aiAdminApi.uploadDocument).mockResolvedValue({
      id: 'doc-new-1',
      sourceIdentifier: 'DOC-faq.txt',
      title: 'Customer FAQ',
      documentSource: 'FAQ',
      status: 'COMPLETED',
      version: 1,
      chunkCount: 2,
      contentHash: 'hash789',
      errorMessage: null,
      createdAt: '2026-11-18T10:00:00Z',
      updatedAt: '2026-11-18T10:00:00Z',
      lastProcessedAt: '2026-11-18T10:01:00Z',
    });

    render(
      <MemoryRouter>
        <AdminAiKnowledgeBasePage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('No documents ingested yet')).toBeInTheDocument();
    });

    // Simulate file input change
    const file = new File(['Q: How long is delivery? A: 3 days.'], 'faq.txt', { type: 'text/plain' });
    const fileInput = screen.getByTestId('file-input');
    fireEvent.change(fileInput, { target: { files: [file] } });

    // Title auto-populates
    const titleInput = screen.getByTestId('input-doc-title') as HTMLInputElement;
    expect(titleInput.value).toBe('Faq');

    // Select source category
    const selectSource = screen.getByTestId('select-doc-source');
    fireEvent.change(selectSource, { target: { value: 'FAQ' } });

    // Submit upload
    const submitBtn = screen.getByTestId('btn-upload-submit');
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(aiAdminApi.uploadDocument).toHaveBeenCalledWith(file, 'Faq', 'FAQ');
    });
  });

  it('rejects unsupported file formats before submission', async () => {
    vi.mocked(aiAdminApi.getDocuments).mockResolvedValue([]);

    render(
      <MemoryRouter>
        <AdminAiKnowledgeBasePage />
      </MemoryRouter>
    );

    const invalidFile = new File(['dummy binary'], 'report.pdf', { type: 'application/pdf' });
    const fileInput = screen.getByTestId('file-input');
    fireEvent.change(fileInput, { target: { files: [invalidFile] } });

    await waitFor(() => {
      expect(screen.getByText(/Unsupported format \.pdf/i)).toBeInTheDocument();
    });

    expect(aiAdminApi.uploadDocument).not.toHaveBeenCalled();
  });

  it('re-ingests a document when the re-ingest button is clicked', async () => {
    vi.mocked(aiAdminApi.getDocuments).mockResolvedValue(MOCK_DOCS);
    vi.mocked(aiAdminApi.reingestDocument).mockResolvedValue({
      ...MOCK_DOCS[0],
      version: 2,
      chunkCount: 4,
    });

    render(
      <MemoryRouter>
        <AdminAiKnowledgeBasePage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('btn-reingest-doc-uuid-1')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('btn-reingest-doc-uuid-1'));

    await waitFor(() => {
      expect(aiAdminApi.reingestDocument).toHaveBeenCalledWith('doc-uuid-1');
    });
  });

  it('opens confirmation modal and deletes document when confirmed', async () => {
    vi.mocked(aiAdminApi.getDocuments).mockResolvedValue(MOCK_DOCS);
    vi.mocked(aiAdminApi.deleteDocument).mockResolvedValue({
      message: 'Document deleted successfully',
      documentId: 'doc-uuid-1',
    });

    render(
      <MemoryRouter>
        <AdminAiKnowledgeBasePage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('btn-delete-doc-uuid-1')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('btn-delete-doc-uuid-1'));

    // Modal appears
    expect(screen.getByText('Delete Knowledge Document?')).toBeInTheDocument();

    // Confirm deletion
    const confirmBtn = screen.getByRole('button', { name: /Delete & Purge Vectors/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(aiAdminApi.deleteDocument).toHaveBeenCalledWith('doc-uuid-1');
    });
  });

  it('executes RAG retrieval test and displays both grounded AI answer and semantic chunks', async () => {
    vi.mocked(aiAdminApi.getDocuments).mockResolvedValue(MOCK_DOCS);
    vi.mocked(aiAdminApi.testRetrieval).mockResolvedValue({
      query: 'What is the return window?',
      chunks: [
        {
          chunkId: 'DOC-return-policy.txt#v1#chunk-0',
          title: 'Return and Refund Policy',
          source: 'POLICY',
          score: 0.892,
          text: 'Customers can return items within 30 days of delivery in original condition.',
          metadata: { category: 'Policy' },
        },
      ],
      formattedContext: '[1] Return Policy:\nCustomers can return items within 30 days.',
      sourceCitations: ['Return and Refund Policy'],
      hasContext: true,
      generatedAnswer: 'ShopVerse offers a 30-day return policy from the date of delivery.',
    });

    render(
      <MemoryRouter>
        <AdminAiKnowledgeBasePage />
      </MemoryRouter>
    );

    // Switch to Test Knowledge Base tab
    const testTabBtn = screen.getByTestId('tab-test-retrieval');
    fireEvent.click(testTabBtn);

    expect(screen.getByTestId('rag-test-interface')).toBeInTheDocument();

    // Type query
    const queryInput = screen.getByTestId('input-test-query');
    fireEvent.change(queryInput, { target: { value: 'What is the return window?' } });

    // Submit test
    const runBtn = screen.getByTestId('btn-run-retrieval-test');
    fireEvent.click(runBtn);

    await waitFor(() => {
      expect(aiAdminApi.testRetrieval).toHaveBeenCalledWith('What is the return window?');
      expect(screen.getByTestId('test-generated-answer')).toHaveTextContent(
        'ShopVerse offers a 30-day return policy from the date of delivery.'
      );
      expect(screen.getByText(/DOC-return-policy\.txt#v1#chunk-0/)).toBeInTheDocument();
      expect(screen.getByText('Score: 89.2%')).toBeInTheDocument();
      expect(screen.getByText(/Customers can return items within 30 days/i)).toBeInTheDocument();
    });
  });
});
