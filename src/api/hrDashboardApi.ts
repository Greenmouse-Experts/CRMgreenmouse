import { useQuery } from "@tanstack/react-query";
import apiClient from "./simpleApi";

export interface HrDashboardOverview {
  totalEmployees?: {
    count?: number;
    previousMonthCount?: number;
    changePercent?: number | null;
  };
  newEmployees?: {
    count?: number;
    period?: string;
  };
  attendance?: {
    date?: string;
    present?: number;
    absent?: number;
    onLeave?: number;
  };
  pendingLeave?: {
    count?: number;
  };
  openVacancies?: {
    count?: number;
  };
  upcomingBirthdays?: {
    count?: number;
    window?: {
      from?: string;
      to?: string;
      days?: number;
    };
  };
  upcomingReviews?: {
    count?: number;
    cycle?: {
      id?: string;
      name?: string;
      dueDate?: string;
    } | null;
  };
  payroll?: {
    status?: string;
    period?: {
      start?: string;
      end?: string;
    } | null;
  };
}

export const useHrDashboard = () =>
  useQuery<HrDashboardOverview>({
    queryKey: ["hr", "dashboard"],
    queryFn: async () => {
      const { data } = await apiClient.get<any>("/hr/dashboard");
      return (data?.data ?? data) as HrDashboardOverview;
    },
  });
