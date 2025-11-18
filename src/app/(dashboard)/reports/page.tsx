import ReportsView from "@/components/ReportsView";

export default async function ReportsPage() {
  return (
    <div className="p-4 flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Reports</h1>
      <p className="text-sm text-gray-600">Filter by class, subject, and date range. Export CSV/PDF. Charts adapt by report type.</p>
      <ReportsView />
    </div>
  );
}
