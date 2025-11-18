import FormContainer from "@/components/FormContainer";
import UploadSubmissionButton from "@/components/UploadSubmissionButton";
import Pagination from "@/components/Pagination";
import Table from "@/components/Table";
import TableSearch from "@/components/TableSearch";
import prisma from "@/lib/prisma";
import { ITEM_PER_PAGE } from "@/lib/settings";
import { Assignment, Class, Prisma, Subject, Teacher } from "@prisma/client";
import Image from "next/image";
import { auth } from "@clerk/nextjs/server";

type AssignmentList = Assignment & {
  lesson: {
    subject: Subject;
    class: Class;
    teacher: Teacher;
  };
};

const AssignmentListPage = async ({
  searchParams,
}: {
  searchParams: { [key: string]: string | undefined };
}) => {

  const { userId, sessionClaims } = auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  const currentUserId = userId;
  
  
  const columns = [
    {
      header: "Subject & Title",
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
    {
      header: "Due Date",
      accessor: "dueDate",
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
    ...(role === "student"
      ? [
          {
            header: "Submission",
            accessor: "submission",
          },
        ]
      : []),
  ];
  
  const renderRow = (item: AssignmentList) => {
    const isPast = new Date(item.dueDate) < new Date();
    const isToday = new Date(item.dueDate).toDateString() === new Date().toDateString();
    
    return (
      <tr
        key={item.id}
        className={`border-b border-gray-200 text-sm hover:bg-lamaPurpleLight ${
          isPast ? "bg-gray-50" : "even:bg-slate-50"
        }`}
      >
        <td className="flex items-center gap-4 p-4">
          <div className="flex flex-col">
            <span>{item.lesson.subject.name}</span>
            <span className="text-xs font-medium text-gray-700">{item.title}</span>
          </div>
        </td>
        <td>{item.lesson.class.name}</td>
        <td className="hidden md:table-cell">
          {item.lesson.teacher.name + " " + item.lesson.teacher.surname}
        </td>
        <td className="hidden md:table-cell">
          <div className="flex flex-col">
            <span className={isPast ? "text-gray-400" : isToday ? "text-red-600 font-semibold" : "text-gray-700"}>
              {new Intl.DateTimeFormat("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              }).format(item.dueDate)}
            </span>
            {isPast && <span className="text-xs text-gray-400">Past due</span>}
            {isToday && <span className="text-xs text-red-600">Due today!</span>}
            {!isPast && !isToday && (
              <span className="text-xs text-green-600">Upcoming</span>
            )}
          </div>
        </td>
        <td>
          <div className="flex items-center gap-2">
            {(role === "teacher") && (
              <>
                <FormContainer table="assignment" type="update" data={item} />
                <FormContainer table="assignment" type="delete" id={item.id} />
                {role === "teacher" && (
                  <a
                    href={`/teacher/submissions?kind=assignment&assignmentId=${item.id}`}
                    className="px-2 py-1 rounded-md text-xs bg-lamaPurple text-white"
                    title="View submissions"
                  >
                    View submissions
                  </a>
                )}
              </>
            )}
          </div>
        </td>
        {role === "student" && (
          <td>
            <UploadSubmissionButton kind="assignment" targetId={item.id} />
          </td>
        )}
      </tr>
    );
  };

  const { page, filter, ...queryParams } = searchParams;
  const selectedClassIdParam = searchParams.classId ? parseInt(searchParams.classId) : undefined;

  const p = page ? parseInt(page) : 1;
  const showOnlyUpcoming = filter === "upcoming";
  const showOnlyCurrent = filter === "current";
  const showOnlyPast = filter === "past";
  const dateFilter = searchParams.date; // YYYY-MM-DD

  // URL PARAMS CONDITION

  const query: Prisma.AssignmentWhereInput = {};

  query.lesson = {};

  // Add filter for upcoming assignments if filter parameter is set
  if (showOnlyUpcoming) {
    query.dueDate = { gte: new Date() };
  } else if (showOnlyCurrent) {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);
    query.dueDate = { gte: startOfDay, lt: endOfDay } as any;
  } else if (showOnlyPast) {
    query.dueDate = { lt: new Date() };
  }

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case "classId":
            query.lesson.classId = parseInt(value);
            break;
          case "teacherId":
            query.lesson.teacherId = value;
            break;
          case "search":
            query.lesson.subject = {
              name: { contains: value, mode: "insensitive" },
            };
            break;
          case "date": {
            const ds = value;
            if (ds) {
              const s = new Date(ds + "T00:00:00");
              const e = new Date(s.getTime() + 24 * 60 * 60 * 1000);
              query.dueDate = { gte: s, lt: e } as any;
            }
            break;
          }
          default:
            break;
        }
      }
    }
  }

  // ROLE CONDITIONS

  switch (role) {
    case "admin":
      break;
    case "teacher":
      query.lesson.teacherId = currentUserId!;
      break;
    case "student":
      query.lesson.class = {
        students: {
          some: {
            id: currentUserId!,
          },
        },
      };
      break;
    case "parent":
      query.lesson.class = {
        students: {
          some: {
            parentId: currentUserId!,
          },
        },
      };
      break;
    default:
      break;
  }

  const [data, count, classes] = await prisma.$transaction([
    prisma.assignment.findMany({
      where: query,
      include: {
        lesson: {
          select: {
            subject: { select: { name: true } },
            teacher: { select: { name: true, surname: true } },
            class: { select: { name: true } },
          },
        },
      },
      orderBy: {
        dueDate: 'desc', // Most recent due dates first
      },
      take: ITEM_PER_PAGE,
      skip: ITEM_PER_PAGE * (p - 1),
    }),
    prisma.assignment.count({ where: query }),
    prisma.class.findMany({ select: { id: true, name: true, _count: { select: { students: true } } }, orderBy: { name: "asc" } })
  ]);
  return (
    <div className="bg-white p-4 rounded-md flex-1 m-4 mt-0">
      {/* TOP */}
      <div className="flex items-center justify-between">
        <h1 className="hidden md:block text-lg font-semibold">
          All Assignments {showOnlyUpcoming && "(Upcoming)"}
        </h1>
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
              <select name="filter" defaultValue={filter || "all"} className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm">
                <option value="all">All</option>
                <option value="upcoming">Upcoming</option>
                <option value="current">Current (today)</option>
                <option value="past">Past</option>
              </select>
              <button className="w-8 h-8 flex items-center justify-center rounded-full bg-lamaYellow" type="submit">
                <Image src="/filter.png" alt="" width={14} height={14} />
              </button>
            </form>
            {(role === "admin" || role === "teacher") && (
              <>
                {(() => {
                  const now = new Date();
                  const yyyy = now.getFullYear();
                  const mm = String(now.getMonth() + 1).padStart(2, '0');
                  const month = `${yyyy}-${mm}`;
                  return (
                    <div className="flex items-center gap-2">
                      {dateFilter ? (
                        <>
                          <a
                            href={`/api/reports?type=assignments&date=${dateFilter}&format=csv`}
                            className="px-2 py-1 rounded-md text-xs bg-lamaYellow text-black"
                            title="Download assignments CSV for selected date"
                          >
                            CSV (date)
                          </a>
                          
                        </>
                      ) : (
                        <>
                          <a
                            href={`/api/reports?type=assignments&month=${month}&format=csv`}
                            className="px-2 py-1 rounded-md text-xs bg-lamaYellow text-black"
                            title="Download assignments CSV (this month)"
                          >
                            CSV (month)
                          </a>
                          
                        </>
                      )}
                    </div>
                  );
                })()}
              </>
            )}
            <button className="w-8 h-8 flex items-center justify-center rounded-full bg-lamaYellow">
              <Image src="/filter.png" alt="" width={14} height={14} />
            </button>
            <button className="w-8 h-8 flex items-center justify-center rounded-full bg-lamaYellow">
              <Image src="/sort.png" alt="" width={14} height={14} />
            </button>
            {(role === "teacher") && (
              <FormContainer table="assignment" type="create" />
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
                      title={`View assignments for ${c.name}`}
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

export default AssignmentListPage;
