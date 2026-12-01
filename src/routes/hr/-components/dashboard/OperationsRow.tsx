import PendingApprovalsPanel from "./PendingApprovalsPanel";
import AttendanceSummaryPanel from "./AttendanceSummaryPanel";
import RecruitmentPipelinePanel from "./RecruitmentPipelinePanel";

export default function OperationsRow() {
  return (
    <div className="grid gap-4 xl:grid-cols-12">
      <PendingApprovalsPanel />

      <div className="space-y-4 xl:col-span-5">
        <AttendanceSummaryPanel />
        <RecruitmentPipelinePanel />
      </div>
    </div>
  );
}
