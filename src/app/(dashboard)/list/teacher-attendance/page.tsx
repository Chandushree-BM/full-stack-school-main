import FormContainer from "@/components/FormContainer";
import Pagination from "@/components/Pagination";
import Table from "@/components/Table";
import TableSearch from "@/components/TableSearch";
import prisma from "@/lib/prisma";
import { ITEM_PER_PAGE } from "@/lib/settings";
import { auth } from "@clerk/nextjs/server";
import Image from "next/image";

interface TeacherRow {
  id: string;
  name: string;
  surname: string;
  status: "Present" | "Absent" | "Not recorded";
  date: Date;
  attId?: number;
  attPresent?: boolean;
}

const TeacherAttendanceListPage = async ({
  searchParams,
}: {
  searchParams: { [key: string]: string | undefined };
}) => {
  const { userId, sessionClaims } = auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;

  // Only admins can access this page
  if (role !== "admin") {
    return (
      <div className="bg-white p-4 rounded-md m-4">You do not have access to this page.</div>
    );
  }

  const columns = [
    { header: "Teacher Name", accessor: "name" },
    { header: "Date", accessor: "date", className: "hidden md:table-cell" },
    { header: "Status", accessor: "status", className: "hidden lg:table-cell" },
    { header: "Actions", accessor: "action" },
  ];

  const renderRow = (item: TeacherRow) => (
    <tr key={item.id} className="border-b border-gray-200 even:bg-slate-50 text-sm hover:bg-lamaPurpleLight">
      <td className="p-4">
        <h3 className="font-semibold">{item.name} {item.surname}</h3>
      </td>
      <td className="hidden md:table-cell">
        {new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata" }).format(item.date)}
      </td>
      <td className="hidden lg:table-cell">
        <span className={`px-2 py-1 rounded-full text-xs ${
          item.status === "Present" ? "bg-green-100 text-green-800" :
          item.status === "Absent" ? "bg-red-100 text-red-800" : "bg-gray-100 text-gray-800"
        }`}>
          {item.status}
        </span>
      </td>
      <td>
        <div className="flex items-center gap-2">
          {item.attId ? (
            <FormContainer
              table="teacherAttendance"
              type="update"
              data={{ id: item.attId, date: item.date, teacherId: item.id, present: item.attPresent }}
            />
          ) : (
            <FormContainer
              table="teacherAttendance"
              type="create"
              data={{ date: item.date, teacherId: item.id, present: true }}
            />
          )}
        </div>
      </td>
    </tr>
  );

  const { page, ...queryParams } = searchParams;
  const p = page ? parseInt(page) : 1;

  // Date filter (default today IST)
  const dateParam = searchParams.date;
  const todayStr = new Date().toISOString().split("T")[0];
  const selectedDateStr = dateParam || todayStr;
  const startOfDay = new Date(selectedDateStr + "T00:00:00");
  const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

  // Search by name OR surname
  const whereCond: any = {};
  if (queryParams?.search) {
    const value = queryParams.search;
    if (value) {
      whereCond.OR = [
        { name: { contains: value, mode: "insensitive" } },
        { surname: { contains: value, mode: "insensitive" } },
      ];
    }
  }

  const [teachers, count] = await prisma.$transaction([
    prisma.teacher.findMany({
      where: whereCond,
      select: { id: true, name: true, surname: true },
      take: ITEM_PER_PAGE,
      skip: ITEM_PER_PAGE * (p - 1),
      orderBy: { name: "asc" },
    }),
    prisma.teacher.count({ where: whereCond }),
  ]);

  const teacherIds = teachers.map((t) => t.id);
  const todaysAtt: { id: number; present: boolean; teacherId: string }[] = teacherIds.length
    ? await (prisma as any).teacherAttendance.findMany({
        where: { teacherId: { in: teacherIds }, date: { gte: startOfDay, lt: endOfDay } },
        select: { id: true, present: true, teacherId: true },
      })
    : [];

  const attByTeacher = new Map<string, { id: number; present: boolean }>();
  todaysAtt.forEach((a: { id: number; present: boolean; teacherId: string }) =>
    attByTeacher.set(a.teacherId, { id: a.id, present: a.present })
  );

  const data: TeacherRow[] = teachers.map((t) => {
    const att = attByTeacher.get(t.id);
    return {
      id: t.id,
      name: t.name,
      surname: t.surname,
      status: att ? (att.present ? "Present" : "Absent") : "Not recorded",
      date: startOfDay,
      attId: att?.id,
      attPresent: att?.present,
    };
  });

  return (
    <div className="bg-white p-4 rounded-md flex-1 m-4 mt-0">
      {/* TOP */}
      <div className="flex items-center justify-between">
        <h1 className="hidden md:block text-lg font-semibold">Teacher Attendance</h1>
        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
          <TableSearch />
          <form className="flex items-center gap-2" method="get">
            <input type="date" name="date" defaultValue={selectedDateStr} className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm" />
            <button className="w-8 h-8 flex items-center justify-center rounded-full bg-lamaYellow" type="submit">
              <Image src="/filter.png" alt="" width={14} height={14} />
            </button>
          </form>
        </div>
      </div>

      {/* LIST */}
      <Table columns={columns} renderRow={renderRow} data={data} />
      {/* PAGINATION */}
      <Pagination page={p} count={count} />
    </div>
  );
};

export default TeacherAttendanceListPage;
