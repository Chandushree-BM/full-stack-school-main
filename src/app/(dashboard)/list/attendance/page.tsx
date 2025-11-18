import FormContainer from "@/components/FormContainer";
import Pagination from "@/components/Pagination";
import Table from "@/components/Table";
import TableSearch from "@/components/TableSearch";
import prisma from "@/lib/prisma";
import { ITEM_PER_PAGE } from "@/lib/settings";
import { auth } from "@clerk/nextjs/server";
import Image from "next/image";

type StudentRow = {
  id: string;
  name: string;
  surname: string;
  className: string;
  classId?: number;
  status: "Present" | "Absent" | "Not recorded";
  date: Date;
  attId?: number;
  attLessonId?: number;
  attPresent?: boolean;
};

const AttendanceListPage = async ({
  searchParams,
}: {
  searchParams: { [key: string]: string | undefined };
}) => {
  const { userId, sessionClaims } = auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  const currentUserId = userId;
  // Resolve effective teacher DB id if available
  let teacherDbId: string | null = null;
  if (role === "teacher" && currentUserId) {
    const t = await prisma.teacher.findFirst({ where: { clerkId: currentUserId }, select: { id: true } });
    teacherDbId = t?.id || null;
  }

  const columns = [
    {
      header: "Student Name",
      accessor: "name",
    },
    {
      header: "Class",
      accessor: "class",
    },
    {
      header: "Date",
      accessor: "date",
      className: "hidden md:table-cell",
    },
    {
      header: "Status",
      accessor: "status",
      className: "hidden lg:table-cell",
    },
    ...((role === "teacher")
      ? [
          {
            header: "Actions",
            accessor: "action",
          },
        ]
      : []),
  ];

  const renderRow = (item: StudentRow) => (
    <tr
      key={item.id}
      className="border-b border-gray-200 even:bg-slate-50 text-sm hover:bg-lamaPurpleLight"
    >
      <td className="flex items-center gap-4 p-4">
        <div className="flex flex-col">
          <h3 className="font-semibold">
            {item.name} {item.surname}
          </h3>
        </div>
      </td>
      <td>{item.className}</td>
      <td className="hidden md:table-cell">
        {new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata" }).format(item.date)}
      </td>
      <td className="hidden lg:table-cell">
        <span
          className={`px-2 py-1 rounded-full text-xs ${
            item.status === "Present"
              ? "bg-green-100 text-green-800"
              : item.status === "Absent"
              ? "bg-red-100 text-red-800"
              : "bg-gray-100 text-gray-800"
          }`}
        >
          {item.status}
        </span>
      </td>
      {(role === "teacher") && (
        <td>
          <div className="flex items-center gap-2">
            {item.attId ? (
              <FormContainer
                table="attendance"
                type="update"
                data={{
                  id: item.attId,
                  date: item.date,
                  studentId: item.id,
                  lessonId: item.attLessonId,
                  present: item.attPresent,
                }}
              />
            ) : (
              <FormContainer
                table="attendance"
                type="create"
                data={{
                  date: item.date,
                  studentId: item.id,
                }}
              />
            )}
          </div>
        </td>
      )}
    </tr>
  );

  const { page, ...queryParams } = searchParams;

  const p = page ? parseInt(page) : 1;

  // Parse date filter (default to today)
  const dateParam = searchParams.date;
  const todayStr = new Date().toISOString().split("T")[0];
  const selectedDateStr = dateParam || todayStr;
  // Use local midnight for IST instead of UTC midnight
  const startOfDay = new Date(selectedDateStr + "T00:00:00");
  const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

  // URL PARAMS CONDITION (search by name OR surname)
  const studentWhere: any = {};

  // Optional class filter from query for admin card selection
  const selectedClassIdParam = searchParams.classId ? parseInt(searchParams.classId) : undefined;

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case "search":
            studentWhere.OR = [
              { name: { contains: value, mode: "insensitive" } },
              { surname: { contains: value, mode: "insensitive" } },
            ];
            break;
          default:
            break;
        }
      }
    }
  }

  // ROLE CONDITIONS
  if (role === "teacher") {
    studentWhere.class = {
      lessons: {
        some: {
          teacherId: (teacherDbId || currentUserId)!,
        },
      },
    };
  } else if (role === "student") {
    studentWhere.id = currentUserId!;
  } else if (role === "parent") {
    studentWhere.parentId = currentUserId!;
  } else if (role === "admin") {
    if (selectedClassIdParam) {
      studentWhere.classId = selectedClassIdParam;
    }
  }

  // For admin, also fetch classes for cards
  const [students, count, classes] = await prisma.$transaction([
    prisma.student.findMany({
      where: studentWhere,
      include: {
        class: true,
        attendances: {
          where: {
            date: {
              gte: startOfDay,
              lt: endOfDay,
            },
          },
          take: 1,
        },
      },
      take: ITEM_PER_PAGE,
      skip: ITEM_PER_PAGE * (p - 1),
    }),
    prisma.student.count({ where: studentWhere }),
    prisma.class.findMany({
      select: { id: true, name: true, _count: { select: { students: true } } },
      orderBy: { name: "asc" },
    }),
  ]);

  const data: StudentRow[] = students.map((s) => {
    const att = s.attendances[0];
    return {
      id: s.id,
      name: s.name,
      surname: s.surname,
      className: s.class?.name || "-",
      classId: s.class?.id,
      status: att ? (att.present ? "Present" : "Absent") : "Not recorded",
      date: startOfDay,
      attId: att?.id,
      attLessonId: att?.lessonId,
      attPresent: att?.present,
    };
  });

  return (
    <div className="bg-white p-4 rounded-md flex-1 m-4 mt-0">
      {/* TOP */}
      <div className="flex items-center justify-between">
        <h1 className="hidden md:block text-lg font-semibold">Attendance</h1>
        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
          <TableSearch />
          {/* Non-admins keep simple date filter form */}
          {role !== "admin" && (
            <form className="flex items-center gap-2" method="get">
              <input
                type="date"
                name="date"
                defaultValue={selectedDateStr}
                className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm"
              />
              <button className="w-8 h-8 flex items-center justify-center rounded-full bg-lamaYellow" type="submit" title="Apply date filter">
                <Image src="/filter.png" alt="" width={14} height={14} />
              </button>
            </form>
          )}
          {/* Removed top-level per-class CSV buttons to avoid confusion */}
          <div className="flex items-center gap-4 self-end">
             <button className="w-8 h-8 flex items-center justify-center rounded-full bg-lamaYellow">
              <Image src="/sort.png" alt="" width={14} height={14} />
            </button> 
          </div>
        </div>
      </div>

      {/* ADMIN: Class Cards */}
      {role === "admin" && (
        <form className="mt-4" method="get">
          {/* Unified admin form header: includes date filter so it's submitted with any card action */}
          <div className="mb-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <input
                type="date"
                name="date"
                defaultValue={selectedDateStr}
                className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm"
              />
              <button className="w-8 h-8 flex items-center justify-center rounded-full bg-lamaYellow" type="submit" title="Apply date filter">
                <Image src="/filter.png" alt="" width={14} height={14} />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {classes.map((c) => (
            <div
              key={c.id}
              className={`group relative overflow-hidden rounded-xl border bg-gradient-to-br from-white to-gray-50 shadow-sm transition-all duration-200 hover:shadow-md ${
                selectedClassIdParam === c.id ? 'ring-2 ring-lamaPurple' : 'ring-1 ring-gray-200'
              }`}
            >
              <div className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-base font-semibold tracking-tight">{c.name}</div>
                    <div className="mt-0.5 text-xs text-gray-500">{c._count.students} students</div>
                  </div>
                  <button
                    className="px-2.5 py-1.5 rounded-md text-xs font-medium bg-lamaYellow text-black shadow-sm hover:brightness-95 transition"
                    type="submit"
                    name="classId"
                    value={String(c.id)}
                    formAction={`/api/reports?type=attendance&format=csv`}
                    formTarget="_blank"
                    title={`Download ${c.name} CSV`}
                  >
                    Download CSV
                  </button>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="submit"
                    name="classId"
                    value={String(c.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                      selectedClassIdParam === c.id
                        ? 'bg-lamaPurple text-white shadow ring-2 ring-lamaPurple'
                        : 'bg-lamaPurple text-white hover:brightness-95'
                    }`}
                  >
                    {selectedClassIdParam === c.id ? 'Selected' : 'View Students'}
                  </button>
                  {selectedClassIdParam === c.id && (
                    <button
                      type="submit"
                      name="classId"
                      value=""
                      className="inline-flex items-center rounded-md px-2 py-1 text-xs text-gray-500 hover:text-gray-700"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <div className="pointer-events-none absolute inset-x-0 -bottom-8 h-16 bg-gradient-to-t from-lamaPurple/10 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
            </div>
          ))}
          </div>
        </form>
      )}
      {/* LIST */}
      {/* When admin: show table only if a class card is selected to avoid listing all classes at once */}
      {role !== "admin" || selectedClassIdParam ? (
        <Table columns={columns} renderRow={renderRow} data={data} />
      ) : (
        <div className="p-10 text-sm text-gray-600 border rounded-lg bg-white/60 text-center">
          Select a class card to view students and attendance for {selectedDateStr}.
        </div>
      )}
      {/* PAGINATION */}
      <Pagination page={p} count={count} />
    </div>
  );
};

export default AttendanceListPage;