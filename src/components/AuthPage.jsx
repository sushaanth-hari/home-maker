import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import hmLogo from "../assets/hm-logo.png";
import {
  MIN_PASSWORD_LENGTH,
  requestPasswordReset,
  signIn,
  signUp,
} from "../authService.js";
import "./AuthPage.css";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const rememberedEmailKey = "homemaker-remembered-email";

function AuthField({
  id,
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  autoComplete,
  error,
  hint,
  minLength,
  passwordVisible = false,
  onTogglePassword,
}) {
  const inputType = type === "password" && passwordVisible ? "text" : type;

  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className={`auth-input-wrap${onTogglePassword ? " auth-password-wrap" : ""}`}>
        <input
          id={id}
          name={id}
          type={inputType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          minLength={minLength}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={
            [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") ||
            undefined
          }
        />
        {onTogglePassword && (
          <button
            className="auth-password-toggle"
            type="button"
            aria-label={passwordVisible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            aria-pressed={passwordVisible}
            onClick={onTogglePassword}
          >
            {passwordVisible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        )}
      </div>
      {hint && (
        <p className="auth-field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="auth-field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

function AuthPage({ mode }) {
  const navigate = useNavigate();
  const isLogin = mode === "login";
  const isSignUp = mode === "signup";
  const isForgot = mode === "forgot";
  const [values, setValues] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isLogin) return;

    try {
      const active = window.localStorage.getItem("homemaker_user");
      if (active) {
        const parsed = JSON.parse(active);
        setNotice({
          type: "success",
          message: `You are already logged in as ${parsed.name || parsed.username || parsed.email}. Redirecting to home...`,
        });
        const timer = setTimeout(() => navigate("/", { replace: true }), 1200);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore
    }

    try {
      const savedEmail = window.localStorage.getItem(rememberedEmailKey);
      if (savedEmail) {
        setValues((current) => ({ ...current, email: savedEmail }));
        setRememberMe(true);
      }
    } catch {
      setNotice({
        type: "error",
        message: "Remember Me is unavailable in this browser.",
      });
    }
  }, [isLogin, navigate]);

  function updateField(field) {
    return (event) => {
      setValues((current) => ({ ...current, [field]: event.target.value }));
      setErrors((current) => ({ ...current, [field]: "" }));
      setNotice(null);
    };
  }

  function validateForm() {
    const nextErrors = {};

    if (isSignUp && !values.fullName.trim()) {
      nextErrors.fullName = "Enter your full name.";
    }

    if (isLogin) {
      if (!values.email.trim()) {
        nextErrors.email = "Enter your username or email address.";
      }
    } else {
      if (!values.email.trim()) {
        nextErrors.email = "Enter your email address.";
      } else if (!emailPattern.test(values.email.trim())) {
        nextErrors.email = "Enter a valid email address.";
      }
    }

    if (!isForgot && !values.password) {
      nextErrors.password = "Enter your password.";
    } else if (!isForgot && values.password.length < MIN_PASSWORD_LENGTH) {
      nextErrors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    }

    if (isSignUp && !values.confirmPassword) {
      nextErrors.confirmPassword = "Confirm your password.";
    } else if (
      isSignUp &&
      values.confirmPassword &&
      values.confirmPassword !== values.password
    ) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setNotice({
        type: "error",
        message: "Please correct the highlighted fields and try again.",
      });
      return false;
    }

    return true;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setNotice(null);

    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      if (isLogin) {
        try {
          if (rememberMe) {
            window.localStorage.setItem(
              rememberedEmailKey,
              values.email.trim(),
            );
          } else {
            window.localStorage.removeItem(rememberedEmailKey);
          }
        } catch {
          setNotice({
            type: "error",
            message: "Your Remember Me preference could not be saved.",
          });
        }

        const result = await signIn({
          username: values.email.trim(),
          email: values.email.trim(),
          password: values.password,
        });
        try {
          window.localStorage.setItem(
            "homemaker_user",
            JSON.stringify({
              email: values.email.trim(),
              name: result?.user?.name || values.email.trim().split("@")[0],
              phone: result?.user?.phone || "",
            })
          );
          window.dispatchEvent(new Event("homemaker_auth_change"));
        } catch {
          // ignore localStorage error
        }
        setNotice({ type: "success", message: "Signed in successfully." });
        navigate(result?.redirectTo || "/", { replace: true });
        return;
      }

      if (isSignUp) {
        const result = await signUp({
          fullName: values.fullName.trim(),
          email: values.email.trim(),
          password: values.password,
        });
        setNotice({
          type: "success",
          message: "Your HomeMaker account has been created.",
        });
        navigate(result?.redirectTo || "/login", { replace: true });
        return;
      }

      await requestPasswordReset(values.email.trim());
      setNotice({
        type: "success",
        message: "If the account exists, password reset instructions will be sent.",
      });
    } catch (error) {
      setNotice({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Authentication could not be completed. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleRememberChange(event) {
    const shouldRemember = event.target.checked;
    setRememberMe(shouldRemember);
    setNotice(null);

    if (!shouldRemember) {
      try {
        window.localStorage.removeItem(rememberedEmailKey);
      } catch {
        setNotice({
          type: "error",
          message: "Your Remember Me preference could not be cleared.",
        });
      }
    }
  }

  const heading = isLogin
    ? "Welcome Back"
    : isSignUp
      ? "Create Your Account"
      : "Forgot Password?";
  const subtitle = isLogin
    ? "Sign in to your HomeMaker account to continue."
    : isSignUp
      ? "Create your HomeMaker account to get started."
      : "Enter your email address to request password recovery.";
  const submitLabel = isLogin
    ? "Sign In"
    : isSignUp
      ? "Sign Up"
      : "Send Reset Link";

  return (
    <main className="auth-page">
      <section className="auth-form-panel" aria-labelledby="auth-title">
        <div className="auth-form-content">
          <header className="auth-topbar">
            <Link className="auth-logo" to="/" aria-label="HomeMaker home">
              <img src={hmLogo} alt="HomeMaker" />
              <span>HomeMaker</span>
            </Link>
            <Link className="auth-feedback-link" to="/#testimonials">
              Feedback
            </Link>
          </header>

          <h1 id="auth-title">{heading}</h1>
          <p className="auth-subtitle">{subtitle}</p>

          <form className="auth-form" noValidate onSubmit={handleSubmit}>
            {isSignUp && (
              <AuthField
                id="fullName"
                label="Full Name"
                value={values.fullName}
                onChange={updateField("fullName")}
                placeholder="Enter your full name"
                autoComplete="name"
                error={errors.fullName}
              />
            )}

            <AuthField
              id="email"
              label={isLogin ? "Username or Email Address" : "Email Address"}
              type={isLogin ? "text" : "email"}
              value={values.email}
              onChange={updateField("email")}
              placeholder={isLogin ? "Enter your username or email address" : "Enter your email address"}
              autoComplete={isLogin ? "username" : "email"}
              error={errors.email}
            />

            {!isForgot && (
              <AuthField
                id="password"
                label="Password"
                type="password"
                value={values.password}
                onChange={updateField("password")}
                placeholder="Enter your password."
                autoComplete={isSignUp ? "new-password" : "current-password"}
                minLength={MIN_PASSWORD_LENGTH}
                hint={`Use at least ${MIN_PASSWORD_LENGTH} characters.`}
                error={errors.password}
                passwordVisible={showPassword}
                onTogglePassword={() => setShowPassword((visible) => !visible)}
              />
            )}

            {isSignUp && (
              <AuthField
                id="confirmPassword"
                label="Confirm Password"
                type="password"
                value={values.confirmPassword}
                onChange={updateField("confirmPassword")}
                placeholder="Confirm your password"
                autoComplete="new-password"
                minLength={MIN_PASSWORD_LENGTH}
                error={errors.confirmPassword}
                passwordVisible={showConfirmPassword}
                onTogglePassword={() =>
                  setShowConfirmPassword((visible) => !visible)
                }
              />
            )}

            {isLogin && (
              <div className="auth-options">
                <label className="auth-remember">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={handleRememberChange}
                  />
                  <span>Remember Me</span>
                </label>
                <Link to="/forgot-password">Forgot Password?</Link>
              </div>
            )}

            {notice && (
              <p
                className={`auth-notice auth-notice-${notice.type}`}
                role={notice.type === "error" ? "alert" : "status"}
                aria-live="polite"
              >
                {notice.message}
              </p>
            )}

            <button
              className="hero-cta auth-submit"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Please wait..." : submitLabel}
            </button>
          </form>

          <p className="auth-form-footer">
            {isLogin ? (
              <>
                Don&apos;t have an account? <Link to="/signup">Sign Up</Link>
              </>
            ) : isSignUp ? (
              <>
                Already have an account? <Link to="/login">Sign In</Link>
              </>
            ) : (
              <>
                Remembered your password? <Link to="/login">Sign In</Link>
              </>
            )}
          </p>
          <Link className="auth-back-home" to="/">
            Back to Home
          </Link>
        </div>
      </section>

      <aside className="auth-brand-panel">
        <div className="auth-panel-brand">
          <span className="auth-panel-logo">
            <img src={hmLogo} alt="HomeMaker" />
          </span>
          <span>HomeMaker</span>
        </div>

        <div className="auth-brand-message">
          <span className="auth-gold-rule" aria-hidden="true" />
          <h2>A little help at home. A lot more peace of mind.</h2>
          <p>
            Reliable household support that helps families enjoy cleaner,
            happier and more comfortable homes.
          </p>
        </div>

        <Link className="auth-panel-feedback" to="/#testimonials">
          What Our Customers Say
        </Link>
      </aside>
    </main>
  );
}

export default AuthPage;
