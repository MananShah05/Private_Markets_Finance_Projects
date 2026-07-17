"use client";

import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { UploadCloud, Loader2, CheckCircle2, XCircle } from "lucide-react";
import clsx from "clsx";
import { api } from "@/lib/api";
import { ASSET_CLASS_META, ASSET_CLASS_ORDER } from "@/lib/assetClassMeta";
import type { AssetClassKey } from "@/lib/types";

type UploadState = "idle" | "uploading" | "processing" | "done" | "error";

export function UploadWidget() {
  const queryClient = useQueryClient();
  const [assetClass, setAssetClass] = useState<AssetClassKey>("REAL_ESTATE");
  const [state, setState] = useState<UploadState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.name.toLowerCase().endsWith(".xlsx")) {
        setState("error");
        setMessage("Only .xlsx files are accepted.");
        return;
      }
      setState("uploading");
      setMessage(null);
      try {
        const slug = ASSET_CLASS_META[assetClass].slug;
        const { jobId } = await api.uploadFile(slug, file);
        setState("processing");

        // Poll job status until it reaches a terminal state, then invalidate
        // affected queries so the dashboard reflects new data automatically.
        const poll = async () => {
          const job = await api.ingestionJob(jobId);
          if (job.status === "COMPLETED" || job.status === "COMPLETED_WITH_ERRORS") {
            setState("done");
            setMessage(`${job.validRows} of ${job.totalRows} rows ingested.`);
            queryClient.invalidateQueries();
          } else if (job.status === "FAILED") {
            setState("error");
            setMessage(job.errorMessage ?? "Ingestion failed.");
          } else {
            setTimeout(poll, 1200);
          }
        };
        poll();
      } catch (err) {
        setState("error");
        setMessage((err as Error).message);
      }
    },
    [assetClass, queryClient],
  );

  return (
    <div className="rounded-2xl border border-border dark:border-border-dark bg-panel dark:bg-panel-dark p-5 shadow-card">
      <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100 mb-3">Upload Daily File</h3>

      <div className="flex flex-wrap gap-1.5 mb-4">
        {ASSET_CLASS_ORDER.map((key) => {
          const meta = ASSET_CLASS_META[key];
          const active = assetClass === key;
          return (
            <button
              key={key}
              onClick={() => setAssetClass(key)}
              className={clsx(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                active ? "text-white" : "text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-white/[0.05]",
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
          const file = e.dataTransfer.files[0];
          if (file) handleFile(file);
        }}
        onClick={() => inputRef.current?.click()}
        className={clsx(
          "flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed py-10 cursor-pointer transition-colors",
          dragOver ? "border-accent bg-accent-soft dark:bg-accent/10" : "border-border dark:border-border-dark hover:bg-gray-50 dark:hover:bg-white/[0.03]",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = "";
          }}
        />

        {state === "uploading" || state === "processing" ? (
          <>
            <Loader2 className="h-6 w-6 text-accent animate-spin" />
            <p className="text-sm text-gray-500">{state === "uploading" ? "Uploading..." : "Validating & committing..."}</p>
          </>
        ) : state === "done" ? (
          <>
            <CheckCircle2 className="h-6 w-6 text-emerald-500" />
            <p className="text-sm text-emerald-600">{message}</p>
          </>
        ) : state === "error" ? (
          <>
            <XCircle className="h-6 w-6 text-red-500" />
            <p className="text-sm text-red-500">{message}</p>
          </>
        ) : (
          <>
            <UploadCloud className="h-6 w-6 text-gray-400" />
            <p className="text-sm text-gray-500">Drag & drop a .xlsx file, or click to browse</p>
            <p className="text-xs text-gray-400">Selected: {ASSET_CLASS_META[assetClass].label}</p>
          </>
        )}
      </div>
    </div>
  );
}
