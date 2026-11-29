import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';

export interface OperationalReport {
  id: string;
  reportDate: string;
  reportTimezone: string;
  generatedAt: string;
  status: 'HEALTHY' | 'DEGRADED' | 'CRITICAL' | string;
  healthSummary: string;
  servicesAnalyzed: string;
  rawEvidenceJson: string;
  recommendationsJson: string;
  createdAt: string;
  createdBy: string;
}

export interface PagedReportsResponse {
  content: OperationalReport[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface AdminChatResponse {
  conversationId: string;
  response: string;
  role: string;
  createdAt: string;
  cached: boolean;
  sources: string[];
}

export interface ReportScheduleConfig {
  id: number;
  enabled: boolean;
  frequency: 'DAILY' | 'WEEKLY' | string;
  scheduleTime: string; // HH:mm
  timezone: string;
  scope: string;
  lastRunAt: string | null;
  nextRunAt: string | null;
  updatedAt: string;
  updatedBy: string;
}

export interface UpdateReportSchedulePayload {
  enabled: boolean;
  frequency: string;
  scheduleTime: string;
  timezone: string;
  scope: string;
}

export interface AdminDocument {
  id: string;
  sourceIdentifier: string;
  title: string;
  documentSource: 'CUSTOM_DOCUMENT' | 'POLICY' | 'FAQ' | 'PRODUCT' | string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | string;
  version: number;
  chunkCount: number;
  contentHash: string;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  lastProcessedAt: string | null;
}

export interface RagRetrievedChunk {
  chunkId: string;
  title: string;
  source: string;
  score: number | null;
  text: string;
  metadata: Record<string, unknown>;
}

export interface RagTestQueryResponse {
  query: string;
  chunks: RagRetrievedChunk[];
  formattedContext: string;
  sourceCitations: string[];
  hasContext: boolean;
  generatedAnswer: string;
}

export const aiAdminApi = {
  getLatestReport: async (): Promise<OperationalReport | null> => {
    try {
      const response = await apiClient.get<OperationalReport>(
        API_ENDPOINTS.AI.ADMIN.REPORTS.LATEST
      );
      return response.data;
    } catch {
      // 404 indicates no report generated yet today
      return null;
    }
  },

  getReports: async (page = 0, size = 10): Promise<PagedReportsResponse> => {
    const response = await apiClient.get<PagedReportsResponse>(
      API_ENDPOINTS.AI.ADMIN.REPORTS.LIST,
      { params: { page, size } }
    );
    return response.data;
  },

  getReportById: async (id: string): Promise<OperationalReport> => {
    const response = await apiClient.get<OperationalReport>(
      API_ENDPOINTS.AI.ADMIN.REPORTS.BY_ID(id)
    );
    return response.data;
  },

  generateReportNow: async (): Promise<OperationalReport> => {
    const response = await apiClient.post<OperationalReport>(
      API_ENDPOINTS.AI.ADMIN.REPORTS.GENERATE
    );
    return response.data;
  },

  getSchedule: async (): Promise<ReportScheduleConfig> => {
    const response = await apiClient.get<ReportScheduleConfig>(
      API_ENDPOINTS.AI.ADMIN.REPORTS.SCHEDULE
    );
    return response.data;
  },

  updateSchedule: async (
    payload: UpdateReportSchedulePayload
  ): Promise<ReportScheduleConfig> => {
    const response = await apiClient.put<ReportScheduleConfig>(
      API_ENDPOINTS.AI.ADMIN.REPORTS.SCHEDULE,
      payload
    );
    return response.data;
  },

  sendChatMessage: async (
    message: string,
    conversationId?: string | null
  ): Promise<AdminChatResponse> => {
    // Enabled retrySafe: true so that if the admin's access token expires mid-session,
    // the Axios 401 interceptor can automatically refresh the token and retry the diagnostic chat request.
    // Set timeout: 45000 so that complex multi-service diagnostic queries do not abort with 'timeout of 10000ms exceeded'.
    const response = await apiClient.post<AdminChatResponse>(
      API_ENDPOINTS.AI.ADMIN.CHAT,
      { message, conversationId },
      { retrySafe: true, timeout: 45000 }
    );
    return response.data;
  },

  getDocuments: async (): Promise<AdminDocument[]> => {
    const response = await apiClient.get<AdminDocument[]>(
      API_ENDPOINTS.AI.ADMIN.DOCUMENTS.LIST
    );
    return response.data;
  },

  getDocumentById: async (id: string): Promise<AdminDocument> => {
    const response = await apiClient.get<AdminDocument>(
      API_ENDPOINTS.AI.ADMIN.DOCUMENTS.BY_ID(id)
    );
    return response.data;
  },

  uploadDocument: async (
    file: File,
    title?: string,
    source?: string
  ): Promise<AdminDocument> => {
    const formData = new FormData();
    formData.append('file', file);
    if (title && title.trim()) {
      formData.append('title', title.trim());
    }
    if (source && source.trim()) {
      formData.append('source', source.trim());
    }
    const response = await apiClient.post<AdminDocument>(
      API_ENDPOINTS.AI.ADMIN.DOCUMENTS.UPLOAD,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 60000,
      }
    );
    return response.data;
  },

  reingestDocument: async (id: string): Promise<AdminDocument> => {
    const response = await apiClient.post<AdminDocument>(
      API_ENDPOINTS.AI.ADMIN.DOCUMENTS.REINGEST(id),
      {},
      { timeout: 60000 }
    );
    return response.data;
  },

  deleteDocument: async (
    id: string
  ): Promise<{ message: string; documentId: string }> => {
    const response = await apiClient.delete<{ message: string; documentId: string }>(
      API_ENDPOINTS.AI.ADMIN.DOCUMENTS.DELETE(id)
    );
    return response.data;
  },

  testRetrieval: async (query: string): Promise<RagTestQueryResponse> => {
    const response = await apiClient.post<RagTestQueryResponse>(
      API_ENDPOINTS.AI.ADMIN.DOCUMENTS.TEST_RETRIEVAL,
      { query },
      { timeout: 30000 }
    );
    return response.data;
  },
};
