"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import InputField from "../InputField";
import { teacherAttendanceSchema, TeacherAttendanceSchema } from "@/lib/formValidationSchemas";
import { createTeacherAttendance, updateTeacherAttendance } from "@/lib/actions";
import { useFormState } from "react-dom";
import { Dispatch, SetStateAction, useEffect } from "react";
import { toast } from "react-toastify";
import { useRouter } from "next/navigation";

const TeacherAttendanceForm = ({
  type,
  data,
  setOpen,
  relatedData,
}: {
  type: "create" | "update";
  data?: any;
  setOpen: Dispatch<SetStateAction<boolean>>;
  relatedData?: any;
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TeacherAttendanceSchema>({
    resolver: zodResolver(teacherAttendanceSchema),
  });

  const [state, formAction] = useFormState(
    type === "create" ? createTeacherAttendance : updateTeacherAttendance,
    {
      success: false,
      error: false,
    }
  );

  const onSubmit = handleSubmit((data) => {
    formAction(data as any);
  });

  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      toast(`Teacher attendance has been ${type === "create" ? "marked" : "updated"}!`);
      setOpen(false);
      router.refresh();
    }
  }, [state, router, type, setOpen]);

  const { teachers } = relatedData || {};

  return (
    <form className="flex flex-col gap-8" onSubmit={onSubmit}>
      <h1 className="text-xl font-semibold">
        {type === "create" ? "Mark teacher attendance" : "Update teacher attendance"}
      </h1>

      <div className="flex justify-between flex-wrap gap-4">
        {(() => {
          // Compute a local YYYY-MM-DD string for default date, avoiding UTC shift
          const d = data?.date ? new Date(data.date) : new Date();
          const localYmd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          return (
            <InputField
              label="Date"
              name="date"
              defaultValue={localYmd}
              register={register}
              error={errors?.date}
              type="date"
            />
          );
        })()}

        {data && (
          <InputField
            label="Id"
            name="id"
            defaultValue={data?.id}
            register={register}
            error={errors?.id as any}
            hidden
          />
        )}

        <div className="flex flex-col gap-2 w-full md:w-1/3">
          <label className="text-xs text-gray-500">Teacher</label>
          <select
            className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm w-full"
            {...register("teacherId")}
            defaultValue={data?.teacherId}
          >
            <option value="">Select a teacher</option>
            {teachers && teachers.length > 0 ? (
              teachers.map((t: { id: string; name: string; surname: string }) => (
                <option value={t.id} key={t.id}>
                  {t.name} {t.surname}
                </option>
              ))
            ) : (
              <option value="" disabled>
                No teachers available
              </option>
            )}
          </select>
          {errors.teacherId?.message && (
            <p className="text-xs text-red-400">{errors.teacherId.message.toString()}</p>
          )}
        </div>

        <div className="flex flex-col gap-2 w-full md:w-1/3">
          <label className="text-xs text-gray-500">Status</label>
          <select
            className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm w-full"
            {...register("present")}
            defaultValue={data?.present ? "true" : "true"}
          >
            <option value="true">Present</option>
            <option value="false">Absent</option>
          </select>
          {errors.present?.message && (
            <p className="text-xs text-red-400">{errors.present.message.toString()}</p>
          )}
        </div>
      </div>

      {state.error && (
        <span className="text-red-500">Something went wrong!</span>
      )}
      <button className="bg-blue-400 text-white p-2 rounded-md">
        {type === "create" ? "Mark Attendance" : "Update"}
      </button>
    </form>
  );
};

export default TeacherAttendanceForm;
