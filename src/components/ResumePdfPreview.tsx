import { useEffect, useRef, useState, type ChangeEvent } from "react";
import * as pdfjsLib from "pdfjs-dist";
import { FileText, Loader2, Upload } from "lucide-react";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

interface ResumePdfPreviewProps {
  pdfData: ArrayBuffer | null;
  pdfUrl?: string | null;
  fileName?: string | null;
  uploading?: boolean;
  onSelectFile?: (file: File) => void;
}

export function ResumePdfPreview({
  pdfData,
  pdfUrl,
  fileName,
  uploading = false,
  onSelectFile,
}: ResumePdfPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasWrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  useEffect(() => {
    const wrapper = canvasWrapperRef.current;
    if (!wrapper) return;

    if (!pdfData && !pdfUrl) {
      wrapper.replaceChildren();
      setRenderError(null);
      return;
    }

    let cancelled = false;
    setRendering(true);
    setRenderError(null);

    const render = async () => {
      try {
        const loadingTask = pdfData
          ? pdfjsLib.getDocument({ data: new Uint8Array(pdfData.slice(0)) })
          : pdfjsLib.getDocument(pdfUrl!);

        const pdf = await loadingTask.promise;
        if (cancelled || !canvasWrapperRef.current) return;

        const targetWrapper = canvasWrapperRef.current;
        targetWrapper.replaceChildren();
        const containerWidth = containerRef.current?.clientWidth || 420;

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          const page = await pdf.getPage(pageNum);
          if (cancelled) return;

          const baseViewport = page.getViewport({ scale: 1 });
          const rawScale = (containerWidth - 32) / baseViewport.width;
          const scale = Math.max(0.6, Math.min(1.5, rawScale));
          const viewport = page.getViewport({ scale });

          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d");
          if (!context) continue;

          const outputScale = window.devicePixelRatio || 1;
          canvas.width = Math.floor(viewport.width * outputScale);
          canvas.height = Math.floor(viewport.height * outputScale);
          canvas.style.width = `${Math.floor(viewport.width)}px`;
          canvas.style.height = `${Math.floor(viewport.height)}px`;
          canvas.className = "rounded-lg shadow-md bg-white";

          const transform =
            outputScale !== 1
              ? [outputScale, 0, 0, outputScale, 0, 0]
              : undefined;

          await page.render({
            canvasContext: context,
            transform,
            viewport,
          }).promise;

          if (!cancelled) {
            targetWrapper.appendChild(canvas);
          }
        }
      } catch (err) {
        if (!cancelled) {
          console.error("PDF preview render error:", err);
          setRenderError("Failed to render PDF preview.");
        }
      } finally {
        if (!cancelled) {
          setRendering(false);
        }
      }
    };

    void render();

    return () => {
      cancelled = true;
    };
  }, [pdfData, pdfUrl]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    onSelectFile?.(file);
  };

  return (
    <div className="bg-[#0d1b3e] rounded-2xl border border-slate-800 overflow-hidden flex flex-col h-[460px] shadow-sm">
      <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-300">
            <FileText className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-white truncate">
              {fileName || "Document Viewer"}
            </h4>
          </div>
        </div>
        {onSelectFile && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Choose resume PDF"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              {uploading ? "Analyzing..." : "Upload PDF"}
            </button>
          </>
        )}
      </div>

      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto bg-[#1e293b] p-4 relative"
      >
        {!pdfData && !pdfUrl ? (
          <div className="h-full border-2 border-dashed border-slate-600 rounded-xl flex flex-col items-center justify-center text-center p-6 text-slate-300">
            <FileText className="w-10 h-10 text-slate-500 mb-3" />
            <p className="text-sm font-medium text-white mb-1">
              No PDF loaded in this session
            </p>
            <p className="text-xs text-slate-400 max-w-xs mb-4">
              Upload a PDF resume to preview pages locally and extract skills, gaps, and tailored interview questions.
            </p>
            {onSelectFile && (
              <button
                type="button"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Select Resume PDF
              </button>
            )}
          </div>
        ) : (
          <>
            {rendering && (
              <div className="flex items-center justify-center py-8 text-indigo-300 gap-2 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" />
                Rendering PDF...
              </div>
            )}
            {renderError && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm text-center">
                {renderError}
              </div>
            )}
            <div
              ref={canvasWrapperRef}
              className="flex flex-col items-center gap-4"
            />
          </>
        )}
      </div>
    </div>
  );
}
