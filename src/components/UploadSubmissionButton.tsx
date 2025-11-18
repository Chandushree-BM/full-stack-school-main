"use client";
import { useEffect, useState } from "react";

type Props = {
  kind: "assignment" | "exam";
  targetId: number;
};

type Submission = {
  id: number;
  status: "PENDING" | "GRADED";
  marks?: number | null;
  feedback?: string | null;
  pdfUrl: string;
};

export default function UploadSubmissionButton({ kind, targetId }: Props) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<Submission | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = async () => {
    try {
      const res = await fetch(`/api/submissions?kind=${kind}&page=1&pageSize=50`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const match = (data.items as Submission[]).find((s) =>
        kind === "assignment" ? (s as any).assignment?.id === targetId : (s as any).exam?.id === targetId
      );
      if (match) setStatus(match);
    } catch {}
  };

  useEffect(() => {
    loadStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, targetId]);

  const onChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    if (file.type !== "application/pdf") {
      setError("Please upload a PDF file");
      return;
    }
    const form = new FormData();
    form.set("kind", kind);
    form.set("id", String(targetId));
    form.set("file", file);
    setLoading(true);
    try {
      const res = await fetch("/api/submissions", { method: "POST", body: form });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || "Upload failed");
      }
      await loadStatus();
    } catch (err: any) {
      setError(err?.message || "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      {status ? (
        <div className="text-xs flex flex-col gap-1">
          <div>
            <span className="font-medium">Status:</span> {status.status}
          </div>
          {status.status === "GRADED" && (
            <div className="flex flex-col">
              <span>Marks: {status.marks}</span>
              {status.feedback && <span className="text-gray-600">Feedback: {status.feedback}</span>}
            </div>
          )}
          <div className="flex items-center gap-2">
            <a href={status.pdfUrl} target="_blank" className="text-blue-600 underline">View PDF</a>
            {status.status === "PENDING" && (
              <label className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-200 text-gray-800 cursor-pointer">
                <input type="file" accept="application/pdf" onChange={onChange} className="hidden" />
                {loading ? "Uploading..." : "Replace"}
              </label>
            )}
          </div>
        </div>
      ) : (
        <label className="inline-flex items-center gap-2 text-xs px-3 py-1 rounded-md bg-blue-600 text-white cursor-pointer">
          <input type="file" accept="application/pdf" onChange={onChange} className="hidden" />
          {loading ? "Uploading..." : "Upload PDF"}
        </label>
      )}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
