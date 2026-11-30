export const SHIFT_OPTIONS = [
  "Morning 09:00–17:00",
  "Afternoon 13:00–21:00",
  "Night 21:00–05:00",
  "Flexible",
];

export const WEEKDAY_OPTIONS = [
  { value: 0, short: "Sun", label: "Sunday" },
  { value: 1, short: "Mon", label: "Monday" },
  { value: 2, short: "Tue", label: "Tuesday" },
  { value: 3, short: "Wed", label: "Wednesday" },
  { value: 4, short: "Thu", label: "Thursday" },
  { value: 5, short: "Fri", label: "Friday" },
  { value: 6, short: "Sat", label: "Saturday" },
] as const;

export const WORK_MODES = ["On-site", "Remote", "Field work"] as const;

export const LOCATION_OPTIONS = [
  "Lagos HQ",
  "Abuja Branch",
  "Accra Site",
  "Remote",
];

/** UI label -> value accepted by POST /v1/attendance/corrections. */
export const CORRECTION_TYPES = [
  { label: "Missed clock-in", value: "missed_clock_in" },
  { label: "Missed clock-out", value: "missed_clock_out" },
  { label: "Wrong time", value: "wrong_time" },
  { label: "Overtime claim", value: "overtime_claim" },
] as const;

export const correctionLabel = (value?: string) =>
  CORRECTION_TYPES.find((type) => type.value === value)?.label ??
  value?.replaceAll("_", " ") ??
  "Correction";
