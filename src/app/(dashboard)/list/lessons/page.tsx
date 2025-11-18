import FormContainer from "@/components/FormContainer";
import Pagination from "@/components/Pagination";
import Table from "@/components/Table";
import TableSearch from "@/components/TableSearch";
import prisma from "@/lib/prisma";
import { ITEM_PER_PAGE } from "@/lib/settings";
import { Class, Lesson, Prisma, Subject, Teacher } from "@prisma/client";
import Image from "next/image";
import { auth } from "@clerk/nextjs/server";
import Link from "next/link";

type LessonList = Lesson & { subject: Subject } & { class: Class } & {
  teacher: Teacher;
};


const LessonListPage = async ({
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
// Resolve student DB id for student role
let studentDbId: string | null = null;
if (role === "student" && currentUserId) {
  const s = await prisma.student.findFirst({ where: { clerkId: currentUserId }, select: { id: true } });
  studentDbId = s?.id || null;
}


const columns = [
  {
    header: "Subject Name",
    accessor: "name",
  },
  {
    header: "Class",
    accessor: "class",
  },
  {
    header: "Teacher",
    accessor: "teacher",
    className: "hidden md:table-cell",
  },
  ...(role === "admin"
    ? [
        {
          header: "Actions",
          accessor: "action",
        },
      ]
    : []),
];

const renderRow = (item: LessonList) => (
  <tr
    key={item.id}
    className="border-b border-gray-200 even:bg-slate-50 text-sm hover:bg-lamaPurpleLight"
  >
    <td className="flex items-center gap-4 p-4">{item.subject.name}</td>
    <td>{item.class.name}</td>
    <td className="hidden md:table-cell">
      {item.teacher.name + " " + item.teacher.surname}
    </td>
    <td>
      <div className="flex items-center gap-2">
        {role === "admin" && (
          <>
            <FormContainer table="lesson" type="update" data={item} />
            <FormContainer table="lesson" type="delete" id={item.id} />
          </>
        )}
      </div>
    </td>
  </tr>
);

  const { page, ...queryParams } = searchParams;
  const selectedClassIdParam = searchParams.classId ? parseInt(searchParams.classId) : undefined;

  const p = page ? parseInt(page) : 1;

  // URL PARAMS CONDITION

  const query: Prisma.LessonWhereInput = {};

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case "classId":
            query.classId = parseInt(value);
            break;
          case "teacherId":
            query.teacherId = value;
            break;
          case "search":
            query.OR = [
              { subject: { name: { contains: value, mode: "insensitive" } } },
              { teacher: { name: { contains: value, mode: "insensitive" } } },
            ];
            break;
          default:
            break;
        }
      }
    }
  }

  // ROLE CONDITIONS: scope schedules
  if (role === "teacher") {
    query.teacherId = (teacherDbId || currentUserId)!;
  } else if (role === "student") {
    query.class = { students: { some: { id: (studentDbId || currentUserId)! } } } as any;
  } else if (role === "parent") {
    query.class = { students: { some: { parentId: currentUserId! } } } as any;
  }

  // Admin: fetch classes for cards
  const [data, count, classes] = await prisma.$transaction([
    prisma.lesson.findMany({
      where: query,
      include: {
        subject: { select: { name: true } },
        class: { select: { name: true } },
        teacher: { select: { name: true, surname: true } },
      },
      take: ITEM_PER_PAGE,
      skip: ITEM_PER_PAGE * (p - 1),
    }),
    prisma.lesson.count({ where: query }),
    prisma.class.findMany({ select: { id: true, name: true, _count: { select: { students: true } } }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="bg-white p-4 rounded-md flex-1 m-4 mt-0">
      {/* TOP */}
      <div className="flex items-center justify-between">
        <h1 className="hidden md:block text-lg font-semibold">All Lessons</h1>
        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
          <TableSearch />
          <div className="flex items-center gap-4 self-end">
            <button className="w-8 h-8 flex items-center justify-center rounded-full bg-lamaYellow">
              <Image src="/filter.png" alt="" width={14} height={14} />
            </button>
            <button className="w-8 h-8 flex items-center justify-center rounded-full bg-lamaYellow">
              <Image src="/sort.png" alt="" width={14} height={14} />
            </button>
            {role === "admin" && (
              <>
                <FormContainer table="lesson" type="create" />
                <Link href="/list/lessons/bulk">
                  <button className="px-3 h-8 flex items-center justify-center rounded-md bg-blue-500 text-white text-sm">
                    Bulk Create
                  </button>
                </Link>
              </>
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
                      title={`View lessons for ${c.name}`}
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
      <Table columns={columns} renderRow={renderRow} data={data} />
      {/* PAGINATION */}
      <Pagination page={p} count={count} />
    </div>
  );
};

export default LessonListPage;
