import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, Mic, Square } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { useToast } from "@/contexts/ToastContext";
import { api } from "@/lib/api";
import { formatFeedbackParts, parsePaginated } from "@/lib/utils";

interface SpeechRecognitionResultItem {
  transcript: string;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<SpeechRecognitionResultItem>>;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function InterviewView() {
  const { authenticated, profile, setProfile, openAuthModal } = useApp();
  const { showToast } = useToast();

  const questions = profile?.interview_questions ?? [];
  const feedbacks = profile?.interview_feedbacks ?? {};

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [recording, setRecording] = useState(false);
  const [latestAnalysisId, setLatestAnalysisId] = useState<number | undefined>(
    undefined,
  );

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const baseTextBeforeRecordRef = useRef("");

  useEffect(() => {
    if (!authenticated) {
      setLatestAnalysisId(undefined);
      return;
    }
    api
      .getResumeHistory()
      .then((res) => {
        const items = parsePaginated(res).items;
        if (items.length > 0) {
          setLatestAnalysisId(items[0].id);
        }
      })
      .catch(() => undefined);
  }, [authenticated, profile?.readiness_score]);

  useEffect(() => {
    if (selectedIdx >= questions.length && questions.length > 0) {
      setSelectedIdx(0);
    }
  }, [questions.length, selectedIdx]);

  const activeQuestion = questions[selectedIdx] ?? "";
  const activeSaved = activeQuestion ? feedbacks[activeQuestion] : undefined;

  useEffect(() => {
    setAnswer(activeSaved?.answer ?? "");
  }, [activeQuestion, activeSaved?.answer]);

  const stopRecording = () => {
    setRecording(false);
    const recognition = recognitionRef.current;
    if (!recognition) return;
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onend = null;
    recognitionRef.current = null;
    try {
      recognition.stop();
    } catch {
      // Ignore already-stopped errors
    }
  };

  useEffect(() => {
    return () => {
      const recognition = recognitionRef.current;
      if (!recognition) return;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      recognitionRef.current = null;
      try {
        recognition.stop();
      } catch {
        // Ignore stop errors on unmount
      }
    };
  }, []);

  const toggleRecording = () => {
    if (recording) {
      stopRecording();
      return;
    }

    const SpeechCtor = getSpeechRecognitionCtor();
    if (!SpeechCtor) {
      showToast(
        "Voice dictation is not supported in this browser. You can type your answer below.",
        "info",
      );
      return;
    }

    const recognition = new SpeechCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    baseTextBeforeRecordRef.current = answer.trim();

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      const prefix = baseTextBeforeRecordRef.current;
      setAnswer(prefix ? `${prefix} ${transcript.trim()}` : transcript.trim());
    };

    recognition.onerror = () => {
      showToast("Microphone access error. Check browser permissions.", "error");
      setRecording(false);
    };

    recognition.onend = () => {
      setRecording(false);
    };

    recognitionRef.current = recognition;
    setRecording(true);
    try {
      recognition.start();
    } catch {
      setRecording(false);
    }
  };

  const handleEvaluate = async () => {
    if (!authenticated) {
      openAuthModal("login");
      return;
    }
    if (!activeQuestion) return;
    const trimmed = answer.trim();
    if (!trimmed) {
      showToast("Please enter or record your answer first.", "error");
      return;
    }
    if (recording) stopRecording();

    setEvaluating(true);
    try {
      const res = await api.evaluateInterview({
        question: activeQuestion,
        answer: trimmed,
        analysis_id: latestAnalysisId,
      });

      if (profile) {
        setProfile({
          ...profile,
          interview_feedbacks: {
            ...(profile.interview_feedbacks ?? {}),
            [activeQuestion]: {
              answer: trimmed,
              feedback: res.feedback,
            },
          },
        });
      }
      showToast("Interview response evaluated!", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to evaluate answer.",
        "error",
      );
    } finally {
      setEvaluating(false);
    }
  };

  const answeredCount = questions.filter((q) => Boolean(feedbacks[q])).length;

  if (questions.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-indigo-100 p-10 text-center space-y-3">
        <h3 className="font-semibold text-[#0d1b3e] font-display text-lg">
          No Interview Questions Generated Yet
        </h3>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Upload your resume PDF to generate tailored technical and behavioral interview questions for your target role.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-4 border border-indigo-100 text-center shadow-xs">
          <div className="font-bold text-[#0d1b3e] font-display text-xl">
            {answeredCount} / {questions.length}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">Evaluated</div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-indigo-100 text-center shadow-xs">
          <div className="font-bold text-[#0d1b3e] font-display text-base truncate">
            {profile?.target_role || "General"}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">Target Role</div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-indigo-100 text-center shadow-xs">
          <div className="font-bold text-indigo-600 font-display text-xl">
            Q{selectedIdx + 1}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">Active Question</div>
        </div>
      </div>

      {/* Question Selector */}
      <div className="flex flex-wrap gap-2">
        {questions.map((q, idx) => {
          const isEvaluated = Boolean(feedbacks[q]);
          const isSelected = idx === selectedIdx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (recording) stopRecording();
                setSelectedIdx(idx);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                isSelected
                  ? "bg-[#0d1b3e] text-white"
                  : isEvaluated
                    ? "bg-emerald-50 border border-emerald-200 text-emerald-700"
                    : "bg-white border border-indigo-100 text-slate-600 hover:bg-indigo-50"
              }`}
            >
              <span>Question {idx + 1}</span>
              {isEvaluated && <CheckCircle2 className="w-3.5 h-3.5" />}
            </button>
          );
        })}
      </div>

      {/* Active Question Card */}
      <div className="bg-[#0d1b3e] rounded-2xl p-6 text-white">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs font-mono text-indigo-300 uppercase tracking-wider">
            Question {selectedIdx + 1} of {questions.length}
          </span>
          <div className="flex-1 h-px bg-indigo-800" />
        </div>
        <p className="text-lg leading-relaxed font-display">
          &ldquo;{activeQuestion}&rdquo;
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={toggleRecording}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              recording
                ? "bg-rose-500 text-white animate-pulse"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            {recording ? (
              <Square className="w-3.5 h-3.5" />
            ) : (
              <Mic className="w-3.5 h-3.5" />
            )}
            {recording ? "Stop Recording" : "Dictate Answer"}
          </button>
          <span className="text-xs text-slate-400">
            Voice dictation appends directly to the editable answer box below.
          </span>
        </div>
      </div>

      {/* Always-Editable Answer Box */}
      <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-3">
        <label
          htmlFor="interview-answer-textarea"
          className="text-sm font-medium text-[#0d1b3e] block"
        >
          Your Answer
        </label>
        <textarea
          id="interview-answer-textarea"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Type your answer here or use voice dictation above..."
          rows={5}
          className="w-full rounded-xl border border-indigo-200 bg-[#f5f7ff] p-4 text-sm text-slate-800 focus:outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 resize-y transition-all"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={evaluating || !answer.trim()}
            onClick={() => void handleEvaluate()}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
          >
            {evaluating && <Loader2 className="w-4 h-4 animate-spin" />}
            {activeSaved ? "Re-evaluate Answer →" : "Evaluate Answer →"}
          </button>

          {questions.length > 1 && (
            <button
              type="button"
              onClick={() => {
                if (recording) stopRecording();
                setSelectedIdx((prev) => (prev + 1) % questions.length);
              }}
              className="px-4 py-2 rounded-xl border border-indigo-200 text-indigo-700 hover:bg-indigo-50 text-xs font-semibold cursor-pointer"
            >
              Next Question →
            </button>
          )}
        </div>
      </div>

      {/* Persistent Evaluation Feedback */}
      {activeSaved && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-emerald-900 text-sm">
              AI Interview Evaluation
            </h4>
            <span className="text-[11px] font-mono uppercase text-emerald-700 bg-white px-2.5 py-0.5 rounded-full border border-emerald-200">
              Saved
            </span>
          </div>
          <div className="text-sm text-emerald-950 leading-relaxed space-y-2">
            {formatFeedbackParts(activeSaved.feedback).map((para, pIdx) => (
              <p key={pIdx}>
                {para.segments.map((seg, sIdx) =>
                  seg.bold ? (
                    <strong key={sIdx}>{seg.text}</strong>
                  ) : (
                    <span key={sIdx}>{seg.text}</span>
                  ),
                )}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
