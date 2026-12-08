import { AlertCircle, Bell, CheckCircle2, X } from "lucide-react";
import { useToast } from "@/contexts/ToastContext";

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[120] flex flex-col gap-2 w-[92vw] max-w-md pointer-events-none"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.type === "success";
        const isError = toast.type === "error";
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-lg border-l-4 transition-all ${
              isSuccess
                ? "bg-white border-emerald-500 text-[#0d1b3e]"
                : isError
                  ? "bg-white border-rose-500 text-[#0d1b3e]"
                  : "bg-[#0d1b3e] border-indigo-400 text-white"
            }`}
          >
            <div className="flex items-center gap-2.5 text-sm font-medium">
              {isSuccess ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              ) : isError ? (
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              ) : (
                <Bell className="w-4 h-4 text-indigo-300 shrink-0" />
              )}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="opacity-60 hover:opacity-100 transition-opacity p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
