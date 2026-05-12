export type View = "dashboard" | "orders" | "outlets" | "reports";

export interface User {
  id: string;
  email: string;
  name: string;
  role: "admin" | "manager" | "analyst";
}

export interface Session {
  accessToken: string;
  user: User;
}

export interface DashboardSummary {
  totals: {
    order_count: number;
    revenue: string;
    average_order_value: string;
  };
  revenueByRegion: Array<{
    region: string;
    revenue: string;
  }>;
  reportStatus: Array<{
    status: string;
    count: number;
  }>;
}

export interface OrderRow {
  id: string;
  orderNumber: string;
  orderDate: string;
  status: string;
  total: string;
  outletName: string;
  representativeName: string;
  regionName: string;
}

export interface OutletRow {
  id: string;
  externalCode: string;
  name: string;
  segment: string;
  city: string;
  state: string;
  regionCode: string;
  regionName: string;
  representativeName: string;
  lifetimeRevenue: string;
}

export interface ReportJob {
  id: string;
  reportType: string;
  status: string;
  parameters: {
    startDate?: string | null;
    endDate?: string | null;
    regionCode?: string | null;
  };
  requestedBy: string;
  requesterName: string;
  exportPath: string | null;
  rowCount: number;
  errorMessage: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

export interface Paginated<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
}

