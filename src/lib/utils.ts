export function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

export function formatDate(date: Date | string | null | undefined) {
  if (!date) {
    return "Not yet";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));
}

export function formatRelativeDay(date: Date | string | null | undefined) {
  if (!date) {
    return "No due date";
  }

  const target = new Date(date);
  const today = new Date();

  target.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  const diff = Math.round((target.getTime() - today.getTime()) / 86400000);

  if (diff === 0) {
    return "Due today";
  }

  if (diff === 1) {
    return "Due tomorrow";
  }

  if (diff < 0) {
    return `${Math.abs(diff)} day${Math.abs(diff) === 1 ? "" : "s"} overdue`;
  }

  return `Due in ${diff} days`;
}

export function slugifyTitle(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
