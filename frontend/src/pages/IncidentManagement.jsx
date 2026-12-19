
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AIAnalysisPanel from "../components/AIAnalysisPanel";

import {
  ShieldCheck,
  ArrowLeft,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Activity,
  Sparkles,
} from "lucide-react";

import {
  getIncidents,
  updateIncidentStatus,
} from "../api/incidentService";

// Format incident timestamps
function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString();
}

// Incident severity styles
function getSeverityStyle(severity) {
  const styles = {
    LOW: "bg-blue-50 text-blue-700",
    MEDIUM: "bg-amber-50 text-amber-700",
    HIGH: "bg-orange-50 text-orange-700",
    CRITICAL: "bg-red-50 text-red-700",
  };

  return styles[severity] || "bg-slate-100 text-slate-600";
}

// Incident status styles
function getStatusStyle(status) {
  const styles = {
    OPEN: "bg-red-50 text-red-700",
    ACKNOWLEDGED: "bg-amber-50 text-amber-700",
    RESOLVED: "bg-emerald-50 text-emerald-700",
  };

  return styles[status] || "bg-slate-100 text-slate-600";
}

function IncidentManagement() {
  const [incidents, setIncidents] = useState([]);
  const [selectedIncidentId, setSelectedIncidentId] = useState(null);

  const [statusFilter, setStatusFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Initial incident loading
  useEffect(() => {
    let ignore = false;

    getIncidents({ limit: 100 })
      .then((response) => {
        if (!ignore) {
          setIncidents(response.incidents || []);
          setError("");
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(
            err.response?.data?.message ||
              "Unable to fetch incidents."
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

  // Fetch incidents with filters
  const handleFilter = async (event) => {
    event.preventDefault();

    try {
      setLoading(true);
      setError("");
      setNotice("");

      const response = await getIncidents({
        status: statusFilter || undefined,
        severity: severityFilter || undefined,
        limit: 100,
      });

      setIncidents(response.incidents || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to filter incidents."
      );
    } finally {
      setLoading(false);
    }
  };

  // Refresh incident list
  const handleRefresh = async () => {
    try {
      setLoading(true);
      setError("");
      setNotice("");

      const response = await getIncidents({
        status: statusFilter || undefined,
        severity: severityFilter || undefined,
        limit: 100,
      });

      setIncidents(response.incidents || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to refresh incidents."
      );
    } finally {
      setLoading(false);
    }
  };

  // Update incident status
  const handleStatusUpdate = async (id, newStatus) => {
    try {
      setUpdatingId(id);
      setError("");
      setNotice("");

      await updateIncidentStatus(id, newStatus);

      const response = await getIncidents({
        status: statusFilter || undefined,
        severity: severityFilter || undefined,
        limit: 100,
      });

      setIncidents(response.incidents || []);

      setNotice(
        newStatus === "ACKNOWLEDGED"
          ? "Incident acknowledged successfully."
          : "Incident resolved successfully."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update incident status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // Calculate incident statistics
  const openCount = incidents.filter(
    (incident) => incident.status === "OPEN"
  ).length;

  const acknowledgedCount = incidents.filter(
    (incident) => incident.status === "ACKNOWLEDGED"
  ).length;

  const resolvedCount = incidents.filter(
    (incident) => incident.status === "RESOLVED"
  ).length;

  const criticalCount = incidents.filter(
    (incident) => incident.severity === "CRITICAL" &&
      incident.status !== "RESOLVED"
  ).length;

  const stats = [
    {
      title: "Open Incidents",
      value: openCount,
      icon: AlertTriangle,
      color: "text-red-600",
      background: "bg-red-50",
    },
    {
      title: "Acknowledged",
      value: acknowledgedCount,
      icon: Eye,
      color: "text-amber-600",
      background: "bg-amber-50",
    },
    {
      title: "Resolved",
      value: resolvedCount,
      icon: CheckCircle2,
      color: "text-emerald-600",
      background: "bg-emerald-50",
    },
    {
      title: "Critical Incidents",
      value: criticalCount,
      icon: Activity,
      color: "text-orange-600",
      background: "bg-orange-50",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5FAF8]">

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#115E59] bg-[#0F766E] shadow-lg shadow-teal-950/10">

        <div className="mx-auto flex h-19 max-w-7xl items-center justify-between px-5 sm:px-8">

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#115E59] text-white">
              <ShieldCheck size={26} />
            </div>

            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-white">
                API Sentinel
              </h1>

              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-teal-100">
                Incident Management
              </p>
            </div>
          </div>

          <Link
            to="/dashboard"
            className="flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white hover:text-[#0F766E]"
          >
            <ArrowLeft size={17} />
            Dashboard
          </Link>

        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-5 py-9 sm:px-8">

        {/* Page Heading */}
        <section>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0F766E]">
            MONITORING CENTER
          </p>

          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0F172A]">
            Incident Management
          </h2>

          <p className="mt-2 text-sm text-[#64748B]">
            Detect, investigate and manage API incidents.
          </p>
        </section>

        {/* Messages */}
        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
          >
            {notice}
          </div>
        )}

        {/* Statistics */}
        <section className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.title}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-center justify-between">

                  <p className="text-sm font-semibold text-[#475569]">
                    {stat.title}
                  </p>

                  <div className={`rounded-xl p-3 ${stat.background} ${stat.color}`}>
                    <Icon size={23} />
                  </div>

                </div>

                <h3 className="mt-5 text-4xl font-bold tracking-tight text-[#0F172A]">
                  {String(stat.value).padStart(2, "0")}
                </h3>

              </div>
            );
          })}

        </section>

        {/* Incident List */}
        <section className="mt-8 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">

          {/* Section Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#E2E8F0] p-6 sm:flex-row sm:items-center">

            <div>
              <h3 className="text-lg font-bold text-[#0F172A]">
                Incident History
              </h3>

              <p className="mt-1 text-sm text-[#64748B]">
                Review and manage detected API incidents.
              </p>
            </div>

            <button
              onClick={handleRefresh}
              disabled={loading || updatingId !== null}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-sm font-semibold text-[#475569] transition hover:border-[#0F766E] hover:bg-teal-50 hover:text-[#0F766E] disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>

          </div>

          {/* Filters */}
          <form
            onSubmit={handleFilter}
            className="flex flex-col gap-3 border-b border-[#E2E8F0] bg-[#F8FAFC] p-5 sm:flex-row"
          >

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm outline-none focus:border-[#0F766E]"
            >
              <option value="">All statuses</option>
              <option value="OPEN">Open</option>
              <option value="ACKNOWLEDGED">Acknowledged</option>
              <option value="RESOLVED">Resolved</option>
            </select>

            <select
              value={severityFilter}
              onChange={(event) => setSeverityFilter(event.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm outline-none focus:border-[#0F766E]"
            >
              <option value="">All severities</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>

            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-[#0F766E] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#115E59] disabled:opacity-50"
            >
              Apply Filters
            </button>

          </form>

          {/* Table */}
          {loading ? (

            <div className="p-14 text-center">
              <RefreshCw
                size={28}
                className="mx-auto animate-spin text-[#0F766E]"
              />

              <p className="mt-4 text-sm text-[#64748B]">
                Loading incident records...
              </p>
            </div>

          ) : incidents.length === 0 ? (

            <div className="p-14 text-center">

              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 size={32} />
              </div>

              <h4 className="mt-5 font-bold text-[#0F172A]">
                No incidents found
              </h4>

              <p className="mt-2 text-sm text-[#64748B]">
                No incidents match the selected filters.
              </p>

            </div>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full min-w-212.5 text-left">

                <thead className="bg-[#F8FAFC] text-xs font-bold uppercase tracking-wider text-[#64748B]">

                  <tr>
                    <th className="px-6 py-4">Incident</th>
                    <th className="px-6 py-4">Severity</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Started At</th>
                    <th className="px-6 py-4">Actions</th>
                  </tr>

                </thead>

                <tbody className="divide-y divide-[#E2E8F0]">

                  {incidents.map((incident) => (

                    <tr
                      key={incident.id}
                      className="transition hover:bg-[#F8FAFC]"
                    >

                      {/* Incident details */}
                      <td className="max-w-sm px-6 py-5">

                        <p className="font-semibold text-[#0F172A]">
                          {incident.title}
                        </p>

                        <p className="mt-1 text-xs text-[#64748B]">
                          {incident.endpoint_name}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Incident #{incident.id}
                        </p>

                      </td>

                      {/* Severity */}
                      <td className="px-6 py-5">

                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-bold ${getSeverityStyle(incident.severity)}`}
                        >
                          {incident.severity}
                        </span>

                      </td>

                      {/* Status */}
                      <td className="px-6 py-5">

                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-bold ${getStatusStyle(incident.status)}`}
                        >
                          {incident.status}
                        </span>

                      </td>

                      {/* Start time */}
                      <td className="px-6 py-5">

                        <p className="whitespace-nowrap text-sm text-[#475569]">
                          {formatDate(incident.started_at)}
                        </p>

                        {incident.resolved_at && (
                          <p className="mt-1 whitespace-nowrap text-xs text-emerald-600">
                            Resolved: {formatDate(incident.resolved_at)}
                          </p>
                        )}

                      </td>

                      {/* Actions */}
                      <td className="px-6 py-5">

                        <div className="flex flex-wrap items-center gap-2">

                          {/* Open AI Diagnostics for this incident */}
                          <button
                            type="button"
                            onClick={() => setSelectedIncidentId(incident.id)}
                            className="whitespace-nowrap rounded-lg bg-teal-50 px-3 py-2 text-xs font-semibold text-[#0F766E] transition hover:bg-teal-100"
                          >
                            <Sparkles size={14} className="mr-1 inline" />
                            Analyze with AI
                          </button>

                          {incident.status === "OPEN" && (
                            <button
                              onClick={() =>
                                handleStatusUpdate(
                                  incident.id,
                                  "ACKNOWLEDGED"
                                )
                              }
                              disabled={updatingId !== null}
                              className="whitespace-nowrap rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 transition hover:bg-amber-100 disabled:opacity-50"
                            >
                              {updatingId === incident.id
                                ? "Updating..."
                                : "Acknowledge"}
                            </button>
                          )}

                          {incident.status !== "RESOLVED" && (
                            <button
                              onClick={() =>
                                handleStatusUpdate(
                                  incident.id,
                                  "RESOLVED"
                                )
                              }
                              disabled={updatingId !== null}
                              className="whitespace-nowrap rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                            >
                              {updatingId === incident.id
                                ? "Updating..."
                                : "Resolve"}
                            </button>
                          )}

                          {incident.status === "RESOLVED" && (
                            <span className="text-xs font-medium text-emerald-600">
                              <CheckCircle2
                                size={16}
                                className="inline"
                              />{" "}
                              Completed
                            </span>
                          )}

                        </div>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </section>

        {/* AI Diagnostics for the selected incident */}
        {selectedIncidentId !== null && (
          <section className="mt-8">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                  AI Investigation
                </p>
                <h3 className="mt-1 text-lg font-bold text-[#0F172A]">
                  Incident #{selectedIncidentId} Diagnostics
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedIncidentId(null)}
                className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-sm font-semibold text-[#64748B] transition hover:bg-slate-50"
              >
                Close
              </button>
            </div>

           <AIAnalysisPanel
  key={selectedIncidentId}
  incidentId={selectedIncidentId}
/>
          </section>
        )}

        <footer className="mt-10 border-t border-[#E2E8F0] py-6 text-center text-xs text-[#64748B]">
          API Sentinel · Intelligent API Monitoring Platform
        </footer>

      </main>
    </div>
  );
}

export default IncidentManagement;
