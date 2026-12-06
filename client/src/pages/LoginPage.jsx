import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";

export function LoginPage() {
  const { login, register, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [errorDetails, setErrorDetails] = useState([]);
  const [infoMessage, setInfoMessage] = useState("");

  const redirectTo = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ""}`
    : "/";

  function switchMode(nextMode) {
    setMode(nextMode);
    setErrorMessage("");
    setErrorDetails([]);
    setInfoMessage("");
    clearSessionNotice();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setErrorMessage("");
    setErrorDetails([]);
    setInfoMessage("");
    clearSessionNotice();

    try {
      if (mode === "login") {
        await login({ email, password });
        setPassword("");
        navigate(redirectTo, { replace: true });
      } else {
        await register({ email, password });
        setPassword("");
        setMode("login");
        setInfoMessage("Account created. You can now sign in.");
      }
    } catch (err) {
      setErrorMessage(err.message || "Request failed");
      setErrorDetails(Array.isArray(err.details) ? err.details : []);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-container">
      <section className="auth-card">
        <h1>Reading List</h1>
        <p className="auth-subtitle">
          {mode === "login" ? "Sign in to your account" : "Create a new account"}
        </p>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={mode === "login" ? "tab active" : "tab"}
            disabled={submitting}
            onClick={() => switchMode("login")}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={mode === "register" ? "tab active" : "tab"}
            disabled={submitting}
            onClick={() => switchMode("register")}
          >
            Register
          </button>
        </div>

        {sessionNotice && (
          <div className="notice-banner" role="status">
            {sessionNotice}
          </div>
        )}

        {infoMessage && (
          <div className="info-banner" role="status">
            {infoMessage}
          </div>
        )}

        {errorMessage && (
          <div className="error-banner" role="alert">
            <p>{errorMessage}</p>
            {errorDetails.length > 0 && (
              <ul>
                {errorDetails.map((detail, idx) => (
                  <li key={`${detail}-${idx}`}>{detail}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="auth-email">Email</label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting}
            required
          />

          <label htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={submitting}
            required
          />

          <button type="submit" className="primary-btn" disabled={submitting}>
            {submitting
              ? mode === "login"
                ? "Signing in..."
                : "Registering..."
              : mode === "login"
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>
      </section>
    </main>
  );
}
