import { formatStructuredEntry } from "@/lib/utils";
import type { StructuredEntry } from "@/types/api";

interface StructuredEntriesCardProps {
  title: string;
  entries: StructuredEntry[];
  emptyMessage?: string;
  variant?: "card" | "inline";
  showCount?: boolean;
}

/**
 * Shared structured list card for extracted Projects and Work Experience entries.
 */
export function StructuredEntriesCard({
  title,
  entries,
  emptyMessage,
  variant = "card",
  showCount = false,
}: StructuredEntriesCardProps) {
  if (entries.length === 0 && !emptyMessage) {
    return null;
  }

  const heading = showCount ? `${title} (${entries.length})` : title;
  const content = (
    <>
      <h4
        className={
          variant === "inline"
            ? "text-sm font-semibold text-[#0d1b3e] mb-2.5"
            : "font-semibold text-[#0d1b3e] mb-3"
        }
      >
        {heading}
      </h4>
      {entries.length === 0 ? (
        <p className="text-sm text-slate-400">{emptyMessage}</p>
      ) : (
        <div className="space-y-2.5">
          {entries.map((raw, idx) => {
            const item = formatStructuredEntry(raw);
            return (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-[#f5f7ff] border border-indigo-100"
              >
                <div className="font-medium text-sm text-[#0d1b3e]">
                  {item.title}
                </div>
                {item.subtitle && (
                  <div className="text-xs text-indigo-600 mt-0.5">
                    {item.subtitle}
                  </div>
                )}
                {item.details && (
                  <p className="text-xs text-slate-600 mt-1">{item.details}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );

  if (variant === "inline") {
    return <div>{content}</div>;
  }

  return (
    <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs">
      {content}
    </div>
  );
}
