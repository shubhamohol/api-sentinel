
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Eye,
  EyeOff,
  Activity,
} from "lucide-react";

import { useAuth } from "../context/useAuth";

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    try {
      setLoading(true);

      await login({
        email: formData.email.trim(),
        password: formData.password,
      });

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F1F5F3] p-4">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-6xl overflow-hidden rounded-3xl bg-white shadow-xl">

        {/* Branding Section */}
        <section className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-[#087F70] p-12 text-white lg:flex">

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white/15 p-3">
              <ShieldCheck size={29} />
            </div>
            <span className="text-xl font-bold">
              API Sentinel
            </span>
          </div>

          <div className="max-w-md">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-100">
              Developer Observability
            </p>

            <h1 className="mt-5 text-5xl font-bold leading-tight">
              Monitor smarter.
              <br />
              Debug faster.
            </h1>

            <p className="mt-6 text-lg leading-8 text-emerald-50">
              Keep your APIs healthy with intelligent monitoring,
              performance analytics and AI-assisted debugging.
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm text-emerald-100">
            <Activity size={17} />
            Intelligent API monitoring platform
          </div>

          <div className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full border-35 border-white/10" />
        </section>

        {/* Login Form */}
        <section className="flex w-full items-center justify-center px-6 py-12 sm:px-12 lg:w-1/2">

          <div className="w-full max-w-md">

            <div className="mb-8 lg:hidden">
              <ShieldCheck size={35} className="text-[#087F70]" />
              <h1 className="mt-2 text-2xl font-bold text-[#153D36]">
                API Sentinel
              </h1>
            </div>

            <p className="text-sm font-semibold uppercase tracking-wider text-[#087F70]">
              Welcome back
            </p>

            <h2 className="mt-3 text-3xl font-bold text-[#153D36]">
              Sign in to your account
            </h2>

            <p className="mt-3 text-sm text-slate-500">
              Enter your credentials to access your monitoring dashboard.
            </p>

            <form onSubmit={handleSubmit} className="mt-9 space-y-5">

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Email address
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-[#FAFCFB] px-4 py-3.5 text-slate-800 outline-none transition focus:border-[#087F70] focus:ring-4 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Password
                </label>

                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-[#FAFCFB] px-4 py-3.5 pr-12 text-slate-800 outline-none transition focus:border-[#087F70] focus:ring-4 focus:ring-emerald-100"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#087F70]"
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#087F70] py-3.5 font-semibold text-white shadow-lg shadow-emerald-900/10 transition hover:bg-[#06695E] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign in"}
              </button>

            </form>

            <p className="mt-8 text-center text-sm text-slate-500">
              Don't have an account?{" "}
              <Link
                to="/register"
                className="font-semibold text-[#087F70] hover:underline"
              >
                Create account
              </Link>
            </p>

            <p className="mt-12 text-center text-xs text-slate-400">
              API Sentinel · Intelligent API Monitoring
            </p>

          </div>
        </section>

      </div>
    </main>
  );
}

export default Login;
