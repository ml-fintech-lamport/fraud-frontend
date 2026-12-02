// Current service DTOs. Shared OpenAPI generation remains a team handoff.
export type Role = "ADMIN" | "ANALYST";
export type Decision = "APPROVE" | "BLOCK" | "REVIEW";
export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
export interface Assessment {
  transactionId: string;
  decision: Decision;
  reason: string;
  fraudProbability: number | null;
  uncertainty: number | null;
  modelVersion: string | null;
}
export interface Transaction {
  transactionId: string;
  customerId: string;
  amount: number;
  currency: string;
  timestamp: string;
  status: string;
  receivedAt: string;
  assessment: Assessment | null;
  review: { caseId: number; finalDecision: string; reviewedAt: string } | null;
}
export interface Review {
  id: number;
  transactionId: string;
  status: "OPEN" | "CLOSED";
  assignedAnalyst: string | null;
  finalDecision: string | null;
  comment: string | null;
  openedAt: string;
  closedAt: string | null;
}
export interface Customer {
  customerId: string;
  fullName: string;
  country: string;
  segment: string;
  status: string;
  createdAt: string;
}
export interface Rule {
  id: number;
  version: number;
  probabilityThreshold: number;
  uncertaintyThreshold: number;
  createdAt: string;
  active: boolean;
}
export interface Rules extends Page<Rule> {
  active: Rule | null;
}
export interface Result {
  transactionId: string;
  httpStatus: number;
  decision?: Decision;
  reason?: string;
  fraudProbability?: number | null;
  uncertainty?: number | null;
  modelVersion?: string | null;
  latencyMs: number;
  traceId: string;
  servedBy: string | null;
  groundTruth: string;
  verdict: string;
  featuresAdjusted: boolean;
  retryAfter?: number;
  error?: string;
  message?: string;
}
export interface Run {
  runId: string;
  status: string;
  phase: string;
  startedAt: string;
  finishedAt: string | null;
  requests: number;
  httpStatuses: Record<string, number>;
  decisions: Record<string, number>;
  verdicts: Record<string, number>;
  latencyMs: { p50: number; p95: number; p99: number };
  envois_en_retard: number;
  dropped: number;
  duplicateRequests: number;
  identicalReplays: number;
  reviewRate: number;
  fallbackRate: number;
  recent: Result[];
  config: { scenario: string; rate: number; duration: number };
  failure?: string;
}
export interface Capabilities {
  datasetReady: boolean;
  datasetMessage: string | null;
  systemConfigured: boolean;
  sampleCount: number;
  maxRate: number;
  maxDuration: number;
  allowLoad: boolean;
  knownCasesCount: number;
  auditIntegrated: boolean;
}
export interface Known {
  id: string;
  title?: string;
  expected: Record<string, unknown>;
}
export interface KnownResult {
  caseId: string;
  comparison: "PASS" | "FAIL" | "UNVERIFIED";
  result: Result;
  expected: Record<string, unknown>;
  modelVersion: string | null;
  rulesVersion: number | null;
}
