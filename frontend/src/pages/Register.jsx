
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Eye,
  EyeOff,
  Activity,
} from "lucide-react";

import { useAuth } from "../context/useAuth";

function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    password: "",
    confirmPassword: "",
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

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (new TextEncoder().encode(formData.password).length > 72) {
      setError("Password must not exceed 72 UTF-8 bytes.");
      return;
    }

    try {
      setLoading(true);

      await register({
        full_name: formData.full_name.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create your account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F1F5F3] p-4">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-6xl overflow-hidden rounded-3xl bg-white shadow-xl">

        {/* Branding panel */}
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
              Built for developers
            </p>

            <h1 className="mt-5 text-5xl font-bold leading-tight">
              Stay ahead of
              <br />
              every API issue.
            </h1>

            <p className="mt-6 text-lg leading-8 text-emerald-50">
              Monitor endpoints, understand failures and improve
              application reliability with intelligent insights.
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm text-emerald-100">
            <Activity size={17} />
            Your API monitoring workspace
          </div>

          <div className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full border-35 border-white/10" />
        </section>

        {/* Registration form */}
        <section className="flex w-full items-center justify-center px-6 py-10 sm:px-12 lg:w-1/2">

          <div className="w-full max-w-md">

            <div className="mb-7 lg:hidden">
              <ShieldCheck size={35} className="text-[#087F70]" />
              <h1 className="mt-2 text-2xl font-bold text-[#153D36]">
                API Sentinel
              </h1>
            </div>

            <p className="text-sm font-semibold uppercase tracking-wider text-[#087F70]">
              Get started
            </p>

            <h2 className="mt-2 text-3xl font-bold text-[#153D36]">
              Create your account
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Set up your workspace and start monitoring your APIs.
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">

              <div>
                <label htmlFor="full_name" className="mb-2 block text-sm font-semibold text-slate-700">
                  Full name
                </label>

                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  value={formData.full_name}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={100}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-[#FAFCFB] px-4 py-3.5 outline-none transition focus:border-[#087F70] focus:ring-4 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">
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
                  maxLength={255}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-[#FAFCFB] px-4 py-3.5 outline-none transition focus:border-[#087F70] focus:ring-4 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-700">
                  Password
                </label>

                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Minimum 8 characters"
                    value={formData.password}
                    onChange={handleChange}
                    minLength={8}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-[#FAFCFB] px-4 py-3.5 pr-12 outline-none transition focus:border-[#087F70] focus:ring-4 focus:ring-emerald-100"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#087F70]"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="mb-2 block text-sm font-semibold text-slate-700">
                  Confirm password
                </label>

                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-[#FAFCFB] px-4 py-3.5 outline-none transition focus:border-[#087F70] focus:ring-4 focus:ring-emerald-100"
                />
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
                {loading ? "Creating account..." : "Create account"}
              </button>

            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-semibold text-[#087F70] hover:underline"
              >
                Sign in
              </Link>
            </p>

            <p className="mt-8 text-center text-xs text-slate-400">
              API Sentinel · Intelligent API Monitoring
            </p>

          </div>
        </section>
      </div>
    </main>
  );
}

export default Register;
