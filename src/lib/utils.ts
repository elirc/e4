import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatDate(input: string | Date | null | undefined) {
  if (!input) {
    return "Unscheduled";
  }

  const value = input instanceof Date ? input : new Date(input);

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

export function excerpt(content: string, length = 160) {
  if (content.length <= length) {
    return content;
  }

  return `${content.slice(0, length).trim()}...`;
}
