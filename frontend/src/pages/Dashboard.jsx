
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import NotificationBell from "../components/NotificationBell";

import {
  ShieldCheck,
  Activity,
  Globe,
  CheckCircle2,
  AlertTriangle,
  Plus,
  LogOut,
  Play,
  Trash2,
  RefreshCw,
  Pencil,
  Clock,
} from "lucide-react";

import { useAuth } from "../context/useAuth";

import {
  getEndpoints,
  getEndpointHistory,
  testEndpoint,
  deactivateEndpoint,
} from "../api/endpointService";

import ResponseTimeChart from "../components/ResponseTimeChart";

// Fetch endpoints and their latest monitoring history
async function fetchDashboardData() {
  const response = await getEndpoints();
  const endpointList = response.endpoints || [];

  const historyEntries = await Promise.all(
    endpointList.map(async (endpoint) => {
      try {
        const historyResponse = await getEndpointHistory(
          endpoint.id,
          5
        );

        return [
          String(endpoint.id),
          historyResponse.history || [],
        ];
      } catch {
        return [String(endpoint.id), []];
      }
    })
  );

  return {
    endpoints: endpointList,
    histories: Object.fromEntries(historyEntries),
  };
}

// Format monitoring timestamps
function formatDate(dateValue) {
  if (!dateValue) return "Date unavailable";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString();
}

// Convert backend status into readable labels
function getStatusLabel(status) {
  const labels = {
    UP: "Operational",
    SLOW: "Slow",
    DOWN: "Down",
    TIMEOUT: "Timeout",
    ERROR: "Error",
  };

  return labels[status] || "Unknown";
}

// Status badge styling
function getStatusStyle(status) {
  const styles = {
    UP: "bg-emerald-50 text-emerald-700",
    SLOW: "bg-amber-50 text-amber-700",
    DOWN: "bg-red-50 text-red-700",
    TIMEOUT: "bg-red-50 text-red-700",
    ERROR: "bg-red-50 text-red-700",
  };

  return styles[status] || "bg-slate-100 text-slate-600";
}

function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [endpoints, setEndpoints] = useState([]);
  const [endpointHistories, setEndpointHistories] = useState({});
  const [testResults, setTestResults] = useState({});

  const [loading, setLoading] = useState(true);
  const [actionKey, setActionKey] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Fetch dashboard data when Refresh is clicked
  const loadEndpoints = useCallback(async () => {
    try {
      const data = await fetchDashboardData();

      setEndpoints(data.endpoints);
      setEndpointHistories(data.histories);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to fetch API endpoints."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial dashboard loading
  // State updates happen asynchronously after the requests complete.
  useEffect(() => {
    let ignore = false;

    fetchDashboardData()
      .then((data) => {
        if (!ignore) {
          setEndpoints(data.endpoints);
          setEndpointHistories(data.histories);
          setError("");
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(
            err.response?.data?.message ||
              "Unable to fetch API endpoints."
          );
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  // Refresh dashboard data
  const handleRefresh = () => {
    setLoading(true);
    setError("");
    setNotice("");

    loadEndpoints();
  };

  // Manually test an endpoint
  const handleTest = async (id) => {
    try {
      setActionKey(`test-${id}`);
      setError("");
      setNotice("");

      const response = await testEndpoint(id);

      setTestResults((previous) => ({
        ...previous,
        [id]: response.result,
      }));

      // Fetch updated persistent monitoring history
      const historyResponse = await getEndpointHistory(id, 5);

      setEndpointHistories((previous) => ({
        ...previous,
        [String(id)]: historyResponse.history || [],
      }));

      setNotice("API health check completed successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to complete API health check."
      );
    } finally {
      setActionKey("");
    }
  };

  // Deactivate an endpoint
  const handleDeactivate = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to deactivate this endpoint?"
    );

    if (!confirmed) return;

    try {
      setActionKey(`delete-${id}`);
      setError("");
      setNotice("");

      await deactivateEndpoint(id);

      setEndpoints((previous) =>
        previous.filter(
          (endpoint) => String(endpoint.id) !== String(id)
        )
      );

      setEndpointHistories((previous) => {
        const updated = { ...previous };
        delete updated[String(id)];
        return updated;
      });

      setTestResults((previous) => {
        const updated = { ...previous };
        delete updated[id];
        return updated;
      });

      setNotice("Endpoint deactivated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to deactivate endpoint."
      );
    } finally {
      setActionKey("");
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setError("");

      await logout();

      navigate("/login", { replace: true });
    } catch {
      setError("Unable to log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  // Session-based manual test statistics
  const totalChecks = Object.keys(testResults).length;

  const healthyChecks = Object.values(testResults).filter(
    (result) => result.status === "UP"
  ).length;

  // Premium statistics cards
  const stats = [
    {
      title: "Active Endpoints",
      value: endpoints.length,
      description: "Currently registered and monitored",
      icon: Globe,
      iconBg: "bg-teal-50",
      iconColor: "text-teal-700",
    },
    {
      title: "Endpoints Tested",
      value: totalChecks,
      description: "Tested during this session",
      icon: Activity,
      iconBg: "bg-blue-50",
      iconColor: "text-blue-700",
    },
    {
      title: "Healthy Results",
      value: healthyChecks,
      description: "Successful manual checks",
      icon: CheckCircle2,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-700",
    },
    {
      title: "Needs Attention",
      value: totalChecks - healthyChecks,
      description: "Non-UP manual test results",
      icon: AlertTriangle,
      iconBg: "bg-amber-50",
      iconColor: "text-amber-700",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5FAF8]">



{/* Premium SaaS Navigation */}

{/* Deep Teal Premium Navigation */}
<header className="sticky top-0 z-40 border-b border-[#115E59] bg-[#0F766E] shadow-lg shadow-teal-950/10">

  <div className="mx-auto flex h-19 max-w-7xl items-center justify-between px-5 sm:px-8">

    {/* Brand */}
    <div className="flex items-center gap-3">

      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#115E59] text-white shadow-inner">
        <ShieldCheck size={26} strokeWidth={2.2} />
      </div>

      <div>
        <h1 className="text-lg font-extrabold tracking-tight text-white">
          API Sentinel
        </h1>

        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-teal-100">
          Developer Platform
        </p>
      </div>

    </div>

    {/* Navigation */}
    <nav
      aria-label="Main navigation"
      className="hidden items-center gap-1 lg:flex"
    >

      <a
        href="#overview"
        className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/10 hover:text-white"
      >
        <Activity size={17} />
        Overview
      </a>

      <a
        href="#endpoints"
        className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/10 hover:text-white"
      >
        <Globe size={17} />
        Endpoints
      </a>

      {/* Incident Management Navigation */}
<button
  onClick={() => navigate("/incidents")}
  className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold text-teal-50 transition hover:bg-white/10 hover:text-white cursor-pointer"
>
  <AlertTriangle size={17} />
  Incidents
</button>

      <a
        href="#analytics"
        className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/10 hover:text-white"
      >
        <Clock size={17} />
        Analytics
      </a>

    </nav>

    {/* User Profile */}
    <div className="flex items-center gap-3 sm:gap-4">
            {/* Notification Bell */}
<NotificationBell />
      <div className="hidden items-center gap-2.5 sm:flex">

        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#115E59] text-sm font-bold text-white">
          {user?.full_name
            ?.trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0])
            .join("")
            .toUpperCase() || "U"}
        </div>

        <div className="hidden text-right md:block">
          <p className="text-sm font-bold text-white">
            {user?.full_name}
          </p>

          <p className="max-w-40 truncate text-xs text-teal-100">
            {user?.email}
          </p>
        </div>

      </div>

      <div className="hidden h-9 w-px bg-white/20 sm:block" />

      {/* Logout */}
      <button
        onClick={handleLogout}
        disabled={loggingOut}
        className="flex items-center gap-2 rounded-xl border border-white/25 bg-white/20 px-3.5 py-2.5 text-sm font-semibold text-white transition hover:border-white hover:bg-white hover:text-[#0F766E] disabled:opacity-50 cursor-pointer"
      >
        <LogOut size={17} />

        <span>
          {loggingOut ? "Signing out..." : "Logout"}
        </span>
      </button>

    </div>

  </div>

</header>



      {/* Main Dashboard */}
      <main className="mx-auto max-w-7xl px-5 py-9 sm:px-8">

        {/* Dashboard Heading */}
        <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0F766E]">
              YOUR WORKSPACE
            </p>

            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0F172A]">
              Welcome, {user?.full_name?.split(" ")[0] || "Developer"}
            </h2>

            <p className="mt-2 text-sm text-[#64748B]">
              Monitor your APIs, analyze performance and manage endpoint health.
            </p>
          </div>

          <button
            onClick={() => navigate("/endpoints/new")}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#115E59] hover:shadow-md"
          >
            <Plus size={18} />
            Add endpoint
          </button>

        </section>

        {/* Error Message */}
        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
          >
            {error}
          </div>
        )}

        {/* Success Message */}
        {notice && (
          <div
            role="status"
            className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
          >
            {notice}
          </div>
        )}

        {/* Premium Statistics Cards */}
       <section
  id="overview"
  className="mt-9 scroll-mt-24 grid gap-5 sm:grid-cols-2 xl:grid-cols-4"
>

          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.title}
                className="group rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-start justify-between">

                  <div>
                    <p className="text-sm font-semibold text-[#475569]">
                      {stat.title}
                    </p>

                    <h3 className="mt-5 text-4xl font-bold tracking-tight text-[#0F172A]">
                      {String(stat.value).padStart(2, "0")}
                    </h3>

                    <p className="mt-2 text-xs font-medium text-[#64748B]">
                      {stat.description}
                    </p>
                  </div>

                  <div
                    className={`rounded-xl p-3.5 transition-transform duration-200 group-hover:scale-110 ${stat.iconBg} ${stat.iconColor}`}
                  >
                    <Icon size={24} strokeWidth={2.2} />
                  </div>

                </div>
              </div>
            );
          })}

        </section>

        {/* Registered API Endpoints */}
        <section
  id="endpoints"
  className="mt-8 scroll-mt-24 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm"
>

          {/* Section Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#E2E8F0] p-6 sm:flex-row sm:items-center">

            <div>
              <h3 className="text-lg font-bold tracking-tight text-[#0F172A]">
                Registered API Endpoints
              </h3>

              <p className="mt-1 text-sm text-[#64748B]">
                Manage and monitor your registered APIs.
              </p>
            </div>

            <button
              onClick={handleRefresh}
              disabled={loading || actionKey !== ""}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#475569] transition hover:border-[#0F766E] hover:bg-[#F0FDFA] hover:text-[#0F766E] disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />

              Refresh
            </button>

          </div>

          {/* Endpoint Table */}
          {loading ? (

            <div className="p-14 text-center">
              <RefreshCw
                size={28}
                className="mx-auto animate-spin text-[#0F766E]"
              />

              <p className="mt-4 text-sm text-[#64748B]">
                Loading endpoints and monitoring history...
              </p>
            </div>

          ) : endpoints.length === 0 ? (

            <div className="p-14 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-[#0F766E]">
                <Globe size={30} />
              </div>

              <h4 className="mt-5 font-bold text-[#0F172A]">
                No active endpoints found
              </h4>

              <p className="mt-2 text-sm text-[#64748B]">
                Register your first API endpoint to start monitoring.
              </p>

              <button
                onClick={() => navigate("/endpoints/new")}
                className="mt-6 rounded-xl bg-[#0F766E] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#115E59]"
              >
                Register your first API
              </button>
            </div>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full min-w-212.5 text-left">

                <thead className="bg-[#F8FAFC] text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="px-6 py-4">API Endpoint</th>
                    <th className="px-6 py-4">Method</th>
                    <th className="px-6 py-4">Expected Status</th>
                    <th className="px-6 py-4">Interval</th>
                    <th className="px-6 py-4">Latest Monitoring Check</th>
                    <th className="px-6 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E2E8F0]">

                  {endpoints.map((endpoint) => {
                    const history =
                      endpointHistories[String(endpoint.id)] || [];

                    const latestResult = history[0];

                    return (
                      <tr
                        key={endpoint.id}
                        className="transition-colors duration-150 hover:bg-[#F8FAFC]"
                      >

                        {/* API Information */}
                        <td className="max-w-xs px-6 py-5">
                          <p className="font-semibold text-[#0F172A]">
                            {endpoint.name}
                          </p>

                          <p className="mt-1 truncate text-xs text-[#64748B]">
                            {endpoint.url}
                          </p>
                        </td>

                        {/* Method */}
                        <td className="px-6 py-5">
                          <span className="rounded-md bg-teal-50 px-2.5 py-1 text-xs font-bold text-[#0F766E]">
                            {endpoint.method}
                          </span>
                        </td>

                        {/* Expected Status */}
                        <td className="px-6 py-5 text-sm font-medium text-[#475569]">
                          {endpoint.expected_status_code}
                        </td>

                        {/* Interval */}
                        <td className="px-6 py-5 text-sm text-[#475569]">
                          {endpoint.interval_seconds}s
                        </td>

                        {/* Monitoring History */}
                        <td className="px-6 py-5">
                          {latestResult ? (
                            <div className="space-y-1.5">

                              <span
                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${getStatusStyle(latestResult.result_status)}`}
                              >
                                {getStatusLabel(latestResult.result_status)}
                              </span>

                              <p className="text-xs font-medium text-[#475569]">
                                HTTP {latestResult.http_status_code ?? "N/A"}
                                {" · "}
                                {latestResult.response_time_ms} ms
                              </p>

                              <p className="flex items-center gap-1 text-xs text-[#64748B]">
                                <Clock size={12} />
                                {formatDate(latestResult.checked_at)}
                              </p>

                            </div>
                          ) : (
                            <span className="text-xs text-[#64748B]">
                              No monitoring history
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-2">

                            {/* Test API */}
                            <button
                              onClick={() => handleTest(endpoint.id)}
                              disabled={actionKey !== ""}
                              title="Test API"
                              aria-label={`Test ${endpoint.name}`}
                              className="rounded-lg bg-emerald-50 p-2.5 text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                            >
                              {actionKey === `test-${endpoint.id}` ? (
                                <RefreshCw
                                  size={17}
                                  className="animate-spin"
                                />
                              ) : (
                                <Play size={17} />
                              )}
                            </button>

                            {/* Edit API */}
                            <button
                              onClick={() =>
                                navigate(`/endpoints/${endpoint.id}/edit`)
                              }
                              disabled={actionKey !== ""}
                              title="Edit API"
                              aria-label={`Edit ${endpoint.name}`}
                              className="rounded-lg bg-blue-50 p-2.5 text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
                            >
                              <Pencil size={17} />
                            </button>

                            {/* Deactivate API */}
                            <button
                              onClick={() => handleDeactivate(endpoint.id)}
                              disabled={actionKey !== ""}
                              title="Deactivate API"
                              aria-label={`Deactivate ${endpoint.name}`}
                              className="rounded-lg bg-red-50 p-2.5 text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                            >
                              {actionKey === `delete-${endpoint.id}` ? (
                                <RefreshCw
                                  size={17}
                                  className="animate-spin"
                                />
                              ) : (
                                <Trash2 size={17} />
                              )}
                            </button>

                          </div>
                        </td>

                      </tr>
                    );
                  })}

                </tbody>

              </table>

            </div>
          )}

        </section>

        {/* Response Time Analytics */}
       <section
  id="analytics"
  className="mt-8 scroll-mt-24 space-y-6"
>

          {endpoints.map((endpoint) => (
            <ResponseTimeChart
              key={endpoint.id}
              history={
                endpointHistories[String(endpoint.id)] || []
              }
            />
          ))}

        </section>

        {/* Footer */}
        <footer className="mt-10 border-t border-[#E2E8F0] py-6 text-center text-xs font-medium text-[#64748B]">
          API Sentinel · Intelligent API Monitoring Platform
        </footer>

      </main>
    </div>
  );
}

export default Dashboard;
