import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  BookOpen,
  Upload,
  RefreshCw,
  Trash2,
  FileText,
  AlertCircle,
  CheckCircle2,
  Clock,
  Sparkles,
  Bot,
  Search,
  Layers,
  FileCode,
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { AdminPageHeader } from '@/features/admin/components/AdminPageHeader';
import { AdminKpiStrip, type AdminKpiItem } from '@/features/admin/components/AdminKpiStrip';
import { AdminConfirmDialog } from '@/features/admin/components/AdminConfirmDialog';
import {
  aiAdminApi,
  type AdminDocument,
  type RagTestQueryResponse,
} from '@/api/aiAdminApi';
import { cn } from '@/utils/cn';

const ALLOWED_EXTENSIONS = ['txt', 'md', 'json'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const AdminAiKnowledgeBasePage: React.FC = () => {
  // Document list state
  const [documents, setDocuments] = useState<AdminDocument[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Active section tab
  const [activeTab, setActiveTab] = useState<'documents' | 'test'>('documents');

  // Upload form state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentTitle, setDocumentTitle] = useState<string>('');
  const [documentSource, setDocumentSource] = useState<string>('CUSTOM_DOCUMENT');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Re-ingest & delete state
  const [reingestingId, setReingestingId] = useState<string | null>(null);
  const [documentToDelete, setDocumentToDelete] = useState<AdminDocument | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // RAG retrieval test state
  const [testQuery, setTestQuery] = useState<string>('');
  const [isTesting, setIsTesting] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<RagTestQueryResponse | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  // Load documents
  const fetchDocuments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await aiAdminApi.getDocuments();
      setDocuments(data);
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || 'Failed to load knowledge documents';
      setError(msg);
      toast.error('Failed to load knowledge documents');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  // Compute KPIs
  const kpiItems: AdminKpiItem[] = useMemo(() => {
    const totalDocs = documents.length;
    const totalChunks = documents.reduce((sum, doc) => sum + (doc.chunkCount || 0), 0);
    const completedDocs = documents.filter((d) => d.status === 'COMPLETED').length;
    const failedDocs = documents.filter((d) => d.status === 'FAILED').length;

    return [
      {
        id: 'total-documents',
        label: 'Knowledge Documents',
        value: totalDocs,
        helper: `${completedDocs} active`,
        tone: 'default',
      },
      {
        id: 'total-chunks',
        label: 'Qdrant Vector Chunks',
        value: totalChunks,
        helper: '768-dim embeddings',
        tone: 'indigo',
      },
      {
        id: 'completed-docs',
        label: 'Ingested & Verified',
        value: completedDocs,
        helper: totalDocs > 0 ? `${Math.round((completedDocs / totalDocs) * 100)}% healthy` : '0%',
        tone: 'success',
      },
      {
        id: 'failed-docs',
        label: 'Failed Ingestions',
        value: failedDocs,
        helper: failedDocs > 0 ? 'Action required' : 'All systems clean',
        tone: failedDocs > 0 ? 'danger' : 'default',
      },
    ];
  }, [documents]);

  // File selection validation
  const handleValidateAndSelectFile = (file: File) => {
    setUploadError(null);
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !ALLOWED_EXTENSIONS.includes(ext)) {
      setUploadError(`Unsupported format .${ext}. Only .txt, .md, and .json files are allowed.`);
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setUploadError(`File size exceeds 5 MB limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`);
      return;
    }
    setSelectedFile(file);
    if (!documentTitle.trim()) {
      // Derive clean title from filename
      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      setDocumentTitle(baseName.charAt(0).toUpperCase() + baseName.slice(1));
    }
  };

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleValidateAndSelectFile(e.dataTransfer.files[0]);
    }
  };

  // Upload handler
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError('Please select a file to upload.');
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      const result = await aiAdminApi.uploadDocument(
        selectedFile,
        documentTitle.trim() || undefined,
        documentSource
      );
      toast.success(`Successfully uploaded "${result.title}" (${result.chunkCount} chunks generated)`);
      setSelectedFile(null);
      setDocumentTitle('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      await fetchDocuments();
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || 'Document ingestion failed';
      setUploadError(msg);
      toast.error(`Upload failed: ${msg}`);
    } finally {
      setIsUploading(false);
    }
  };

  // Re-ingest handler
  const handleReingest = async (doc: AdminDocument) => {
    setReingestingId(doc.id);
    try {
      const updated = await aiAdminApi.reingestDocument(doc.id);
      toast.success(`Re-ingested "${updated.title}" (version ${updated.version}, ${updated.chunkCount} chunks)`);
      await fetchDocuments();
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || 'Re-ingestion failed';
      toast.error(`Re-ingestion error: ${msg}`);
    } finally {
      setReingestingId(null);
    }
  };

  // Delete handler
  const handleConfirmDelete = async () => {
    if (!documentToDelete) return;
    setIsDeleting(true);
    try {
      await aiAdminApi.deleteDocument(documentToDelete.id);
      toast.success(`Deleted "${documentToDelete.title}" and purged vectors from Qdrant`);
      setDocumentToDelete(null);
      await fetchDocuments();
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || 'Failed to delete document';
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  // RAG retrieval test handler
  const handleTestRetrieval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testQuery.trim()) return;

    setIsTesting(true);
    setTestError(null);
    setTestResult(null);

    try {
      const response = await aiAdminApi.testRetrieval(testQuery.trim());
      setTestResult(response);
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || 'Retrieval test failed';
      setTestError(msg);
      toast.error(`Retrieval test failed: ${msg}`);
    } finally {
      setIsTesting(false);
    }
  };

  // Helper for status badge styling
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return (
          <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 gap-1">
            <CheckCircle2 className="h-3 w-3" />
            COMPLETED
          </Badge>
        );
      case 'PROCESSING':
        return (
          <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 gap-1 animate-pulse">
            <RefreshCw className="h-3 w-3 animate-spin" />
            PROCESSING
          </Badge>
        );
      case 'PENDING':
        return (
          <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 gap-1">
            <Clock className="h-3 w-3" />
            PENDING
          </Badge>
        );
      case 'FAILED':
      default:
        return (
          <Badge variant="outline" className="border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 gap-1">
            <AlertCircle className="h-3 w-3" />
            FAILED
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6" data-testid="admin-ai-knowledge-base-page">
      {/* 1. Header */}
      <AdminPageHeader
        title="AI Knowledge Base"
        description="Manage domain knowledge documents, inspect Qdrant vector indexing, and test semantic RAG retrieval."
        badgeText="RAG Platform"
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant={activeTab === 'documents' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('documents')}
              data-testid="tab-documents"
              className="gap-1.5"
            >
              <BookOpen className="h-4 w-4" />
              Documents & Upload
            </Button>
            <Button
              variant={activeTab === 'test' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('test')}
              data-testid="tab-test-retrieval"
              className="gap-1.5"
            >
              <Sparkles className="h-4 w-4" />
              Test Knowledge Base
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchDocuments}
              disabled={isLoading}
              className="gap-1.5"
              data-testid="btn-refresh-knowledge"
            >
              <RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />
              Refresh
            </Button>
          </div>
        }
      />

      {/* 2. KPI Metrics Strip */}
      <AdminKpiStrip
        items={kpiItems}
        isLoading={isLoading}
        isError={!!error}
        onRetry={fetchDocuments}
      />

      {/* 3. Tab 1: Documents & Ingestion */}
      {activeTab === 'documents' && (
        <div className="space-y-6">
          {/* Upload Card */}
          <Card className="border border-border/80 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Upload className="h-4 w-4 text-brand-indigo" />
                Upload New Knowledge Document
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUploadSubmit} className="space-y-4">
                {/* Drag and Drop Zone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={handleFileDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    'border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors',
                    isDragOver
                      ? 'border-brand-indigo bg-indigo-50/20 dark:bg-indigo-950/20'
                      : 'border-border/70 hover:border-brand-indigo/60 bg-muted/20'
                  )}
                  data-testid="dropzone-upload"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,.json"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        handleValidateAndSelectFile(e.target.files[0]);
                      }
                    }}
                    data-testid="file-input"
                  />
                  <div className="flex flex-col items-center gap-2">
                    <div className="p-3 rounded-full bg-brand-indigo/10 text-brand-indigo">
                      <FileCode className="h-6 w-6" />
                    </div>
                    {selectedFile ? (
                      <div className="space-y-1">
                        <p className="font-semibold text-sm text-foreground">
                          {selectedFile.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {(selectedFile.size / 1024).toFixed(1)} KB — Ready to ingest
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-foreground">
                          Drag and drop your file here, or{' '}
                          <span className="text-brand-indigo font-semibold underline">browse</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Supported formats: <span className="font-mono text-foreground font-semibold">.txt</span>,{' '}
                          <span className="font-mono text-foreground font-semibold">.md</span>,{' '}
                          <span className="font-mono text-foreground font-semibold">.json</span> (Max 5 MB)
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Form Fields Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      Document Title (Optional)
                    </label>
                    <Input
                      placeholder="e.g. Return and Refund Policy"
                      value={documentTitle}
                      onChange={(e) => setDocumentTitle(e.target.value)}
                      disabled={isUploading}
                      data-testid="input-doc-title"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      Document Source Category
                    </label>
                    <select
                      value={documentSource}
                      onChange={(e) => setDocumentSource(e.target.value)}
                      disabled={isUploading}
                      className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-indigo"
                      data-testid="select-doc-source"
                    >
                      <option value="CUSTOM_DOCUMENT">Custom Knowledge Document</option>
                      <option value="POLICY">Store Policy</option>
                      <option value="FAQ">Frequently Asked Questions (FAQ)</option>
                    </select>
                  </div>
                </div>

                {/* Security Guidance Note */}
                <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/40 p-2.5 rounded-lg border border-border/50">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>
                    Security screening active: Files containing raw credentials, private keys, or passwords will be automatically rejected.
                  </span>
                </div>

                {/* Error Banner */}
                {uploadError && (
                  <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{uploadError}</span>
                  </div>
                )}

                {/* Submit Action */}
                <div className="flex justify-end gap-2">
                  {selectedFile && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedFile(null);
                        setDocumentTitle('');
                        setUploadError(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                    >
                      Clear
                    </Button>
                  )}
                  <Button
                    type="submit"
                    variant="default"
                    disabled={!selectedFile || isUploading}
                    className="gap-2"
                    data-testid="btn-upload-submit"
                  >
                    {isUploading ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        Chunking & Ingesting...
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4" />
                        Upload & Ingest into Qdrant
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Document Ledger Table Card */}
          <Card className="border border-border/80 shadow-sm">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Layers className="h-4 w-4 text-brand-indigo" />
                Ingested Knowledge Documents Ledger
              </CardTitle>
              <Badge variant="secondary" className="text-xs">
                {documents.length} registered
              </Badge>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="p-6 space-y-3">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : error ? (
                <div className="p-8 text-center space-y-2">
                  <AlertCircle className="h-8 w-8 text-destructive mx-auto" />
                  <p className="text-sm font-semibold text-foreground">{error}</p>
                  <Button variant="outline" size="sm" onClick={fetchDocuments}>
                    Retry Loading
                  </Button>
                </div>
              ) : documents.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <BookOpen className="h-10 w-10 text-muted-foreground/60 mx-auto" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">No documents ingested yet</p>
                    <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                      Upload your first policy, FAQ, or custom text document above to seed the Qdrant vector store.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-border/70 bg-muted/30 text-muted-foreground font-semibold">
                        <th className="py-3 px-4">Title & Identifier</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Chunks</th>
                        <th className="py-3 px-4">Version</th>
                        <th className="py-3 px-4">Processed At</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {documents.map((doc) => (
                        <tr key={doc.id} className="hover:bg-muted/20 transition-colors" data-testid={`doc-row-${doc.id}`}>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-foreground text-sm flex items-center gap-1.5">
                              <FileText className="h-3.5 w-3.5 text-brand-indigo shrink-0" />
                              <span>{doc.title || doc.sourceIdentifier}</span>
                            </div>
                            <span className="font-mono text-[11px] text-muted-foreground block mt-0.5">
                              {doc.sourceIdentifier}
                            </span>
                            {doc.errorMessage && (
                              <p className="text-[11px] text-rose-500 mt-1 max-w-md truncate" title={doc.errorMessage}>
                                Error: {doc.errorMessage}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-muted/60 text-foreground">
                              {doc.documentSource}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">{renderStatusBadge(doc.status)}</td>
                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-foreground">
                              {doc.chunkCount || 0}
                            </span>{' '}
                            <span className="text-muted-foreground">chunks</span>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-muted-foreground">
                            v{doc.version}
                          </td>
                          <td className="py-3.5 px-4 text-muted-foreground">
                            {doc.lastProcessedAt
                              ? new Date(doc.lastProcessedAt).toLocaleString()
                              : doc.createdAt
                              ? new Date(doc.createdAt).toLocaleString()
                              : 'Pending'}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleReingest(doc)}
                                disabled={reingestingId === doc.id}
                                title="Re-ingest document into Qdrant"
                                className="h-8 w-8 p-0"
                                data-testid={`btn-reingest-${doc.id}`}
                              >
                                <RotateCcw
                                  className={cn('h-3.5 w-3.5', reingestingId === doc.id && 'animate-spin')}
                                />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDocumentToDelete(doc)}
                                title="Delete document and remove vectors"
                                className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                                data-testid={`btn-delete-${doc.id}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* 4. Tab 2: Test Knowledge Base (RAG Diagnostic Interface) */}
      {activeTab === 'test' && (
        <div className="space-y-6" data-testid="rag-test-interface">
          <Card className="border border-border/80 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-brand-indigo" />
                Test RAG Retrieval & Knowledge Grounding
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleTestRetrieval} className="space-y-4">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Enter an administrative test query to verify live Qdrant semantic vector similarity search.
                  This test evaluates whether uploaded knowledge chunks are successfully indexed, retrieved, and cited without altering customer chat sessions.
                </p>

                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    placeholder="e.g. What is your return and refund policy? How many days do I have?"
                    value={testQuery}
                    onChange={(e) => setTestQuery(e.target.value)}
                    disabled={isTesting}
                    className="flex-1"
                    data-testid="input-test-query"
                  />
                  <Button
                    type="submit"
                    variant="default"
                    disabled={!testQuery.trim() || isTesting}
                    className="gap-2 shrink-0"
                    data-testid="btn-run-retrieval-test"
                  >
                    {isTesting ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        Retrieving Chunks...
                      </>
                    ) : (
                      <>
                        <Search className="h-4 w-4" />
                        Execute Retrieval Test
                      </>
                    )}
                  </Button>
                </div>
              </form>

              {/* Error Notice */}
              {testError && (
                <div className="mt-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{testError}</span>
                </div>
              )}

              {/* Test Results Display */}
              {testResult && (
                <div className="mt-6 space-y-5 border-t border-border/70 pt-5" data-testid="test-results-container">
                  {/* Result Summary Bar */}
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">Query:</span>
                      <span className="font-mono text-muted-foreground">"{testResult.query}"</span>
                    </div>
                    <Badge
                      variant={testResult.hasContext ? 'outline' : 'secondary'}
                      className={cn(
                        'gap-1',
                        testResult.hasContext
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'border-amber-500/30 bg-amber-500/10 text-amber-600'
                      )}
                    >
                      {testResult.hasContext ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          {testResult.chunks.length} Chunks Retrieved
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-3 w-3" />
                          No Matching Context
                        </>
                      )}
                    </Badge>
                  </div>

                  {/* Section A: Grounded AI Generated Answer */}
                  <div className="rounded-xl border border-brand-indigo/30 bg-brand-indigo/5 p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <Bot className="h-4 w-4 text-brand-indigo" />
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-brand-indigo">
                        Synthesized AI Answer (Grounded in Context)
                      </h4>
                    </div>
                    <p className="text-sm leading-relaxed text-foreground" data-testid="test-generated-answer">
                      {testResult.generatedAnswer}
                    </p>
                  </div>

                  {/* Section B: Retrieved Semantic Chunks Evidence */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-brand-indigo" />
                      Retrieved Knowledge Chunks from Qdrant Vector Store
                    </h4>

                    {testResult.chunks.length === 0 ? (
                      <div className="p-4 rounded-lg bg-muted/30 text-xs text-muted-foreground text-center">
                        No chunks met the similarity threshold (0.7). Consider verifying your query wording or re-ingesting documents.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {testResult.chunks.map((chunk, idx) => (
                          <div
                            key={chunk.chunkId || idx}
                            className="rounded-lg border border-border/80 bg-card p-3 space-y-2 shadow-xs"
                            data-testid={`chunk-card-${idx}`}
                          >
                            <div className="flex items-center justify-between text-xs">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-foreground">{chunk.title}</span>
                                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                                  {chunk.source}
                                </span>
                              </div>
                              {chunk.score !== null && chunk.score !== undefined && (
                                <Badge variant="secondary" className="font-mono text-[10px]">
                                  Score: {(chunk.score * 100).toFixed(1)}%
                                </Badge>
                              )}
                            </div>
                            <p className="font-mono text-[11px] text-muted-foreground break-all">
                              ID: {chunk.chunkId}
                            </p>
                            <div className="p-2.5 rounded bg-muted/40 border border-border/40 text-xs font-mono text-foreground leading-relaxed whitespace-pre-wrap">
                              {chunk.text}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* 5. Delete Confirmation Modal */}
      <AdminConfirmDialog
        open={Boolean(documentToDelete)}
        onOpenChange={(open) => {
          if (!open) setDocumentToDelete(null);
        }}
        title="Delete Knowledge Document?"
        description={
          documentToDelete
            ? `Are you sure you want to delete "${documentToDelete.title}" (${documentToDelete.sourceIdentifier})? This will permanently delete the file from disk and purge all associated vector chunks from the Qdrant vector store.`
            : ''
        }
        confirmLabel={isDeleting ? 'Deleting...' : 'Delete & Purge Vectors'}
        confirmVariant="destructive"
        isPending={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
