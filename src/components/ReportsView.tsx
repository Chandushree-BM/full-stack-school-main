"use client";
import { useEffect, useMemo, useState } from "react";
import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  ResponsiveContainer,
} from "recharts";

type ReportType = "attendance" | "assignments" | "exams";

type PerStudentAttendance = {
  studentId: string;
  name: string;
  attendancePercent: number;
  present: number;
  total: number;
};

type PerStudentAssess = {
  studentId: string;
  name: string;
  submissions: number;
  graded: number;
  completionPercent: number;
  avgScore: number;
};

type ReportResponse = {
  perStudent: (PerStudentAttendance | PerStudentAssess)[];
  summary: any;
};

export default function ReportsView() {
  const [type, setType] = useState<ReportType>("attendance");
  const [classId, setClassId] = useState<string>("");
  const [subjectId, setSubjectId] = useState<string>("");
  const [start, setStart] = useState<string>("");
  const [end, setEnd] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ReportResponse | null>(null);

  const query = useMemo(() => {
    const p = new URLSearchParams();
    p.set("type", type);
    if (classId) p.set("classId", classId);
    if (subjectId) p.set("subjectId", subjectId);
    if (start) p.set("start", start);
    if (end) p.set("end", end);
    p.set("format", "json");
    return p.toString();
  }, [type, classId, subjectId, start, end]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/reports?${query}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load report");
      const j = await res.json();
      setData(j);
    } catch (e: any) {
      setError(e?.message || "Failed to load report");
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const exportUrl = (format: "csv") => {
    const p = new URLSearchParams(query);
    p.set("format", format);
    return `/api/reports?${p.toString()}`;
  };

  const chartData = useMemo(() => {
    if (!data) return [] as any[];
    if (type === "attendance") {
      return (data.perStudent as PerStudentAttendance[]).map((r) => ({ name: r.name, value: r.attendancePercent }));
    } else {
      return (data.perStudent as PerStudentAssess[]).map((r) => ({ name: r.name, value: r.avgScore }));
    }
  }, [data, type]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col">
          <label className="text-xs">Type</label>
          <select value={type} onChange={(e) => setType(e.target.value as ReportType)} className="border rounded px-2 py-1 text-sm">
            <option value="attendance">Attendance</option>
            <option value="assignments">Assignments</option>
            <option value="exams">Exams</option>
          </select>
        </div>
        <div className="flex flex-col">
          <label className="text-xs">Class ID</label>
          <input value={classId} onChange={(e) => setClassId(e.target.value)} className="border rounded px-2 py-1 text-sm" placeholder="e.g. 1" />
        </div>
        <div className="flex flex-col">
          <label className="text-xs">Subject ID</label>
          <input value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="border rounded px-2 py-1 text-sm" placeholder="e.g. 1" />
        </div>
        <div className="flex flex-col">
          <label className="text-xs">Start</label>
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="border rounded px-2 py-1 text-sm" />
        </div>
        <div className="flex flex-col">
          <label className="text-xs">End</label>
          <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="border rounded px-2 py-1 text-sm" />
        </div>
        <button onClick={load} className="h-8 px-3 rounded bg-gray-200 text-sm">Apply</button>
        <a href={exportUrl("csv")} className="h-8 px-3 rounded bg-lamaYellow text-sm flex items-center">Export CSV</a>
      </div>

      {loading && <div className="text-sm text-gray-500">Loading...</div>}
      {error && <div className="text-sm text-red-600">{error}</div>}

      {data && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {type === "attendance" ? (
              <>
                <div className="bg-white p-4 rounded">
                  <div className="text-xs text-gray-500">Overall Attendance %</div>
                  <div className="text-2xl font-semibold">{data.summary.overallAttendancePercent}%</div>
                </div>
                <div className="bg-white p-4 rounded">
                  <div className="text-xs text-gray-500">Total Sessions</div>
                  <div className="text-2xl font-semibold">{data.summary.totalSessions}</div>
                </div>
                <div className="bg-white p-4 rounded">
                  <div className="text-xs text-gray-500">Students</div>
                  <div className="text-2xl font-semibold">{data.summary.studentsCount}</div>
                </div>
              </>
            ) : (
              <>
                <div className="bg-white p-4 rounded">
                  <div className="text-xs text-gray-500">Completion %</div>
                  <div className="text-2xl font-semibold">{data.summary.completionPercent}%</div>
                </div>
                <div className="bg-white p-4 rounded">
                  <div className="text-xs text-gray-500">Total Submissions</div>
                  <div className="text-2xl font-semibold">{data.summary.totalSubmissions}</div>
                </div>
                <div className="bg-white p-4 rounded">
                  <div className="text-xs text-gray-500">Avg Score</div>
                  <div className="text-2xl font-semibold">{data.summary.avgScore}</div>
                </div>
              </>
            )}
          </div>

          <div className="bg-white p-4 rounded h-80">
            <ResponsiveContainer width="100%" height="100%">
              {type === "attendance" ? (
                <LineChart data={chartData}>
                  <CartesianGrid stroke="#f0f0f0" />
                  <XAxis dataKey="name" hide />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Line type="monotone" dataKey="value" stroke="#8884d8" strokeWidth={2} />
                </LineChart>
              ) : (
                <BarChart data={chartData}>
                  <CartesianGrid stroke="#f0f0f0" />
                  <XAxis dataKey="name" hide />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#82ca9d" />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          <div className="bg-white p-4 rounded overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left border-b">
                  <th className="p-2">Student</th>
                  {type === "attendance" ? (
                    <>
                      <th className="p-2">Present</th>
                      <th className="p-2">Total</th>
                      <th className="p-2">Attendance %</th>
                    </>
                  ) : (
                    <>
                      <th className="p-2">Submissions</th>
                      <th className="p-2">Graded</th>
                      <th className="p-2">Completion %</th>
                      <th className="p-2">Avg Score</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {data.perStudent.map((row: any) => (
                  <tr key={row.studentId} className="border-b">
                    <td className="p-2">{row.name}</td>
                    {type === "attendance" ? (
                      <>
                        <td className="p-2">{row.present}</td>
                        <td className="p-2">{row.total}</td>
                        <td className="p-2">{row.attendancePercent}%</td>
                      </>
                    ) : (
                      <>
                        <td className="p-2">{row.submissions}</td>
                        <td className="p-2">{row.graded}</td>
                        <td className="p-2">{row.completionPercent}%</td>
                        <td className="p-2">{row.avgScore}%</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
