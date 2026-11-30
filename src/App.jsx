import { useEffect } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import AboutSection from "./components/AboutSection.jsx";
import AuthPage from "./components/AuthPage.jsx";
import ServicesPage from "./components/ServicesPage.jsx";
import TrackOrderPage from "./components/TrackOrderPage.jsx";
import HomemakerRegisterPage from "./components/HomemakerRegisterPage.jsx";
import BookingSummaryPage from "./components/BookingSummaryPage.jsx";
import {
  HowItWorksSection,
  ServicesSection,
  SiteFooter,
  TestimonialsSection,
} from "./components/HomeSections.jsx";
import heroCleanerImage from "./assets/hellio42-ai-generated-9226395.png";

function HomePage() {
  return (
    <>
      <main>
        <section className="hero" id="home" aria-labelledby="hero-title">
          <div className="hero-content">
            <div className="hero-copy">
              <h1 id="hero-title">
                Home Services,
                <br />
                By Reaching Your
                <br />
                <span>Doorstep</span>
              </h1>
              <p className="hero-description">
                Ensuring the satisfaction and happiness of every customer
                through reliable, quality home services.
              </p>
              <Link className="hero-cta" to="/services">
                Book Service
              </Link>
            </div>
            <div className="hero-visual">
              <img
                className="hero-image"
                src={heroCleanerImage}
                alt="A HomeMaker professional holding a broom"
                width="580"
                height="1024"
              />
            </div>
          </div>
        </section>
        <AboutSection />
        <ServicesSection />
        <HowItWorksSection />
        <TestimonialsSection />
      </main>
      <SiteFooter />
    </>
  );
}

function App() {
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return undefined;
    }

    const id = decodeURIComponent(location.hash.slice(1));
    let frameId;
    let attempts = 0;

    const tryScroll = () => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      } else if (attempts < 10) {
        attempts += 1;
        frameId = requestAnimationFrame(tryScroll);
      }
    };

    frameId = requestAnimationFrame(tryScroll);
    return () => cancelAnimationFrame(frameId);
  }, [location.pathname, location.hash]);

  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/booking-summary" element={<BookingSummaryPage />} />
        <Route path="/join-homemaker" element={<HomemakerRegisterPage />} />
        <Route path="/homemaker-register" element={<HomemakerRegisterPage />} />
        <Route path="/track-order" element={<TrackOrderPage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/signup" element={<AuthPage mode="signup" />} />
        <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
