import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Navigate, useNavigate } from "react-router-dom";
import { ShieldCheck, ArrowUpRight } from "lucide-react";
import { login } from "../api/client";
import { useSession } from "../auth/Auth";
import { ErrorBox } from "../components/UI";
const schema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});
export default function Login() {
  const session = useSession(),
    navigate = useNavigate();
  const [error, setError] = useState<unknown>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  if (session) return <Navigate to="/" replace />;
  return (
    <main className="login">
      <section className="login-story">
        <div className="brand">
          <span className="brand-icon">
            <ShieldCheck size={24} />
          </span>
          <span>
            Sentinel<small>FRAUD OPERATIONS</small>
          </span>
        </div>
        <div>
          <p className="eyebrow">DECISIONS WITH CONTEXT</p>
          <h1>
            A clear view.
            <br />A considered decision.
          </h1>
          <p>
            Follow transactions, investigate uncertainty,
            <br />
            and bring human judgment to every review.
          </p>
          <div className="login-line" />
          <span className="mono">
            01 / DETECT &nbsp; 02 / REVIEW &nbsp; 03 / RESOLVE
          </span>
        </div>
        <small>Antifraud MLOps · Operations console</small>
      </section>
      <section className="login-form">
        <div>
          <p className="eyebrow">WELCOME BACK</p>
          <h2>Sign in to your workspace</h2>
          <p className="muted">Use your administrator or analyst account.</p>
          <form
            onSubmit={handleSubmit(async (values) => {
              setError(undefined);
              try {
                await login(values.email, values.password);
                await navigate("/");
              } catch (e) {
                setError(e);
              }
            })}
          >
            <label>
              Email address
              <input
                autoComplete="username"
                type="email"
                placeholder="analyst1@bank.internal"
                {...register("email")}
              />
            </label>
            {errors.email && (
              <small className="field-error">{errors.email.message}</small>
            )}
            <label>
              Password
              <input
                type="password"
                autoComplete="current-password"
                {...register("password")}
              />
            </label>
            {errors.password && (
              <small className="field-error">{errors.password.message}</small>
            )}
            {!!error && <ErrorBox error={error} />}
            <button
              type="submit"
              className="button primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Signing in…" : "Open workspace"}
              <ArrowUpRight size={18} />
            </button>
          </form>
          <small className="muted">
            Your session stays in memory. Reloading signs you out.
          </small>
        </div>
      </section>
    </main>
  );
}
