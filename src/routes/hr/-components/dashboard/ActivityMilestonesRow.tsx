import UpcomingMilestonesPanel from "./UpcomingMilestonesPanel";
import RecentActivityPanel from "./RecentActivityPanel";

export default function ActivityMilestonesRow() {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <UpcomingMilestonesPanel />
      <RecentActivityPanel />
    </div>
  );
}
