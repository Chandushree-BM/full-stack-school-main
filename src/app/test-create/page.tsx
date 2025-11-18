"use client";

import { useState } from "react";

export default function TestCreatePage() {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const testCreateTeacher = async () => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("username", `teacher_${Date.now()}`);
      formData.append("password", "Test@123456");
      formData.append("name", "Test");
      formData.append("surname", "Teacher");
      formData.append("email", `teacher${Date.now()}@test.com`);
      formData.append("phone", "1234567890");
      formData.append("address", "123 Test St");
      formData.append("bloodType", "A+");
      formData.append("birthday", "1990-01-01");
      formData.append("sex", "MALE");

      const response = await fetch("/api/test-create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "teacher",
          data: Object.fromEntries(formData),
        }),
      });

      const data = await response.json();
      setResult(data);
    } catch (error: any) {
      setResult({ error: error.message });
    } finally {
      setLoading(false);
    }
  };

  const testCreateStudent = async () => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("username", `student_${Date.now()}`);
      formData.append("password", "Test@123456");
      formData.append("name", "Test");
      formData.append("surname", "Student");
      formData.append("email", `student${Date.now()}@test.com`);
      formData.append("phone", "1234567890");
      formData.append("address", "123 Test St");
      formData.append("bloodType", "B+");
      formData.append("birthday", "2010-01-01");
      formData.append("sex", "FEMALE");
      formData.append("gradeId", "1");
      formData.append("classId", "1");
      formData.append("parentId", "user_test123");

      const response = await fetch("/api/test-create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "student",
          data: Object.fromEntries(formData),
        }),
      });

      const data = await response.json();
      setResult(data);
    } catch (error: any) {
      setResult({ error: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">🧪 Test Create Users</h1>

      <div className="space-y-4">
        <button
          onClick={testCreateTeacher}
          disabled={loading}
          className="bg-blue-500 text-white px-6 py-3 rounded-lg hover:bg-blue-600 disabled:opacity-50"
        >
          {loading ? "Creating..." : "Test Create Teacher"}
        </button>

        <button
          onClick={testCreateStudent}
          disabled={loading}
          className="bg-green-500 text-white px-6 py-3 rounded-lg hover:bg-green-600 disabled:opacity-50 ml-4"
        >
          {loading ? "Creating..." : "Test Create Student"}
        </button>
      </div>

      {result && (
        <div className="mt-6 p-4 bg-gray-100 rounded-lg">
          <h2 className="font-bold mb-2">Result:</h2>
          <pre className="text-sm overflow-auto">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}

      <div className="mt-8 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <h2 className="font-bold mb-2">📝 Instructions:</h2>
        <ol className="list-decimal list-inside space-y-2 text-sm">
          <li>Click the buttons above to test creating users</li>
          <li>Check the browser console (F12) for detailed error logs</li>
          <li>Check the terminal for server-side error logs</li>
          <li>
            If you see Clerk errors, make sure your Clerk API keys are correct in
            .env.local
          </li>
        </ol>
      </div>
    </div>
  );
}
