'use client'

import React, { useState, useRef, useCallback, useEffect } from 'react'
import { callAIAgent, uploadFiles } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible'
import {
  FiUpload, FiFile, FiFileText, FiX, FiSearch,
  FiChevronDown, FiChevronUp, FiChevronRight,
  FiTrendingUp, FiTrendingDown, FiMinus,
  FiAlertTriangle, FiAlertCircle, FiInfo,
  FiDownload, FiSend, FiMenu, FiBarChart2,
  FiClock, FiSettings, FiLayout,
  FiArrowUp, FiArrowDown
} from 'react-icons/fi'

// ============================================================
// CONSTANTS
// ============================================================

const AGENT_ID = '699963422361782dde9da35d'

const AGENTS = [
  { id: '699963422361782dde9da35d', name: 'Research Coordinator', role: 'Manager - orchestrates sub-agents' },
  { id: '6999632ac066ed107671ac7f', name: 'Data Retrieval Agent', role: 'Parses and structures uploaded files' },
  { id: '6999632aa4f57aa46126cc52', name: 'Trend Analysis Agent', role: 'Identifies trends, anomalies, and KPIs' },
  { id: '6999632bdeebc613f1586542', name: 'Report Generator Agent', role: 'Compiles PDF reports' },
]

const ACCEPTED_TYPES = [
  'text/csv',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
]

const ACCEPTED_EXTENSIONS = ['.csv', '.xlsx', '.xls', '.pdf', '.docx', '.doc']

const THEME_VARS = {
  '--background': '120 15% 98%',
  '--foreground': '150 30% 10%',
  '--card': '120 15% 96%',
  '--card-foreground': '150 30% 10%',
  '--primary': '142 76% 26%',
  '--primary-foreground': '120 15% 98%',
  '--secondary': '120 15% 92%',
  '--secondary-foreground': '150 30% 15%',
  '--accent': '160 60% 30%',
  '--accent-foreground': '120 15% 98%',
  '--destructive': '0 84% 60%',
  '--muted': '120 12% 90%',
  '--muted-foreground': '150 20% 45%',
  '--border': '120 15% 88%',
  '--input': '120 12% 80%',
  '--ring': '142 76% 26%',
  '--sidebar-background': '120 15% 95%',
  '--sidebar-foreground': '150 30% 10%',
  '--sidebar-border': '120 15% 88%',
  '--sidebar-primary': '142 76% 26%',
  '--radius': '0.875rem',
} as React.CSSProperties

// ============================================================
// TYPES
// ============================================================

interface DataOverview {
  files_processed?: number
  total_rows?: number
  total_columns?: number
  data_quality?: string
}

interface Highlight {
  metric_name?: string
  value?: string
  change_percent?: string
  direction?: string
}

interface Trend {
  pattern?: string
  description?: string
  confidence?: string
}

interface Anomaly {
  title?: string
  description?: string
  severity?: string
  date?: string
}

interface KeyFinding {
  finding?: string
  impact?: string
  category?: string
}

interface AnomalyAlert {
  alert?: string
  severity?: string
  recommendation?: string
}

interface Recommendation {
  action?: string
  priority?: string
  expected_impact?: string
}

interface Report {
  executive_summary?: string
  key_findings?: KeyFinding[]
  anomaly_alerts?: AnomalyAlert[]
  recommendations?: Recommendation[]
}

interface AnalysisResult {
  analysis_complete?: boolean
  summary?: string
  data_overview?: DataOverview
  highlights?: Highlight[]
  trends?: Trend[]
  anomalies?: Anomaly[]
  report?: Report
}

interface UploadedFileEntry {
  file: File
  name: string
  size: number
  type: string
}

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

interface HistoryEntry {
  id: string
  date: string
  files: string[]
  summary: string
  result: AnalysisResult | null
  moduleOutputs: any
}

// ============================================================
// SAMPLE DATA
// ============================================================

const SAMPLE_DATA: AnalysisResult = {
  analysis_complete: true,
  summary: 'Analysis of Q3 2025 revenue data reveals a 12.4% increase in total revenue driven by strong performance in the SaaS segment. Three anomalies were detected in customer churn metrics. Detailed trend analysis and recommendations are provided below.',
  data_overview: {
    files_processed: 3,
    total_rows: 24567,
    total_columns: 18,
    data_quality: 'Good - 98.2% completeness',
  },
  highlights: [
    { metric_name: 'Total Revenue', value: '$4.2M', change_percent: '+12.4%', direction: 'up' },
    { metric_name: 'Customer Acquisition', value: '1,847', change_percent: '+8.1%', direction: 'up' },
    { metric_name: 'Churn Rate', value: '3.2%', change_percent: '+0.5%', direction: 'down' },
    { metric_name: 'Avg. Deal Size', value: '$12.3K', change_percent: '-2.1%', direction: 'stable' },
  ],
  trends: [
    { pattern: 'Revenue Growth Acceleration', description: 'SaaS revenue has shown consistent month-over-month growth of 4.1%, accelerating from 2.8% in Q2. Enterprise contracts are the primary driver.', confidence: 'High' },
    { pattern: 'Seasonal Churn Pattern', description: 'Customer churn peaks in the first month of each quarter, suggesting billing-cycle-driven cancellations. Retention improves mid-quarter.', confidence: 'Medium' },
    { pattern: 'Geographic Expansion', description: 'APAC region accounts for 23% of new signups, up from 15% last quarter. European market remains stable at 31%.', confidence: 'High' },
  ],
  anomalies: [
    { title: 'Unusual Churn Spike', description: 'A 47% increase in churn was detected on July 15th, correlating with a pricing change announcement.', severity: 'critical', date: '2025-07-15' },
    { title: 'Revenue Dip in SMB Segment', description: 'SMB segment revenue dropped 8% week-over-week despite stable lead volume. Conversion rates declined.', severity: 'warning', date: '2025-08-02' },
    { title: 'Support Ticket Volume Increase', description: 'Support tickets increased 22% in the last two weeks of Q3, primarily related to new feature rollout.', severity: 'info', date: '2025-09-18' },
  ],
  report: {
    executive_summary: 'Q3 2025 performance exceeded targets with $4.2M in total revenue (+12.4% QoQ). Key growth drivers include enterprise SaaS contracts and APAC expansion. However, churn metrics warrant attention - a pricing-change-driven spike in July and declining SMB conversion rates pose risks to Q4 retention goals. Three strategic recommendations are outlined to address these concerns while maintaining growth momentum.',
    key_findings: [
      { finding: 'Enterprise SaaS contracts grew 18.7% QoQ, becoming the largest revenue segment', impact: 'Positive - drives predictable recurring revenue', category: 'Revenue' },
      { finding: 'Customer acquisition cost (CAC) decreased by 6.3% due to improved inbound marketing', impact: 'Positive - improves unit economics', category: 'Efficiency' },
      { finding: 'SMB segment conversion rate declined from 12.1% to 9.8% over the quarter', impact: 'Negative - threatens pipeline health', category: 'Sales' },
    ],
    anomaly_alerts: [
      { alert: 'July 15th churn spike directly linked to pricing change communication', severity: 'critical', recommendation: 'Implement grandfathering policy for existing customers and improve change communication strategy' },
      { alert: 'SMB conversion decline correlates with removal of free trial option', severity: 'warning', recommendation: 'A/B test reintroduction of limited free trial for SMB prospects' },
    ],
    recommendations: [
      { action: 'Implement customer health scoring to predict and prevent churn', priority: 'high', expected_impact: 'Reduce churn by 15-20% within two quarters' },
      { action: 'Reintroduce modified free trial for SMB segment', priority: 'medium', expected_impact: 'Recover SMB conversion rate to 11%+ within 60 days' },
      { action: 'Increase investment in APAC sales team by 2 headcount', priority: 'medium', expected_impact: 'Capture additional $800K in annual revenue from growing APAC demand' },
    ],
  },
}

const SAMPLE_CHAT: ChatMessage[] = [
  { role: 'user', content: 'What was the primary driver of revenue growth in Q3?' },
  { role: 'assistant', content: 'The primary driver of revenue growth in Q3 2025 was **enterprise SaaS contracts**, which grew 18.7% quarter-over-quarter and became the largest revenue segment. This was complemented by APAC region expansion, where new signups increased from 15% to 23% of total. The combination of larger enterprise deals and geographic diversification created a robust growth foundation, though the average deal size remained relatively stable.' },
]

// ============================================================
// HELPERS
// ============================================================

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

function isValidFileType(file: File): boolean {
  const ext = '.' + (file.name.split('.').pop()?.toLowerCase() ?? '')
  return ACCEPTED_TYPES.includes(file.type) || ACCEPTED_EXTENSIONS.includes(ext)
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 11)
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getDirectionIcon(direction?: string) {
  switch (direction?.toLowerCase()) {
    case 'up':
      return <FiArrowUp className="w-4 h-4" />
    case 'down':
      return <FiArrowDown className="w-4 h-4" />
    default:
      return <FiMinus className="w-4 h-4" />
  }
}

function getDirectionColor(direction?: string): string {
  switch (direction?.toLowerCase()) {
    case 'up':
      return 'text-emerald-600'
    case 'down':
      return 'text-red-500'
    default:
      return 'text-gray-500'
  }
}

function getSeverityStyles(severity?: string): { bg: string; text: string; border: string; icon: React.ReactNode } {
  switch (severity?.toLowerCase()) {
    case 'critical':
      return { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', icon: <FiAlertCircle className="w-4 h-4 text-red-500" /> }
    case 'warning':
      return { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', icon: <FiAlertTriangle className="w-4 h-4 text-amber-500" /> }
    case 'info':
    default:
      return { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', icon: <FiInfo className="w-4 h-4 text-blue-500" /> }
  }
}

function getPriorityBadge(priority?: string) {
  switch (priority?.toLowerCase()) {
    case 'high':
      return <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100 text-[10px]">High</Badge>
    case 'medium':
      return <Badge className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100 text-[10px]">Medium</Badge>
    case 'low':
      return <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-100 text-[10px]">Low</Badge>
    default:
      return <Badge variant="secondary" className="text-[10px]">{priority ?? 'N/A'}</Badge>
  }
}

// ============================================================
// ERROR BOUNDARY
// ============================================================

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================
// SUB-COMPONENTS
// ============================================================

function FileDropzone({
  onFilesAdded,
  isUploading,
}: {
  onFilesAdded: (files: File[]) => void
  isUploading: boolean
}) {
  const [isDragOver, setIsDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragOver(false)
      const droppedFiles = Array.from(e.dataTransfer.files)
      onFilesAdded(droppedFiles)
    },
    [onFilesAdded]
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }, [])

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
        onFilesAdded(Array.from(e.target.files))
      }
    },
    [onFilesAdded]
  )

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={() => inputRef.current?.click()}
      className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-300 ${isDragOver ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-border hover:border-primary/50 hover:bg-secondary/30'} ${isUploading ? 'pointer-events-none opacity-60' : ''}`}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".csv,.xlsx,.xls,.pdf,.docx,.doc"
        onChange={handleChange}
        className="hidden"
      />
      <div className="flex flex-col items-center gap-3">
        {isUploading ? (
          <>
            <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            <p className="text-sm font-medium text-foreground">Uploading files...</p>
          </>
        ) : (
          <>
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <FiUpload className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Drop files here or click to browse</p>
              <p className="text-xs text-muted-foreground mt-1">Supports CSV, XLSX, PDF, DOCX</p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function FileChip({
  file,
  onRemove,
}: {
  file: UploadedFileEntry
  onRemove: () => void
}) {
  const isPdf = file.type.includes('pdf')
  const Icon = isPdf ? FiFileText : FiFile

  return (
    <div className="flex items-center gap-2 bg-secondary/60 backdrop-blur-sm border border-border rounded-lg px-3 py-2 group transition-all duration-200 hover:bg-secondary">
      <Icon className="w-4 h-4 text-primary flex-shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-foreground truncate">{file.name}</p>
        <p className="text-[10px] text-muted-foreground">{formatFileSize(file.size)}</p>
      </div>
      <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 flex-shrink-0">{file.name.split('.').pop()?.toUpperCase() ?? ''}</Badge>
      <button onClick={onRemove} className="ml-1 p-0.5 rounded hover:bg-destructive/10 transition-colors flex-shrink-0">
        <FiX className="w-3.5 h-3.5 text-muted-foreground hover:text-destructive" />
      </button>
    </div>
  )
}

function HighlightCard({ highlight }: { highlight: Highlight }) {
  const dirColor = getDirectionColor(highlight?.direction)
  const dirIcon = getDirectionIcon(highlight?.direction)

  return (
    <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md hover:shadow-lg transition-all duration-300">
      <CardContent className="p-5">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">{highlight?.metric_name ?? 'Metric'}</p>
        <p className="text-2xl font-semibold text-foreground tracking-tight mb-2">{highlight?.value ?? '--'}</p>
        <div className={`flex items-center gap-1.5 ${dirColor}`}>
          {dirIcon}
          <span className="text-sm font-medium">{highlight?.change_percent ?? '--'}</span>
        </div>
      </CardContent>
    </Card>
  )
}

function TrendCard({ trend }: { trend: Trend }) {
  const confidenceLower = trend?.confidence?.toLowerCase() ?? ''
  const confidenceColor = confidenceLower === 'high' ? 'bg-emerald-100 text-emerald-700' : confidenceLower === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-700'

  return (
    <div className="p-4 rounded-xl bg-white/50 backdrop-blur-sm border border-border/50 hover:bg-white/70 transition-all duration-200">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <FiTrendingUp className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
          <h4 className="text-sm font-semibold text-foreground">{trend?.pattern ?? 'Pattern'}</h4>
        </div>
        <Badge className={`text-[10px] flex-shrink-0 border-0 ${confidenceColor}`}>{trend?.confidence ?? 'N/A'}</Badge>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed pl-6">{trend?.description ?? ''}</p>
    </div>
  )
}

function AnomalyCard({ anomaly }: { anomaly: Anomaly }) {
  const styles = getSeverityStyles(anomaly?.severity)

  return (
    <div className={`p-4 rounded-xl border ${styles.border} ${styles.bg} transition-all duration-200`}>
      <div className="flex items-start gap-2 mb-1">
        <span className="flex-shrink-0 mt-0.5">{styles.icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h4 className={`text-sm font-semibold ${styles.text}`}>{anomaly?.title ?? 'Anomaly'}</h4>
            <Badge variant="outline" className={`text-[10px] flex-shrink-0 ${styles.text} border-current`}>{anomaly?.severity ?? 'info'}</Badge>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">{anomaly?.description ?? ''}</p>
          {anomaly?.date && (
            <p className="text-[10px] text-muted-foreground mt-2 flex items-center gap-1">
              <FiClock className="w-3 h-3" /> {anomaly.date}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

function ReportSection({
  analysisResult,
  reportExpanded,
  setReportExpanded,
  moduleOutputs,
}: {
  analysisResult: AnalysisResult
  reportExpanded: boolean
  setReportExpanded: (v: boolean) => void
  moduleOutputs: any
}) {
  const report = analysisResult?.report
  const [findingsOpen, setFindingsOpen] = useState(true)
  const [alertsOpen, setAlertsOpen] = useState(true)
  const [recsOpen, setRecsOpen] = useState(true)

  const artifactFiles = Array.isArray(moduleOutputs?.artifact_files) ? moduleOutputs.artifact_files : []
  const pdfUrl = artifactFiles.length > 0 ? artifactFiles[0]?.file_url : null

  if (!report) return null

  return (
    <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
      <Collapsible open={reportExpanded} onOpenChange={setReportExpanded}>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-secondary/30 transition-colors rounded-t-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FiBarChart2 className="w-5 h-5 text-primary" />
                <CardTitle className="text-lg">Full Analysis Report</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                {pdfUrl && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      window.open(pdfUrl, '_blank')
                    }}
                    className="text-xs gap-1.5"
                  >
                    <FiDownload className="w-3.5 h-3.5" /> Download PDF
                  </Button>
                )}
                {reportExpanded ? <FiChevronUp className="w-5 h-5 text-muted-foreground" /> : <FiChevronDown className="w-5 h-5 text-muted-foreground" />}
              </div>
            </div>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="space-y-6 pt-0">
            {/* Executive Summary */}
            {report?.executive_summary && (
              <div className="p-4 bg-primary/5 rounded-xl border border-primary/10">
                <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                  <FiLayout className="w-4 h-4 text-primary" /> Executive Summary
                </h4>
                <div className="text-sm text-muted-foreground leading-relaxed">{renderMarkdown(report.executive_summary)}</div>
              </div>
            )}

            {/* Key Findings */}
            <Collapsible open={findingsOpen} onOpenChange={setFindingsOpen}>
              <CollapsibleTrigger className="flex items-center gap-2 w-full text-left">
                {findingsOpen ? <FiChevronDown className="w-4 h-4 text-muted-foreground" /> : <FiChevronRight className="w-4 h-4 text-muted-foreground" />}
                <h4 className="text-sm font-semibold text-foreground">Key Findings ({Array.isArray(report?.key_findings) ? report.key_findings.length : 0})</h4>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-3 space-y-3 pl-6">
                {Array.isArray(report?.key_findings) && report.key_findings.map((f, i) => (
                  <div key={i} className="p-3 bg-white/50 rounded-lg border border-border/50">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <p className="text-sm font-medium text-foreground">{f?.finding ?? ''}</p>
                      {f?.category && <Badge variant="secondary" className="text-[10px] flex-shrink-0">{f.category}</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">{f?.impact ?? ''}</p>
                  </div>
                ))}
              </CollapsibleContent>
            </Collapsible>

            <Separator />

            {/* Anomaly Alerts */}
            <Collapsible open={alertsOpen} onOpenChange={setAlertsOpen}>
              <CollapsibleTrigger className="flex items-center gap-2 w-full text-left">
                {alertsOpen ? <FiChevronDown className="w-4 h-4 text-muted-foreground" /> : <FiChevronRight className="w-4 h-4 text-muted-foreground" />}
                <h4 className="text-sm font-semibold text-foreground">Anomaly Alerts ({Array.isArray(report?.anomaly_alerts) ? report.anomaly_alerts.length : 0})</h4>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-3 space-y-3 pl-6">
                {Array.isArray(report?.anomaly_alerts) && report.anomaly_alerts.map((a, i) => {
                  const styles = getSeverityStyles(a?.severity)
                  return (
                    <div key={i} className={`p-3 rounded-lg border ${styles.border} ${styles.bg}`}>
                      <div className="flex items-start gap-2 mb-2">
                        <span className="flex-shrink-0 mt-0.5">{styles.icon}</span>
                        <div className="flex-1">
                          <p className={`text-sm font-medium ${styles.text}`}>{a?.alert ?? ''}</p>
                          <Badge variant="outline" className={`text-[10px] mt-1 ${styles.text} border-current`}>{a?.severity ?? 'info'}</Badge>
                        </div>
                      </div>
                      {a?.recommendation && (
                        <div className="mt-2 pl-6">
                          <p className="text-xs text-muted-foreground"><span className="font-medium">Recommendation:</span> {a.recommendation}</p>
                        </div>
                      )}
                    </div>
                  )
                })}
              </CollapsibleContent>
            </Collapsible>

            <Separator />

            {/* Recommendations */}
            <Collapsible open={recsOpen} onOpenChange={setRecsOpen}>
              <CollapsibleTrigger className="flex items-center gap-2 w-full text-left">
                {recsOpen ? <FiChevronDown className="w-4 h-4 text-muted-foreground" /> : <FiChevronRight className="w-4 h-4 text-muted-foreground" />}
                <h4 className="text-sm font-semibold text-foreground">Recommendations ({Array.isArray(report?.recommendations) ? report.recommendations.length : 0})</h4>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-3 space-y-3 pl-6">
                {Array.isArray(report?.recommendations) && report.recommendations.map((r, i) => (
                  <div key={i} className="p-3 bg-white/50 rounded-lg border border-border/50">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <p className="text-sm font-medium text-foreground">{r?.action ?? ''}</p>
                      {getPriorityBadge(r?.priority)}
                    </div>
                    <p className="text-xs text-muted-foreground">{r?.expected_impact ?? ''}</p>
                  </div>
                ))}
              </CollapsibleContent>
            </Collapsible>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}

function SkeletonDashboard() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 p-4 bg-primary/5 rounded-xl border border-primary/10">
        <div className="w-5 h-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        <p className="text-sm font-medium text-primary">Analyzing your data... This may take a moment.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <Card key={n} className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18]">
            <CardContent className="p-5 space-y-3">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-4 w-16" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18]">
          <CardHeader><Skeleton className="h-5 w-32" /></CardHeader>
          <CardContent className="space-y-3">
            {[1, 2, 3].map((n) => <Skeleton key={n} className="h-20 w-full rounded-xl" />)}
          </CardContent>
        </Card>
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18]">
          <CardHeader><Skeleton className="h-5 w-32" /></CardHeader>
          <CardContent className="space-y-3">
            {[1, 2, 3].map((n) => <Skeleton key={n} className="h-20 w-full rounded-xl" />)}
          </CardContent>
        </Card>
      </div>
      <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18]">
        <CardHeader><Skeleton className="h-5 w-48" /></CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-32 w-full rounded-xl" />
        </CardContent>
      </Card>
    </div>
  )
}

function AgentStatusPanel({ activeAgentId }: { activeAgentId: string | null }) {
  return (
    <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-sm">
      <CardHeader className="pb-2 pt-4 px-4">
        <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Agent Pipeline</CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4 pt-0">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {AGENTS.map((agent) => {
            const isActive = activeAgentId === agent.id
            return (
              <div key={agent.id} className={`flex items-center gap-2 px-2.5 py-2 rounded-lg transition-all duration-200 ${isActive ? 'bg-primary/10' : ''}`}>
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isActive ? 'bg-primary animate-pulse' : 'bg-border'}`} />
                <div className="min-w-0 flex-1">
                  <p className={`text-xs font-medium truncate ${isActive ? 'text-primary' : 'text-foreground'}`}>{agent.name}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{agent.role}</p>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

function SidebarNav({
  activeView,
  setActiveView,
  sidebarOpen,
}: {
  activeView: string
  setActiveView: (v: 'dashboard' | 'history' | 'settings') => void
  sidebarOpen: boolean
}) {
  if (!sidebarOpen) return null

  const navItems = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: FiLayout },
    { id: 'history' as const, label: 'Analysis History', icon: FiClock },
    { id: 'settings' as const, label: 'Settings', icon: FiSettings },
  ]

  return (
    <aside className="w-56 flex-shrink-0 border-r border-border bg-[hsl(120_15%_95%)] flex flex-col">
      <div className="p-4 flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-3 px-2">Navigation</p>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activeView === item.id
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'text-foreground hover:bg-secondary'}`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {item.label}
              </button>
            )
          })}
        </nav>
      </div>
    </aside>
  )
}

function HistoryView({
  history,
  onLoadEntry,
  searchTerm,
  setSearchTerm,
}: {
  history: HistoryEntry[]
  onLoadEntry: (entry: HistoryEntry) => void
  searchTerm: string
  setSearchTerm: (v: string) => void
}) {
  const filtered = history.filter((h) => {
    if (!searchTerm) return true
    const term = searchTerm.toLowerCase()
    return h.files.some((f) => f.toLowerCase().includes(term)) || h.summary.toLowerCase().includes(term) || h.date.toLowerCase().includes(term)
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Analysis History</h2>
        <Badge variant="secondary">{history.length} {history.length === 1 ? 'analysis' : 'analyses'}</Badge>
      </div>
      <div className="relative">
        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search by file name or date..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9 bg-white/60 backdrop-blur-sm"
        />
      </div>
      {filtered.length === 0 ? (
        <div className="text-center py-12">
          <FiClock className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">{history.length === 0 ? 'No analyses yet. Upload files to get started.' : 'No results match your search.'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((entry) => (
            <Card key={entry.id} className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] hover:shadow-md transition-all duration-200">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1.5">
                      <FiClock className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                      <p className="text-xs text-muted-foreground">{entry.date}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {entry.files.map((f, i) => (
                        <Badge key={i} variant="outline" className="text-[10px]">{f}</Badge>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{entry.summary}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => onLoadEntry(entry)} className="text-xs flex-shrink-0">
                    View
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

function SettingsView() {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-foreground">Settings</h2>
      <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18]">
        <CardHeader>
          <CardTitle className="text-base">About</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground leading-relaxed">
            AI Research Assistant for Data Analysts is powered by a multi-agent pipeline.
            The Research Coordinator manages three specialized sub-agents: Data Retrieval (parsing),
            Trend Analysis (pattern detection), and Report Generator (PDF compilation).
          </p>
          <Separator />
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Supported formats</span>
              <span className="text-foreground font-medium">CSV, XLSX, PDF, DOCX</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">AI Model</span>
              <span className="text-foreground font-medium">GPT-4.1 + Gemini 2.5 Pro</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Report Output</span>
              <span className="text-foreground font-medium">PDF</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// MAIN PAGE
// ============================================================

export default function Page() {
  // -- State --
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFileEntry[]>([])
  const [assetIds, setAssetIds] = useState<string[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [moduleOutputs, setModuleOutputs] = useState<any>(null)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [sessionId, setSessionId] = useState<string>('')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activeView, setActiveView] = useState<'dashboard' | 'history' | 'settings'>('dashboard')
  const [analysisHistory, setAnalysisHistory] = useState<HistoryEntry[]>([])
  const [reportExpanded, setReportExpanded] = useState(false)
  const [promptText, setPromptText] = useState('')
  const [chatInput, setChatInput] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showSampleData, setShowSampleData] = useState(false)
  const [isSendingChat, setIsSendingChat] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const chatEndRef = useRef<HTMLDivElement>(null)

  // -- Effects --
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [chatMessages])

  // Derive display data based on sample toggle
  const displayResult = showSampleData && !analysisResult ? SAMPLE_DATA : analysisResult
  const displayChat = showSampleData && chatMessages.length === 0 ? SAMPLE_CHAT : chatMessages

  // -- Handlers --
  const handleFilesAdded = useCallback(async (files: File[]) => {
    const validFiles: File[] = []
    const invalidNames: string[] = []

    for (const file of files) {
      if (isValidFileType(file)) {
        validFiles.push(file)
      } else {
        invalidNames.push(file.name)
      }
    }

    if (invalidNames.length > 0) {
      setUploadError('Unsupported file type(s): ' + invalidNames.join(', ') + '. Please use CSV, XLSX, PDF, or DOCX.')
    } else {
      setUploadError(null)
    }

    if (validFiles.length === 0) return

    setIsUploading(true)
    setErrorMessage(null)

    try {
      const result = await uploadFiles(validFiles)
      if (result.success) {
        const newUploaded = validFiles.map((f) => ({
          file: f,
          name: f.name,
          size: f.size,
          type: f.type,
        }))
        setUploadedFiles((prev) => [...prev, ...newUploaded])
        setAssetIds((prev) => [...prev, ...result.asset_ids])
        setUploadError(null)
      } else {
        setUploadError(result.error ?? 'Upload failed. Please try again.')
      }
    } catch {
      setUploadError('An error occurred during upload. Please try again.')
    } finally {
      setIsUploading(false)
    }
  }, [])

  const handleRemoveFile = useCallback((index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index))
    setAssetIds((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const handleAnalyze = useCallback(async () => {
    if (assetIds.length === 0) return

    setIsAnalyzing(true)
    setErrorMessage(null)
    setAnalysisResult(null)
    setModuleOutputs(null)
    setChatMessages([])
    setReportExpanded(false)
    setActiveAgentId(AGENT_ID)

    const message = promptText.trim()
      ? 'Analyze the uploaded data files. Focus on: ' + promptText.trim()
      : 'Analyze the uploaded data files. Provide comprehensive insights including key highlights, trends, anomalies, and a detailed report with recommendations.'

    try {
      const result = await callAIAgent(message, AGENT_ID, {
        session_id: sessionId || undefined,
        assets: assetIds,
      })

      if (result?.session_id) {
        setSessionId(result.session_id)
      }

      if (result?.success && result?.response?.status === 'success') {
        const data = result.response.result as AnalysisResult
        setAnalysisResult(data)
        setModuleOutputs(result.module_outputs ?? null)

        const entry: HistoryEntry = {
          id: generateId(),
          date: new Date().toLocaleString(),
          files: uploadedFiles.map((f) => f.name),
          summary: data?.summary ?? 'Analysis completed',
          result: data,
          moduleOutputs: result.module_outputs ?? null,
        }
        setAnalysisHistory((prev) => [entry, ...prev])
      } else {
        setErrorMessage(result?.error ?? result?.response?.message ?? 'Analysis failed. Please try again.')
      }
    } catch {
      setErrorMessage('An unexpected error occurred. Please try again.')
    } finally {
      setIsAnalyzing(false)
      setActiveAgentId(null)
    }
  }, [assetIds, promptText, sessionId, uploadedFiles])

  const handleSendChat = useCallback(async () => {
    const msg = chatInput.trim()
    if (!msg) return

    setChatMessages((prev) => [...prev, { role: 'user', content: msg }])
    setChatInput('')
    setIsSendingChat(true)
    setActiveAgentId(AGENT_ID)

    try {
      const result = await callAIAgent(msg, AGENT_ID, {
        session_id: sessionId || undefined,
      })

      if (result?.session_id && !sessionId) {
        setSessionId(result.session_id)
      }

      if (result?.success) {
        const data = result.response?.result
        let responseText = ''
        if (typeof data === 'string') {
          responseText = data
        } else if (data?.summary) {
          responseText = data.summary
        } else if (data?.text) {
          responseText = data.text
        } else if (result.response?.message) {
          responseText = result.response.message
        } else {
          responseText = JSON.stringify(data, null, 2)
        }
        setChatMessages((prev) => [...prev, { role: 'assistant', content: responseText }])
      } else {
        setChatMessages((prev) => [...prev, { role: 'assistant', content: result?.error ?? 'Sorry, I could not process that request.' }])
      }
    } catch {
      setChatMessages((prev) => [...prev, { role: 'assistant', content: 'An error occurred. Please try again.' }])
    } finally {
      setIsSendingChat(false)
      setActiveAgentId(null)
    }
  }, [chatInput, sessionId])

  const handleLoadHistoryEntry = useCallback((entry: HistoryEntry) => {
    setAnalysisResult(entry.result)
    setModuleOutputs(entry.moduleOutputs)
    setActiveView('dashboard')
    setReportExpanded(false)
    setChatMessages([])
  }, [])

  // -- Render --
  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans">
        <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, hsl(120 25% 96%) 0%, hsl(140 30% 94%) 35%, hsl(160 25% 95%) 70%, hsl(100 20% 96%) 100%)' }}>
          {/* ====== HEADER ====== */}
          <header className="sticky top-0 z-30 backdrop-blur-[16px] bg-white/75 border-b border-border">
            <div className="flex items-center justify-between px-4 h-14">
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="sm" onClick={() => setSidebarOpen((p) => !p)} className="p-2">
                  <FiMenu className="w-4 h-4" />
                </Button>
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-sm">
                    <FiBarChart2 className="w-4 h-4 text-primary-foreground" />
                  </div>
                  <div>
                    <h1 className="text-sm font-semibold text-foreground tracking-tight leading-tight">AI Research Assistant</h1>
                    <p className="text-[10px] text-muted-foreground leading-tight">For Data Analysts</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <span className="text-xs text-muted-foreground">Sample Data</span>
                  <Switch
                    checked={showSampleData}
                    onCheckedChange={setShowSampleData}
                  />
                </label>
              </div>
            </div>
          </header>

          {/* ====== BODY ====== */}
          <div className="flex" style={{ height: 'calc(100vh - 3.5rem)' }}>
            {/* Sidebar */}
            <SidebarNav activeView={activeView} setActiveView={setActiveView} sidebarOpen={sidebarOpen} />

            {/* Main */}
            <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
              <ScrollArea className="flex-1">
                <div className="max-w-5xl mx-auto p-6 space-y-6 pb-32">
                  {activeView === 'dashboard' && (
                    <>
                      {/* ====== FILE UPLOAD ====== */}
                      <section className="space-y-3">
                        <FileDropzone onFilesAdded={handleFilesAdded} isUploading={isUploading} />

                        {uploadError && (
                          <div className="flex items-center gap-2 p-3 bg-destructive/5 border border-destructive/20 rounded-lg">
                            <FiAlertCircle className="w-4 h-4 text-destructive flex-shrink-0" />
                            <p className="text-xs text-destructive flex-1">{uploadError}</p>
                            <button onClick={() => setUploadError(null)} className="p-1 hover:bg-destructive/10 rounded flex-shrink-0">
                              <FiX className="w-3 h-3 text-destructive" />
                            </button>
                          </div>
                        )}

                        {uploadedFiles.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {uploadedFiles.map((file, idx) => (
                              <FileChip key={idx} file={file} onRemove={() => handleRemoveFile(idx)} />
                            ))}
                          </div>
                        )}
                      </section>

                      {/* ====== PROMPT + ANALYZE ====== */}
                      <section className="space-y-3">
                        <div className="flex flex-col sm:flex-row gap-3">
                          <div className="flex-1">
                            <Input
                              placeholder="Optional: Focus on specific areas (e.g., 'Q3 revenue trends', 'customer churn analysis')"
                              value={promptText}
                              onChange={(e) => setPromptText(e.target.value)}
                              className="bg-white/60 backdrop-blur-sm"
                              onKeyDown={(e) => { if (e.key === 'Enter' && assetIds.length > 0 && !isAnalyzing) handleAnalyze() }}
                            />
                          </div>
                          <Button
                            onClick={handleAnalyze}
                            disabled={assetIds.length === 0 || isAnalyzing}
                            className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2 shadow-md shadow-primary/20 flex-shrink-0"
                          >
                            {isAnalyzing ? (
                              <>
                                <div className="w-4 h-4 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin" />
                                Analyzing...
                              </>
                            ) : (
                              <>
                                <FiBarChart2 className="w-4 h-4" />
                                Analyze Data
                              </>
                            )}
                          </Button>
                        </div>

                        {errorMessage && (
                          <div className="flex items-center gap-2 p-3 bg-destructive/5 border border-destructive/20 rounded-lg">
                            <FiAlertCircle className="w-4 h-4 text-destructive flex-shrink-0" />
                            <p className="text-xs text-destructive flex-1">{errorMessage}</p>
                            <button onClick={() => setErrorMessage(null)} className="p-1 hover:bg-destructive/10 rounded flex-shrink-0">
                              <FiX className="w-3 h-3 text-destructive" />
                            </button>
                          </div>
                        )}
                      </section>

                      {/* ====== LOADING STATE ====== */}
                      {isAnalyzing && <SkeletonDashboard />}

                      {/* ====== RESULTS ====== */}
                      {displayResult && !isAnalyzing && (
                        <div className="space-y-6">
                          {/* Data Overview + Summary */}
                          {(displayResult?.summary || displayResult?.data_overview) && (
                            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                              <CardContent className="p-5">
                                <div className="flex flex-col md:flex-row md:items-start gap-4">
                                  <div className="flex-1">
                                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Summary</p>
                                    <div className="text-sm text-foreground leading-relaxed">{renderMarkdown(displayResult?.summary ?? '')}</div>
                                  </div>
                                  {displayResult?.data_overview && (
                                    <div className="flex-shrink-0 md:w-56 p-3 bg-secondary/50 rounded-xl border border-border/50 space-y-2">
                                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Data Overview</p>
                                      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                                        <div>
                                          <p className="text-lg font-semibold text-foreground">{displayResult.data_overview?.files_processed ?? 0}</p>
                                          <p className="text-[10px] text-muted-foreground">Files</p>
                                        </div>
                                        <div>
                                          <p className="text-lg font-semibold text-foreground">{(displayResult.data_overview?.total_rows ?? 0).toLocaleString()}</p>
                                          <p className="text-[10px] text-muted-foreground">Rows</p>
                                        </div>
                                        <div>
                                          <p className="text-lg font-semibold text-foreground">{displayResult.data_overview?.total_columns ?? 0}</p>
                                          <p className="text-[10px] text-muted-foreground">Columns</p>
                                        </div>
                                        <div className="flex items-end">
                                          <Badge variant="secondary" className="text-[10px] truncate max-w-full">{displayResult.data_overview?.data_quality ?? 'N/A'}</Badge>
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </CardContent>
                            </Card>
                          )}

                          {/* Key Highlights */}
                          {Array.isArray(displayResult?.highlights) && displayResult.highlights.length > 0 && (
                            <section>
                              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Key Highlights</p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                {displayResult.highlights.map((h, i) => (
                                  <HighlightCard key={i} highlight={h} />
                                ))}
                              </div>
                            </section>
                          )}

                          {/* Trends + Anomalies two-column */}
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Trends */}
                            {Array.isArray(displayResult?.trends) && displayResult.trends.length > 0 && (
                              <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                                <CardHeader className="pb-3">
                                  <CardTitle className="text-base flex items-center gap-2">
                                    <FiTrendingUp className="w-4 h-4 text-primary" />
                                    Trend Summary
                                    <Badge variant="secondary" className="ml-auto text-[10px]">{displayResult.trends.length}</Badge>
                                  </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3 pt-0">
                                  {displayResult.trends.map((t, i) => (
                                    <TrendCard key={i} trend={t} />
                                  ))}
                                </CardContent>
                              </Card>
                            )}

                            {/* Anomalies */}
                            {Array.isArray(displayResult?.anomalies) && displayResult.anomalies.length > 0 && (
                              <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                                <CardHeader className="pb-3">
                                  <CardTitle className="text-base flex items-center gap-2">
                                    <FiAlertTriangle className="w-4 h-4 text-amber-500" />
                                    Anomaly Alerts
                                    <Badge variant="secondary" className="ml-auto text-[10px]">{displayResult.anomalies.length}</Badge>
                                  </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3 pt-0">
                                  {displayResult.anomalies.map((a, i) => (
                                    <AnomalyCard key={i} anomaly={a} />
                                  ))}
                                </CardContent>
                              </Card>
                            )}
                          </div>

                          {/* Report Panel */}
                          {displayResult?.report && (
                            <ReportSection
                              analysisResult={displayResult}
                              reportExpanded={reportExpanded}
                              setReportExpanded={setReportExpanded}
                              moduleOutputs={moduleOutputs}
                            />
                          )}

                          {/* Chat Messages */}
                          {displayChat.length > 0 && (
                            <section className="space-y-3">
                              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Follow-up Conversation</p>
                              <div className="space-y-3">
                                {displayChat.map((msg, i) => (
                                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[80%] p-3 rounded-xl text-sm ${msg.role === 'user' ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-white/70 backdrop-blur-sm border border-border rounded-bl-sm text-foreground'}`}>
                                      {msg.role === 'assistant' ? renderMarkdown(msg.content) : msg.content}
                                    </div>
                                  </div>
                                ))}
                                {isSendingChat && (
                                  <div className="flex justify-start">
                                    <div className="p-3 rounded-xl rounded-bl-sm bg-white/70 backdrop-blur-sm border border-border">
                                      <div className="flex items-center gap-2">
                                        <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                                        <span className="text-xs text-muted-foreground">Thinking...</span>
                                      </div>
                                    </div>
                                  </div>
                                )}
                                <div ref={chatEndRef} />
                              </div>
                            </section>
                          )}
                        </div>
                      )}

                      {/* Empty State (no results, no sample data) */}
                      {!displayResult && !isAnalyzing && (
                        <div className="text-center py-16">
                          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                            <FiBarChart2 className="w-7 h-7 text-primary" />
                          </div>
                          <h3 className="text-base font-semibold text-foreground mb-2">Ready to Analyze Your Data</h3>
                          <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                            Upload your data files (CSV, XLSX, PDF, or DOCX) and our AI research team will extract insights,
                            identify trends and anomalies, and generate a comprehensive report.
                          </p>
                          <p className="text-xs text-muted-foreground mt-3">
                            Toggle &quot;Sample Data&quot; in the top-right corner to preview the dashboard with example results.
                          </p>
                        </div>
                      )}

                      {/* Agent Status */}
                      <AgentStatusPanel activeAgentId={activeAgentId} />
                    </>
                  )}

                  {activeView === 'history' && (
                    <HistoryView
                      history={analysisHistory}
                      onLoadEntry={handleLoadHistoryEntry}
                      searchTerm={searchTerm}
                      setSearchTerm={setSearchTerm}
                    />
                  )}

                  {activeView === 'settings' && <SettingsView />}
                </div>
              </ScrollArea>

              {/* ====== CHAT BAR (persistent bottom) ====== */}
              {activeView === 'dashboard' && (displayResult || showSampleData) && (
                <div className="border-t border-border backdrop-blur-[16px] bg-white/75 px-4 py-3 flex-shrink-0">
                  <div className="max-w-5xl mx-auto flex gap-3">
                    <Input
                      placeholder="Ask a follow-up question about your data..."
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter' && !isSendingChat && chatInput.trim()) handleSendChat() }}
                      className="flex-1 bg-white/60 backdrop-blur-sm"
                      disabled={isSendingChat}
                    />
                    <Button
                      onClick={handleSendChat}
                      disabled={!chatInput.trim() || isSendingChat}
                      className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-md shadow-primary/20"
                      size="sm"
                    >
                      {isSendingChat ? (
                        <div className="w-4 h-4 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin" />
                      ) : (
                        <FiSend className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </main>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  )
}
