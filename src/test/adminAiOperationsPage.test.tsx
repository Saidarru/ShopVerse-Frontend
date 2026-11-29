import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminAiOperationsPage } from '@/pages/admin/AdminAiOperationsPage';
import { aiAdminApi } from '@/api/aiAdminApi';

vi.mock('@/api/aiAdminApi', () => ({
  aiAdminApi: {
    getLatestReport: vi.fn(),
    getReports: vi.fn(),
    getReportById: vi.fn(),
    generateReportNow: vi.fn(),
    getSchedule: vi.fn(),
    updateSchedule: vi.fn(),
    sendChatMessage: vi.fn(),
  },
}));

describe('AdminAiOperationsPage — Dual-Agent Console', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(aiAdminApi.getSchedule).mockResolvedValue({
      id: 1,
      enabled: true,
      frequency: 'DAILY',
      scheduleTime: '08:00',
      timezone: 'Asia/Kolkata',
      scope: 'FULL_PLATFORM',
      lastRunAt: null,
      nextRunAt: '2026-11-17T02:30:00Z',
      updatedAt: '2026-11-16T08:00:00Z',
      updatedBy: 'SYSTEM',
    });
  });

  it('renders fixed header, AI Assistant default view, and allows sending diagnostic prompts', async () => {
    vi.mocked(aiAdminApi.getLatestReport).mockResolvedValue(null);
    vi.mocked(aiAdminApi.getReports).mockResolvedValue({
      content: [],
      totalElements: 0,
      totalPages: 1,
      size: 5,
      number: 0,
    });

    vi.mocked(aiAdminApi.sendChatMessage).mockResolvedValue({
      conversationId: 'conv-123',
      response: 'All microservices are healthy. Prometheus uptime is 99.98%.',
      role: 'assistant',
      createdAt: '2026-11-15T08:05:00Z',
      cached: false,
      sources: ['Prometheus PromQL', 'Actuator Health'],
    });

    render(
      <MemoryRouter>
        <AdminAiOperationsPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('tab', { name: /AI Assistant/i })).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Ask SRE AI to diagnose microservices/i)).toBeInTheDocument();

    // Click quick prompt
    const quickPrompt = screen.getByRole('button', { name: /Check overall health across all 8 microservices/i });
    fireEvent.click(quickPrompt);

    await waitFor(() => {
      expect(aiAdminApi.sendChatMessage).toHaveBeenCalledWith(
        'Check overall health across all 8 microservices',
        null
      );
      expect(screen.getByText(/All microservices are healthy/i)).toBeInTheDocument();
      expect(screen.getAllByText(/Prometheus PromQL/i).length).toBeGreaterThan(0);
    });
  });

  it('switches to Operational Reports tab and renders report summary and schedule configuration', async () => {
    vi.mocked(aiAdminApi.getLatestReport).mockResolvedValue({
      id: 'rep-1',
      reportDate: '2026-11-15',
      reportTimezone: 'Asia/Kolkata',
      generatedAt: '2026-11-15T08:00:00Z',
      status: 'HEALTHY',
      healthSummary: 'All 8 microservices and Kafka cluster are operating normally.',
      servicesAnalyzed: '["user-service", "order-service", "payment-service"]',
      rawEvidenceJson: '{"actuator":"UP"}',
      recommendationsJson: '["Maintain active Prometheus scraping"]',
      createdAt: '2026-11-15T08:00:00Z',
      createdBy: 'SYSTEM_SCHEDULER',
    });

    vi.mocked(aiAdminApi.getReports).mockResolvedValue({
      content: [],
      totalElements: 0,
      totalPages: 1,
      size: 5,
      number: 0,
    });

    render(
      <MemoryRouter>
        <AdminAiOperationsPage />
      </MemoryRouter>
    );

    // Switch to Operational Reports tab
    const reportsTab = screen.getByRole('tab', { name: /Operational Reports/i });
    fireEvent.click(reportsTab);

    await waitFor(() => {
      expect(screen.getByText(/Operational Report: 2026-11-15/i)).toBeInTheDocument();
      expect(screen.getAllByText(/HEALTHY/i).length).toBeGreaterThan(0);
      expect(screen.getByText(/All 8 microservices and Kafka cluster are operating normally/i)).toBeInTheDocument();
      expect(screen.getByText(/user-service/i)).toBeInTheDocument();
      expect(screen.getByText(/Automated Report Schedule Configuration/i)).toBeInTheDocument();
    });
  });

  it('allows updating automated report schedule configuration', async () => {
    vi.mocked(aiAdminApi.getLatestReport).mockResolvedValue(null);
    vi.mocked(aiAdminApi.getReports).mockResolvedValue({
      content: [],
      totalElements: 0,
      totalPages: 1,
      size: 5,
      number: 0,
    });

    vi.mocked(aiAdminApi.updateSchedule).mockResolvedValue({
      id: 1,
      enabled: true,
      frequency: 'WEEKLY',
      scheduleTime: '09:30',
      timezone: 'Asia/Kolkata',
      scope: 'CORE_SERVICES',
      lastRunAt: null,
      nextRunAt: '2026-11-17T04:00:00Z',
      updatedAt: '2026-11-16T08:30:00Z',
      updatedBy: 'admin-user',
    });

    render(
      <MemoryRouter>
        <AdminAiOperationsPage />
      </MemoryRouter>
    );

    // Switch to Operational Reports tab
    const reportsTab = screen.getByRole('tab', { name: /Operational Reports/i });
    fireEvent.click(reportsTab);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Edit Schedule/i })).toBeInTheDocument();
    });

    // Click Edit Schedule
    fireEvent.click(screen.getByRole('button', { name: /Edit Schedule/i }));

    expect(screen.getByText(/Save Configuration/i)).toBeInTheDocument();

    // Submit form
    fireEvent.click(screen.getByText(/Save Configuration/i));

    await waitFor(() => {
      expect(aiAdminApi.updateSchedule).toHaveBeenCalled();
      expect(screen.getByText(/Schedule configuration updated successfully/i)).toBeInTheDocument();
    });
  });

  it('switches to Platform Health tab and displays all microservices', async () => {
    vi.mocked(aiAdminApi.getLatestReport).mockResolvedValue(null);
    vi.mocked(aiAdminApi.getReports).mockResolvedValue({
      content: [],
      totalElements: 0,
      totalPages: 1,
      size: 5,
      number: 0,
    });

    render(
      <MemoryRouter>
        <AdminAiOperationsPage />
      </MemoryRouter>
    );

    // Switch to Platform Health tab
    const healthTab = screen.getByRole('tab', { name: /Platform Health/i });
    fireEvent.click(healthTab);

    expect(screen.getByText(/Microservices Infrastructure Status/i)).toBeInTheDocument();
    expect(screen.getByText(/notification-service/i)).toBeInTheDocument();
    expect(screen.getByText(/order-service/i)).toBeInTheDocument();
    expect(screen.getByText(/ai-service/i)).toBeInTheDocument();
  });

  it('switches to Error Diagnostics tab and displays log transparency notice', async () => {
    vi.mocked(aiAdminApi.getLatestReport).mockResolvedValue(null);
    vi.mocked(aiAdminApi.getReports).mockResolvedValue({
      content: [],
      totalElements: 0,
      totalPages: 1,
      size: 5,
      number: 0,
    });

    render(
      <MemoryRouter>
        <AdminAiOperationsPage />
      </MemoryRouter>
    );

    // Switch to Error Diagnostics tab
    const diagTab = screen.getByRole('tab', { name: /Error Diagnostics/i });
    fireEvent.click(diagTab);

    expect(screen.getByText(/Log Transparency Notice/i)).toBeInTheDocument();
    expect(screen.getByText(/Centralized log aggregation/i)).toBeInTheDocument();
    expect(screen.getByText(/Active SRE Investigation Insights/i)).toBeInTheDocument();
    expect(screen.getByText(/cart-service \(Port 8085\)/i)).toBeInTheDocument();
  });
});
