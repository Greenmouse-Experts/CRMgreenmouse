import type { LucideIcon } from "lucide-react";

export interface QuickActionItem {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  active: boolean;
}

interface QuickActionsGridProps {
  items: QuickActionItem[];
}

export default function QuickActionsGrid({ items }: QuickActionsGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.label}
            type="button"
            onClick={item.onClick}
            className={`flex items-center gap-3.5 rounded-2xl bg-base-100 border px-5 py-4 shadow-xs hover:shadow-md transition-all text-left cursor-pointer ${
              item.active
                ? "border-primary ring-1 ring-primary/20"
                : "border-base-200/90 hover:border-primary/30"
            }`}
          >
            <div className="size-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Icon className="size-5" />
            </div>
            <span className="font-semibold text-sm text-base-content">
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
