import { Activity, BarChart3, BriefcaseBusiness, FileText, Users } from "lucide-react";
import { useEffect, useState } from "react";

import StatCard from "../../components/dashboard/StatCard.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Card from "../../components/ui/Card.jsx";
import { dashboardService } from "../../services/dashboardService.js";

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    Promise.all([dashboardService.users(), dashboardService.reports()])
      .then(([usersData, reportsData]) => {
        if (!mounted) return;
        setUsers(usersData);
        setReports(reportsData);
      })
      .catch((err) => mounted && setError(err.response?.data?.detail || err.message))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, []);

  const stats = [
    { label: "Users", value: reports?.users || 0, icon: Users },
    { label: "CVs", value: reports?.cvs || 0, icon: FileText },
    { label: "Jobs", value: reports?.job_descriptions || 0, icon: BriefcaseBusiness },
    { label: "Avg score", value: `${reports?.average_match_score || 0}%`, icon: BarChart3 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold text-brand-700">Admin dashboard</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-950">Users and reports</h1>
      </div>

      {loading && <div className="card p-6 text-sm text-slate-600">Loading dashboard...</div>}
      {!loading && error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => (
              <StatCard key={stat.label} {...stat} />
            ))}
          </div>

          <Card title="Manage users" description="Review account role and activity status.">
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">User</th>
                      <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">Role</th>
                      <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {users.map((user) => (
                      <tr key={user.id}>
                        <td className="px-4 py-4">
                          <p className="text-sm font-semibold text-slate-950">{user.full_name}</p>
                          <p className="text-xs text-slate-500">{user.email}</p>
                        </td>
                        <td className="px-4 py-4">
                          <Badge tone="blue">{user.role}</Badge>
                        </td>
                        <td className="px-4 py-4">
                          <Badge tone={user.is_active ? "green" : "red"}>
                            {user.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-600">
                          {new Date(user.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Card>

          <Card title="System activity">
            <div className="flex items-center gap-3 text-sm text-slate-700">
              <Activity className="text-brand-600" size={18} />
              {reports?.analysis_results || 0} analysis reports generated.
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
