import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { getReportBySlug, HR_REPORTS } from "./-components/reportsData";
import ReportDetailView, {
  type ReportCycleOption,
  type ReportDepartmentOption,
} from "./-components/ReportDetailView";
import { normalizeReport } from "./-components/normalizeReport";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { reportHooksMap, type ReportQueryParams } from "@/api/reportsApi";
import { useEmployeeOrganization } from "@/api/employeesApi";
import { usePerformanceCycles } from "@/api/performanceApi";
import PageLoader from "@/components/layout/PageLoader";
import React, { useMemo } from "react";
import type { UseQueryResult } from "@tanstack/react-query";

function timeframeToMonths(timeframe: string): number {
  switch (timeframe) {
    case "This month":
      return 1;
    case "Last 3 months":
      return 3;
    case "Last 6 months":
      return 6;
    case "Year to date":
      return 12;
    default:
      return 6;
  }
}

/** The reports API expects a `period` token (e.g. `6_months`). */
function timeframeToPeriod(timeframe: string): string {
  switch (timeframe) {
    case "This month":
      return "1_month";
    case "Last 3 months":
      return "3_months";
    case "Last 6 months":
      return "6_months";
    case "Year to date":
      return "12_months";
    default:
      return "6_months";
  }
}

export const Route = createFileRoute("/hr/reports/$slug")({
  component: RouteComponent,
});

function RouteComponent() {
  const { slug } = Route.useParams();
  const navigate = useNavigate();
  const mockReport = getReportBySlug(slug);
  const isPerformanceDistribution = slug === "performance-distribution";

  const [timeframe, setTimeframe] = React.useState("Last 6 months");
  const [department, setDepartment] = React.useState("All departments");
  const [selectedCycleId, setSelectedCycleId] = React.useState("");

  const { data: orgData } = useEmployeeOrganization();
  const cyclesQuery = usePerformanceCycles({
    enabled: isPerformanceDistribution,
  });

  const cycles = useMemo<ReportCycleOption[]>(
    () =>
      (cyclesQuery.data ?? [])
        .map((c) => ({
          id: String(c.id ?? ""),
          name: String(c.name ?? "").trim() || "Review Cycle",
          status: c.status,
        }))
        .filter((c) => c.id),
    [cyclesQuery.data],
  );

  const effectiveCycleId = useMemo(() => {
    if (!isPerformanceDistribution) return undefined;
    if (selectedCycleId && cycles.some((c) => c.id === selectedCycleId)) {
      return selectedCycleId;
    }
    return cycles[0]?.id;
  }, [isPerformanceDistribution, selectedCycleId, cycles]);

  const departments = useMemo<ReportDepartmentOption[]>(
    () =>
      (orgData?.departments ?? [])
        .map((d) => ({
          id: String(d.id ?? ""),
          name: String(d.name ?? d.label ?? "").trim(),
        }))
        .filter((d) => d.id && d.name),
    [orgData?.departments],
  );

  const selectedDepartment = useMemo(
    () =>
      department === "All departments"
        ? undefined
        : departments.find((d) => d.id === department || d.name === department),
    [department, departments],
  );

  // Get the query hook for this report type
  const queryHook = mockReport ? reportHooksMap[slug] : undefined;

  const params: ReportQueryParams = {
    months: timeframeToMonths(timeframe),
    period: timeframeToPeriod(timeframe),
    departmentId: selectedDepartment?.id,
    department: selectedDepartment?.name,
    cycleId: effectiveCycleId,
  };

  // Use the query hook if available, otherwise fall back to mock data
  const apiQuery: UseQueryResult<any, Error> | null = queryHook
    ? (queryHook(params) as UseQueryResult<any, Error>)
    : null;

  if (!mockReport) {
    return (
      <div className="py-16 text-center space-y-4">
        <FileQuestion className="size-12 mx-auto text-base-content/30" />
        <h2 className="text-lg font-bold text-base-content">
          Report Not Found
        </h2>
        <p className=" text-base-content/80">
          The requested report &quot;{slug}&quot; does not exist in the
          analytics catalog.
        </p>
        <Link
          to="/hr/reports"
          className="btn btn-sm btn-primary rounded-xl px-4 inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to reports</span>
        </Link>
      </div>
    );
  }

  // Performance distribution requires a cycle to be loaded and selected first.
  if (
    isPerformanceDistribution &&
    (cyclesQuery.isLoading || cyclesQuery.isError || cycles.length === 0)
  ) {
    return (
      <PageLoader
        query={cyclesQuery}
        loadingText="Loading performance review cycles..."
        emptyState={{
          title: "No performance review cycles yet",
          description:
            "Create a performance review cycle before viewing performance distribution.",
          actionText: "Go to Performance",
          onAction: () => navigate({ to: "/hr/performance" }),
        }}
      />
    );
  }

  // Normalize the API payload into the flat ReportItem shape the view renders.
  const report = normalizeReport(mockReport, apiQuery?.data);

  // If there's an API query, use PageLoader with it
  if (apiQuery) {
    return (
      <PageLoader
        query={apiQuery}
        emptyState={{
          title: "No data available",
          description: `Unable to load data for ${mockReport.title}.`,
        }}
      >
        {(loadedData) => (
          <ReportDetailView
            report={normalizeReport(mockReport, loadedData)}
            allReports={HR_REPORTS}
            onBack={() => navigate({ to: "/hr/reports" })}
            onSelectOtherReport={(r) =>
              navigate({ to: "/hr/reports/$slug", params: { slug: r.slug } })
            }
            timeframe={timeframe}
            setTimeframe={setTimeframe}
            department={department}
            setDepartment={setDepartment}
            departments={departments}
            cycles={isPerformanceDistribution ? cycles : undefined}
            cycleId={effectiveCycleId}
            setCycleId={
              isPerformanceDistribution ? setSelectedCycleId : undefined
            }
            showTimeframe={!isPerformanceDistribution}
          />
        )}
      </PageLoader>
    );
  }

  // No API query available - render directly with mock/merged report
  return (
    <ReportDetailView
      report={report}
      allReports={HR_REPORTS}
      onBack={() => navigate({ to: "/hr/reports" })}
      onSelectOtherReport={(r) =>
        navigate({ to: "/hr/reports/$slug", params: { slug: r.slug } })
      }
      timeframe={timeframe}
      setTimeframe={setTimeframe}
      department={department}
      setDepartment={setDepartment}
      departments={departments}
      cycles={isPerformanceDistribution ? cycles : undefined}
      cycleId={effectiveCycleId}
      setCycleId={isPerformanceDistribution ? setSelectedCycleId : undefined}
      showTimeframe={!isPerformanceDistribution}
    />
  );
}
