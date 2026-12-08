import { useEffect, useState } from "react";
import { Check, Copy, Loader2, X } from "lucide-react";
import { useToast } from "@/contexts/ToastContext";
import { api } from "@/lib/api";

interface CoverLetterModalProps {
  open: boolean;
  opportunityId: number | null;
  opportunityTitle?: string;
  initialText?: string;
  onClose: () => void;
  onGenerated?: (oppId: number, text: string) => void;
}

export function CoverLetterModal({
  open,
  opportunityId,
  opportunityTitle,
  initialText,
  onClose,
  onGenerated,
}: CoverLetterModalProps) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !opportunityId) return;
    setCopied(false);

    if (initialText) {
      setContent(initialText);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setContent("");

    api
      .generateCoverLetter(opportunityId)
      .then((res) => {
        if (cancelled) return;
        setContent(res.cover_letter);
        onGenerated?.(opportunityId, res.cover_letter);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Failed to generate cover letter.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialText, onGenerated, open, opportunityId]);

  if (!open) return null;

  const handleCopy = async () => {
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      showToast("Cover letter copied to clipboard!", "success");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast("Unable to copy to clipboard.", "error");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cover-letter-title"
      className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl border border-indigo-100 shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3
              id="cover-letter-title"
              className="text-lg font-bold text-[#0d1b3e] font-display"
            >
              AI Cover Letter
            </h3>
            {opportunityTitle && (
              <p className="text-xs text-slate-500 mt-0.5">{opportunityTitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cover letter modal"
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-indigo-600 gap-3">
              <Loader2 className="w-8 h-8 animate-spin" />
              <p className="text-sm font-medium text-slate-600">
                Generating your personalized cover letter...
              </p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {error}
            </div>
          ) : (
            <div className="bg-[#f5f7ff] border border-indigo-100 rounded-xl p-5 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
              {content}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
          <button
            type="button"
            disabled={!content || loading}
            onClick={() => void handleCopy()}
            className="px-4 py-2 rounded-xl border border-indigo-200 text-indigo-700 hover:bg-indigo-50 disabled:opacity-40 text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? "Copied" : "Copy Text"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#0d1b3e] text-white hover:bg-[#1a2f5e] text-sm font-medium transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
