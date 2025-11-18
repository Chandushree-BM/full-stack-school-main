import FormContainer from "@/components/FormContainer";
import Pagination from "@/components/Pagination";
import Table from "@/components/Table";
import TableSearch from "@/components/TableSearch";
import prisma from "@/lib/prisma";
import { ITEM_PER_PAGE } from "@/lib/settings";
import { Prisma } from "@prisma/client";
import Image from "next/image";

import { auth } from "@clerk/nextjs/server";

type ResultList = {
  id: number;
  title: string;
  studentName: string;
  studentSurname: string;
  teacherName: string;
  teacherSurname: string;
  score: number;
  className: string;
  startTime: Date;
};


const ResultListPage = async ({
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
    header: "Title",
    accessor: "title",
  },
  {
    header: "Student",
    accessor: "student",
  },
  {
    header: "Score",
    accessor: "score",
    className: "hidden md:table-cell",
  },
  {
    header: "Teacher",
    accessor: "teacher",
    className: "hidden md:table-cell",
  },
  {
    header: "Class",
    accessor: "class",
    className: "hidden md:table-cell",
  },
  {
    header: "Date",
    accessor: "date",
    className: "hidden md:table-cell",
  },
  ...(role === "teacher"
    ? [
        {
          header: "Actions",
          accessor: "action",
        },
      ]
    : []),
];

const renderRow = (item: ResultList) => (
  <tr
    key={item.id}
    className="border-b border-gray-200 even:bg-slate-50 text-sm hover:bg-lamaPurpleLight"
  >
    <td className="flex items-center gap-4 p-4">{item.title}</td>
    <td>{item.studentName + " " + item.studentName}</td>
    <td className="hidden md:table-cell">{item.score}</td>
    <td className="hidden md:table-cell">
      {item.teacherName + " " + item.teacherSurname}
    </td>
    <td className="hidden md:table-cell">{item.className}</td>
    <td className="hidden md:table-cell">
      {new Intl.DateTimeFormat("en-US").format(item.startTime)}
    </td>
    <td>
      <div className="flex items-center gap-2">
        {(role === "teacher") && (
          <>
            <FormContainer table="result" type="update" data={item} />
            <FormContainer table="result" type="delete" id={item.id} />
          </>
        )}
      </div>
    </td>
  </tr>
);

  const { page, ...queryParams } = searchParams;
  const selectedClassIdParam = searchParams.classId ? parseInt(searchParams.classId) : undefined;

  const p = page ? parseInt(page) : 1;
  const dateFilter = searchParams.date; // YYYY-MM-DD

  // URL PARAMS CONDITION

  const query: Prisma.ResultWhereInput = {};

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case "studentId":
            query.studentId = value;
            break;
          case "search":
            query.OR = [
              { exam: { title: { contains: value, mode: "insensitive" } } },
              { student: { name: { contains: value, mode: "insensitive" } } },
            ];
            break;
          case "date": {
            const ds = value;
            if (ds) {
              const s = new Date(ds + "T00:00:00");
              const e = new Date(s.getTime() + 24 * 60 * 60 * 1000);
              query.OR = [
                { exam: { startTime: { gte: s, lt: e } } },
                { assignment: { startDate: { gte: s, lt: e } } },
              ];
            }
            break;
          }
          default:
            break;
        }
      }
    }
  }

  // Apply class filter across both exam and assignment via AND
  if (selectedClassIdParam) {
    (query.AND as any) = [
      {
        OR: [
          { exam: { lesson: { classId: selectedClassIdParam } } },
          { assignment: { lesson: { classId: selectedClassIdParam } } },
        ],
      },
    ];
  }

  // ROLE CONDITIONS

  switch (role) {
    case "admin":
      break;
    case "teacher":
      query.OR = [
        { exam: { lesson: { teacherId: (teacherDbId || currentUserId)! } } },
        { assignment: { lesson: { teacherId: (teacherDbId || currentUserId)! } } },
      ];
      break;

    case "student":
      {
        const student = await prisma.student.findFirst({ where: { clerkId: currentUserId! }, select: { id: true } });
        query.studentId = student?.id || currentUserId!;
      }
      break;

    case "parent":
      query.student = {
        parentId: currentUserId!,
      };
      break;
    default:
      break;
  }

  const [dataRes, count, classes] = await prisma.$transaction([
    prisma.result.findMany({
      where: query,
      include: {
        student: { select: { name: true, surname: true } },
        exam: {
          include: {
            lesson: {
              select: {
                class: { select: { name: true } },
                teacher: { select: { name: true, surname: true } },
              },
            },
          },
        },
        assignment: {
          include: {
            lesson: {
              select: {
                class: { select: { name: true } },
                teacher: { select: { name: true, surname: true } },
              },
            },
          },
        },
      },
      take: ITEM_PER_PAGE,
      skip: ITEM_PER_PAGE * (p - 1),
    }),
    prisma.result.count({ where: query }),
    prisma.class.findMany({ select: { id: true, name: true, _count: { select: { students: true } } }, orderBy: { name: "asc" } }),
  ]);

  let data = dataRes.map((item) => {
    const assessment = item.exam || item.assignment;

    if (!assessment) return null;

    const isExam = "startTime" in assessment;

    return {
      id: item.id,
      title: assessment.title,
      studentName: item.student.name,
      studentSurname: item.student.surname,
      teacherName: assessment.lesson.teacher.name,
      teacherSurname: assessment.lesson.teacher.surname,
      score: item.score,
      className: assessment.lesson.class.name,
      startTime: isExam ? assessment.startTime : assessment.startDate,
    };
  });

  // Fallback: if no Result rows, also surface graded submissions as results
  if (data.filter(Boolean).length === 0) {
    const subWhere: any = { status: 'GRADED' };
    if (role === 'teacher') subWhere.teacherId = (teacherDbId || currentUserId)!;
    if (role === 'student') {
      const stud = await prisma.student.findFirst({ where: { clerkId: currentUserId! }, select: { id: true } });
      subWhere.studentId = stud?.id || currentUserId!;
    }
    // Apply optional date filter
    if (dateFilter) {
      const s = new Date(dateFilter + 'T00:00:00');
      const e = new Date(s.getTime() + 24 * 60 * 60 * 1000);
      subWhere.createdAt = { gte: s, lt: e };
    }
    const gradedSubs = await prisma.submission.findMany({
      where: subWhere,
      include: {
        student: { select: { name: true, surname: true } },
        assignment: { include: { lesson: { select: { class: { select: { name: true } }, teacher: { select: { name: true, surname: true } } } } } },
        exam: { include: { lesson: { select: { class: { select: { name: true } }, teacher: { select: { name: true, surname: true } } } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: ITEM_PER_PAGE,
      skip: ITEM_PER_PAGE * (p - 1),
    });
    data = gradedSubs.map((s) => {
      const assessment: any = s.exam || s.assignment;
      if (!assessment) return null;
      const isExam = 'startTime' in assessment;
      return {
        id: s.id,
        title: assessment.title,
        studentName: s.student.name,
        studentSurname: s.student.surname,
        teacherName: assessment.lesson.teacher.name,
        teacherSurname: assessment.lesson.teacher.surname,
        score: s.marks ?? 0,
        className: assessment.lesson.class.name,
        startTime: isExam ? assessment.startTime : assessment.startDate,
      };
    });
  }

  return (
    <div className="bg-white p-4 rounded-md flex-1 m-4 mt-0">
      {/* TOP */}
      <div className="flex items-center justify-between">
        <h1 className="hidden md:block text-lg font-semibold">All Results</h1>
        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
          <TableSearch />
          <div className="flex items-center gap-4 self-end">
            <form className="flex items-center gap-2" method="get">
              <input
                type="date"
                name="date"
                defaultValue={dateFilter}
                className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm"
              />
              <button className="w-8 h-8 flex items-center justify-center rounded-full bg-lamaYellow" type="submit">
                <Image src="/filter.png" alt="" width={14} height={14} />
              </button>
            </form>
            {/* Per-date exports for assignments and exams (CSV only) */}
            <div className="flex items-center gap-2">
              <a
                href={`/api/reports?type=assignments${dateFilter ? `&date=${dateFilter}` : ''}&format=csv`}
                target="_blank"
                className="px-2 py-1 rounded-md text-xs bg-lamaYellow text-black"
                title="Assignments CSV (date)"
              >
                Assign CSV
              </a>
              <a
                href={`/api/reports?type=exams${dateFilter ? `&date=${dateFilter}` : ''}&format=csv`}
                target="_blank"
                className="px-2 py-1 rounded-md text-xs bg-lamaYellow text-black"
                title="Exams CSV (date)"
              >
                Exams CSV
              </a>
            </div>
            <button className="w-8 h-8 flex items-center justify-center rounded-full bg-lamaYellow">
              <Image src="/filter.png" alt="" width={14} height={14} />
            </button>
            <button className="w-8 h-8 flex items-center justify-center rounded-full bg-lamaYellow">
              <Image src="/sort.png" alt="" width={14} height={14} />
            </button>
            {(role === "teacher") && (
              <FormContainer table="result" type="create" />
            )}
          </div>
        </div>
      </div>
      {/* ADMIN: Class Cards */}
      {role === "admin" && (
        <form className="mt-4" method="get">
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
                      className="px-2.5 py-1.5 rounded-md text-xs font-medium bg-lamaPurple text-white shadow-sm hover:brightness-95 transition"
                      type="submit"
                      name="classId"
                      value={String(c.id)}
                      title={`Filter results for ${c.name}`}
                    >
                      View
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </form>
      )}
      {/* LIST */}
      {data.filter(Boolean).length === 0 ? (
        <div className="p-6 text-sm text-gray-500">No results{dateFilter ? ` for ${dateFilter}` : ''}.</div>
      ) : (
        <Table columns={columns} renderRow={renderRow} data={data} />
      )}
      {/* PAGINATION */}
      <Pagination page={p} count={count} />
    </div>
  );
};

export default ResultListPage;
