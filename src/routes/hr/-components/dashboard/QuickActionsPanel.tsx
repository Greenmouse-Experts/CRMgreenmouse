import { Link } from "@tanstack/react-router";
import { DashboardPanel, quickActions } from "./DashboardShared";

export default function QuickActionsPanel() {
  return (
    <DashboardPanel title="Quick actions">
      <div className="mt-4 flex flex-wrap gap-2">
        {quickActions.map((action) => (
          <Link
            key={action.label}
            to={action.path}
            className="btn btn-sm btn-outline"
          >
            {action.icon}
            {action.label}
          </Link>
        ))}
      </div>
    </DashboardPanel>
  );
}
