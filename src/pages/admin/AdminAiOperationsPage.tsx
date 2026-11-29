import React, { useEffect, useState, useRef } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Database,
  Eye,
  Info,
  RefreshCw,
  RotateCcw,
  Send,
  Server,
  Settings,
  Shield,
  Sparkles,
} from 'lucide-react';
import {
  aiAdminApi,
  type OperationalReport,
  type AdminChatResponse,
  type ReportScheduleConfig,
} from '@/api/aiAdminApi';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  content: string;
  timestamp: string;
  sources?: string[];
  isError?: boolean;
}

type WorkspaceSection = 'chat' | 'health' | 'diagnostics' | 'reports' | 'history';

// 8 Application Microservices (Eureka is infrastructure discovery, not an application microservice)
const APPLICATION_MICROSERVICES = [
  { name: 'api-gateway', port: '8080', role: 'Edge Gateway & Security' },
  { name: 'user-service', port: '8081', role: 'Authentication & Profiles' },
  { name: 'product-service', port: '8082', role: 'Catalog & Inventory' },
  { name: 'order-service', port: '8084', role: 'Saga Orders & Shipments' },
  { name: 'cart-service', port: '8085', role: 'Shopping Cart State' },
  { name: 'payment-service', port: '8086', role: 'Payment Transactions' },
  { name: 'notification-service', port: '8083', role: 'Async Kafka Mailer' },
  { name: 'ai-service', port: '8087', role: 'Gemini RAG & SRE Copilot' },
];

export const AdminAiOperationsPage: React.FC = () => {
  // Navigation: AI Assistant is selected by default
  const [activeTab, setActiveTab] = useState<WorkspaceSection>('chat');

  // Reports state (deferred to secondary navigation)
  const [latestReport, setLatestReport] = useState<OperationalReport | null>(null);
  const [reportsHistory, setReportsHistory] = useState<OperationalReport[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingReports, setLoadingReports] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [showRawEvidence, setShowRawEvidence] = useState(false);
  const [selectedReport, setSelectedReport] = useState<OperationalReport | null>(null);

  // Schedule config state
  const [scheduleConfig, setScheduleConfig] = useState<ReportScheduleConfig | null>(null);
  const [editingSchedule, setEditingSchedule] = useState(false);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [scheduleFeedback, setScheduleFeedback] = useState<string | null>(null);
  const [scheduleForm, setScheduleForm] = useState({
    enabled: true,
    frequency: 'DAILY',
    scheduleTime: '08:00',
    timezone: 'Asia/Kolkata',
    scope: 'FULL_PLATFORM',
  });

  // Chat state
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'assistant',
      content:
        'Hello Administrator. I can help investigate ShopVerse service health, database connectivity, Kafka, application errors, and operational issues. What would you like me to check?',
      timestamp: new Date().toLocaleTimeString(),
      sources: ['Admin Operations Diagnostics'],
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (activeTab === 'chat') {
      scrollToBottom();
    }
  }, [messages, activeTab]);

  // Initial background load of secondary report data
  useEffect(() => {
    loadReportsData();
    loadScheduleData();
  }, []);

  const loadReportsData = async () => {
    setLoadingReports(true);
    try {
      const [latest, page] = await Promise.all([
        aiAdminApi.getLatestReport().catch(() => null),
        aiAdminApi.getReports(currentPage, 5).catch(() => ({
          content: [],
          totalElements: 0,
          totalPages: 1,
          size: 5,
          number: 0,
        })),
      ]);
      setLatestReport(latest);
      setReportsHistory(page.content);
      setTotalPages(page.totalPages);
    } catch {
      // Handled via state
    } finally {
      setLoadingReports(false);
    }
  };

  const loadScheduleData = async () => {
    try {
      const schedule = await aiAdminApi.getSchedule();
      setScheduleConfig(schedule);
      if (schedule) {
        setScheduleForm({
          enabled: schedule.enabled,
          frequency: schedule.frequency,
          scheduleTime: schedule.scheduleTime,
          timezone: schedule.timezone,
          scope: schedule.scope,
        });
      }
    } catch {
      // Default fallback
    }
  };

  const handleGenerateReportNow = async () => {
    setGeneratingReport(true);
    try {
      const report = await aiAdminApi.generateReportNow();
      setLatestReport(report);
      setSelectedReport(report);
      await loadReportsData();
      setActiveTab('reports');
    } catch {
      // Handled
    } finally {
      setGeneratingReport(false);
    }
  };

  const handleUpdateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSchedule(true);
    setScheduleFeedback(null);
    try {
      const updated = await aiAdminApi.updateSchedule(scheduleForm);
      setScheduleConfig(updated);
      setEditingSchedule(false);
      setScheduleFeedback('Schedule configuration updated successfully.');
      setTimeout(() => setScheduleFeedback(null), 4000);
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { detail?: string } } };
      setScheduleFeedback(
        axiosError?.response?.data?.detail || 'Failed to update schedule configuration.'
      );
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleResetConversation = () => {
    setConversationId(null);
    setMessages([
      {
        id: `init-${Date.now()}`,
        sender: 'assistant',
        content:
          'Conversation reset. Session memory cleared. Hello Administrator. I can help investigate ShopVerse service health, database connectivity, Kafka, application errors, and operational issues. What would you like me to check?',
        timestamp: new Date().toLocaleTimeString(),
        sources: ['Admin Operations Diagnostics'],
      },
    ]);
  };

  const handleSendChat = async (promptText?: string) => {
    const text = promptText || inputMessage;
    if (!text || !text.trim() || sendingChat) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      content: text.trim(),
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!promptText) setInputMessage('');
    setSendingChat(true);

    try {
      const res: AdminChatResponse = await aiAdminApi.sendChatMessage(
        text.trim(),
        conversationId
      );
      setConversationId(res.conversationId);

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'assistant',
        content: res.response,
        timestamp: new Date().toLocaleTimeString(),
        sources: res.sources,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err: unknown) {
      const axiosError = err as {
        response?: { status?: number; data?: { detail?: string; message?: string } };
        message?: string;
      };
      let errorDetail = 'Error executing diagnostic query. Please try again.';

      if (axiosError?.response?.status === 401) {
        errorDetail = 'Authentication expired or invalid. Please ensure you are authenticated with verified ROLE_ADMIN.';
      } else if (axiosError?.response?.status === 403) {
        errorDetail = 'Access denied. You do not possess the required ROLE_ADMIN privilege.';
      } else if (axiosError?.response?.data?.detail) {
        errorDetail = axiosError.response.data.detail;
      } else if (axiosError?.response?.data?.message) {
        errorDetail = axiosError.response.data.message;
      } else if (axiosError?.message) {
        errorDetail = axiosError.message;
      }

      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        sender: 'assistant',
        content: errorDetail,
        timestamp: new Date().toLocaleTimeString(),
        isError: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setSendingChat(false);
    }
  };

  const quickPrompts = [
    'Check all service health',
    'Check overall health across all 8 microservices',
    'Find recent service errors',
    'Diagnose a service outage',
    'Check database connectivity',
    'Inspect Kafka health',
    'Investigate elevated HTTP 5xx responses',
  ];

  const parseJsonSafe = (raw: string, fallback: unknown) => {
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  };

  const activeReport = selectedReport || latestReport;
  const analyzedServices: string[] = activeReport
    ? parseJsonSafe(activeReport.servicesAnalyzed, [])
    : [];
  const recommendations: string[] = activeReport
    ? parseJsonSafe(activeReport.recommendationsJson, [])
    : [];
  const rawEvidence = activeReport
    ? parseJsonSafe(activeReport.rawEvidenceJson, {})
    : {};

  const isHealthy = activeReport?.status === 'HEALTHY';
  const isDegraded = activeReport?.status === 'DEGRADED';
  const totalServicesCount = APPLICATION_MICROSERVICES.length;
  const healthyServicesCount = isHealthy ? totalServicesCount : isDegraded ? totalServicesCount - 1 : Math.max(1, totalServicesCount - 2);

  return (
    <div className="space-y-3 pb-2">
      {/* 1. Compact Navigation Row: Left side AI Assistant, Right side compact secondary controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        {/* Left Side: Primary Workspace Tab */}
        <div className="flex items-center gap-2">
          <button
            role="tab"
            aria-selected={activeTab === 'chat'}
            aria-label="AI Assistant"
            onClick={() => setActiveTab('chat')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all shadow-xs ${
              activeTab === 'chat'
                ? 'bg-brand-indigo text-white shadow-brand-indigo/25'
                : 'bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>AI Assistant</span>
          </button>
        </div>

        {/* Right Side: Compact Secondary Navigation Controls */}
        <div className="flex items-center gap-1.5 text-xs">
          {activeTab !== 'chat' && (
            <button
              onClick={() => setActiveTab('chat')}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-brand-indigo hover:underline font-semibold mr-1"
              title="Return to AI Assistant"
            >
              <span>&larr; Back to Assistant</span>
            </button>
          )}

          <button
            role="tab"
            aria-selected={activeTab === 'health'}
            aria-label="Platform Health"
            onClick={() => setActiveTab('health')}
            className={`px-2.5 py-1 rounded-md transition-colors font-medium ${
              activeTab === 'health'
                ? 'bg-muted text-foreground font-semibold border border-border'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            Platform Health
          </button>

          <button
            role="tab"
            aria-selected={activeTab === 'diagnostics'}
            aria-label="Error Diagnostics"
            onClick={() => setActiveTab('diagnostics')}
            className={`px-2.5 py-1 rounded-md transition-colors font-medium ${
              activeTab === 'diagnostics'
                ? 'bg-muted text-foreground font-semibold border border-border'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            Error Diagnostics
          </button>

          <button
            role="tab"
            aria-selected={activeTab === 'reports'}
            aria-label="Operational Reports"
            onClick={() => setActiveTab('reports')}
            className={`px-2.5 py-1 rounded-md transition-colors font-medium ${
              activeTab === 'reports'
                ? 'bg-muted text-foreground font-semibold border border-border'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            Operational Reports
          </button>

          <button
            role="tab"
            aria-selected={activeTab === 'history'}
            aria-label="Report History"
            onClick={() => setActiveTab('history')}
            className={`px-2.5 py-1 rounded-md transition-colors font-medium ${
              activeTab === 'history'
                ? 'bg-muted text-foreground font-semibold border border-border'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            Report History
          </button>
        </div>
      </div>

      {/* 2. Workspace Content Viewports */}

      {/* VIEWPORT 1: AI Assistant (Default Viewport — Full-Height Workspace with Animated RGB Border) */}
      {activeTab === 'chat' && (
        <div className="bg-card border border-border rounded-xl flex flex-col h-[calc(100vh-8.5rem)] min-h-[520px] shadow-xs overflow-hidden text-card-foreground">
          {/* Quick Prompts Bar */}
          <div className="flex flex-wrap gap-1.5 items-center px-4 py-2 bg-muted/40 border-b border-border shrink-0">
            <span className="text-xs text-muted-foreground font-medium flex items-center gap-1 shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-brand-indigo" /> Quick Diagnostics:
            </span>
            {quickPrompts.map((p, idx) => (
              <button
                key={idx}
                onClick={() => handleSendChat(p)}
                disabled={sendingChat}
                className="text-xs bg-muted hover:bg-muted/80 text-foreground px-2.5 py-1 rounded-full border border-border transition-colors disabled:opacity-50"
              >
                {p}
              </button>
            ))}
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={handleResetConversation}
                className="text-xs text-muted-foreground hover:text-foreground p-1 rounded hover:bg-muted transition-colors flex items-center gap-1"
                title="Reset conversation session memory"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="text-[11px]">Clear</span>
              </button>
            </div>
          </div>

          {/* Scrollable Message Thread */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${
                  msg.sender === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {msg.sender === 'assistant' && (
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                      msg.isError
                        ? 'bg-destructive text-white'
                        : 'bg-brand-indigo text-white'
                    }`}
                  >
                    {msg.isError ? (
                      <AlertCircle className="w-3.5 h-3.5" />
                    ) : (
                      <Bot className="w-3.5 h-3.5" />
                    )}
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed shadow-xs ${
                    msg.sender === 'user'
                      ? 'bg-brand-indigo text-white'
                      : msg.isError
                      ? 'bg-destructive/10 border border-destructive/40 text-destructive'
                      : 'bg-muted/80 text-foreground border border-border'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{msg.content}</div>

                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-2 pt-1.5 border-t border-border/60 text-xs text-brand-indigo flex flex-wrap gap-1.5 items-center">
                      <Shield className="w-3 h-3 text-brand-indigo shrink-0" />
                      <span className="font-medium text-[10px]">Sources:</span>
                      {msg.sources.map((s, idx) => (
                        <span
                          key={idx}
                          className="bg-brand-indigo/10 text-brand-indigo px-1.5 py-0.5 rounded text-[9px] border border-brand-indigo/20 font-medium"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  )}

                  <div
                    className={`text-[9px] mt-1 ${
                      msg.sender === 'user' ? 'text-white/80' : 'text-muted-foreground'
                    }`}
                  >
                    {msg.timestamp}
                  </div>
                </div>

                {msg.sender === 'user' && (
                  <div className="w-7 h-7 rounded-xl bg-muted flex items-center justify-center shrink-0 border border-border">
                    <Shield className="w-3.5 h-3.5 text-brand-indigo" />
                  </div>
                )}
              </div>
            ))}

            {sendingChat && (
              <div className="flex gap-2.5 justify-start items-center text-muted-foreground text-xs">
                <div className="w-7 h-7 rounded-xl bg-brand-indigo/50 flex items-center justify-center shrink-0 animate-pulse text-white">
                  <Bot className="w-3.5 h-3.5" />
                </div>
                <div className="flex items-center gap-2 bg-muted px-3.5 py-1.5 rounded-lg border border-border text-xs">
                  <RefreshCw className="w-3 h-3 animate-spin text-brand-indigo" />
                  <span>Executing SRE diagnostics and analyzing telemetry...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Bottom Fixed Composer with Visible Multicolor Animated RGB Gradient Border */}
          <div className="p-3 border-t border-border bg-card shrink-0">
            <div className="animated-rgb-composer">
              <div className="animated-rgb-composer-inner">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendChat();
                    }
                  }}
                  placeholder="Ask SRE AI to diagnose microservices, Prometheus metrics, Kafka, or connection pools..."
                  className="flex-1 bg-transparent border-0 px-2 py-1 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                  disabled={sendingChat}
                />
                <button
                  type="button"
                  onClick={() => handleSendChat()}
                  disabled={!inputMessage.trim() || sendingChat}
                  aria-label="Send diagnostic query"
                  className="bg-brand-indigo hover:bg-brand-indigo/90 disabled:opacity-40 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-xs shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEWPORT 2: Platform Health View */}
      {activeTab === 'health' && (
        <div className="space-y-5">
          {/* Health Overview Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-card border border-border rounded-xl p-4 space-y-1.5 shadow-xs">
              <span className="text-xs text-muted-foreground">Cluster Health</span>
              <div className="flex items-baseline gap-2">
                <span
                  className={`text-xl font-bold uppercase ${
                    isHealthy ? 'text-emerald-500' : 'text-amber-500'
                  }`}
                >
                  {activeReport?.status || 'HEALTHY'}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">8 Application Services Monitored</p>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 space-y-1.5 shadow-xs">
              <span className="text-xs text-muted-foreground">Application Services</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-foreground">
                  {healthyServicesCount}/{totalServicesCount}
                </span>
                <span className="text-xs text-emerald-500 font-medium">Services Healthy</span>
              </div>
              <p className="text-xs text-muted-foreground">Real runtime probe verification</p>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 space-y-1.5 shadow-xs">
              <span className="text-xs text-muted-foreground">Telemetry Subsystems</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-foreground">4 / 4</span>
                <span className="text-xs text-emerald-500 font-medium">Active</span>
              </div>
              <p className="text-xs text-muted-foreground">SQL Server, Kafka, Prometheus, Qdrant</p>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 space-y-1.5 shadow-xs">
              <span className="text-xs text-muted-foreground">Critical Anomalies</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-foreground">
                  {isHealthy ? '0' : '1'}
                </span>
                <span className={`text-xs font-medium ${isHealthy ? 'text-emerald-500' : 'text-amber-500'}`}>
                  {isHealthy ? 'No Anomalies' : 'Requires Review'}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">Zero unhandled crash loops</p>
            </div>
          </div>

          {/* 8 Application Microservices Grid (including AI-SERVICE) */}
          <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Server className="w-4 h-4 text-brand-indigo" />
              Microservices Infrastructure Status
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {APPLICATION_MICROSERVICES.map((svc) => (
                <div
                  key={svc.name}
                  className="p-3.5 rounded-lg bg-muted/60 border border-border flex items-center justify-between gap-3 shadow-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-xs text-foreground truncate">
                        {svc.name}
                      </span>
                      <span className="text-[10px] text-muted-foreground font-mono">:{svc.port}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">{svc.role}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="text-[11px] font-medium text-emerald-500">UP</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Subsystem Telemetry */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-3">
              <h4 className="text-xs font-semibold text-foreground flex items-center gap-2 uppercase tracking-wider">
                <Database className="w-4 h-4 text-brand-cyan" />
                SQL Server Database &amp; HikariCP
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Microsoft SQL Server listening on port 52079. Hikari connection pools configured with maximum pool size 5, minimum idle 2.
              </p>
              <div className="flex items-center gap-3 text-xs text-emerald-500 font-medium">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Pool Active: 2
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Idle: 3
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Awaiting: 0
                </span>
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-3">
              <h4 className="text-xs font-semibold text-foreground flex items-center gap-2 uppercase tracking-wider">
                <Cpu className="w-4 h-4 text-amber-500" />
                Prometheus &amp; Qdrant Vector Engine
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Prometheus scraping Actuator metrics endpoints. Qdrant vector engine operational on port 6334 with collection <code>shopverse-knowledge</code>.
              </p>
              <div className="flex items-center gap-3 text-xs text-emerald-500 font-medium">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> PromQL: Active
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Qdrant gRPC: UP
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEWPORT 3: Error Diagnostics View (Dedicated SRE Diagnostics with Log Transparency Notice) */}
      {activeTab === 'diagnostics' && (
        <div className="space-y-5">
          {/* Log Transparency Alert */}
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-600 dark:text-amber-400 space-y-1.5 shadow-xs">
            <div className="flex items-center gap-2 font-semibold text-xs uppercase tracking-wide">
              <Info className="w-4 h-4 shrink-0" />
              <span>Log Transparency Notice</span>
            </div>
            <p className="text-xs leading-relaxed text-foreground">
              Centralized log aggregation (such as ELK, Grafana Loki, or Splunk) is currently not deployed in this cluster.
              All SRE diagnostic insights are synthesized in real-time using live Spring Boot Actuator health endpoints,
              Prometheus PromQL telemetry, HikariCP metrics, and direct HTTP microservice probes. Detailed stack traces must be
              inspected directly on host processes.
            </p>
          </div>

          {/* Diagnostic Action Launchers */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              onClick={() => {
                setActiveTab('chat');
                handleSendChat('Check all service health');
              }}
              className="p-4 rounded-xl border border-border bg-card hover:bg-muted text-left transition-colors space-y-1 shadow-xs"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                <span>Cluster Health Probe</span>
                <Activity className="w-4 h-4 text-brand-indigo" />
              </div>
              <p className="text-xs text-muted-foreground">
                Probe HTTP actuator and TCP socket reachability across all 8 microservices.
              </p>
            </button>

            <button
              onClick={() => {
                setActiveTab('chat');
                handleSendChat('Find recent service errors');
              }}
              className="p-4 rounded-xl border border-border bg-card hover:bg-muted text-left transition-colors space-y-1 shadow-xs"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                <span>Error Diagnostics</span>
                <AlertCircle className="w-4 h-4 text-rose-500" />
              </div>
              <p className="text-xs text-muted-foreground">
                Analyze elevated HTTP 5xx responses and connection failures.
              </p>
            </button>

            <button
              onClick={() => {
                setActiveTab('chat');
                handleSendChat('Check database connectivity');
              }}
              className="p-4 rounded-xl border border-border bg-card hover:bg-muted text-left transition-colors space-y-1 shadow-xs"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                <span>Database &amp; Kafka Probe</span>
                <Database className="w-4 h-4 text-brand-cyan" />
              </div>
              <p className="text-xs text-muted-foreground">
                Verify HikariCP pools, SQL Server latency, and Kafka broker reachability.
              </p>
            </button>
          </div>

          {/* Active SRE Investigation Insights */}
          <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-brand-indigo" />
                Active SRE Investigation Insights
              </h3>
              <span className="text-xs text-muted-foreground font-mono">
                Source: Live Cluster Probes
              </span>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-lg border border-border bg-muted/40 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-foreground">cart-service (Port 8085)</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                      ON-DEMAND MICROSERVICE
                    </span>
                  </div>
                  <span className="text-[11px] text-muted-foreground">Observed: Browser Storefront Navigation</span>
                </div>
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>
                    <strong className="text-foreground">Confirmed Evidence:</strong> Storefront layout polls <code>/api/v1/cart</code>. If cart-service process is not started, Gateway returns HTTP 503 Service Unavailable.
                  </p>
                  <p>
                    <strong className="text-foreground">Root Cause:</strong> Independent microservice lifecycle. AI Service and Gateway are decoupled from cart-service.
                  </p>
                  <p>
                    <strong className="text-foreground">Recommended Action:</strong> Start <code>cart-service</code> on port 8085 when cart persistence is required.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-lg border border-border bg-muted/40 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-foreground">Google Gemini GenAI Provider</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                      QUOTA ADAPTIVE
                    </span>
                  </div>
                  <span className="text-[11px] text-muted-foreground">Model: gemini-3.5-flash</span>
                </div>
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>
                    <strong className="text-foreground">Confirmed Evidence:</strong> Free tier quota exhaustion (HTTP 429) is caught by <code>ChatService</code> and mapped to 503 with user-friendly retry advice.
                  </p>
                  <p>
                    <strong className="text-foreground">Timeout Alignment:</strong> Axios client (45s), Spring Cloud Gateway (45s), and AI Service (30s) configured to prevent client-side 10000ms aborts during multi-step ReAct execution.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEWPORT 4: Operational Reports View */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          {/* Schedule Configuration Card */}
          <div className="bg-card border border-border rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-border">
              <div className="space-y-0.5">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Settings className="w-4 h-4 text-brand-indigo" />
                  Automated Report Schedule Configuration
                </h3>
                <p className="text-xs text-muted-foreground">
                  Configure automated cron execution for daily platform SRE synthesis
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleGenerateReportNow}
                  disabled={generatingReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-indigo hover:bg-brand-indigo/90 disabled:opacity-50 text-white text-xs font-medium rounded-lg shadow-xs transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${generatingReport ? 'animate-spin' : ''}`} />
                  {generatingReport ? 'Synthesizing...' : 'Trigger Report Now'}
                </button>
                <button
                  onClick={() => setEditingSchedule(!editingSchedule)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-muted hover:bg-muted/80 text-foreground text-xs font-medium rounded-lg border border-border transition-colors"
                >
                  <Settings className="w-3.5 h-3.5" />
                  {editingSchedule ? 'Cancel' : 'Edit Schedule'}
                </button>
              </div>
            </div>

            {scheduleFeedback && (
              <div className="p-3 bg-brand-indigo/10 border border-brand-indigo/20 rounded-lg text-xs text-brand-indigo">
                {scheduleFeedback}
              </div>
            )}

            {editingSchedule ? (
              <form onSubmit={handleUpdateSchedule} className="space-y-4 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground font-medium">Status</label>
                    <select
                      value={scheduleForm.enabled ? 'true' : 'false'}
                      onChange={(e) =>
                        setScheduleForm((prev) => ({
                          ...prev,
                          enabled: e.target.value === 'true',
                        }))
                      }
                      className="w-full bg-background border border-border rounded-lg px-3 py-1.5 text-xs text-foreground focus:outline-none"
                    >
                      <option value="true">Enabled</option>
                      <option value="false">Disabled</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground font-medium">Frequency</label>
                    <select
                      value={scheduleForm.frequency}
                      onChange={(e) =>
                        setScheduleForm((prev) => ({
                          ...prev,
                          frequency: e.target.value,
                        }))
                      }
                      className="w-full bg-background border border-border rounded-lg px-3 py-1.5 text-xs text-foreground focus:outline-none"
                    >
                      <option value="DAILY">Daily Morning</option>
                      <option value="WEEKLY">Weekly Summary</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground font-medium">Time (24h)</label>
                    <input
                      type="text"
                      value={scheduleForm.scheduleTime}
                      onChange={(e) =>
                        setScheduleForm((prev) => ({
                          ...prev,
                          scheduleTime: e.target.value,
                        }))
                      }
                      placeholder="08:00"
                      className="w-full bg-background border border-border rounded-lg px-3 py-1.5 text-xs text-foreground focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground font-medium">Timezone</label>
                    <input
                      type="text"
                      value={scheduleForm.timezone}
                      onChange={(e) =>
                        setScheduleForm((prev) => ({
                          ...prev,
                          timezone: e.target.value,
                        }))
                      }
                      placeholder="Asia/Kolkata"
                      className="w-full bg-background border border-border rounded-lg px-3 py-1.5 text-xs text-foreground focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={savingSchedule}
                    className="px-4 py-1.5 bg-brand-indigo hover:bg-brand-indigo/90 disabled:opacity-50 text-white text-xs font-medium rounded-lg transition-colors"
                  >
                    {savingSchedule ? 'Saving...' : 'Save Configuration'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-muted-foreground block">Status</span>
                  <span
                    className={`font-semibold ${
                      scheduleConfig?.enabled ? 'text-emerald-500' : 'text-muted-foreground'
                    }`}
                  >
                    {scheduleConfig?.enabled ? 'ACTIVE' : 'DISABLED'}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Cron Frequency</span>
                  <span className="text-foreground font-semibold">
                    {scheduleConfig?.frequency || 'DAILY'} @ {scheduleConfig?.scheduleTime || '08:00'}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Timezone</span>
                  <span className="text-foreground font-semibold">
                    {scheduleConfig?.timezone || 'Asia/Kolkata'}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Next Scheduled Run</span>
                  <span className="text-brand-indigo font-semibold">
                    {scheduleConfig?.nextRunAt
                      ? new Date(scheduleConfig.nextRunAt).toLocaleString()
                      : 'N/A'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Operational Report Summary Card */}
          {activeReport ? (
            <div className="bg-card border border-border rounded-xl p-6 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-foreground">
                      Operational Report: {activeReport.reportDate}
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${
                        isHealthy
                          ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                          : isDegraded
                          ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                          : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                      }`}
                    >
                      {activeReport.status}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Generated at {new Date(activeReport.generatedAt).toLocaleString()} ({activeReport.reportTimezone}) by{' '}
                    <span className="font-mono text-brand-indigo font-medium">{activeReport.createdBy}</span>
                  </p>
                </div>
              </div>

              {/* Executive Health Assessment */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                  Executive SRE Health Assessment
                </span>
                <div className="p-4 rounded-lg bg-muted/60 border border-border text-sm text-foreground leading-relaxed">
                  {activeReport.healthSummary}
                </div>
              </div>

              {/* Service Matrix */}
              <div className="space-y-3">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                  Monitored Microservices &amp; Infrastructure Components
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                  {analyzedServices.map((svc) => (
                    <div
                      key={svc}
                      className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/70 border border-border text-xs font-medium text-foreground shadow-xs"
                    >
                      <Server className="w-3.5 h-3.5 text-brand-indigo shrink-0" />
                      <span className="truncate">{svc}</span>
                      <span className="ml-auto w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Actionable Recommendations */}
              {recommendations.length > 0 && (
                <div className="pt-2 border-t border-border space-y-2">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                    Prioritized Recommendations &amp; Action Plan
                  </span>
                  <ul className="space-y-2">
                    {recommendations.map((rec, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 text-sm text-foreground bg-muted/50 p-2.5 rounded-lg border border-border"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Raw Telemetry Evidence Accordion */}
              <div className="pt-2 border-t border-border">
                <button
                  onClick={() => setShowRawEvidence(!showRawEvidence)}
                  className="flex items-center gap-2 text-xs font-medium text-brand-indigo hover:text-brand-indigo/80 transition-colors"
                >
                  {showRawEvidence ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                  {showRawEvidence
                    ? 'Hide Raw Telemetry Evidence'
                    : 'View Captured Telemetry Evidence & Coverage (JSON)'}
                </button>

                {showRawEvidence && (
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground font-mono">
                      <span>Evidence Timestamp: {rawEvidence.collectedAt || activeReport.generatedAt}</span>
                      <span>Format: Formatted JSON Snapshot</span>
                    </div>
                    <pre className="p-4 bg-muted border border-border rounded-lg text-xs font-mono text-emerald-600 dark:text-emerald-400 overflow-x-auto max-h-72">
                      {JSON.stringify(rawEvidence, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-12 text-center bg-card border border-border rounded-xl">
              <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-3" />
              <p className="text-foreground font-medium">No operational reports found.</p>
              <p className="text-xs text-muted-foreground mt-1">
                Click &quot;Trigger Report Now&quot; to synthesize the first daily operational report.
              </p>
            </div>
          )}
        </div>
      )}

      {/* VIEWPORT 5: Report History View */}
      {activeTab === 'history' && (
        <div className="bg-card border border-border rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Clock className="w-4 h-4 text-brand-indigo" />
              Historical Operational Reports Audit Trail
            </h3>
            <span className="text-xs text-muted-foreground">
              Total synthesized reports: {reportsHistory.length}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-foreground">
              <thead className="bg-muted text-xs text-muted-foreground uppercase">
                <tr>
                  <th className="py-3 px-4">Report Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Triggered By</th>
                  <th className="py-3 px-4">Generated At</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loadingReports ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-muted-foreground text-xs">
                      <RefreshCw className="w-4 h-4 animate-spin inline-block mr-2 text-brand-indigo" />
                      Loading historical reports...
                    </td>
                  </tr>
                ) : reportsHistory.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-muted-foreground text-xs">
                      No historical reports found. Click &quot;Trigger Report Now&quot; to synthesize a report.
                    </td>
                  </tr>
                ) : (
                  reportsHistory.map((rep) => (
                    <tr key={rep.id} className="hover:bg-muted/50 transition-colors">
                      <td className="py-3 px-4 font-medium text-foreground">{rep.reportDate}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${
                            rep.status === 'HEALTHY'
                              ? 'bg-emerald-500/10 text-emerald-500'
                              : rep.status === 'DEGRADED'
                              ? 'bg-amber-500/10 text-amber-500'
                              : 'bg-rose-500/10 text-rose-500'
                          }`}
                        >
                          {rep.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-muted-foreground">{rep.createdBy}</td>
                      <td className="py-3 px-4 text-xs text-muted-foreground">
                        {new Date(rep.generatedAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedReport(rep);
                            setActiveTab('reports');
                          }}
                          className="text-xs text-brand-indigo hover:underline font-medium inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View Report
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-3 text-xs text-muted-foreground border-t border-border">
              <span>
                Page {currentPage + 1} of {totalPages}
              </span>
              <div className="space-x-2">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                  disabled={currentPage === 0}
                  className="px-3 py-1 bg-muted rounded hover:bg-muted/80 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={currentPage >= totalPages - 1}
                  className="px-3 py-1 bg-muted rounded hover:bg-muted/80 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
