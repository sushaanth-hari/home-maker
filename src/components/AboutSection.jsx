import { useState } from "react";
import "./AboutSection.css";

const cards = [
  {
    id: "vision",
    icon: "🌿",
    title: "Our Vision",
    description:
      "Our vision is to make every home a happier, healthier and more comfortable place to live. We want families to spend less time worrying about everyday household responsibilities and more time enjoying the moments that matter. By making reliable household support accessible, we aim to bring peace of mind to every family we serve.",
  },
  {
    id: "mission",
    icon: "🎯",
    title: "Our Mission",
    points: [
      "Deliver dependable, high-quality home services tailored to each customer's needs.",
      "Make it easy to find trusted professionals and get responsive support.",
      "Build lasting relationships through care, respect, and consistency.",
    ],
  },
  {
    id: "values",
    icon: "✨",
    title: "Our Core Values",
    points: [
      "Reliability: honour every commitment and arrive ready to help.",
      "Quality: take pride in careful, thorough work.",
      "Respect: treat every home and customer with consideration.",
    ],
  },
];

function AboutSection() {
  const [selectedCard, setSelectedCard] = useState("vision");

  function handleCardKeyDown(event, cardId) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setSelectedCard(cardId);
    }
  }

  return (
    <section className="about-section" id="about" aria-labelledby="about-title">
      <div className="about-inner">
        <header className="about-heading">
          <h2 id="about-title">About Us</h2>
          <p>Thoughtful care and dependable service, for every home.</p>
        </header>

        <div className="about-cards">
          {cards.map(({ id, icon, title, description, points }) => {
            const selected = selectedCard === id;

            return (
              <article
                className={`about-card${selected ? " about-card-selected" : ""}`}
                key={id}
                role="button"
                tabIndex={0}
                aria-pressed={selected}
                onClick={() => setSelectedCard(id)}
                onKeyDown={(event) => handleCardKeyDown(event, id)}
              >
                <h3 className="about-card-title">
                  <span aria-hidden="true">{icon}</span>
                  <span>{title}</span>
                </h3>
                {description && <p className="about-card-description">{description}</p>}
                {points && (
                  <ul className="about-card-list">
                    {points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default AboutSection;
