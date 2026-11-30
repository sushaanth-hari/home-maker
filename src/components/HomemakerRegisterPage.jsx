import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Lock,
  Phone,
  MapPin,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Briefcase,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import { registerHomemaker, MIN_PASSWORD_LENGTH } from "../authService.js";
import { SiteFooter } from "./HomeSections.jsx";
import hmLogo from "../assets/hm-logo.png";
import "./HomemakerRegisterPage.css";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^[0-9+\s\-()]{10,15}$/;

export default function HomemakerRegisterPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    username: "",
    password: "",
    confirmPassword: "",
    contactNumber: "",
    gender: "Female",
    address: "",
    category: "Home Cleaning & Deep Care",
    experienceYears: "3-5 years",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [registeredUser, setRegisteredUser] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (globalError) setGlobalError("");
  };

  const validate = () => {
    const errs = {};

    if (!formData.firstName.trim()) errs.firstName = "First name is required.";
    if (!formData.lastName.trim()) errs.lastName = "Last name is required.";

    if (!formData.email.trim()) {
      errs.email = "Email address is required.";
    } else if (!emailRegex.test(formData.email.trim())) {
      errs.email = "Please enter a valid email address.";
    }

    if (!formData.username.trim()) {
      errs.username = "Username is required.";
    } else if (formData.username.trim().length < 3) {
      errs.username = "Username must be at least 3 characters.";
    }

    if (!formData.password) {
      errs.password = "Password is required.";
    } else if (formData.password.length < MIN_PASSWORD_LENGTH) {
      errs.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    }

    if (!formData.confirmPassword) {
      errs.confirmPassword = "Confirm password is required.";
    } else if (formData.confirmPassword !== formData.password) {
      errs.confirmPassword = "Passwords do not match.";
    }

    if (!formData.contactNumber.trim()) {
      errs.contactNumber = "Contact number is required.";
    } else if (!phoneRegex.test(formData.contactNumber.trim())) {
      errs.contactNumber = "Please enter a valid 10-digit phone number.";
    }

    if (!formData.gender) {
      errs.gender = "Please select your gender.";
    }

    if (!formData.address.trim()) {
      errs.address = "Service operating address is required.";
    } else if (formData.address.trim().length < 8) {
      errs.address = "Please enter a detailed street and city address.";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGlobalError("");

    if (!validate()) {
      setGlobalError("Please correct all highlighted fields before submitting.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await registerHomemaker(formData);
      setRegisteredUser(res.user);
      setRegistrationSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setGlobalError(err.message || "Registration failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="hm-register-page">
      <main className="hm-register-container">
        {/* Top Header / Branding */}
        <div className="hm-register-header">
          <div className="hm-register-badge">
            <ShieldCheck size={16} />
            <span>Join Our Verified Professional Network</span>
          </div>
          <h1 className="hm-register-title">Homemaker Partner Registration</h1>
          <p className="hm-register-subtitle">
            Become a valued home service partner with HomeMaker. Enjoy fair earnings, flexible hours, and steady household bookings.
          </p>
        </div>

        {/* Success Modal / State */}
        {registrationSuccess ? (
          <div className="hm-register-success-card" role="region" aria-label="Registration confirmation">
            <div className="hm-register-success-icon">
              <CheckCircle2 size={48} />
            </div>
            <h2>Registration Successful!</h2>
            <p className="hm-register-success-msg">
              Welcome to HomeMaker, <strong>{registeredUser?.fullName}</strong>! Your partner account has been created and verified in our network.
            </p>

            <div className="hm-register-summary-box">
              <div className="hm-register-summary-row">
                <span>Username:</span>
                <strong>{registeredUser?.username}</strong>
              </div>
              <div className="hm-register-summary-row">
                <span>Email:</span>
                <strong>{registeredUser?.email}</strong>
              </div>
              <div className="hm-register-summary-row">
                <span>Phone:</span>
                <strong>{registeredUser?.phone}</strong>
              </div>
              <div className="hm-register-summary-row">
                <span>Role:</span>
                <span className="hm-badge-role">Verified Homemaker</span>
              </div>
            </div>

            <div className="hm-register-success-actions">
              <Link to="/login" className="hm-register-btn-primary">
                Proceed to Login
                <ArrowRight size={18} />
              </Link>
              <Link to="/services" className="hm-register-btn-secondary">
                Explore Services
              </Link>
            </div>
          </div>
        ) : (
          /* Registration Form Card */
          <div className="hm-register-card">
            {globalError && (
              <div className="hm-register-alert-error" role="alert">
                <AlertCircle size={18} />
                <span>{globalError}</span>
              </div>
            )}

            <form className="hm-register-form" onSubmit={handleSubmit} noValidate>
              <div className="hm-form-section-title">
                <span>1</span>
                <h3>Personal Information</h3>
              </div>

              <div className="hm-form-row hm-form-two-col">
                <div className={`hm-form-group ${errors.firstName ? "hm-has-error" : ""}`}>
                  <label htmlFor="firstName">
                    First Name <span className="hm-req">*</span>
                  </label>
                  <div className="hm-input-wrap">
                    <User size={18} className="hm-input-icon" />
                    <input
                      id="firstName"
                      name="firstName"
                      type="text"
                      placeholder="e.g. Lakshmi"
                      value={formData.firstName}
                      onChange={handleChange}
                    />
                  </div>
                  {errors.firstName && <span className="hm-error-msg">{errors.firstName}</span>}
                </div>

                <div className={`hm-form-group ${errors.lastName ? "hm-has-error" : ""}`}>
                  <label htmlFor="lastName">
                    Last Name <span className="hm-req">*</span>
                  </label>
                  <div className="hm-input-wrap">
                    <User size={18} className="hm-input-icon" />
                    <input
                      id="lastName"
                      name="lastName"
                      type="text"
                      placeholder="e.g. Devi"
                      value={formData.lastName}
                      onChange={handleChange}
                    />
                  </div>
                  {errors.lastName && <span className="hm-error-msg">{errors.lastName}</span>}
                </div>
              </div>

              <div className="hm-form-row hm-form-two-col">
                <div className={`hm-form-group ${errors.email ? "hm-has-error" : ""}`}>
                  <label htmlFor="email">
                    Email Address <span className="hm-req">*</span>
                  </label>
                  <div className="hm-input-wrap">
                    <Mail size={18} className="hm-input-icon" />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="e.g. lakshmi.devi@example.com"
                      value={formData.email}
                      onChange={handleChange}
                    />
                  </div>
                  {errors.email && <span className="hm-error-msg">{errors.email}</span>}
                </div>

                <div className={`hm-form-group ${errors.username ? "hm-has-error" : ""}`}>
                  <label htmlFor="username">
                    Username <span className="hm-req">*</span>
                  </label>
                  <div className="hm-input-wrap">
                    <span className="hm-input-prefix">@</span>
                    <input
                      id="username"
                      name="username"
                      type="text"
                      placeholder="e.g. lakshmipro"
                      value={formData.username}
                      onChange={handleChange}
                    />
                  </div>
                  {errors.username && <span className="hm-error-msg">{errors.username}</span>}
                </div>
              </div>

              <div className="hm-form-section-title">
                <span>2</span>
                <h3>Security &amp; Contact</h3>
              </div>

              <div className="hm-form-row hm-form-two-col">
                <div className={`hm-form-group ${errors.password ? "hm-has-error" : ""}`}>
                  <label htmlFor="password">
                    Password <span className="hm-req">*</span>
                  </label>
                  <div className="hm-input-wrap">
                    <Lock size={18} className="hm-input-icon" />
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
                      value={formData.password}
                      onChange={handleChange}
                    />
                    <button
                      type="button"
                      className="hm-password-toggle-btn"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {errors.password && <span className="hm-error-msg">{errors.password}</span>}
                </div>

                <div className={`hm-form-group ${errors.confirmPassword ? "hm-has-error" : ""}`}>
                  <label htmlFor="confirmPassword">
                    Confirm Password <span className="hm-req">*</span>
                  </label>
                  <div className="hm-input-wrap">
                    <Lock size={18} className="hm-input-icon" />
                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Repeat your password"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                    />
                    <button
                      type="button"
                      className="hm-password-toggle-btn"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    >
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {errors.confirmPassword && <span className="hm-error-msg">{errors.confirmPassword}</span>}
                </div>
              </div>

              <div className="hm-form-row hm-form-two-col">
                <div className={`hm-form-group ${errors.contactNumber ? "hm-has-error" : ""}`}>
                  <label htmlFor="contactNumber">
                    Contact Number <span className="hm-req">*</span>
                  </label>
                  <div className="hm-input-wrap">
                    <Phone size={18} className="hm-input-icon" />
                    <input
                      id="contactNumber"
                      name="contactNumber"
                      type="tel"
                      placeholder="e.g. 9876543210"
                      value={formData.contactNumber}
                      onChange={handleChange}
                    />
                  </div>
                  {errors.contactNumber && <span className="hm-error-msg">{errors.contactNumber}</span>}
                </div>

                <div className={`hm-form-group ${errors.gender ? "hm-has-error" : ""}`}>
                  <label htmlFor="gender">
                    Gender <span className="hm-req">*</span>
                  </label>
                  <div className="hm-input-wrap">
                    <select
                      id="gender"
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                    >
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>
                  {errors.gender && <span className="hm-error-msg">{errors.gender}</span>}
                </div>
              </div>

              <div className="hm-form-section-title">
                <span>3</span>
                <h3>Work Details &amp; Address</h3>
              </div>

              <div className="hm-form-row hm-form-two-col">
                <div className="hm-form-group">
                  <label htmlFor="category">Primary Service Specialization</label>
                  <div className="hm-input-wrap">
                    <Briefcase size={18} className="hm-input-icon" />
                    <select
                      id="category"
                      name="category"
                      value={formData.category}
                      onChange={handleChange}
                    >
                      <option value="Home Cleaning & Deep Care">Home Cleaning &amp; Deep Care</option>
                      <option value="Kitchen & Meal Prep Care">Kitchen &amp; Meal Prep Care</option>
                      <option value="Plumbing & Water Flow">Plumbing &amp; Water Flow</option>
                      <option value="Electrical & Power Care">Electrical &amp; Power Care</option>
                      <option value="Carpentry & Woodwork">Carpentry &amp; Woodwork</option>
                      <option value="Wall Painting & Decor">Wall Painting &amp; Decor</option>
                      <option value="Pest Control & Protection">Pest Control &amp; Protection</option>
                      <option value="Elder & Family Assistance">Elder &amp; Family Assistance</option>
                    </select>
                  </div>
                </div>

                <div className="hm-form-group">
                  <label htmlFor="experienceYears">Experience Level</label>
                  <div className="hm-input-wrap">
                    <select
                      id="experienceYears"
                      name="experienceYears"
                      value={formData.experienceYears}
                      onChange={handleChange}
                    >
                      <option value="1-2 years">1–2 years</option>
                      <option value="3-5 years">3–5 years (Recommended)</option>
                      <option value="5-8 years">5–8 years</option>
                      <option value="8+ years">8+ years</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className={`hm-form-group ${errors.address ? "hm-has-error" : ""}`}>
                <label htmlFor="address">
                  Service Area / Residential Address <span className="hm-req">*</span>
                </label>
                <div className="hm-input-wrap hm-textarea-wrap">
                  <MapPin size={18} className="hm-input-icon hm-textarea-icon" />
                  <textarea
                    id="address"
                    name="address"
                    rows={3}
                    placeholder="Enter your complete street address, locality, city and pincode"
                    value={formData.address}
                    onChange={handleChange}
                  />
                </div>
                {errors.address && <span className="hm-error-msg">{errors.address}</span>}
              </div>

              <div className="hm-form-agreement">
                <label className="hm-checkbox-label">
                  <input type="checkbox" defaultChecked required />
                  <span>
                    I confirm that the information provided is accurate and agree to HomeMaker's professional service standards and safety guidelines.
                  </span>
                </label>
              </div>

              <div className="hm-form-submit-row">
                <button
                  type="submit"
                  className="hm-register-submit-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Registering Partner Profile..." : "Submit Partner Application"}
                </button>
              </div>

              <p className="hm-form-login-hint">
                Already registered as a partner or customer?{" "}
                <Link to="/login">Log in here</Link>
              </p>
            </form>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
