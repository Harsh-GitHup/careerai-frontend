import { useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, MessageSquare, Send, X } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { api } from "@/lib/api";

import type { AppView } from "@/types/api";

interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "error";
  text: string;
}

export function ChatbotWidget({ view = "landing" }: { view?: AppView }) {
  const { authenticated, openAuthModal, t } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "welcome", role: "assistant", text: t.chatbotWelcome },
  ]);

  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!authenticated) {
      setMessages([
        { id: "welcome", role: "assistant", text: t.chatbotWelcome },
      ]);
      setInput("");
      return;
    }
    setMessages((prev) =>
      prev.map((m) => (m.id === "welcome" ? { ...m, text: t.chatbotWelcome } : m)),
    );
  }, [authenticated, t.chatbotWelcome]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    if (!authenticated) {
      openAuthModal("login");
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await api.sendChatbotMessage(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: res.response || "No response received.",
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "error",
          text:
            err instanceof Error
              ? err.message
              : "Unable to connect to CareerAI assistant.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const positionClass =
    view === "dashboard"
      ? "bottom-20 lg:bottom-6 right-4 sm:right-5"
      : "bottom-5 right-4 sm:right-5";

  return (
    <div className={`fixed ${positionClass} z-50`}>
      {open && (
        <div className="mb-3 w-[calc(100vw-2rem)] sm:w-96 max-h-[75vh] bg-white rounded-2xl shadow-2xl border border-indigo-100 overflow-hidden flex flex-col">
          <div className="bg-[#0d1b3e] text-white px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <h4 className="text-sm font-semibold">{t.chatbotTitle}</h4>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="text-slate-300 hover:text-white p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            ref={listRef}
            className="p-4 h-72 overflow-y-auto bg-[#f5f7ff] space-y-3 text-sm"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3 rounded-xl max-w-[85%] leading-relaxed whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "ml-auto bg-indigo-600 text-white"
                    : msg.role === "error"
                      ? "bg-rose-50 text-rose-700 border border-rose-200"
                      : "bg-white text-[#0d1b3e] border border-indigo-100 shadow-xs"
                }`}
              >
                {msg.text}
              </div>
            ))}
            {sending && (
              <div className="bg-white text-slate-500 border border-indigo-100 p-3 rounded-xl w-fit flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                <span className="text-xs">Thinking...</span>
              </div>
            )}
          </div>

          {authenticated ? (
            <form
              onSubmit={handleSend}
              className="p-3 bg-white border-t border-indigo-100 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.chatbotPlaceholder}
                className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <div className="p-3.5 bg-white border-t border-indigo-100 text-center space-y-2">
              <p className="text-xs text-slate-500">{t.chatbotLoginPrompt}</p>
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="w-full py-2 rounded-xl bg-[#0d1b3e] text-white text-xs font-semibold hover:bg-[#1a2f5e] transition-colors cursor-pointer"
              >
                {t.signInRegister}
              </button>
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle CareerAI assistant"
        className="w-13 h-13 rounded-full bg-[#0d1b3e] hover:bg-[#1a2f5e] text-white shadow-xl shadow-indigo-900/20 flex items-center justify-center transition-transform hover:scale-105 ml-auto cursor-pointer"
      >
        {open ? <X className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
      </button>
    </div>
  );
}
