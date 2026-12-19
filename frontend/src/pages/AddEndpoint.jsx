
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  ArrowLeft,
  Plus,
  Globe,
} from "lucide-react";

import { createEndpoint } from "../api/endpointService";

function AddEndpoint() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    url: "",
    method: "GET",
    expected_status_code: "200",
    timeout_ms: "10000",
    slow_threshold_ms: "2000",
    interval_seconds: "300",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    try {
      const parsedUrl = new URL(formData.url.trim());

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        setError("Only HTTP and HTTPS URLs are allowed.");
        return;
      }

      setLoading(true);

      const endpointData = {
        name: formData.name.trim(),
        url: formData.url.trim(),
        method: formData.method,
        expected_status_code: Number(formData.expected_status_code),
        timeout_ms: Number(formData.timeout_ms),
        slow_threshold_ms: Number(formData.slow_threshold_ms),
        interval_seconds: Number(formData.interval_seconds),
      };

      await createEndpoint(endpointData);

      setSuccess("API endpoint registered successfully.");

      navigate("/dashboard", {
        replace: true,
        state: {
          notice: "API endpoint registered successfully.",
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to register API endpoint. Check the details."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-[#FAFCFB] px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-[#087F70] focus:ring-4 focus:ring-emerald-100";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700";

  return (
    <main className="min-h-screen bg-[#F1F5F3] px-4 py-8">

      <div className="mx-auto max-w-3xl">

        {/* Header */}
        <header className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#087F70] p-3 text-white">
              <ShieldCheck size={25} />
            </div>

            <div>
              <h1 className="text-lg font-bold text-[#153D36]">
                API Sentinel
              </h1>

              <p className="text-xs text-slate-500">
                Developer Observability
              </p>
            </div>
          </div>

          <Link
            to="/dashboard"
            className="flex items-center gap-2 text-sm font-semibold text-[#087F70] hover:text-[#06695E]"
          >
            <ArrowLeft size={17} />
            Back to dashboard
          </Link>
        </header>

        {/* Form Card */}
        <section className="rounded-2xl border border-[#E1EAE5] bg-white p-6 shadow-sm sm:p-9">

          <div className="mb-8">
            <div className="inline-flex rounded-xl bg-emerald-50 p-3 text-[#087F70]">
              <Globe size={25} />
            </div>

            <h2 className="mt-5 text-2xl font-bold text-[#153D36]">
              Register API Endpoint
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Add an API endpoint to your monitoring workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Endpoint name */}
            <div>
              <label htmlFor="name" className={labelClass}>
                Endpoint name
              </label>

              <input
                id="name"
                name="name"
                type="text"
                placeholder="Example: User Authentication API"
                value={formData.name}
                onChange={handleChange}
                minLength={2}
                maxLength={120}
                required
                className={inputClass}
              />
            </div>

            {/* URL */}
            <div>
              <label htmlFor="url" className={labelClass}>
                API URL
              </label>

              <input
                id="url"
                name="url"
                type="url"
                placeholder="https://api.example.com/health"
                value={formData.url}
                onChange={handleChange}
                maxLength={2048}
                required
                className={inputClass}
              />

              <p className="mt-2 text-xs text-slate-400">
                Enter a valid HTTP or HTTPS endpoint URL.
                Internal and private destinations are blocked during monitoring.
              </p>
            </div>

            {/* HTTP method and expected status */}
            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label htmlFor="method" className={labelClass}>
                  HTTP method
                </label>

                <select
                  id="method"
                  name="method"
                  value={formData.method}
                  onChange={handleChange}
                  className={inputClass}
                >
                  {[
                    "GET",
                    "POST",
                    "PUT",
                    "PATCH",
                    "DELETE",
                    "HEAD",
                    "OPTIONS",
                  ].map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="expected_status_code"
                  className={labelClass}
                >
                  Expected HTTP status
                </label>

                <input
                  id="expected_status_code"
                  name="expected_status_code"
                  type="number"
                  min="100"
                  max="599"
                  value={formData.expected_status_code}
                  onChange={handleChange}
                  required
                  className={inputClass}
                />
              </div>

            </div>

            {/* Timeout and slow threshold */}
            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label htmlFor="timeout_ms" className={labelClass}>
                  Timeout (milliseconds)
                </label>

                <input
                  id="timeout_ms"
                  name="timeout_ms"
                  type="number"
                  min="1000"
                  max="120000"
                  value={formData.timeout_ms}
                  onChange={handleChange}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="slow_threshold_ms"
                  className={labelClass}
                >
                  Slow response threshold (ms)
                </label>

                <input
                  id="slow_threshold_ms"
                  name="slow_threshold_ms"
                  type="number"
                  min="100"
                  max="120000"
                  value={formData.slow_threshold_ms}
                  onChange={handleChange}
                  required
                  className={inputClass}
                />
              </div>

            </div>

            {/* Monitoring interval */}
            <div>
              <label
                htmlFor="interval_seconds"
                className={labelClass}
              >
                Monitoring interval
              </label>

              <select
                id="interval_seconds"
                name="interval_seconds"
                value={formData.interval_seconds}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="30">Every 30 seconds</option>
                <option value="60">Every 1 minute</option>
                <option value="300">Every 5 minutes</option>
                <option value="600">Every 10 minutes</option>
                <option value="1800">Every 30 minutes</option>
                <option value="3600">Every 1 hour</option>
              </select>
            </div>

            {/* Error message */}
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {/* Success message */}
            {success && (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
              >
                {success}
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#087F70] py-3.5 font-semibold text-white shadow-lg shadow-emerald-900/10 transition hover:bg-[#06695E] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus size={19} />

              {loading ? "Registering endpoint..." : "Register API Endpoint"}
            </button>

          </form>

        </section>

        <p className="mt-6 text-center text-xs text-slate-400">
          API Sentinel · Intelligent API Monitoring Platform
        </p>

      </div>
    </main>
  );
}

export default AddEndpoint;
