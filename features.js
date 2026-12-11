/* Added features: theme toggle, hero typing effect, scroll reveals, contact form. */

/* ------------------------------------------------------------------
   CONTACT FORM SETUP (2 minutes)
   1. Create a free form at https://formspree.io and copy its URL,
      for example: https://formspree.io/f/abcdwxyz
   2. Paste it below between the quotes.
   Until then, the form tells visitors to use WhatsApp instead.
------------------------------------------------------------------- */
const FORM_ENDPOINT = "";

document.addEventListener("DOMContentLoaded", () => {
  const reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Theme toggle ---------- */
  const root = document.documentElement;
  const themeBtn = document.getElementById("themeToggle");
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const applyTheme = (theme, save) => {
    root.setAttribute("data-theme", theme);
    if (themeMeta) themeMeta.setAttribute("content", theme === "dark" ? "#0c1320" : "#101a2a");
    if (themeBtn) {
      themeBtn.setAttribute("aria-pressed", String(theme === "dark"));
      themeBtn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    }
    if (save) { try { localStorage.setItem("theme", theme); } catch (e) {} }
  };
  applyTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light", false);
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      applyTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark", true);
    });
  }

  /* ---------- Hero typing effect ---------- */
  const typed = document.querySelector("[data-typed]");
  if (typed && !reduceMotion) {
    let words = [];
    try { words = JSON.parse(typed.getAttribute("data-typed")); } catch (e) {}
    if (words.length) {
      let w = 0, c = 0, deleting = false;
      const tick = () => {
        const word = words[w];
        c += deleting ? -1 : 1;
        typed.textContent = word.slice(0, c);
        let delay = deleting ? 38 : 75;
        if (!deleting && c === word.length) { deleting = true; delay = 1700; }
        else if (deleting && c === 0) { deleting = false; w = (w + 1) % words.length; delay = 350; }
        setTimeout(tick, delay);
      };
      typed.textContent = "";
      setTimeout(tick, 600);
    }
  }

  /* ---------- Scroll reveal ---------- */
  const targets = [
    ".section-intro", ".section-heading-row", ".about-content", ".skills-strip .eyebrow", ".skill-group",
    ".education-card", ".timeline-item", ".interest-grid", ".favorites-heading", ".favorites-carousel",
    ".carousel-hint", ".gallery-grid", ".gallery-help", ".contact-left", ".contact-form"
  ];
  const items = Array.from(document.querySelectorAll(targets.join(",")));
  items.forEach((el) => el.classList.add("reveal"));
  document.querySelectorAll(".skill-group, .timeline-item").forEach((el, i) => {
    el.style.setProperty("--d", ((i % 5) * 0.08) + "s");
  });
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add("in-view"); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add("in-view"));
  }

  /* ---------- Contact form ---------- */
  const form = document.getElementById("contactForm");
  if (form) {
    const status = document.getElementById("cfStatus");
    const submit = document.getElementById("cfSubmit");
    const label = submit.querySelector(".submit-label");
    const fields = {
      name: { input: form.elements.name, err: document.getElementById("cfNameErr") },
      email: { input: form.elements.email, err: document.getElementById("cfEmailErr") },
      message: { input: form.elements.message, err: document.getElementById("cfMessageErr") }
    };
    const setStatus = (text, type) => { status.className = "form-status" + (type ? " " + type : ""); status.textContent = text; };
    const setError = (key, text) => {
      const f = fields[key];
      f.err.textContent = text;
      f.input.closest(".field").classList.toggle("invalid", !!text);
      f.input.setAttribute("aria-invalid", text ? "true" : "false");
    };
    const validate = () => {
      let first = null;
      const name = fields.name.input.value.trim();
      const email = fields.email.input.value.trim();
      const message = fields.message.input.value.trim();
      setError("name", name.length < 2 ? "Enter your name." : "");
      setError("email", /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? "" : "Enter a valid email address.");
      setError("message", message.length < 10 ? "Write at least a short sentence (10 characters)." : "");
      ["name", "email", "message"].some((k) => { if (fields[k].err.textContent) { first = fields[k].input; return true; } return false; });
      if (first) first.focus();
      return !first;
    };
    Object.keys(fields).forEach((k) => fields[k].input.addEventListener("input", () => { if (fields[k].err.textContent) setError(k, ""); }));

    const showFallback = () => {
      status.className = "form-status err";
      status.textContent = "The contact form isn't connected yet. Message me on ";
      const a = document.createElement("a");
      const wa = document.querySelector('.social-links a[href*="wa.me"]');
      a.href = wa ? wa.href : "#contact"; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = "WhatsApp";
      status.appendChild(a);
      status.appendChild(document.createTextNode(" instead."));
    };

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      setStatus("", "");
      if (form.elements._gotcha.value) { form.reset(); setStatus("Message sent. Thank you!", "ok"); return; }
      if (!validate()) return;
      if (!FORM_ENDPOINT) { showFallback(); return; }
      submit.disabled = true; label.textContent = "Sending…";
      try {
        const response = await fetch(FORM_ENDPOINT, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: new FormData(form)
        });
        if (!response.ok) throw new Error("Request failed: " + response.status);
        form.reset();
        setStatus("Message sent. Thank you, I'll reply soon.", "ok");
      } catch (error) {
        setStatus("Your message didn't send. Check your connection and try again.", "err");
      } finally {
        submit.disabled = false; label.textContent = "Send message";
      }
    });
  }

  /* ---------- Active section highlight in the menu ---------- */
  const spyIds = ["about", "skills", "education", "journey", "interests", "favorites", "gallery", "contact"];
  const spyEls = spyIds.map((id) => document.getElementById(id)).filter(Boolean);
  const navLinks = Array.from(document.querySelectorAll('.site-nav a[href^="#"]:not(.nav-contact)'));
  let spyTicking = false;
  const updateSpy = () => {
    spyTicking = false;
    // On phones the open menu pushes the page down; account for it so the highlight stays correct.
    const menu = document.getElementById("siteNav");
    const line = window.innerHeight * 0.35 + (menu && menu.classList.contains("open") ? menu.offsetHeight : 0);
    let current = null;
    spyEls.forEach((el) => { if (el.getBoundingClientRect().top <= line) current = el.id; });
    if (current === "skills") current = "about";
    if (current === "contact") current = null;
    navLinks.forEach((a) => {
      const on = current && a.getAttribute("href") === "#" + current;
      a.classList.toggle("is-active", !!on);
      if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  };

  /* ---------- Back to top ---------- */
  const toTop = document.getElementById("backToTop");
  const updateTopButton = () => { if (toTop) toTop.classList.toggle("show", window.scrollY > 700); };
  if (toTop) {
    toTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      const skip = document.querySelector(".brand");
      if (skip) setTimeout(() => skip.focus({ preventScroll: true }), reduceMotion ? 0 : 500);
    });
  }
  const onScroll = () => {
    updateTopButton();
    if (!spyTicking) { spyTicking = true; requestAnimationFrame(updateSpy); }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ---------- Pause / play for the auto-sliding carousels ---------- */
  if (!reduceMotion) {
    window.carouselsPaused = false;
    const pauseButtons = [];
    const syncPause = () => pauseButtons.forEach((b) => {
      b.setAttribute("aria-pressed", String(window.carouselsPaused));
      b.querySelector(".pause-label").textContent = window.carouselsPaused ? "Play auto-slide" : "Pause auto-slide";
    });
    document.querySelectorAll(".carousel-hint, .gallery-help").forEach((anchor) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "carousel-pause"; b.setAttribute("aria-pressed", "false");
      b.innerHTML = '<svg class="icon-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>' +
        '<svg class="icon-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><span class="pause-label">Pause auto-slide</span>';
      b.addEventListener("click", () => { window.carouselsPaused = !window.carouselsPaused; syncPause(); });
      anchor.insertAdjacentElement("afterend", b);
      pauseButtons.push(b);
    });
  }
});
