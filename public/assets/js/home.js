/* zolatau.com: the name that changes script, my languages and the clock (the AI Translate demo is in demo.js) */
(() => {
  "use strict";
  const { $, $$, i18n, reduce, whenReady } = window.ZL;
  const d = document, root = d.documentElement;

  /* ── the first name: the old spelling leaves in a blur, then the new one comes ── */
  const NAMES = ["Иван", "Ivan", "イヴァン", "이반", "إيفان", "Іван", "อีวาน", "伊万"];
  const OWN = { es: "Iván", tr: "İvan", ru: "Иван", uk: "Іван", ar: "إيفان", th: "อีวาน", ja: "イヴァン", ko: "이반", zh: "伊万" };
  const LANG_OF = { "Иван": "ru", "Ivan": "en", "Iván": "es", "İvan": "tr", "イヴァン": "ja", "이반": "ko", "إيفان": "ar", "Іван": "uk", "อีวาน": "th", "伊万": "zh" };
  const own = code => OWN[code] || "Ivan";
  const nameMachine = () => {
    const box = $("[data-name-box]"), nm = box && $(".nm", box);
    if (!nm) return;
    let i = 0, timer = 0, started = false, busy = false;
    /* a long spelling never gets wider than the surname under it */
    const fit = () => {
      box.style.setProperty("--fit", 1);
      const w = box.clientWidth, sw = nm.scrollWidth;
      if (sw > w + 2) box.style.setProperty("--fit", (w / sw).toFixed(3));
    };
    const put = t => { nm.textContent = t; nm.lang = LANG_OF[t] || "en"; fit(); };
    const swap = t => {
      if (reduce.matches) { put(t); busy = false; return; }
      nm.className = "nm nm-out";
      setTimeout(() => {
        put(t);
        nm.className = "nm nm-in";
        setTimeout(() => { busy = false; }, 700);
      }, 390);
    };
    const step = () => {
      if (busy || d.hidden) return;
      const r = box.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      busy = true;
      i = (i + 1) % NAMES.length;
      if (NAMES[i] === nm.textContent) i = (i + 1) % NAMES.length;
      swap(NAMES[i]);
    };
    const begin = code => {
      const t = own(code);
      i = Math.max(0, NAMES.indexOf(t === "Iván" || t === "İvan" ? "Ivan" : t));
      put(t);
    };
    i18n.on(code => {
      clearInterval(timer);
      busy = false;
      nm.className = "nm";
      begin(code);
      if (started && !reduce.matches) timer = setInterval(step, 2800);
    });
    if (i18n.applied) begin(i18n.lang);
    whenReady(() => {
      started = true;
      if (!reduce.matches) timer = setInterval(step, 2800);
    });
    addEventListener("resize", fit);
    if (d.fonts) d.fonts.ready.then(fit);
  };

  /* ── my languages rise from under their lines as one group, a beat apart; the one above sinks a little ── */
  const risers = () => {
    const lists = $$("[data-rows]");
    if (!lists.length) return;
    const up = () => {
      const vh = innerHeight;
      lists.forEach(l => {
        const items = [...l.children], tops = items.map(li => li.getBoundingClientRect().top), n = items.length;
        /* they rise top first when the first row reaches 78% of the screen,
           and drop bottom first when it goes back below that line */
        const on = reduce.matches || tops[0] < vh * 0.78;
        items.forEach((li, j) => {
          if (li.classList.contains("on") !== on) li.style.setProperty("--rd", (on ? j : n - 1 - j) * 90 + "ms");
          li.classList.toggle("on", on);
          li.classList.toggle("past", on && j < n - 1 && tops[j] < vh * 0.5);
        });
      });
    };
    let ur = 0;
    const upSoon = () => { if (!ur) ur = requestAnimationFrame(() => { ur = 0; up(); }); };
    addEventListener("scroll", upSoon, { passive: true });
    addEventListener("resize", upSoon);
    up();
  };

  /* ── the time in Belarus; from 23:00 to 7:00 the dot turns yellow, as I am most likely not around ── */
  const clock = () => {
    const el = $("[data-clock]"), dot = $("[data-dot]");
    if (!el) return;
    const f = () => {
      try {
        const now = new Date();
        el.textContent = new Intl.DateTimeFormat(i18n.lang, { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Minsk" }).format(now);
        const h = +new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Minsk" }).format(now);
        if (dot) dot.classList.toggle("is-night", h >= 23 || h < 7);
      } catch {}
    };
    const tick = () => { f(); setTimeout(tick, 60000 - (Date.now() % 60000) + 40); };
    tick();
    i18n.on(f);
  };

  /* ── every spelling of the name is fetched up front in the display face: a face that arrives in the middle
     of an animation makes the browser lay out and paint the page again, which shows as a stutter ── */
  const warmFonts = () => {
    if (!d.fonts || !d.fonts.load) return;
    const fam = getComputedStyle(root).getPropertyValue("--font-display").split(",")[0].trim();
    const show = () => d.fonts.load(`400 32px ${fam}`, NAMES.join("") + own(i18n.lang)).catch(() => {});
    i18n.on(show);
    if (i18n.applied) show();
  };

  warmFonts();
  nameMachine();
  risers();
  clock();
})();
