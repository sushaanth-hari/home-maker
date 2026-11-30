import { useState } from "react";
import {
  BadgeCheck,
  House,
  MessageCircle,
  Phone,
  Sparkles,
} from "lucide-react";
import hmLogo from "../assets/hm-logo.png";
import "./HomeSections.css";

const services = [
  {
    id: "home-cleaning",
    emoji: "🧹",
    name: "Home Cleaning",
    points: [
      "Sweeping & mopping",
      "Dusting & surface cleaning",
      "Bathroom cleaning",
      "Deep cleaning for festivals & move-ins",
      "And more...",
    ],
  },
  {
    id: "kitchen-family-care",
    emoji: "🍳",
    name: "Kitchen & Family Care",
    points: [
      "Daily cooking & meal preparation",
      "Dishwashing & kitchen cleaning",
      "Laundry & ironing",
      "Childcare & elderly care support",
      "And more...",
    ],
  },
];

const steps = [
  {
    icon: Phone,
    title: "Contact Us",
    description: "Call, message, or fill in our simple form to get started.",
  },
  {
    icon: House,
    title: "Choose Service",
    description: "Select from our range of household services and plans.",
  },
  {
    icon: MessageCircle,
    title: "Get a Quote",
    description: "Receive a clear, transparent price before any work begins.",
  },
  {
    icon: BadgeCheck,
    title: "Meet Your Helper",
    description: "We match you with a verified and trained professional.",
  },
  {
    icon: Sparkles,
    title: "Enjoy a Cared-For Home",
    description:
      "Relax while your home is looked after with care and consistency.",
  },
];

const testimonials = [
  {
    quote: "Punctual, polite, and very hardworking. My mornings are so much calmer now.",
    author: "Pravinth M.",
  },
  {
    quote:
      "Finally, a homemaker service I can trust. The staff are respectful, and my home always feels spotless.",
    author: "Raghul G.",
  },
  {
    quote:
      "They look after my parents with such patience and care. It gives me real peace of mind at work.",
    author: "Rukmani V.",
  },
];

function handleSelectableKeyDown(event, selectCard) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    selectCard();
  }
}

function ServicesSection() {
  const [selectedService, setSelectedService] = useState(null);

  const toggleCard = (id) => {
    setSelectedService((prev) => (prev === id ? null : id));
  };

  return (
    <section className="services-section" id="service" aria-labelledby="services-title">
      <div className="home-section-inner">
        <header className="home-section-heading">
          <p className="home-section-eyebrow">HOME, MADE EASIER</p>
          <h2 id="services-title">What We Service</h2>
        </header>

        <div className="services-grid">
          {services.map(({ id, emoji, name, points }) => {
            const selected = selectedService === id;

            return (
              <article
                className={`service-card${selected ? " service-card-selected" : ""}`}
                key={id}
                role="button"
                tabIndex={0}
                aria-pressed={selected}
                onClick={() => toggleCard(id)}
                onKeyDown={(event) => handleSelectableKeyDown(event, () => toggleCard(id))}
              >
                <h3 className="service-card-title">
                  <span className="service-card-emoji" aria-hidden="true">{emoji}</span>
                  <span>{name}</span>
                </h3>
                <ul>
                  {points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function HowItWorksSection() {
  return (
    <section
      className="process-section"
      id="how-it-works"
      aria-labelledby="process-title"
    >
      <div className="home-section-inner">
        <header className="home-section-heading">
          <p className="home-section-eyebrow">SIMPLE FROM THE START</p>
          <h2 id="process-title">How Our Service Works</h2>
        </header>

        <ol className="process-grid">
          {steps.map(({ icon: Icon, title, description }) => (
            <li className="process-step" key={title}>
              <span className="process-icon" aria-hidden="true">
                <Icon size={22} strokeWidth={1.8} />
              </span>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function TestimonialsSection() {
  const [selectedTestimonial, setSelectedTestimonial] = useState(0);

  return (
    <section
      className="testimonials-section"
      id="testimonials"
      aria-labelledby="testimonials-title"
    >
      <div className="home-section-inner">
        <header className="home-section-heading">
          <h2 id="testimonials-title">What Our Customers Say</h2>
        </header>

        <div className="testimonials-grid">
          {testimonials.map(({ quote, author }, index) => {
            const selected = selectedTestimonial === index;
            const selectCard = () => setSelectedTestimonial(index);

            return (
              <article
                className={`testimonial-card${selected ? " testimonial-card-selected" : ""}`}
                key={author}
                role="button"
                tabIndex={0}
                aria-pressed={selected}
                onClick={selectCard}
                onKeyDown={(event) => handleSelectableKeyDown(event, selectCard)}
              >
                <span className="testimonial-quote-mark" aria-hidden="true">
                  “
                </span>
                <blockquote>{quote}</blockquote>
                <p className="testimonial-author">— {author}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="site-footer" id="contact">
      <div className="footer-inner">
        <section className="footer-column" aria-labelledby="footer-brand-heading">
          <img className="footer-brand-logo" src={hmLogo} alt="HomeMaker" />
          <h2 id="footer-brand-heading">HomeMaker</h2>
          <p>
            Trusted, reliable household help for families across [City / State].
          </p>
        </section>

        <nav className="footer-column footer-links" aria-label="Quick Links">
          <h2>Quick Links</h2>
          <a href="#service">Services</a>
          <a href="#how-it-works">How It Works</a>
          <a href="#about">About Us</a>
          <a href="#contact">Contact</a>
        </nav>

        <section className="footer-column" aria-labelledby="footer-contact-heading">
          <h2 id="footer-contact-heading">Contact</h2>
          <p>support@[yourdomain].com</p>
          <p>bookings@[yourdomain].com</p>
          <p>+91 [Phone Number]</p>
        </section>
      </div>
      <p className="footer-copyright">
        © 2026 HomeMaker. All rights reserved.
      </p>
    </footer>
  );
}

export { ServicesSection, HowItWorksSection, TestimonialsSection, SiteFooter };
