"use client";

import { useRef, useState } from "react";
import { FileText, UploadCloud, X } from "lucide-react";
import { Tooltip } from "@/components/ui";
import { cn } from "@/lib/utils";

export interface UploadDropzoneProps {
  /** e.g. ".csv,.txt" */
  accept: string;
  file: File | null;
  onFile: (file: File | null) => void;
  hint?: string;
  className?: string;
}

/** Click or drag-and-drop file picker (local only, nothing is sent anywhere). */
export function UploadDropzone({ accept, file, onFile, hint, className }: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  if (file) {
    return (
      <div className={cn("flex animate-rise-in items-center gap-3 rounded-xl border border-line bg-subtle p-4", className)}>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <FileText className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-fg">{file.name}</p>
          <p className="text-xs text-muted tabular-nums">{(file.size / 1024).toFixed(1)} KB</p>
        </div>
        <Tooltip content="Remove file">
          <button
            type="button"
            onClick={() => onFile(null)}
            aria-label="Remove file"
            className="rounded-lg p-1.5 text-faint transition-colors hover:bg-surface hover:text-fg"
          >
            <X className="size-4" />
          </button>
        </Tooltip>
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring",
        dragging ? "border-primary bg-primary-soft" : "border-line-strong bg-subtle/50 hover:border-primary/60 hover:bg-subtle",
        className,
      )}
    >
      <span className="flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary">
        <UploadCloud className="size-5" />
      </span>
      <p className="text-sm font-medium text-fg">
        Drop a file here or <span className="text-primary">browse</span>
      </p>
      <p className="text-xs text-muted">{hint ?? `Accepted: ${accept}`}</p>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          onFile(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
    </div>
  );
}
