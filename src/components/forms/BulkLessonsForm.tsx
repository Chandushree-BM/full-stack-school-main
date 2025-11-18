"use client";

import { useFormState } from "react-dom";
import { createRecurringLessons } from "@/lib/actions";
import { toast } from "react-toastify";
import { useEffect } from "react";

export default function BulkLessonsForm({ relatedData }: { relatedData: { classes: { id: number; name: string }[]; teachers: { id: string; name: string; surname: string }[]; subjects: { id: number; name: string }[] } }) {
  const [state, formAction] = useFormState(createRecurringLessons as any, {
    success: false,
    error: false,
    message: "",
  } as any);

  useEffect(() => {
    if ((state as any)?.success) {
      const created = (state as any).createdCount ?? 0;
      const conflicts: string[] = (state as any).conflicts || [];
      toast(`Created ${created} lessons${conflicts.length ? `, ${conflicts.length} conflicts` : ""}`);
    } else if ((state as any)?.error && (state as any)?.message) {
      toast.error((state as any).message);
    }
  }, [state]);

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">Bulk Create Weekly Lessons</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <label className="text-xs text-gray-500">Class</label>
          <select name="classId" className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm" required>
            <option value="">Select a class</option>
            {relatedData.classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs text-gray-500">Teacher</label>
          <select name="teacherId" className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm" required>
            <option value="">Select a teacher</option>
            {relatedData.teachers.map((t) => (
              <option key={t.id} value={t.id}>{t.name} {t.surname}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs text-gray-500">Subject</label>
          <select name="subjectId" className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm" required>
            <option value="">Select a subject</option>
            {relatedData.subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs text-gray-500">Weekdays</label>
          <div className="flex flex-wrap gap-2 text-sm">
            {[
              "MONDAY",
              "TUESDAY",
              "WEDNESDAY",
              "THURSDAY",
              "FRIDAY",
            ].map((d) => (
              <label key={d} className="flex items-center gap-2">
                <input type="checkbox" name="weekdays" value={d} /> {d.slice(0,1)+d.slice(1).toLowerCase()}
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs text-gray-500">Start Date</label>
          <input type="date" name="startDate" className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm" required />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs text-gray-500">End Date</label>
          <input type="date" name="endDate" className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm" required />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs text-gray-500">Start Time</label>
          <input type="time" name="startTime" className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm" required />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs text-gray-500">End Time</label>
          <input type="time" name="endTime" className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm" required />
        </div>
      </div>

      {(state as any)?.conflicts?.length ? (
        <div className="text-xs text-red-500">
          Conflicts:
          <ul className="list-disc ml-4">
            {(state as any).conflicts.map((c: string, i: number) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {(state as any)?.message && (state as any).error && (
        <span className="text-red-500 text-sm">{(state as any).message}</span>
      )}

      <button className="bg-blue-500 text-white p-2 rounded-md w-max">Create Lessons</button>
    </form>
  );
}
