export type RoleName = "admin" | "manager" | "analyst";

export type ReportType = "sales_summary" | "outlet_performance" | "product_mix";

export type ReportStatus = "queued" | "processing" | "completed" | "failed";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: RoleName;
}

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
}

export interface ReportJobSummary {
  id: string;
  reportType: ReportType;
  status: ReportStatus;
  parameters: Record<string, unknown>;
  rowCount: number;
  createdAt: string;
  completedAt: string | null;
}

