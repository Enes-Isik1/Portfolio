/* ============================================================
   ENES ISIK — PORTFOLIO SCRIPT
   Theme-Switch · 3D-Tilt · Scroll-Reveal · Sternenstaub · Stitch-Live
   ============================================================ */

(() => {
  'use strict';

  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----------------------------------------------------------
     1) THEME TOGGLE (Dark <-> Light, persisted in localStorage)
  ---------------------------------------------------------- */
  const initTheme = () => {
    const toggle = document.getElementById('theme-toggle');
    const stored = localStorage.getItem('portfolio-theme');
    const theme = stored || 'dark';

    root.setAttribute('data-theme', theme);
    toggle.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');

    toggle.addEventListener('click', () => {
      const current = root.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      toggle.setAttribute('aria-pressed', next === 'light' ? 'true' : 'false');
      localStorage.setItem('portfolio-theme', next);
      logToStitch(`Theme gewechselt zu "${next === 'dark' ? 'Anthrazit/Platin' : 'Creme/Champagner'}"`);
      updateTrendSwatch();
    });
  };

  /* ----------------------------------------------------------
     2) SCROLL REVEAL via IntersectionObserver
  ---------------------------------------------------------- */
  const initScrollReveal = () => {
    const targets = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window) || prefersReducedMotion) {
      targets.forEach(el => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -60px 0px' });

    targets.forEach(el => observer.observe(el));
  };

  /* ----------------------------------------------------------
     3) 3D TILT EFFECT auf Projekt-Karten
  ---------------------------------------------------------- */
  const initTilt = () => {
    if (prefersReducedMotion) return;
    const cards = document.querySelectorAll('[data-tilt]');
    const MAX_TILT = 9; // Grad

    cards.forEach(card => {
      let rafId = null;
      let pendingX = 0;
      let pendingY = 0;

      const applyTilt = () => {
        card.style.transform =
          `perspective(900px) rotateX(${pendingY}deg) rotateY(${pendingX}deg) translateZ(0)`;
        rafId = null;
      };

      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;  // 0..1
        const py = (e.clientY - rect.top) / rect.height;  // 0..1

        pendingX = (px - 0.5) * MAX_TILT * 2;
        pendingY = -(py - 0.5) * MAX_TILT * 2;

        // Glow-Position fürs Champagner/Platin-Glühen
        card.style.setProperty('--mx', `${px * 100}%`);
        card.style.setProperty('--my', `${py * 100}%`);

        if (!rafId) rafId = requestAnimationFrame(applyTilt);
      });

      card.addEventListener('mouseleave', () => {
        pendingX = 0;
        pendingY = 0;
        if (!rafId) rafId = requestAnimationFrame(applyTilt);
      });
    });
  };

  /* ----------------------------------------------------------
     4) SCHWEBENDES PARTIKELNETZWERK (Sternenstaub) — Hero-BG
  ---------------------------------------------------------- */
  const initStardust = () => {
    const canvas = document.getElementById('stardust');
    const ctx = canvas.getContext('2d');
    let width, height, particles;
    let animId = null;

    const DENSITY = 15000; // px² pro Partikel
    const MAX_SPEED = 0.12;
    const LINK_DIST = 130;

    const getAccentRGB = () => {
      const theme = root.getAttribute('data-theme');
      return theme === 'light' ? '184, 135, 62' : '215, 219, 224';
    };

    const resize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight * 0.75; // Hero-Bereich reicht
      const count = Math.min(90, Math.floor((width * height) / DENSITY));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * MAX_SPEED,
        vy: (Math.random() - 0.5) * MAX_SPEED,
        r: Math.random() * 1.4 + 0.4
      }));
    };

    const step = () => {
      ctx.clearRect(0, 0, width, height);
      const rgb = getAccentRGB();

      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, 0.55)`;
        ctx.fill();
      });

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i], b = particles[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < LINK_DIST) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(${rgb}, ${0.12 * (1 - dist / LINK_DIST)})`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }

      animId = requestAnimationFrame(step);
    };

    resize();
    window.addEventListener('resize', resize);

    if (!prefersReducedMotion) {
      step();
    } else {
      // Statisches Bild ohne Bewegung
      step();
      cancelAnimationFrame(animId);
    }
  };

  /* ----------------------------------------------------------
     5) STITCH LIVE-DASHBOARD (simulierte Design-Intelligenz)
  ---------------------------------------------------------- */
  const stitchState = {
    contrast: 7.2,
    harmony: 94,
    fps: 60,
    trendHues: ['#C9A15E', '#D7DBE0', '#B8873E', '#E4C98A', '#8FA3A6']
  };
  let trendIndex = 0;

  const pad = (n) => String(n).padStart(2, '0');

  const formatClock = (date) =>
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;

  const logToStitch = (message) => {
    const log = document.getElementById('stitch-log');
    if (!log) return;
    const entry = document.createElement('p');
    const time = document.createElement('span');
    time.className = 'log-time';
    time.textContent = `[${formatClock(new Date())}]`;
    entry.appendChild(time);
    entry.append(` ${message}`);
    log.prepend(entry);

    // Log-Länge begrenzen
    while (log.children.length > 6) {
      log.removeChild(log.lastChild);
    }
  };

  const updateTrendSwatch = () => {
    const swatch = document.getElementById('trend-swatch');
    const label = document.getElementById('trend-hex');
    if (!swatch || !label) return;
    const hex = stitchState.trendHues[trendIndex % stitchState.trendHues.length];
    swatch.style.background = hex;
    label.textContent = hex.toUpperCase();
  };

  const initStitchDashboard = () => {
    const clockEl = document.getElementById('stitch-clock');
    const contrastEl = document.getElementById('metric-contrast');
    const harmonyEl = document.getElementById('metric-harmony');
    const fpsEl = document.getElementById('metric-fps');
    const barContrast = document.getElementById('bar-contrast');
    const barHarmony = document.getElementById('bar-harmony');
    const barFps = document.getElementById('bar-fps');

    if (!clockEl) return;

    const renderBars = () => {
      barContrast.style.width = `${Math.min(100, (stitchState.contrast / 10) * 100)}%`;
      barHarmony.style.width = `${stitchState.harmony}%`;
      barFps.style.width = `${(stitchState.fps / 60) * 100}%`;
    };

    // Uhr
    setInterval(() => { clockEl.textContent = formatClock(new Date()); }, 1000);

    // Initiale Werte
    renderBars();
    updateTrendSwatch();

    const messages = [
      'Kontrastwerte gegen WCAG AA/AAA geprüft',
      'Trendfarben-Cluster von UI/UX Pro Max aktualisiert',
      'Layout-Shift-Analyse: 0.00 CLS erkannt',
      'Glassmorphism-Ebenen neu kalibriert',
      'Typografie-Rhythmus optimiert',
      'Motion-Frames auf GPU-Layer geprüft'
    ];

    if (prefersReducedMotion) return; // Ruhiger Zustand ohne Live-Ticker

    setInterval(() => {
      // Kleine, plausible Schwankungen simulieren
      stitchState.contrast = +(7 + Math.random() * 1.4).toFixed(2);
      stitchState.harmony = Math.round(90 + Math.random() * 8);
      stitchState.fps = Math.round(57 + Math.random() * 3);

      contrastEl.textContent = stitchState.contrast.toFixed(2);
      harmonyEl.textContent = stitchState.harmony;
      fpsEl.textContent = stitchState.fps;
      renderBars();

      trendIndex++;
      if (trendIndex % 3 === 0) updateTrendSwatch();

      logToStitch(messages[Math.floor(Math.random() * messages.length)]);
    }, 3400);
  };

  /* ----------------------------------------------------------
     6) KONTAKTFORMULAR (Live via Supabase Backend)
  ---------------------------------------------------------- */
  const initContactForm = () => {
    const form = document.getElementById('contact-form');
    const statusDiv = document.getElementById('form-status');
    const submitBtn = document.getElementById('submit-btn');
    
    if (!form) return;

    // === SUPABASE CONFIGURATION ===
    const SUPABASE_URL = "https://pubnuarjjccirzlbrtoz.supabase.co";
    const SUPABASE_ANON_KEY = "sb_publishable_XIsoY_krS8ql5RGWMYtedQ_ZpbJ2Ucr";

    // Supabase-Client initialisieren
    const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    form.addEventListener('submit', async (e) => {
      e.preventDefault(); // Verhindert das Neuladen der Seite

      // Input-Werte sauber auslesen
      const nameVal = document.getElementById('name').value.trim();
      const emailVal = document.getElementById('email').value.trim();
      const messageVal = document.getElementById('message').value.trim();

      // UI-Feedback: Button sperren und Zustand anzeigen
      if (submitBtn) {
        submitBtn.innerText = "Wird gesendet...";
        submitBtn.disabled = true;
      }

      try {
        // Daten in die Supabase-Tabelle 'contacts' einfügen
        const { data, error } = await supabaseClient
          .from('contacts')
          .insert([{ name: nameVal, email: emailVal, message: messageVal }]);

        if (error) throw error;

        // Erfolg: Status anzeigen & Formular zurücksetzen
        if (statusDiv) {
          statusDiv.style.color = "#2ec4b6"; // Edles Premium-Grün
          statusDiv.innerText = `✓ Danke ${nameVal.split(' ')[0]}! Deine Nachricht wurde sicher in der Datenbank gespeichert.`;
        }
        
        form.reset(); // Formularfelder leeren
        logToStitch('Kundenanfrage erfolgreich in PostgreSQL gespeichert');

      } catch (error) {
        // Fehlerbehandlung
        console.error("Supabase Error:", error);
        if (statusDiv) {
          statusDiv.style.color = "#e71d36"; // Fehler-Rot
          statusDiv.innerText = "Fehler beim Senden: " + error.message;
        }
        logToStitch('Datenbank-Verbindungsfehler beim Formular');
      } finally {
        // Button wieder freigeben
        if (submitBtn) {
          submitBtn.innerText = "Nachricht senden";
          submitBtn.disabled = false;
        }
      }
    });
  };

  /* ----------------------------------------------------------
     7) FOOTER-JAHR
  ---------------------------------------------------------- */
  const initYear = () => {
    const el = document.getElementById('year');
    if (el) el.textContent = new Date().getFullYear();
  };

  /* ----------------------------------------------------------
     INIT
  ---------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initScrollReveal();
    initTilt();
    initStardust();
    initStitchDashboard();
    initContactForm();
    initYear();
  });
})();
