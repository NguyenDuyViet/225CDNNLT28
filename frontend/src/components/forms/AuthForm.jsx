import { Eye, EyeOff, Lock, Mail, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";

export default function AuthForm({
  mode,
  form,
  onChange,
  onSubmit,
  loading,
  error,
}) {
  const isRegister = mode === "register";
  const [showPassword, setShowPassword] = useState(false);

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-4 py-10 lg:grid-cols-[1fr_440px]">
        <section className="hidden lg:block">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">
            AI CV Analysis
          </p>
          <h1 className="mt-4 max-w-xl text-4xl font-bold leading-tight text-slate-950">
            Recruitment intelligence for faster, fairer shortlisting.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-slate-600">
            Compare candidate CVs with job descriptions, surface missing skills,
            generate interview questions, and rank profiles with one clean workflow.
          </p>
        </section>

        <section className="card p-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-950">
              {isRegister ? "Create account" : "Welcome back"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {isRegister ? "Start analyzing candidates today." : "Sign in to continue."}
            </p>
          </div>

          <form className="mt-6 space-y-4" onSubmit={onSubmit}>
            {isRegister && (
              <label className="block">
                <span className="label">Full name</span>
                <div className="relative mt-1">
                  <UserRound className="absolute left-3 top-2.5 text-slate-400" size={18} />
                  <input
                    className="input pl-10"
                    name="full_name"
                    value={form.full_name}
                    onChange={onChange}
                    placeholder="Nguyen Duy Viet"
                    required
                  />
                </div>
              </label>
            )}

            <label className="block">
              <span className="label">Email</span>
              <div className="relative mt-1">
                <Mail className="absolute left-3 top-2.5 text-slate-400" size={18} />
                <input
                  className="input pl-10"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={onChange}
                  placeholder="you@example.com"
                  required
                />
              </div>
            </label>

            <label className="block">
              <span className="label">Password</span>
              <div className="relative mt-1">
                <Lock className="absolute left-3 top-2.5 text-slate-400" size={18} />
                <input
                  className="input pl-10 pr-10"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={onChange}
                  placeholder="At least 8 characters"
                  required
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 focus:outline-none"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            {isRegister && (
              <label className="block">
                <span className="label">Role</span>
                <select className="input mt-1" name="role" value={form.role} onChange={onChange}>
                  <option value="candidate">Candidate</option>
                  <option value="recruiter">Recruiter</option>
                  {/* Admin option removed - only available via database */}
                </select>
                <p className="mt-1 text-xs text-slate-400">
                  Admin accounts can only be created by system administrators
                </p>
              </label>
            )}

            {error && (
              <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </div>
            )}

            <button className="btn-primary w-full" type="submit" disabled={loading}>
              {loading ? "Processing..." : isRegister ? "Register" : "Login"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-500">
            {isRegister ? "Already have an account?" : "Need an account?"}{" "}
            <Link className="font-semibold text-brand-700 hover:text-brand-600" to={isRegister ? "/login" : "/register"}>
              {isRegister ? "Login" : "Register"}
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}