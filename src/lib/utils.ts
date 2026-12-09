import type { PaginatedResponse, StructuredEntry } from "@/types/api";

const rawApiBase = (import.meta.env.VITE_API_BASE_URL ?? "").trim().replace(/\/$/, "");

export function safeExternalUrl(value?: string | null): string | null {
  if (!value) return null;
  try {
    const parsed = new URL(value, window.location.origin);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

export function resolveMediaUrl(path?: string | null): string | null {
  if (!path) return null;
  const trimmed = path.trim();
  if (!trimmed || trimmed.startsWith("//")) return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    const safe = safeExternalUrl(trimmed);
    if (!safe) return null;
    if (!rawApiBase) {
      try {
        const parsed = new URL(safe);
        if (parsed.pathname.startsWith("/media/")) {
          return `${parsed.pathname}${parsed.search}`;
        }
      } catch {
        return safe;
      }
    }
    return safe;
  }
  const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  if (normalized.startsWith("//")) return null;
  return rawApiBase ? `${rawApiBase}${normalized}` : normalized;
}

export function formatOpportunityCost(
  stipendOrCost?: string | null,
  isFree?: boolean,
): string {
  const cleaned = (stipendOrCost ?? "").trim();
  if (!cleaned || cleaned.toLowerCase() === "not specified") {
    return isFree ? "Free" : "Paid";
  }
  return cleaned;
}

export function formatOpportunityMeta(
  provider?: string | null,
  mode?: string | null,
  location?: string | null,
): string {
  const parts = [provider, mode, location]
    .map((v) => (v ?? "").trim())
    .filter((v) => Boolean(v) && v.toLowerCase() !== "not specified");
  return parts.join(" · ") || "CareerAI Partner";
}

export function formatDate(value?: string | null, includeTime = false): string {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return date.toLocaleString(
    undefined,
    includeTime
      ? { dateStyle: "medium", timeStyle: "short" }
      : { dateStyle: "medium" },
  );
}

export function parsePaginated<T>(
  data: PaginatedResponse<T> | T[] | null | undefined,
): { items: T[]; count: number; next: string | null; previous: string | null } {
  if (!data) {
    return { items: [], count: 0, next: null, previous: null };
  }
  if (Array.isArray(data)) {
    return { items: data, count: data.length, next: null, previous: null };
  }
  const results = Array.isArray(data.results) ? data.results : [];
  return {
    items: results,
    count: typeof data.count === "number" ? data.count : results.length,
    next: data.next ?? null,
    previous: data.previous ?? null,
  };
}

export function formatStructuredEntry(entry: StructuredEntry): {
  title: string;
  subtitle?: string;
  details?: string;
} {
  if (typeof entry === "string") {
    return { title: entry };
  }
  if (entry && typeof entry === "object") {
    const obj = entry as Record<string, unknown>;
    const title = String(
      obj.title ?? obj.name ?? obj.role ?? obj.position ?? obj.project ?? "Entry",
    );
    const subtitleParts = [
      obj.company ?? obj.organization ?? obj.tech_stack ?? obj.stack,
      obj.duration ?? obj.period ?? obj.year ?? obj.date,
    ]
      .filter((v): v is string | number => typeof v === "string" || typeof v === "number")
      .map(String);
    const detailsRaw = obj.description ?? obj.summary ?? obj.impact ?? obj.details;
    const details =
      typeof detailsRaw === "string"
        ? detailsRaw
        : Array.isArray(detailsRaw)
          ? detailsRaw.map(String).join(" • ")
          : undefined;
    return {
      title,
      subtitle: subtitleParts.length > 0 ? subtitleParts.join(" · ") : undefined,
      details,
    };
  }
  return { title: String(entry) };
}

export function formatFeedbackParts(feedback: string): Array<{
  type: "paragraph";
  segments: Array<{ text: string; bold: boolean }>;
}> {
  return feedback.split(/\n+/).map((line) => {
    const segments: Array<{ text: string; bold: boolean }> = [];
    const regex = /\*\*(.*?)\*\*/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        segments.push({ text: line.slice(lastIndex, match.index), bold: false });
      }
      segments.push({ text: match[1], bold: true });
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < line.length) {
      segments.push({ text: line.slice(lastIndex), bold: false });
    }
    return { type: "paragraph" as const, segments };
  });
}
