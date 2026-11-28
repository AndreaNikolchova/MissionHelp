import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { CATEGORY_INFO } from '../constants.js';

const CATEGORY_BLURBS = {
  transport: 'До болница, аптека или на гости',
  shopping: 'Пазар, аптека, доставка до вратата',
  cleaning: 'Леко почистване у дома',
  donation: 'Храна, дрехи, вещи с грижа',
  home_event: 'Празник и компания в дома',
  companionship: 'Разговор, разходка, време заедно',
};

const CATEGORY_TONES = {
  transport: 'tone-coral',
  shopping: 'tone-teal',
  cleaning: 'tone-navy',
  donation: 'tone-coral',
  home_event: 'tone-teal',
  companionship: 'tone-navy',
};

export default function Home() {
  const { user } = useAuth();
  const trackRef = useRef(null);

  function scrollCats(dir) {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector('.cat-card');
    if (!card) return;
    const gap = Number.parseFloat(getComputedStyle(el).columnGap || getComputedStyle(el).gap) || 20;
    const step = card.getBoundingClientRect().width + gap;
    // Desktop: превърти по 3 карти; телефон: по 1
    const visible = Math.max(1, Math.round(el.clientWidth / step));
    el.scrollBy({ left: dir * step * visible, behavior: 'smooth' });
  }

  return (
    <div className="home">
      <section className="hero-bleed">
        <div className="hero-bleed__media" aria-hidden="true" />
        <div className="hero-bleed__veil" aria-hidden="true" />
        <div className="hero-bleed__glow" aria-hidden="true" />
        <div className="container hero-bleed__content">
          <img
            src="/logo.png"
            alt="Мисия Подкрепа — платформа за доброволчество"
            className="hero-logo reveal"
          />
          <h1 className="reveal reveal-delay-1">Помощ, когато е нужна най-много</h1>
          <p className="hero-lead reveal reveal-delay-2">
            Свързваме доброволци с възрастни хора — превоз, покупки, почистване и компания,
            с верифицирани профили за спокойствие.
          </p>
          <div className="hero-actions reveal reveal-delay-3">
            <Link to="/events" className="btn accent lg">
              {user?.role === 'elderly' ? 'Моите заявки' : 'Виж заявките'}
            </Link>
            {!user ? (
              <Link to="/register" className="btn ghost-light lg">
                Регистрация
              </Link>
            ) : user.role === 'elderly' ? (
              <Link to="/create" className="btn ghost-light lg">
                Създай заявка
              </Link>
            ) : user.role === 'volunteer' ? (
              <Link to="/verify" className="btn ghost-light lg">
                Верифицирай се
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      {/* Категории — хоризонтален карусел */}
      <section className="home-section cat-carousel-section">
        <div className="container">
          <div className="spread cat-carousel-head">
            <div>
              <h2 className="title">С какво помагаме</h2>
              <p className="subtitle" style={{ marginBottom: 0 }}>
                Плъзни или ползвай стрелките — избери и виж заявките.
              </p>
            </div>
            <div className="cat-carousel-nav">
              <button type="button" className="cat-nav-btn" onClick={() => scrollCats(-1)} aria-label="Назад">
                ←
              </button>
              <button type="button" className="cat-nav-btn" onClick={() => scrollCats(1)} aria-label="Напред">
                →
              </button>
            </div>
          </div>
        </div>

        <div className="container cat-carousel-wrap">
          <div className="cat-carousel" ref={trackRef}>
            {Object.entries(CATEGORY_INFO).map(([key, info]) => (
              <Link
                key={key}
                to={`/events?category=${key}`}
                className={`cat-card ${CATEGORY_TONES[key] || 'tone-navy'}`}
              >
                <span className="cat-card__icon" aria-hidden="true">{info.icon}</span>
                <span className="cat-card__label">{info.label}</span>
                <span className="cat-card__blurb">{CATEGORY_BLURBS[key]}</span>
                <span className="cat-card__cta">Виж заявки →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="home-section home-section--tint">
        <div className="container">
          <h2 className="title">Как работи</h2>
          <p className="subtitle">Три стъпки до реална помощ.</p>
          <ol className="steps">
            <li className="step">
              <span className="step__num">01</span>
              <div>
                <h3>Регистрирай се</h3>
                <p className="muted">Като доброволец или като човек, който търси помощ.</p>
              </div>
            </li>
            <li className="step">
              <span className="step__num">02</span>
              <div>
                <h3>Верифицирай се с AI</h3>
                <p className="muted">
                  За чувствителни задачи — лична карта и селфи, проверени автоматично.
                </p>
              </div>
            </li>
            <li className="step">
              <span className="step__num">03</span>
              <div>
                <h3>Помагай наблизо</h3>
                <p className="muted">Кандидатствай по заявки и направи деня на някого по-лек.</p>
              </div>
            </li>
          </ol>
        </div>
      </section>

      <section className="home-section home-cta">
        <div className="container home-cta__inner">
          <div>
            <h2 className="title" style={{ marginBottom: 8 }}>Готов ли си да се включиш?</h2>
            <p className="muted" style={{ margin: 0, maxWidth: 440 }}>
              Отвори заявките или създай профил — отнема минута.
            </p>
          </div>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <Link to="/events" className="btn accent">
              {user?.role === 'elderly' ? 'Моите заявки' : 'Към заявките'}
            </Link>
            {!user && <Link to="/register" className="btn ghost">Регистрация</Link>}
            {user?.role === 'elderly' && <Link to="/create" className="btn ghost">Нова заявка</Link>}
          </div>
        </div>
      </section>
    </div>
  );
}
