import type {
  DashboardSummary,
  OrderRow,
  OutletRow,
  Paginated,
  ReportJob,
  Session
} from "../types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000";
export const AUTH_EXPIRED_EVENT = "sales-reporting:auth-expired";

export async function login(email: string, password: string): Promise<Session> {
  return request<Session>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });
}

export function getDashboard(token: string): Promise<DashboardSummary> {
  return request<DashboardSummary>("/dashboard/summary", { token });
}

export function getOrders(
  token: string,
  params: URLSearchParams
): Promise<Paginated<OrderRow>> {
  return request<Paginated<OrderRow>>(`/orders?${params.toString()}`, { token });
}

export function getOutlets(
  token: string,
  params: URLSearchParams
): Promise<Paginated<OutletRow>> {
  return request<Paginated<OutletRow>>(`/outlets?${params.toString()}`, { token });
}

export function getReportJobs(
  token: string,
  params: URLSearchParams
): Promise<Paginated<ReportJob>> {
  return request<Paginated<ReportJob>>(`/reports/jobs?${params.toString()}`, { token });
}

export function createReportJob(
  token: string,
  payload: {
    reportType: string;
    startDate?: string;
    endDate?: string;
    regionCode?: string;
  }
): Promise<ReportJob> {
  return request<ReportJob>("/reports/jobs", {
    method: "POST",
    token,
    body: JSON.stringify(payload)
  });
}

export function reportDownloadUrl(jobId: string): string {
  return `${API_BASE_URL}/api/reports/jobs/${jobId}/download`;
}

export async function downloadReportJob(token: string, jobId: string): Promise<void> {
  const response = await fetch(reportDownloadUrl(jobId), {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!response.ok) {
    notifyAuthExpired(response);
    const body = await response.json().catch(() => null);
    throw new Error(body?.error?.message ?? "Unable to download report");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `report-${jobId}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

async function request<T>(
  path: string,
  options: RequestInit & { token?: string } = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (options.token) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }

  const response = await fetch(`${API_BASE_URL}/api${path}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    notifyAuthExpired(response);
    const body = await response.json().catch(() => null);
    const message = body?.error?.message;
    throw new Error(Array.isArray(message) ? message.join(", ") : message ?? "Request failed");
  }

  return response.json() as Promise<T>;
}

function notifyAuthExpired(response: Response): void {
  if (response.status === 401 && typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
  }
}
