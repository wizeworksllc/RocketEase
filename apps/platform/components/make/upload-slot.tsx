"use client";

/*
 * Drop or pick ONE file right here; it goes to the library like any upload
 * and hands back its id. No trip to Content, no picking a file by its name.
 */
import { useEffect, useState } from "react";
import { useUploads } from "@/components/library/use-uploads";

type Props = { workspaceId: string; id: string; label: string; hint: string; accept: string; onDone: (assetId: string | null) => void };

export function UploadSlot({ workspaceId, id, label, hint, accept, onDone }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const { uploads, uploadFiles } = useUploads(workspaceId, (assetId) => onDone(assetId));
  const last = uploads.at(-1);

  useEffect(() => {
    if (!file?.type.startsWith("image/")) return setPreview(null);
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const take = (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    setFile(f);
    onDone(null);
    void uploadFiles([f]);
  };
  const status = last?.status === "error" ? `Upload failed: ${last.error ?? "try again"}` : last?.status === "uploading" ? `Uploading… ${Math.round((last.progress ?? 0) * 100)}%` : file ? `${file.name} · uploaded` : hint;

  return (
    <label
      htmlFor={id}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); take(e.dataTransfer.files); }}
      className="flex min-h-28 cursor-pointer items-center gap-3 rounded-box border border-dashed border-base-300 p-3 hover:border-base-content/40"
    >
      {preview ? <img src={preview} alt="" className="h-24 w-16 rounded-field object-cover" /> : <span aria-hidden="true" className="flex h-24 w-16 items-center justify-center rounded-field bg-base-200 text-xl">+</span>}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-semibold">{file ? "Replace" : label}</span>
        <span className={`text-sm ${last?.status === "error" ? "text-error" : "text-secondary"}`} aria-live="polite">{status}</span>
      </span>
      <input id={id} type="file" accept={accept} className="sr-only" onChange={(e) => take(e.target.files)} />
    </label>
  );
}
