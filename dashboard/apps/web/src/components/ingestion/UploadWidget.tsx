"use client";

import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { UploadCloud, Loader2, CheckCircle2, XCircle, FileText, Sparkles, X, Plus } from "lucide-react";
import clsx from "clsx";
import { api } from "@/lib/api";
import { ASSET_CLASS_META, ASSET_CLASS_ORDER } from "@/lib/assetClassMeta";
import type { AssetClassKey } from "@/lib/types";

type SelectedAssetClass = AssetClassKey | "AUTO";

type UploadStatus = "uploading" | "processing" | "done" | "error";

interface UploadItem {
  id: string;
  fileName: string;
  size: number;
  status: UploadStatus;
  message?: string;
  detectedAssetClass?: string;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function UploadWidget() {
  const queryClient = useQueryClient();
  const [assetClass, setAssetClass] = useState<SelectedAssetClass>("AUTO");
  const [items, setItems] = useState<UploadItem[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(async (file: File, itemId: string) => {
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setItems((prev) =>
        prev.map((it) =>
          it.id === itemId
            ? { ...it, status: "error", message: "Only .xlsx files are accepted." }
            : it,
        ),
      );
      return;
    }

    try {
      const slug = assetClass === "AUTO" ? "auto" : ASSET_CLASS_META[assetClass].slug;
      const { jobId } = await api.uploadFile(slug, file);

      setItems((prev) =>
        prev.map((it) => (it.id === itemId ? { ...it, status: "processing" } : it)),
      );

      const poll = async () => {
        try {
          const job = await api.ingestionJob(jobId);
          if (job.status === "COMPLETED" || job.status === "COMPLETED_WITH_ERRORS") {
            const label = ASSET_CLASS_META[job.assetClass as AssetClassKey]?.label ?? job.assetClass;
            setItems((prev) =>
              prev.map((it) =>
                it.id === itemId
                  ? {
                      ...it,
                      status: "done",
                      detectedAssetClass: label,
                      message: `${job.validRows} of ${job.totalRows} rows ingested.`,
                    }
                  : it,
              ),
            );
            queryClient.invalidateQueries();
          } else if (job.status === "FAILED") {
            setItems((prev) =>
              prev.map((it) =>
                it.id === itemId
                  ? { ...it, status: "error", message: job.errorMessage ?? "Ingestion failed." }
                  : it,
              ),
            );
          } else {
            setTimeout(poll, 1200);
          }
        } catch (err) {
          setItems((prev) =>
            prev.map((it) =>
              it.id === itemId
                ? { ...it, status: "error", message: (err as Error).message }
                : it,
            ),
          );
        }
      };
      poll();
    } catch (err) {
      setItems((prev) =>
        prev.map((it) =>
          it.id === itemId
            ? { ...it, status: "error", message: (err as Error).message }
            : it,
        ),
      );
    }
  }, [assetClass, queryClient]);

  const handleFiles = useCallback(
    (files: FileList | File[]) => {
      const validFiles = Array.from(files).filter((f) => f.name.toLowerCase().endsWith(".xlsx"));
      if (validFiles.length === 0) return;

      const newItems: UploadItem[] = validFiles.map((file) => ({
        id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        fileName: file.name,
        size: file.size,
        status: "uploading",
      }));

      setItems((prev) => [...newItems, ...prev]);

      validFiles.forEach((file, index) => {
        processFile(file, newItems[index].id);
      });
    },
    [processFile],
  );

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const clearAll = () => {
    setItems([]);
  };

  const activeCount = items.filter((it) => it.status === "uploading" || it.status === "processing").length;

  return (
    <div className="rounded-2xl border border-border/80 dark:border-border-dark/80 bg-panel dark:bg-panel-dark p-5 shadow-card space-y-4">
      <div>
        <h3 className="font-serif text-base font-semibold text-slate-900 dark:text-white flex items-center justify-between">
          <span>Upload Workbooks</span>
          <span className="font-sans text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-full">
            Multiple Files Supported
          </span>
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Select target asset class (or Auto-Detect) and drop one or multiple Excel workbooks.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => setAssetClass("AUTO")}
          className={clsx(
            "rounded-xl px-3 py-1 text-xs font-semibold tracking-wide transition-all flex items-center gap-1",
            assetClass === "AUTO"
              ? "bg-gradient-to-r from-brand-cobalt to-indigo-600 text-white shadow-sm"
              : "text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-900/60 hover:bg-slate-200 dark:hover:bg-white/[0.08]",
          )}
        >
          <Sparkles className="h-3 w-3" /> Auto-Detect
        </button>
        {ASSET_CLASS_ORDER.map((key) => {
          const meta = ASSET_CLASS_META[key];
          const active = assetClass === key;
          return (
            <button
              key={key}
              onClick={() => setAssetClass(key)}
              className={clsx(
                "rounded-xl px-3 py-1 text-xs font-semibold tracking-wide transition-all",
                active
                  ? "text-white shadow-sm"
                  : "text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-900/60 hover:bg-slate-200 dark:hover:bg-white/[0.08]",
              )}
              style={active ? { backgroundColor: meta.color } : undefined}
            >
              {meta.label}
            </button>
          );
        })}
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length > 0) {
            handleFiles(e.dataTransfer.files);
          }
        }}
        onClick={() => inputRef.current?.click()}
        className={clsx(
          "flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed py-8 px-4 cursor-pointer transition-all text-center",
          dragOver
            ? "border-brand-azure bg-brand-azure/10"
            : "border-border dark:border-border-dark hover:border-brand-cobalt/40 hover:bg-slate-50 dark:hover:bg-white/[0.02]",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              handleFiles(e.target.files);
            }
            e.target.value = "";
          }}
        />

        <div className="h-10 w-10 rounded-2xl bg-brand-cobalt/10 flex items-center justify-center text-brand-cobalt dark:text-brand-azure">
          <UploadCloud className="h-5 w-5" />
        </div>
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          Drag & drop <span className="font-bold underline text-brand-cobalt dark:text-brand-azure">.xlsx files</span>, or click to browse
        </p>
        <span className="text-[10px] font-medium text-slate-400">
          Target Schema:{" "}
          <strong className="text-slate-600 dark:text-slate-300">
            {assetClass === "AUTO" ? "Smart Auto-Detection" : ASSET_CLASS_META[assetClass].label}
          </strong>
        </span>
      </div>

      {items.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-border dark:border-border-dark">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Batch Queue ({items.length} file{items.length > 1 ? "s" : ""})
            </span>
            {activeCount === 0 && (
              <button
                onClick={clearAll}
                className="text-[11px] font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                Clear all
              </button>
            )}
          </div>

          <div className="max-h-48 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
            {items.map((it) => (
              <div
                key={it.id}
                className="flex items-start justify-between gap-2 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-xs"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="mt-0.5 shrink-0">
                    {it.status === "uploading" || it.status === "processing" ? (
                      <Loader2 className="h-4 w-4 text-brand-azure animate-spin" />
                    ) : it.status === "done" ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-500" />
                    )}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[180px]">
                        {it.fileName}
                      </p>
                      <span className="text-[10px] text-slate-400 shrink-0">{formatBytes(it.size)}</span>
                      {it.detectedAssetClass && (
                        <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 shrink-0">
                          {it.detectedAssetClass}
                        </span>
                      )}
                    </div>
                    {it.status === "uploading" && (
                      <p className="text-[11px] text-slate-400">Uploading workbook...</p>
                    )}
                    {it.status === "processing" && (
                      <p className="text-[11px] text-slate-400">Validating schema & committing rows...</p>
                    )}
                    {it.status === "done" && (
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                        {it.message}
                      </p>
                    )}
                    {it.status === "error" && (
                      <p className="text-[11px] text-red-500 font-medium leading-snug">{it.message}</p>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => removeItem(it.id)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                  title="Remove"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
