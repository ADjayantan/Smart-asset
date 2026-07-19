import { useEffect, useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  clearPendingAdminReturnTo,
  DEMO_SESSION_KEY,
  getPendingAdminReturnTo,
  hasDemoSession,
  safeAdminReturnTo
} from "../session";

interface LoginErrors {
  email?: string;
  password?: string;
  form?: string;
}

function validateLogin(email: string, password: string): LoginErrors {
  const errors: LoginErrors = {};
  const normalizedEmail = email.trim();

  if (!normalizedEmail) errors.email = "Enter your work email.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) errors.email = "Enter a valid email address.";

  if (!password) errors.password = "Enter your password.";
  else if (password.length < 6) errors.password = "Password must be at least 6 characters.";

  return errors;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const stateReturnTo = (location.state as { returnTo?: unknown } | null)?.returnTo;
  const returnTo = stateReturnTo === undefined ? getPendingAdminReturnTo() : safeAdminReturnTo(stateReturnTo);
  const signedIn = hasDemoSession();

  useEffect(() => {
    if (signedIn) clearPendingAdminReturnTo();
  }, [signedIn]);

  if (signedIn) return <Navigate to={returnTo} replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateLogin(email, password);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    await new Promise((resolve) => window.setTimeout(resolve, 500));

    const session = JSON.stringify({
      email: email.trim().toLowerCase(),
      signedInAt: new Date().toISOString()
    });
    const selectedStorage = rememberMe ? window.localStorage : window.sessionStorage;
    const otherStorage = rememberMe ? window.sessionStorage : window.localStorage;
    try {
      selectedStorage.setItem(DEMO_SESSION_KEY, session);
      otherStorage.removeItem(DEMO_SESSION_KEY);
      clearPendingAdminReturnTo();
      navigate(returnTo, { replace: true });
    } catch {
      setErrors({ form: "This browser blocked session storage. Allow site storage and try again." });
      setIsSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-introduction" aria-labelledby="login-product-name">
        <div className="login-brand">
          <span className="login-brand-mark" aria-hidden="true">SA</span>
          <div>
            <strong id="login-product-name">Smart Asset Monitor</strong>
            <span>Organisation console</span>
          </div>
        </div>

        <div className="login-introduction-copy">
          <p className="eyebrow">Asset operations</p>
          <h1>One clear view of every system.</h1>
          <p>Track condition, maintenance schedules and urgent issues across your organisation from a single dashboard.</p>
          <ul className="login-feature-list">
            <li>Monitor system health across every department</li>
            <li>Open individual records from scannable QR tags</li>
            <li>Act on maintenance alerts before issues grow</li>
          </ul>
        </div>

        <p className="login-introduction-footer">Internal access for authorised staff</p>
      </section>

      <section className="login-form-region" aria-labelledby="login-heading">
        <div className="login-card">
          <header className="login-card-header">
            <p className="eyebrow">Welcome back</p>
            <h2 id="login-heading">Sign in to your account</h2>
            <p>Use your organisation email to continue.</p>
          </header>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            {errors.form && <div className="login-form-error" role="alert">{errors.form}</div>}
            <div className="form-field">
              <label htmlFor="login-email">Work email</label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="admin@organisation.com"
                value={email}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "login-email-error" : undefined}
                disabled={isSubmitting}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (errors.email) setErrors((current) => ({ ...current, email: undefined }));
                }}
              />
              {errors.email && <span className="field-error" id="login-email-error">{errors.email}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="login-password">Password</label>
              <div className="password-input-wrap">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "login-password-error" : undefined}
                  disabled={isSubmitting}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (errors.password) setErrors((current) => ({ ...current, password: undefined }));
                  }}
                />
                <button
                  className="password-visibility-button"
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  disabled={isSubmitting}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              {errors.password && <span className="field-error" id="login-password-error">{errors.password}</span>}
            </div>

            <label className="remember-option">
              <input
                type="checkbox"
                checked={rememberMe}
                disabled={isSubmitting}
                onChange={(event) => setRememberMe(event.target.checked)}
              />
              <span>Keep me signed in on this device</span>
            </label>

            <button className="login-submit-button" type="submit" disabled={isSubmitting}>
              {isSubmitting && <span className="button-spinner" aria-hidden="true" />}
              {isSubmitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="login-demo-note">Demo mode: use any valid email and a password with at least 6 characters.</p>
        </div>
      </section>
    </main>
  );
}
