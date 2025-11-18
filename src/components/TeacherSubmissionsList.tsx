"use client";
import { useEffect, useMemo, useState } from "react";

type Submission = {
  id: number;
  status: "PENDING" | "GRADED";
  marks?: number | null;
  feedback?: string | null;
  pdfUrl: string;
  createdAt: string;
  student: { id: string; name: string; surname: string };
  assignment?: { id: number; title: string; maxMarks?: number } | null;
  exam?: { id: number; title: string; maxMarks?: number } | null;
};

export default function TeacherSubmissionsList() {
  const [items, setItems] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [assignmentId, setAssignmentId] = useState<string | null>(null);
  const [examId, setExamId] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(null);

  // Capture query params on mount
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const a = sp.get("assignmentId");
      const e = sp.get("examId");
      const k = sp.get("kind");
      if (a) setAssignmentId(a);
      if (e) setExamId(e);
      if (k) setKind(k);
    } finally {
      setInitialized(true);
    }
  }, []);

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (status) p.set("status", status);
    if (kind) p.set("kind", kind);
    if (assignmentId) p.set("assignmentId", assignmentId);
    if (examId) p.set("examId", examId);
    p.set("page", "1");
    p.set("pageSize", "50");
    return p.toString();
  }, [status, kind, assignmentId, examId]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/submissions?${query}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load submissions");
      const data = await res.json();
      setItems(data.items);
    } catch (e: any) {
      setError(e?.message || "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialized) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, initialized]);

  const grade = async (id: number, marks: number, feedback: string) => {
    try {
      const res = await fetch(`/api/submissions/grade`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, marks, feedback }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({} as any));
        if (res.status === 409) throw new Error("This submission is already graded.");
        throw new Error(err?.error || "Failed to grade");
      }
      await load();
    } catch (e: any) {
      alert(e?.message || "Failed to grade");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="border rounded px-2 py-1 text-sm"
        >
          <option value="">All</option>
          <option value="PENDING">Pending</option>
          <option value="GRADED">Graded</option>
        </select>
        <button onClick={load} className="px-3 py-1 text-sm rounded bg-gray-200">Refresh</button>
      </div>

      {loading && <div className="text-sm text-gray-500">Loading...</div>}
      {error && <div className="text-sm text-red-600">{error}</div>}

      {!loading && items.length === 0 && (
        <div className="text-sm text-gray-500">No submissions</div>
      )}

      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left border-b">
              <th className="p-2">Student</th>
              <th className="p-2">Type</th>
              <th className="p-2">Title</th>
              <th className="p-2">Submitted</th>
              <th className="p-2">Status</th>
              <th className="p-2">PDF</th>
              <th className="p-2">Grade</th>
            </tr>
          </thead>
          <tbody>
            {items.map((s) => (
              <tr key={s.id} className="border-b hover:bg-gray-50">
                <td className="p-2">{s.student.name} {s.student.surname}</td>
                <td className="p-2">{s.assignment ? "Assignment" : "Exam"}</td>
                <td className="p-2">{s.assignment?.title || s.exam?.title}</td>
                <td className="p-2">{new Date(s.createdAt).toLocaleString()}</td>
                <td className="p-2">{s.status}</td>
                <td className="p-2">
                  <a href={s.pdfUrl} target="_blank" className="text-blue-600 underline">View</a>
                </td>
                <td className="p-2">
                  <GradeForm
                    id={s.id}
                    defaultMarks={s.marks ?? undefined}
                    defaultFeedback={s.feedback ?? ""}
                    disabled={false}
                    onSubmit={grade}
                    maxMarks={s.assignment?.maxMarks ?? s.exam?.maxMarks ?? 100}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function GradeForm({ id, defaultMarks, defaultFeedback, disabled, onSubmit, maxMarks }: {
  id: number;
  defaultMarks?: number;
  defaultFeedback?: string;
  disabled?: boolean;
  onSubmit: (id: number, marks: number, feedback: string) => Promise<void>;
  maxMarks: number;
}) {
  const [marks, setMarks] = useState<number | "">(defaultMarks ?? "");
  const [feedback, setFeedback] = useState<string>(defaultFeedback ?? "");
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="flex items-center gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (marks === "") return;
        setBusy(true);
        try {
          await onSubmit(id, Number(marks), feedback);
        } finally {
          setBusy(false);
        }
      }}
    >
      <input
        type="number"
        className="w-16 border rounded px-2 py-1"
        placeholder={`0-${maxMarks}`}
        value={marks}
        min={0}
        max={maxMarks}
        onChange={(e) => {
          const val = e.target.value === "" ? "" : Number(e.target.value);
          if (val === "") return setMarks("");
          if (Number.isNaN(val)) return;
          if (val > maxMarks) return; // block client-side
          setMarks(val);
        }}
        disabled={disabled}
      />
      <span className="text-xs text-gray-500">/ {maxMarks}</span>
      <input
        type="text"
        className="border rounded px-2 py-1"
        placeholder="Feedback"
        value={feedback}
        onChange={(e) => setFeedback(e.target.value)}
        disabled={disabled}
      />
      <button
        type="submit"
        className={`px-3 py-1 rounded text-white ${disabled ? "bg-gray-400" : "bg-green-600"}`}
        disabled={disabled || busy || marks === ""}
      >
        {disabled ? "Graded" : busy ? "Saving..." : "Save"}
      </button>
    </form>
  );
}
