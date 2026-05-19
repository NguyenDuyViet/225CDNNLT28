import {
  Activity,
  BarChart3,
  BriefcaseBusiness,
  FileText,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import StatCard from "../../components/dashboard/StatCard.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import { useAuth } from "../../hooks/useAuth.jsx";
import { dashboardService } from "../../services/dashboardService.js";

const roleOptions = ["candidate", "recruiter", "admin"];

function formatDate(value) {
  if (!value) return "Unknown";
  return new Date(value).toLocaleDateString();
}

export default function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingUserId, setUpdatingUserId] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    setSuccessMessage("");
    try {
      const [usersData, reportsData] = await Promise.all([
        dashboardService.users(),
        dashboardService.reports(),
      ]);
      setUsers(usersData);
      setReports(reportsData);
    } catch (err) {
      setError(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const filteredUsers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return users.filter((user) => {
      const matchesQuery =
        !normalizedQuery ||
        user.full_name.toLowerCase().includes(normalizedQuery) ||
        user.email.toLowerCase().includes(normalizedQuery);
      const matchesRole = roleFilter === "all" || user.role === roleFilter;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && user.is_active) ||
        (statusFilter === "inactive" && !user.is_active);

      return matchesQuery && matchesRole && matchesStatus;
    });
  }, [query, roleFilter, statusFilter, users]);

  const roleCounts = useMemo(
    () =>
      users.reduce(
        (counts, user) => ({
          ...counts,
          [user.role]: (counts[user.role] || 0) + 1,
        }),
        { candidate: 0, recruiter: 0, admin: 0 }
      ),
    [users]
  );

  const activeUsers = users.filter((user) => user.is_active).length;
  const inactiveUsers = users.length - activeUsers;

  const stats = [
    { label: "Users", value: reports?.users || 0, icon: Users },
    { label: "CVs", value: reports?.cvs || 0, icon: FileText },
    { label: "Jobs", value: reports?.job_descriptions || 0, icon: BriefcaseBusiness },
    { label: "Avg score", value: `${reports?.average_match_score || 0}%`, icon: BarChart3 },
  ];

  const updateUser = async (targetUser, payload) => {
    const isCurrentUser = currentUser?.id === targetUser.id;
    if (isCurrentUser && (payload.is_active === false || payload.role)) {
      setError("You cannot change your own role or deactivate your own account from this screen.");
      return;
    }

    setUpdatingUserId(targetUser.id);
    setError("");
    setSuccessMessage("");
    try {
      const updatedUser = await dashboardService.updateUser(targetUser.id, payload);
      setUsers((currentUsers) =>
        currentUsers.map((item) => (item.id === updatedUser.id ? updatedUser : item))
      );
      const reportsData = await dashboardService.reports();
      setReports(reportsData);
      setSuccessMessage(`${updatedUser.full_name} was updated.`);
    } catch (err) {
      setError(err.response?.data?.detail || err.message);
    } finally {
      setUpdatingUserId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-brand-700">Admin dashboard</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-950">Users and reports</h1>
        </div>
        <button className="btn-secondary" type="button" onClick={loadDashboard} disabled={loading}>
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {loading && <div className="card p-6 text-sm text-slate-600">Loading dashboard...</div>}
      {!loading && error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}
      {!loading && successMessage && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {successMessage}
        </div>
      )}

      {!loading && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => (
              <StatCard key={stat.label} {...stat} />
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card title="Account status" className="lg:col-span-1">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <div className="flex items-center justify-between rounded-lg border border-slate-200 p-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Active users</p>
                    <p className="text-xs text-slate-500">Can sign in and use the system</p>
                  </div>
                  <Badge tone="green">{activeUsers}</Badge>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-slate-200 p-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Inactive users</p>
                    <p className="text-xs text-slate-500">Blocked from authentication</p>
                  </div>
                  <Badge tone={inactiveUsers > 0 ? "red" : "slate"}>{inactiveUsers}</Badge>
                </div>
              </div>
            </Card>

            <Card title="Role distribution" className="lg:col-span-2">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200 p-4">
                  <UserCheck className="text-brand-600" size={20} />
                  <p className="mt-3 text-2xl font-bold text-slate-950">{roleCounts.candidate}</p>
                  <p className="text-sm text-slate-500">Candidates</p>
                </div>
                <div className="rounded-lg border border-slate-200 p-4">
                  <Users className="text-brand-600" size={20} />
                  <p className="mt-3 text-2xl font-bold text-slate-950">{roleCounts.recruiter}</p>
                  <p className="text-sm text-slate-500">Recruiters</p>
                </div>
                <div className="rounded-lg border border-slate-200 p-4">
                  <ShieldCheck className="text-brand-600" size={20} />
                  <p className="mt-3 text-2xl font-bold text-slate-950">{roleCounts.admin}</p>
                  <p className="text-sm text-slate-500">Admins</p>
                </div>
              </div>
            </Card>
          </div>

          <Card title="Manage users" description="Review accounts, assign roles, and block inactive users.">
            <div className="mb-4 grid gap-3 lg:grid-cols-[1fr_180px_180px]">
              <label className="relative block">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  size={17}
                />
                <input
                  className="input pl-9"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by name or email"
                />
              </label>
              <select
                className="input"
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value)}
              >
                <option value="all">All roles</option>
                {roleOptions.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
              <select
                className="input"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            {filteredUsers.length === 0 && (
              <EmptyState
                icon={UserX}
                title="No users found"
                description="Adjust the search or filters to review more accounts."
              />
            )}

            {filteredUsers.length > 0 && (
              <div className="overflow-hidden rounded-lg border border-slate-200">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">User</th>
                        <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">Role</th>
                        <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">Status</th>
                        <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">Created</th>
                        <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {filteredUsers.map((managedUser) => {
                        const isCurrentUser = currentUser?.id === managedUser.id;
                        const isUpdating = updatingUserId === managedUser.id;

                        return (
                          <tr key={managedUser.id}>
                            <td className="px-4 py-4">
                              <p className="text-sm font-semibold text-slate-950">
                                {managedUser.full_name}
                                {isCurrentUser && (
                                  <span className="ml-2 text-xs font-semibold text-brand-700">You</span>
                                )}
                              </p>
                              <p className="text-xs text-slate-500">{managedUser.email}</p>
                            </td>
                            <td className="px-4 py-4">
                              <select
                                className="input min-w-32"
                                value={managedUser.role}
                                disabled={isUpdating || isCurrentUser}
                                onChange={(event) =>
                                  updateUser(managedUser, { role: event.target.value })
                                }
                              >
                                {roleOptions.map((role) => (
                                  <option key={role} value={role}>
                                    {role}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-4">
                              <Badge tone={managedUser.is_active ? "green" : "red"}>
                                {managedUser.is_active ? "Active" : "Inactive"}
                              </Badge>
                            </td>
                            <td className="px-4 py-4 text-sm text-slate-600">
                              {formatDate(managedUser.created_at)}
                            </td>
                            <td className="px-4 py-4 text-right">
                              <button
                                className="btn-secondary px-3"
                                type="button"
                                disabled={isUpdating || isCurrentUser}
                                onClick={() =>
                                  updateUser(managedUser, { is_active: !managedUser.is_active })
                                }
                              >
                                {managedUser.is_active ? <UserX size={16} /> : <UserCheck size={16} />}
                                {managedUser.is_active ? "Deactivate" : "Activate"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </Card>

          <Card title="System activity">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 text-sm text-slate-700">
                <Activity className="text-brand-600" size={18} />
                <span>{reports?.analysis_results || 0} analysis reports generated.</span>
              </div>
              <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 text-sm text-slate-700">
                <FileText className="text-brand-600" size={18} />
                <span>{reports?.cvs || 0} CV records stored.</span>
              </div>
              <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 text-sm text-slate-700">
                <BriefcaseBusiness className="text-brand-600" size={18} />
                <span>{reports?.job_descriptions || 0} job descriptions stored.</span>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
