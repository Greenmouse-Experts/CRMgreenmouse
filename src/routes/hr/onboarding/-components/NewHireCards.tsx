import type { OnboardingHire } from "./types";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

interface NewHireCardsProps {
  hires: OnboardingHire[];
  selectedHireId: string;
  onSelectHire: (hireId: string) => void;
}

export default function NewHireCards({
  hires,
  selectedHireId,
  onSelectHire,
}: NewHireCardsProps) {
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  const avatarStyles = [
    "bg-indigo-100 text-indigo-700",
    "bg-emerald-100 text-emerald-700",
    "bg-purple-100 text-purple-700",
    "bg-amber-100 text-amber-700",
  ];

  return (
    <div className="grid gap-3 md:grid-cols-2">
      {hires.map((hire, idx) => {
        const isSelected = hire.id === selectedHireId;
        const avatarColor = avatarStyles[idx % avatarStyles.length];

        return (
          <div
            key={hire.id}
            onClick={() => onSelectHire(hire.id)}
            className={`card bg-base-100 border p-4 shadow-xs transition-all duration-200 cursor-pointer hover:shadow-md ${
              isSelected
                ? "border-primary ring-2 ring-primary/20 shadow-sm"
                : "border-base-200 hover:border-base-300"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`size-11 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${avatarColor}`}
                >
                  {getInitials(hire.name)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="font-bold text-sm text-base-content truncate">
                      {hire.name}
                    </p>
                  </div>
                  <p className=" text-base-content/80 truncate">
                    {hire.role} · starts {hire.start}
                  </p>
                </div>
              </div>

              <Link
                to="/hr/onboarding/$employeeId"
                params={{ employeeId: hire.id }}
                onClick={(e) => e.stopPropagation()}
                title={`Open ${hire.name}'s onboarding`}
                className={`shrink-0 rounded-lg p-1 transition-all hover:bg-base-200 ${
                  isSelected
                    ? "text-primary translate-x-0.5"
                    : "text-base-content/30 hover:text-primary"
                }`}
              >
                <ChevronRight className="size-4" />
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}
