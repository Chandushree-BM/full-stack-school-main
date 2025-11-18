import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import Image from "next/image";
import Link from "next/link";

const ProfilePage = async () => {
  const { userId, sessionClaims } = auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  const currentUserId = userId;

  // Fetch user data based on role
  let userData: any = null;
  let profileData: any = {};

  if (currentUserId && role) {
    switch (role) {
      case "admin":
        userData = await prisma.admin.findUnique({
          where: { id: currentUserId },
        });
        profileData = {
          username: userData?.username,
          role: "Administrator",
        };
        break;

      case "teacher":
        userData = await prisma.teacher.findUnique({
          where: { id: currentUserId },
          include: {
            subjects: true,
            classes: true,
            _count: {
              select: {
                lessons: true,
              },
            },
          },
        });
        profileData = {
          name: userData?.name,
          surname: userData?.surname,
          email: userData?.email,
          phone: userData?.phone,
          address: userData?.address,
          bloodType: userData?.bloodType,
          sex: userData?.sex,
          birthday: userData?.birthday,
          subjects: userData?.subjects,
          classes: userData?.classes,
          lessonsCount: userData?._count.lessons,
          role: "Teacher",
        };
        break;

      case "student":
        userData = await prisma.student.findUnique({
          where: { id: currentUserId },
          include: {
            class: true,
            grade: true,
            parent: true,
            _count: {
              select: {
                results: true,
                attendances: true,
              },
            },
          },
        });
        profileData = {
          name: userData?.name,
          surname: userData?.surname,
          email: userData?.email,
          phone: userData?.phone,
          address: userData?.address,
          bloodType: userData?.bloodType,
          sex: userData?.sex,
          birthday: userData?.birthday,
          class: userData?.class,
          grade: userData?.grade,
          parent: userData?.parent,
          resultsCount: userData?._count.results,
          attendancesCount: userData?._count.attendances,
          role: "Student",
        };
        break;

      case "parent":
        userData = await prisma.parent.findUnique({
          where: { id: currentUserId },
          include: {
            students: {
              include: {
                class: true,
              },
            },
          },
        });
        profileData = {
          name: userData?.name,
          surname: userData?.surname,
          email: userData?.email,
          phone: userData?.phone,
          address: userData?.address,
          students: userData?.students,
          role: "Parent",
        };
        break;
    }
  }

  // Debug logging
  if (!userData) {
    console.log("Profile Debug:", { userId, currentUserId, role, userData });
  }

  return (
    <div className="flex-1 p-4 flex flex-col gap-4">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Profile Details</h1>
      </div>

      {!userId ? (
        <div className="bg-white p-8 rounded-md text-center">
          <p className="text-gray-500">Please sign in to view your profile.</p>
        </div>
      ) : !userData ? (
        <div className="bg-white p-8 rounded-md text-center">
          <p className="text-gray-500 mb-4">No profile data found.</p>
          <p className="text-sm text-gray-400">User ID: {userId}</p>
          <p className="text-sm text-gray-400">Role: {role || "Not set"}</p>
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-1 xl:grid-cols-3">
          {/* LEFT SECTION - Profile Card */}
          <div className="xl:col-span-1">
            <div className="bg-white p-6 rounded-md shadow-md">
              {/* Avatar */}
              <div className="flex flex-col items-center mb-6">
                <div className="w-32 h-32 rounded-full bg-lamaSky flex items-center justify-center text-4xl font-bold text-white mb-4">
                  {profileData.name
                    ? `${profileData.name.charAt(0)}${profileData.surname?.charAt(0) || ""}`
                    : profileData.username?.charAt(0) || "U"}
                </div>
                <h2 className="text-xl font-bold text-center">
                  {profileData.name && profileData.surname
                    ? `${profileData.name} ${profileData.surname}`
                    : profileData.username || "User"}
                </h2>
                <span className="inline-block px-3 py-1 bg-lamaPurple text-white text-sm rounded-full mt-2">
                  {profileData.role}
                </span>
              </div>

              {/* Quick Stats */}
              {role === "teacher" && (
                <div className="space-y-3 border-t pt-4">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subjects:</span>
                    <span className="font-medium">{profileData.subjects?.length || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Classes:</span>
                    <span className="font-medium">{profileData.classes?.length || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Lessons:</span>
                    <span className="font-medium">{profileData.lessonsCount || 0}</span>
                  </div>
                </div>
              )}

              {role === "student" && (
                <div className="space-y-3 border-t pt-4">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Class:</span>
                    <span className="font-medium">{profileData.class?.name || "N/A"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Grade:</span>
                    <span className="font-medium">Grade {profileData.grade?.level || "N/A"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Results:</span>
                    <span className="font-medium">{profileData.resultsCount || 0}</span>
                  </div>
                </div>
              )}

              {role === "parent" && (
                <div className="space-y-3 border-t pt-4">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Children:</span>
                    <span className="font-medium">{profileData.students?.length || 0}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT SECTION - Details */}
          <div className="xl:col-span-2">
            <div className="bg-white p-6 rounded-md shadow-md">
              <h3 className="text-lg font-semibold mb-4">Personal Information</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {role !== "admin" && (
                  <>
                    <div className="p-4 bg-gray-50 rounded-md">
                      <p className="text-xs text-gray-500 mb-1">Full Name</p>
                      <p className="font-medium">
                        {profileData.name && profileData.surname
                          ? `${profileData.name} ${profileData.surname}`
                          : "N/A"}
                      </p>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-md">
                      <p className="text-xs text-gray-500 mb-1">Email</p>
                      <p className="font-medium">{profileData.email || "N/A"}</p>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-md">
                      <p className="text-xs text-gray-500 mb-1">Phone</p>
                      <p className="font-medium">{profileData.phone || "N/A"}</p>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-md">
                      <p className="text-xs text-gray-500 mb-1">Address</p>
                      <p className="font-medium">{profileData.address || "N/A"}</p>
                    </div>

                    {(role === "teacher" || role === "student") && (
                      <>
                        <div className="p-4 bg-gray-50 rounded-md">
                          <p className="text-xs text-gray-500 mb-1">Blood Type</p>
                          <p className="font-medium">{profileData.bloodType || "N/A"}</p>
                        </div>

                        <div className="p-4 bg-gray-50 rounded-md">
                          <p className="text-xs text-gray-500 mb-1">Gender</p>
                          <p className="font-medium">{profileData.sex || "N/A"}</p>
                        </div>

                        <div className="p-4 bg-gray-50 rounded-md">
                          <p className="text-xs text-gray-500 mb-1">Birthday</p>
                          <p className="font-medium">
                            {profileData.birthday
                              ? new Intl.DateTimeFormat("en-US", {
                                  year: "numeric",
                                  month: "long",
                                  day: "numeric",
                                }).format(new Date(profileData.birthday))
                              : "N/A"}
                          </p>
                        </div>
                      </>
                    )}
                  </>
                )}

                {role === "admin" && (
                  <div className="p-4 bg-gray-50 rounded-md">
                    <p className="text-xs text-gray-500 mb-1">Username</p>
                    <p className="font-medium">{profileData.username || "N/A"}</p>
                  </div>
                )}
              </div>

              {/* Additional Info Sections */}
              {role === "teacher" && profileData.subjects && profileData.subjects.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold mb-4">Teaching Subjects</h3>
                  <div className="flex flex-wrap gap-2">
                    {profileData.subjects.map((subject: any) => (
                      <span
                        key={subject.id}
                        className="px-3 py-1 bg-lamaSkyLight text-sm rounded-full"
                      >
                        {subject.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {role === "teacher" && profileData.classes && profileData.classes.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold mb-4">Assigned Classes</h3>
                  <div className="flex flex-wrap gap-2">
                    {profileData.classes.map((cls: any) => (
                      <span
                        key={cls.id}
                        className="px-3 py-1 bg-lamaPurpleLight text-sm rounded-full"
                      >
                        {cls.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {role === "student" && profileData.parent && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold mb-4">Parent Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 rounded-md">
                      <p className="text-xs text-gray-500 mb-1">Parent Name</p>
                      <p className="font-medium">
                        {profileData.parent.name} {profileData.parent.surname}
                      </p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-md">
                      <p className="text-xs text-gray-500 mb-1">Parent Phone</p>
                      <p className="font-medium">{profileData.parent.phone || "N/A"}</p>
                    </div>
                  </div>
                </div>
              )}

              {role === "parent" && profileData.students && profileData.students.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold mb-4">My Children</h3>
                  <div className="space-y-3">
                    {profileData.students.map((student: any) => (
                      <div key={student.id} className="p-4 bg-lamaSkyLight rounded-md flex justify-between items-center">
                        <div>
                          <p className="font-medium">
                            {student.name} {student.surname}
                          </p>
                          <p className="text-sm text-gray-600">Class: {student.class?.name || "N/A"}</p>
                        </div>
                        <Link
                          href={`/list/students/${student.id}`}
                          className="text-blue-500 text-sm hover:underline"
                        >
                          View Details
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
