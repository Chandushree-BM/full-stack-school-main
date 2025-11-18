import FormContainer from "@/components/FormContainer";
import Pagination from "@/components/Pagination";
import Table from "@/components/Table";
import TableSearch from "@/components/TableSearch";
import prisma from "@/lib/prisma";
import { ITEM_PER_PAGE } from "@/lib/settings";
import { Announcement, Class, Prisma } from "@prisma/client";
import Image from "next/image";
import { auth } from "@clerk/nextjs/server";


type AnnouncementList = Announcement & { class: Class };
const AnnouncementListPage = async ({
  searchParams,
}: {
  searchParams: { [key: string]: string | undefined };
}) => {
  
  const { userId, sessionClaims } = auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  const currentUserId = userId;
  
  const columns = [
    {
      header: "Title",
      accessor: "title",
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
    ...(role === "admin"
      ? [
          {
            header: "Actions",
            accessor: "action",
          },
        ]
      : []),
  ];
  
  const renderRow = (item: AnnouncementList) => (
    <tr
      key={item.id}
      className="border-b border-gray-200 even:bg-slate-50 text-sm hover:bg-lamaPurpleLight"
    >
      <td className="flex items-center gap-4 p-4">{item.title}</td>
      <td>{item.class?.name || "-"}</td>
      <td className="hidden md:table-cell">
      </td>
      <td>
        <div className="flex items-center gap-2">
          {role === "admin" && (
            <>
              <FormContainer table="announcement" type="update" data={item} />
              <FormContainer table="announcement" type="delete" id={item.id} />
            </>
          )}
        </div>
      </td>
    </tr>
  );
  const { page, ...queryParams } = searchParams;

  const p = page ? parseInt(page) : 1;

  // URL PARAMS CONDITION

  const query: Prisma.AnnouncementWhereInput = {};

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case "search":
            query.title = { contains: value, mode: "insensitive" };
            break;
          case "date": {
            const dateStr = value;
            if (dateStr) {
              const startOfDay = new Date(dateStr + "T00:00:00.000Z");
              const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);
              query.date = { gte: startOfDay, lt: endOfDay } as any;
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

  const roleConditions = {
    teacher: {
      OR: [
        { lessons: { some: { teacherId: currentUserId! } } },
        { supervisorId: currentUserId! },
      ],
    },
    student: { students: { some: { id: currentUserId! } } },
    parent: { students: { some: { parentId: currentUserId! } } },
  };

  // Teacher toggle: show only my classes
  const showMine = (searchParams.myClasses === "1" || searchParams.myClasses === "true");
  if (role === "teacher" && showMine) {
    query.OR = [
      { classId: null },
      {
        class: roleConditions[role as keyof typeof roleConditions] || {},
      },
    ];
  }

  // Sorting
  const sort = searchParams.sort === "oldest" ? "oldest" : "newest";
  const orderBy = [{ date: sort === "newest" ? "desc" : "asc" as const }];

  const [data, count] = await prisma.$transaction([
    prisma.announcement.findMany({
      where: query,
      include: {
        class: true,
      },
      orderBy: orderBy as any,
      take: ITEM_PER_PAGE,
      skip: ITEM_PER_PAGE * (p - 1),
    }),
    prisma.announcement.count({ where: query }),
  ]);

  return (
    <div className="bg-white p-4 rounded-md flex-1 m-4 mt-0">
      {/* TOP */}
      <div className="flex items-center justify-between">
        <h1 className="hidden md:block text-lg font-semibold">
          All Announcements
        </h1>
        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
          <TableSearch />
          <form className="flex items-center gap-2" method="get">
            <input
              type="date"
              name="date"
              defaultValue={searchParams.date}
              className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm"
            />
            {role === "teacher" && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="myClasses"
                  value="1"
                  defaultChecked={showMine}
                />
                Show only my classes
              </label>
            )}
            <select
              name="sort"
              defaultValue={sort}
              className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
            <button className="w-8 h-8 flex items-center justify-center rounded-full bg-lamaYellow" type="submit">
              <Image src="/filter.png" alt="" width={14} height={14} />
            </button>
          </form>
          <div className="flex items-center gap-2 self-end">
            {role === "admin" && (
              <FormContainer table="announcement" type="create" />
            )}
          </div>
        </div>
      </div>
      {/* LIST */}
      {data.length === 0 ? (
        <div className="p-6 text-sm text-gray-500">No announcements{searchParams.date ? ` on ${searchParams.date}` : ''}.</div>
      ) : (
        <Table columns={columns} renderRow={renderRow} data={data} />
      )}
      {/* PAGINATION */}
      <Pagination page={p} count={count} />
    </div>
  );
};

export default AnnouncementListPage;
