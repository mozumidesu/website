/* zolatau.com: shared runtime (theme, the world, languages, navigation, loader, demos, cat) */
(() => {
  "use strict";
  const d = document, root = d.documentElement;
  const SELF = d.currentScript;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const page = d.body.dataset.page || "home";
  const bus = new EventTarget();
  const on = (n, f) => bus.addEventListener(n, f);
  const emit = n => bus.dispatchEvent(new Event(n));

  const LANGS = [
    ["de", "Deutsch"], ["en", "English"], ["es", "Español"], ["fr", "Français"], ["id", "Bahasa Indonesia"],
    ["pt", "Português"], ["ro", "Română"], ["ru", "Русский"], ["uk", "Українська"], ["tr", "Türkçe"],
    ["vi", "Tiếng Việt"], ["ar", "العربية"], ["th", "ไทย"], ["ja", "日本語"], ["ko", "한국어"], ["zh", "中文"]
  ];
  const CODES = LANGS.map(l => l[0]);

  /* ── storage: a cookie shared by zolatau.com and translate.zolatau.com, plus localStorage ── */
  const onDomain = /(^|\.)zolatau\.com$/.test(location.hostname);
  const store = {
    get(k) {
      const m = d.cookie.match(new RegExp("(?:^|; )zl-" + k + "=([^;]*)"));
      if (m) return decodeURIComponent(m[1]);
      try { return localStorage.getItem("zl-" + k); } catch { return null; }
    },
    set(k, v) {
      try { localStorage.setItem("zl-" + k, v); } catch {}
      if (onDomain) d.cookie = `zl-${k}=${encodeURIComponent(v)}; domain=zolatau.com; path=/; max-age=31536000; SameSite=Lax; Secure`;
    }
  };

  /* ── links between the two sites also work when the files are opened locally ── */
  const localLinks = () => {
    const file = location.protocol === "file:";
    const dev = file || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.hostname.endsWith(".workers.dev");
    if (!dev) return;
    const up = !file || page === "home" || page === "lost" ? "" : page === "privacy" ? "../../" : "../";
    const base = file
      ? { home: up + "index.html", translate: up + "translate/index.html", discord: up + "discord/index.html", telegram: up + "telegram/index.html", privacy: up + "translate/privacy/index.html" }
      : { home: "/", translate: "/translate/", discord: "/discord/", telegram: "/telegram/", privacy: "/translate/privacy/" };
    $$("[data-link]").forEach(a => {
      const hash = a.getAttribute("href").split("#")[1];
      a.href = base[a.dataset.link] + (hash ? "#" + hash : "");
    });
    d.addEventListener("click", e => {
      const a = e.target.closest && e.target.closest("[data-link]");
      if (!a) return;
      const u = new URL(a.href, location.href);
      u.searchParams.set("theme", theme.get());
      u.searchParams.set("lang", i18n.lang);
      a.href = u.href;
    }, true);
  };

  /* ── how many years have passed since a fixed day, by the clock in Minsk (UTC+3); the bio counts itself ── */
  const YEARS = (() => {
    const from = new Date(0x341C * 864e5), now = new Date(Date.now() + 3 * 36e5);
    const early = now.getUTCMonth() < from.getUTCMonth() ||
      (now.getUTCMonth() === from.getUTCMonth() && now.getUTCDate() < from.getUTCDate());
    return now.getUTCFullYear() - from.getUTCFullYear() - (early ? 1 : 0);
  })();

  /* ── languages ── */
  const i18n = {
    lang: CODES.includes(root.lang) ? root.lang : "en",
    dicts: {},
    fns: [],
    base: new URL("../i18n/", SELF.src).href,
    add(code, dict) { this.dicts[code] = dict; },
    t(k) {
      const a = this.dicts[this.lang], b = this.dicts.en;
      const v = a && a[k] != null ? a[k] : b && b[k] != null ? b[k] : "";
      return v.indexOf("{") < 0 ? v : v.replace("{age}", YEARS).replace("{years}", this.years());
    },
    /* one, few, many: Russian and Ukrainian need all three */
    years() {
      const f = String(this.t("home.years") || "").split("|");
      if (f.length < 2) return f[0] || "";
      const ten = YEARS % 10, hundred = YEARS % 100;
      if (ten === 1 && hundred !== 11) return f[0];
      if (ten >= 2 && ten <= 4 && (hundred < 12 || hundred > 14)) return f[1];
      return f[2] || f[1];
    },
    get data() { return this.dicts[this.lang] || this.dicts.en || {}; },
    on(f) { this.fns.push(f); },
    load(code) {
      if (this.dicts[code]) return Promise.resolve();
      return new Promise(res => {
        const s = d.createElement("script");
        s.src = this.base + code + ".js";
        s.onload = s.onerror = res;
        d.head.appendChild(s);
      });
    },
    async set(code, save) {
      if (!CODES.includes(code)) code = "en";
      await Promise.all([this.load(code), this.load("en")]);
      const changed = code !== this.lang;
      this.lang = code;
      if (save) store.set("lang", code);
      this.apply();
      if (changed || !this.applied) this.fns.forEach(f => f(code));
      this.applied = true;
    },
    apply() {
      const L = this.lang;
      root.lang = L;
      root.dir = L === "ar" ? "rtl" : "ltr";
      $$("[data-i18n]").forEach(el => { const v = this.t(el.dataset.i18n); if (v) el.textContent = v; });
      $$("[data-i18n-html]").forEach(el => { const v = this.t(el.dataset.i18nHtml); if (v) el.innerHTML = v; });
      $$("[data-i18n-attr]").forEach(el => el.dataset.i18nAttr.split(";").forEach(pair => {
        const [attr, key] = pair.split(":").map(s => s.trim());
        const v = this.t(key);
        if (v) el.setAttribute(attr, v);
      }));
      const title = this.t(page + ".title");
      if (title) d.title = title;
      const meta = $('meta[name="description"]'), desc = this.t(page + ".meta");
      if (meta && desc) meta.content = desc;
      $$("[data-lang-code]").forEach(el => (el.textContent = L.toUpperCase()));
      $$(".lang__opt").forEach(o => o.setAttribute("aria-selected", String(o.dataset.lang === L)));
      theme.label();
      root.classList.remove("i18n-wait");
    }
  };
  let readyI18n;
  i18n.ready = new Promise(r => (readyI18n = r));

  /* ── theme: dark by default and remembered on every page; a change plays a sunset or a sunrise, and every colour of the
     page fades with the sky. The theme lives in data-zl-theme, which nothing but this site touches (a viewer that embeds
     the page may set data-theme for its own reasons). The 404 is always dark ── */
  const THEME_BG = { dark: "#0B0814", light: "#ECEBF8" };
  const FIXED_DARK = page === "lost";
  let wanted = null;
  const theme = {
    get: () => (root.dataset.zlTheme === "light" ? "light" : "dark"),
    meta() { const m = $('meta[name="theme-color"]'); if (m) m.content = THEME_BG[this.get()]; },
    label() {
      $$("[data-theme-toggle]").forEach(b => b.setAttribute("aria-label", i18n.t(this.get() === "dark" ? "theme.toLight" : "theme.toDark") || "Theme"));
    },
    /* the choice is saved at once; the sky turns once the other theme's pictures are in, at most 1.2 s later, so the dunes
       never go missing halfway. A page brought back or told by another tab turns at once, without the sunset */
    set(next, instant) {
      if (FIXED_DARK || next === (wanted || this.get())) return;
      wanted = next;
      store.set("theme", next);
      const cls = next === "dark" ? "n" : "d";
      const turn = () => {
        if (wanted !== next) return;
        wanted = null;
        if (instant) root.classList.add("no-anim");
        root.dataset.zlTheme = next;
        this.label();
        this.meta();
        emit("theme");
        if (instant) requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("no-anim")));
      };
      world.load(cls);
      if (instant || reduce.matches) turn(); else world.ready(cls, 1200).then(turn);
    },
    toggle() { this.set((wanted || this.get()) === "dark" ? "light" : "dark"); }
  };

  /* a page brought back from the back-forward cache, or a choice made in another tab, catches up with the saved one */
  const catchUp = () => {
    const t = store.get("theme"), l = store.get("lang");
    if ((t === "light" || t === "dark") && t !== theme.get()) theme.set(t, true);
    if (l && CODES.includes(l) && l !== i18n.lang) i18n.set(l);
  };
  addEventListener("pageshow", e => { if (e.persisted) catchUp(); });
  addEventListener("storage", e => { if (e.key === "zl-theme" || e.key === "zl-lang") catchUp(); });

  /* ── the world: pre-rendered layers of dunes, moved by the scroll; nothing is drawn in 3D while the page runs ── */
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const world = (() => {
    /* both domains take the pictures from zolatau.com, so a page on the other domain finds them in the cache too */
    const el = $(".world"), base = onDomain ? "https://zolatau.com/assets/img/world/" : new URL("../img/world/", SELF.src).href;
    const SIZES = { far: [3200, 1600], mid: [3200, 1600], near: [3200, 1600], bird: [2400, 1200] };
    const PAINTS = !!(window.PerformanceObserver && PerformanceObserver.supportedEntryTypes && PerformanceObserver.supportedEntryTypes.includes("paint"));
    /* a picture is shown only once it has arrived: the current theme's first, then the other theme's as soon as those are
       in, so a change of theme finds its dunes already there. One that is already in the cache (every page after the
       first, a reload, a tab the browser brings back) is there from the first frame: decoded before that frame is drawn
       and without the fade, so the light low sky never flashes where the dunes will be. The other theme's, out of sight,
       are decoded off the main thread and before the sky turns (see `ready`) */
    const load = (cls, shown) => $$(`img.${cls}[data-src]`).forEach(img => {
      const n = img.dataset.src, kind = n.split("-")[0], [a, b] = SIZES[kind];
      img.decoding = shown ? "sync" : "async";
      img.sizes = kind === "bird" ? "100vw" : "(orientation: portrait) 170vh, 110vw";
      img.srcset = `${base}${n}-${b}.webp ${b}w, ${base}${n}-${a}.webp ${a}w`;
      img.removeAttribute("data-src");
      if (img.complete && img.naturalWidth) return img.classList.add("is-in", ...(shown ? ["is-now"] : []));
      /* one that comes from the disk a moment later, still before the page's first frame, is there at once too */
      img.addEventListener("load", () => {
        const early = shown && PAINTS && !performance.getEntriesByType("paint").length;
        img.decoding = early ? "sync" : "async";
        img.classList.add(...(early ? ["is-in", "is-now"] : ["is-in"]));
      }, { once: true });
    });
    /* resolves when every dune of a theme has arrived and been decoded, or failed, or after `most` milliseconds */
    const arrived = img => new Promise(r => {
      const done = () => (img.decode ? img.decode().then(r, r) : r());
      if (img.complete && img.naturalWidth && !img.dataset.src) return done();
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", r, { once: true });
    });
    const ready = (cls, most) => Promise.race([Promise.all($$(`.dune img.${cls}`).map(arrived)), sleep(most)]);
    const now = theme.get() === "dark" ? "n" : "d", other = now === "n" ? "d" : "n";
    load(now, true);
    if (!FIXED_DARK) ready(now, 4000).then(() => setTimeout(() => load(other), 300));
    if (!el) return { load, ready };

    /* the stars are drawn once, tall enough for a phone's toolbar to come and go. They come from a fixed seed, so a new
       width (a phone turned, a window resized) keeps the same sky instead of scattering it */
    const stars = () => {
      const cv = $(".stars", el);
      if (!cv) return;
      const dpr = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = Math.max(innerHeight, screen.height || 0);
      cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + "px";
      const x = cv.getContext("2d");
      x.scale(dpr, dpr);
      let seed = 0x2F6E2B1;
      const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const count = Math.round(w * h / 5200);
      for (let i = 0; i < count; i++) {
        const sx = rnd() * w, sy = Math.pow(rnd(), 1.6) * h * .78, r = rnd() < .06 ? 1.6 : .5 + rnd() * .8, a = .35 + rnd() * .65;
        if (r > 1.2) {
          const g = x.createRadialGradient(sx, sy, 0, sx, sy, r * 5);
          g.addColorStop(0, `rgba(235,228,255,${a * .5})`); g.addColorStop(1, "rgba(235,228,255,0)");
          x.fillStyle = g; x.beginPath(); x.arc(sx, sy, r * 5, 0, 7); x.fill();
        }
        x.fillStyle = `rgba(245,240,255,${a})`; x.beginPath(); x.arc(sx, sy, r, 0, 7); x.fill();
      }
    };
    stars();

    /* the ascent: as the page scrolls, the dunes sink and the sky deepens; a mouse moves the ranges a little apart.
       The screen is measured once per width, so a phone's toolbar sliding in and out does not shake the world */
    const L = { far: $('[data-layer="far"]', el), mid: $('[data-layer="mid"]', el), near: $('[data-layer="near"]', el) };
    const sky = $(".sky", el), orbs = $$(".orb", el);
    let maxY = 1, px = 0, pxTo = 0, raf = 0, VH = innerHeight, lastW = innerWidth;
    const measure = () => { maxY = Math.max(1, root.scrollHeight - innerHeight); };
    const place = () => {
      raf = 0;
      const vh = VH, y = reduce.matches ? 0 : scrollY;
      const p = clamp(y / (vh * 1.7), 0, 1), all = clamp(y / maxY, 0, 1);
      px += (pxTo - px) * .12;
      if (Math.abs(pxTo - px) > .002) raf = requestAnimationFrame(place);
      if (L.near) L.near.style.transform = `translate3d(${(px * -18).toFixed(1)}px,${(p * vh * .9).toFixed(1)}px,0)`;
      if (L.mid) L.mid.style.transform = `translate3d(${(px * -9).toFixed(1)}px,${(p * vh * .58).toFixed(1)}px,0)`;
      if (L.far) L.far.style.transform = `translate3d(${(px * -4).toFixed(1)}px,${(p * vh * .34).toFixed(1)}px,0)`;
      if (sky) sky.style.transform = `translate3d(0,${(all * vh * .68).toFixed(1)}px,0)`;
      const o = `${(px * -2).toFixed(1)}px ${(p * vh * .07).toFixed(1)}px`;
      orbs.forEach(b => (b.style.translate = o));
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(place); };
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", () => { measure(); if (innerWidth !== lastW) { lastW = innerWidth; VH = innerHeight; stars(); } ask(); });
    if (matchMedia("(hover: hover) and (pointer: fine)").matches && !reduce.matches) addEventListener("pointermove", e => { pxTo = e.clientX / innerWidth * 2 - 1; ask(); }, { passive: true });
    measure(); place();
    if (d.fonts) d.fonts.ready.then(() => { measure(); ask(); });
    on("ready", () => { measure(); ask(); });

    /* the sun and the moon are buttons: the one in the sky sets and the other rises */
    d.addEventListener("click", e => { const o = e.target.closest && e.target.closest("[data-orb]"); if (o) theme.set(o.dataset.orb === "sun" ? "dark" : "light"); });
    return { load, ready };
  })();

  /* ── language picker ── */
  const langPicker = () => {
    $$(".nav__lang").forEach(btn => {
      const menu = $("#" + btn.getAttribute("aria-controls"));
      if (!menu) return;
      const place = () => {
        if (!matchMedia("(min-width: 861px)").matches) return;
        const pr = btn.closest(".nav__pill").getBoundingClientRect();
        if (root.dir === "rtl") { menu.style.left = pr.left + "px"; menu.style.right = "auto"; }
        else { menu.style.right = (innerWidth - pr.right) + "px"; menu.style.left = "auto"; }
      };
      menu.innerHTML = LANGS.map(([c, n]) =>
        `<li role="none"><button type="button" class="lang__opt" role="option" data-lang="${c}" aria-selected="${c === i18n.lang}"><span lang="${c}">${n}</span><small>${c.toUpperCase()}</small></button></li>`
      ).join("");
      const opts = () => $$(".lang__opt", menu);
      const open = v => {
        btn.setAttribute("aria-expanded", String(v));
        if (v) place();
        menu.hidden = !v;
        if (v) (opts().find(o => o.getAttribute("aria-selected") === "true") || opts()[0]).focus();
      };
      btn.addEventListener("click", e => { e.stopPropagation(); open(menu.hidden); });
      menu.addEventListener("click", e => {
        const o = e.target.closest(".lang__opt");
        if (!o) return;
        open(false);
        btn.focus();
        i18n.set(o.dataset.lang, true);
      });
      menu.addEventListener("keydown", e => {
        const list = opts(), i = list.indexOf(d.activeElement);
        const go = n => { list[(n + list.length) % list.length].focus(); e.preventDefault(); };
        if (e.key === "ArrowDown" || e.key === "ArrowRight") go(i + 1);
        else if (e.key === "ArrowUp" || e.key === "ArrowLeft") go(i - 1);
        else if (e.key === "Home") go(0);
        else if (e.key === "End") go(-1);
        else if (e.key === "Escape" || e.key === "Tab") { open(false); if (e.key === "Escape") btn.focus(); }
      });
      d.addEventListener("click", e => { if (!menu.contains(e.target) && !btn.contains(e.target) && !menu.hidden) open(false); });
      addEventListener("resize", () => { if (!menu.hidden) place(); });
    });
  };

  /* ── navigation pill ── */
  const nav = () => {
    const el = $(".nav");
    if (!el) return;
    on("navopen", () => requestAnimationFrame(() => {
      el.classList.add("is-open");
      setTimeout(() => el.classList.add("is-done"), 1300);
    }));
    /* keyboard focus keeps the bar in place; a mouse click on a button does not */
    const keyboardInside = () => {
      try { return !!el.querySelector(":focus-visible"); } catch { return el.contains(d.activeElement); }
    };
    /* the bar hides only after a clear scroll down and comes back on a small scroll up */
    let last = scrollY, acc = 0, busy = false;
    addEventListener("scroll", () => {
      if (busy) return;
      busy = true;
      requestAnimationFrame(() => {
        const y = scrollY, dy = y - last;
        last = y;
        acc = dy > 0 ? Math.max(0, acc) + dy : Math.min(0, acc) + dy;
        if (y < innerHeight * .5 || acc < -36 || root.classList.contains("menu-lock") || keyboardInside()) el.classList.remove("is-hidden");
        else if (acc > 240) {
          el.classList.add("is-hidden");
          const m = $(".lang__menu", el);
          if (m && !m.hidden) { m.hidden = true; $(".nav__lang", el).setAttribute("aria-expanded", "false"); }
        }
        busy = false;
      });
    }, { passive: true });

    /* the blob follows the pointer and comes to rest on the section in view; it moves like a drop:
       the edge in front runs ahead, the one behind catches up */
    const links = $(".nav__links", el), blob = $(".nav__blob", el);
    let under = null, edges = null;
    const blobTo = a => {
      if (!blob) return;
      if (under) under.classList.remove("is-under");
      under = a && a.offsetWidth ? a : null;
      if (!under) { blob.style.opacity = "0"; edges = null; return; }
      under.classList.add("is-under");
      const l = under.offsetLeft, r = links.clientWidth - l - under.offsetWidth;
      if (edges && !reduce.matches) {
        const right = l > edges[0];
        const fast = ".32s cubic-bezier(.3, .9, .3, 1)", slow = ".62s cubic-bezier(.5, 0, .2, 1)";
        blob.style.transition = `left ${right ? slow : fast}, right ${right ? fast : slow}, opacity .3s`;
      } else blob.style.transition = "opacity .3s";
      blob.style.width = "auto";
      blob.style.left = l + "px";
      blob.style.right = r + "px";
      blob.style.opacity = "1";
      edges = [l, r];
    };
    const restBlob = () => blobTo(links && $("a.is-active", links));
    if (links && blob) {
      links.addEventListener("pointerover", e => { const a = e.target.closest("a"); if (a) blobTo(a); });
      links.addEventListener("pointerleave", restBlob);
      links.addEventListener("focusin", e => blobTo(e.target.closest("a")));
      links.addEventListener("focusout", () => requestAnimationFrame(() => { if (!links.contains(d.activeElement)) restBlob(); }));
      i18n.on(() => requestAnimationFrame(() => { edges = null; restBlob(); }));
      addEventListener("resize", () => { edges = null; restBlob(); }, { passive: true });
    }

    /* the link to the section in view is marked, in the bar, the menu and a page's contents. That section is the last one
       whose top has passed 40% of the screen; at the very bottom, the last one */
    const anchors = $$('.nav__links a[href^="#"], .menu__links a[href^="#"], .toc a[href^="#"]');
    const secs = [...new Set(anchors.map(a => a.hash))].map(h => d.getElementById(decodeURIComponent(h.slice(1)))).filter(Boolean)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    let cur = null;
    const pick = () => {
      if (!secs.length) return;
      const line = innerHeight * .4;
      let s = null;
      for (const x of secs) if (x.getBoundingClientRect().top <= line) s = x;
      if (innerHeight + scrollY >= root.scrollHeight - 4) s = secs[secs.length - 1];
      if (s === cur) return;
      cur = s;
      anchors.forEach(a => a.classList.toggle("is-active", !!s && a.hash === "#" + s.id));
      if (!links || !links.matches(":hover")) restBlob();
    };
    let pk = 0;
    const pickSoon = () => { if (!pk) pk = requestAnimationFrame(() => { pk = 0; pick(); }); };
    addEventListener("scroll", pickSoon, { passive: true });
    addEventListener("resize", pickSoon);
    on("navopen", pick);

    /* the language button in the footer opens the picker in the bar */
    $$("[data-lang-open]").forEach(b => b.addEventListener("click", e => {
      e.stopPropagation();
      el.classList.remove("is-hidden");
      const l = $(".nav__lang", el);
      if (l) l.click();
    }));

    $$("[data-theme-toggle]").forEach(b => b.addEventListener("click", () => theme.toggle()));
  };

  /* ── mobile menu ── */
  const mobileMenu = () => {
    const btn = $(".nav__menu-btn"), m = $("#menu");
    if (!btn || !m) return;
    m.hidden = false;
    m.inert = true;
    const set = v => {
      btn.setAttribute("aria-expanded", String(v));
      btn.setAttribute("aria-label", i18n.t(v ? "nav.close" : "nav.menu"));
      m.classList.toggle("is-open", v);
      m.inert = !v;
      root.classList.toggle("menu-lock", v);
    };
    btn.addEventListener("click", () => set(btn.getAttribute("aria-expanded") !== "true"));
    i18n.on(() => btn.setAttribute("aria-label", i18n.t(btn.getAttribute("aria-expanded") === "true" ? "nav.close" : "nav.menu")));
    m.addEventListener("click", e => { if (e.target.closest("a")) set(false); });
    d.addEventListener("keydown", e => { if (e.key === "Escape" && m.classList.contains("is-open")) { set(false); btn.focus(); } });
    matchMedia("(min-width: 861px)").addEventListener("change", e => { if (e.matches) set(false); });
  };

  /* ── scramble: text changes script letter by letter ── */
  const POOL = {
    lat: "abcdefghijklmnopqrstuvwxyz", LAT: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    cyr: "абвгдежзийклмнопрстуфхцчшщыэюя", CYR: "АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЭЮЯ",
    kata: "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン",
    hira: "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわん",
    han: "言語文字翻訳話中心大小山川水火木金土日月人口手目耳",
    ar: "ابتثجحخدذرزسشصضطظعغفقكلمنهوي", th: "กขคงจฉชซญดตถทธนบปผพฟภมยรลวศษสหอฮ",
    sym: "#%&*+=<>/|~^"
  };
  const poolFor = ch => {
    if (!ch || /\s/.test(ch)) return null;
    if (/[a-zß-ÿ]/.test(ch)) return POOL.lat;
    if (/[A-ZÀ-Þ]/.test(ch)) return POOL.LAT;
    if (/[а-яёіїєґў]/.test(ch)) return POOL.cyr;
    if (/[А-ЯЁІЇЄҐЎ]/.test(ch)) return POOL.CYR;
    if (/[゠-ヿ]/.test(ch)) return POOL.kata;
    if (/[぀-ゟ]/.test(ch)) return POOL.hira;
    if (/[一-鿿]/.test(ch)) return POOL.han;
    if (/[؀-ۿ]/.test(ch)) return POOL.ar;
    if (/[฀-๿]/.test(ch)) return POOL.th;
    if (/[\p{L}]/u.test(ch)) return POOL.lat;
    return null;
  };
  const seg = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  const chars = s => (seg ? [...seg.segment(s)].map(x => x.segment) : [...s]);
  const esc = s => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

  function scramble(el, to, opt = {}) {
    const { duration = 800, mark = true } = opt;
    if (el._scr) { cancelAnimationFrame(el._scr); el._scr = null; }
    if (reduce.matches || d.hidden) { el.textContent = to; return Promise.resolve(); }
    const from = chars(el.textContent), target = chars(to);
    const n = Math.max(from.length, target.length);
    const step = Math.min(55, duration / Math.max(1, n));
    const plan = Array.from({ length: n }, (_, i) => ({
      start: i * step * 0.35 + Math.random() * 60,
      end: i * step + duration * 0.4 + Math.random() * duration * 0.25,
      from: from[i] ?? "", to: target[i] ?? "", ch: ""
    }));
    const t0 = performance.now();
    return new Promise(res => {
      let lastRoll = 0;
      const tick = now => {
        const t = now - t0, roll = now - lastRoll > 60;
        if (roll) lastRoll = now;
        let html = "", done = true;
        for (const p of plan) {
          if (t >= p.end) { html += esc(p.to); continue; }
          done = false;
          if (t < p.start) { html += esc(p.from); continue; }
          const pool = poolFor(p.to) || poolFor(p.from);
          if (!pool) { html += esc(p.to || " "); continue; }
          if (roll || !p.ch) p.ch = pool[(Math.random() * pool.length) | 0];
          html += mark ? `<span class="scr">${p.ch}</span>` : p.ch;
        }
        if (done) { el.textContent = to; el._scr = null; res(); return; }
        el.innerHTML = html;
        el._scr = requestAnimationFrame(tick);
      };
      el._scr = requestAnimationFrame(tick);
    });
  }

  /* ── loader: once a session. The seal glows, the ground brightens, the name writes itself, and the seal flies into the bar ── */
  const loader = async () => {
    const ld = $(".ld");
    const go = () => { root.classList.add("is-ready"); emit("ready"); };
    if (!ld || !root.classList.contains("loading")) {
      if (ld) ld.remove();
      root.classList.remove("loading");
      await i18n.ready;
      go();
      emit("navopen");
      return;
    }
    /* seen once a session on both domains: a cookie without an expiry ends with the browser session */
    try { sessionStorage.setItem("zl-seen", "1"); } catch {}
    if (onDomain) d.cookie = "zl-seen=1; domain=zolatau.com; path=/; SameSite=Lax; Secure";
    const w = $(".ld__word", ld), txt = w.textContent;
    w.textContent = "";
    [...txt].forEach((ch, i) => {
      const s = d.createElement("span");
      s.textContent = ch === " " ? " " : ch;
      s.style.transitionDelay = i * 34 + "ms";
      w.appendChild(s);
    });
    setTimeout(() => ld.classList.add("on"), 60);
    setTimeout(() => ld.classList.add("lit"), 420);
    setTimeout(() => ld.classList.add("write"), 640);
    const t0 = performance.now();
    /* every range of dunes of the theme, not only the first, so none of them fades in after the loader has gone */
    const pic = world.ready(theme.get() === "dark" ? "n" : "d", 3000);
    const skip = new Promise(r => ld.addEventListener("click", r, { once: true }));
    await Promise.race([Promise.all([pic, i18n.ready]).then(() => sleep(Math.max(0, 1500 - (performance.now() - t0)))), sleep(3000), skip]);
    await i18n.ready;

    /* the icon that flies is a copy of the bar's own (the seal, or the translator's icon), scaled up to the loader's, so both
       ends of the flight are the same picture */
    const mk = $(".ld__icon", ld), to = $(".nav__mark > span");
    if (to && mk) {
      const a = mk.getBoundingClientRect(), b = to.getBoundingClientRect();
      const ax = a.left + a.width / 2, ay = a.top + a.height / 2, bx = b.left + b.width / 2, by = b.top + b.height / 2;
      const s = to.offsetWidth || 36, k = (mk.offsetWidth || 64) / s;
      const tilt = to.classList.contains("stamp") ? "rotate(-4deg)" : "rotate(0deg)";
      const fl = to.cloneNode(true);
      fl.classList.add("flyer");
      Object.assign(fl.style, { left: bx - s / 2 + "px", top: by - s / 2 + "px", width: s + "px", height: s + "px", transform: `translate(${(ax - bx).toFixed(1)}px,${(ay - by).toFixed(1)}px) scale(${k.toFixed(3)}) ${tilt}` });
      d.body.appendChild(fl);
      mk.style.visibility = "hidden";
      root.classList.add("landing");
      void fl.offsetWidth;
      requestAnimationFrame(() => { fl.classList.add("is-flying"); fl.style.transform = tilt; });
      /* it lands into a glass circle that has opened around it, presses in, and the bar opens */
      setTimeout(() => {
        root.classList.remove("loading", "landing");
        fl.remove();
        to.classList.remove("is-landed");
        void to.offsetWidth;
        to.classList.add("is-landed");
        emit("navopen");
      }, 870);
    } else {
      setTimeout(() => { root.classList.remove("loading"); emit("navopen"); }, 600);
    }
    ld.classList.add("out");
    setTimeout(go, 160);
    setTimeout(() => ld.remove(), 950);
  };

  /* ── chat demo: a message is typed, translated before sending, a reply is translated from the menu ── */
  const demoData = full => Object.assign({}, i18n.data.demo, full ? i18n.data.demo2 : i18n.data.demoHome);
  const demos = () => {
    $$("[data-demo]").forEach(box => {
      const full = box.dataset.demo === "full";
      const q = s => $(`[data-d="${s}"]`, box);
      const parts = {
        out: q("out"), outText: q("out-text"), orig: q("orig"), origText: q("orig-text"), wrote: q("wrote"),
        inn: q("in"), inText: q("in-text"), tr: q("tr"), trFrom: q("tr-from"), trText: q("tr-text"),
        friend: q("friend"), ava: q("friend-ava"), me: q("me"), state: q("state"),
        ctxT: q("ctx-translate"), ctxE: q("ctx-explain"), typing: q("typing"), tip: q("tip")
      };
      const ctx = $(".ctx", box), btn = $(".chat__btn", box);
      let run = 0, visible = false, playing = false;
      const labels = () => {
        const D = demoData(full);
        if (parts.friend) parts.friend.textContent = D.friend || "";
        if (parts.ava) parts.ava.textContent = (D.friend || "?").slice(0, 1);
        if (parts.me) parts.me.textContent = D.me || "";
        if (parts.wrote) parts.wrote.textContent = D.youWrote || "";
        if (parts.trFrom) parts.trFrom.textContent = D.trFrom || "";
        if (parts.ctxT) parts.ctxT.textContent = D.ctxTranslate || "";
        if (parts.ctxE) parts.ctxE.textContent = D.ctxExplain || "";
        if (parts.tip) parts.tip.textContent = D.on || "";
        if (parts.state) parts.state.textContent = D.on || "";
        if (parts.typing) parts.typing.dataset.placeholder = D.placeholder || "";
        box.setAttribute("aria-label", i18n.t("common.demo"));
      };
      const reset = () => {
        box.classList.toggle("is-on", !full);
        parts.out.classList.add("is-off");
        parts.inn.classList.add("is-off");
        parts.orig.classList.add("is-off");
        parts.tr.classList.add("is-off");
        ctx.classList.add("is-off");
        $$(".ctx__item", ctx).forEach(i => i.classList.remove("is-hot"));
        if (parts.typing) parts.typing.textContent = "";
        if (parts.tip) parts.tip.classList.add("is-off");
        if (btn) btn.classList.remove("is-busy");
        [parts.outText, parts.trText].forEach(e => { if (e._scr) { cancelAnimationFrame(e._scr); e._scr = null; } });
      };
      const finalState = () => {
        const D = demoData(full);
        box.classList.add("is-on");
        parts.outText.textContent = D.outTgt;
        parts.origText.textContent = D.outSrc;
        parts.inText.textContent = D.inSrc;
        parts.trText.textContent = D.inTgt;
        [parts.out, parts.inn, parts.orig, parts.tr].forEach(x => x.classList.remove("is-off"));
      };
      const play = async () => {
        const id = ++run;
        playing = true;
        await i18n.ready;
        if (id !== run) return;
        const alive = () => id === run;
        const wait = async ms => { await sleep(ms); while (!visible && alive()) await sleep(250); return alive(); };
        labels();
        if (reduce.matches) { reset(); finalState(); playing = false; return; }
        while (alive()) {
          const D = demoData(full);
          reset();
          if (!(await wait(700))) break;
          if (full) {
            btn.classList.add("is-busy");
            if (!(await wait(450))) break;
            btn.classList.remove("is-busy");
            box.classList.add("is-on");
            parts.tip.classList.remove("is-off");
            if (!(await wait(1500))) break;
            parts.tip.classList.add("is-off");
            for (const ch of chars(D.outSrc)) {
              parts.typing.textContent += ch;
              if (!(await wait(38 + Math.random() * 60))) break;
            }
            if (!alive()) break;
            if (!(await wait(450))) break;
            parts.typing.textContent = "";
            btn.classList.add("is-busy");
          }
          parts.outText.textContent = D.outSrc;
          parts.out.classList.remove("is-off");
          if (!(await wait(full ? 500 : 900))) break;
          await scramble(parts.outText, D.outTgt, { duration: 1100 });
          if (btn) btn.classList.remove("is-busy");
          parts.origText.textContent = D.outSrc;
          parts.orig.classList.remove("is-off");
          if (!(await wait(1300))) break;
          parts.inText.textContent = D.inSrc;
          parts.inn.classList.remove("is-off");
          if (!(await wait(1200))) break;
          ctx.classList.remove("is-off");
          if (!(await wait(650))) break;
          $(".ctx__item", ctx).classList.add("is-hot");
          if (!(await wait(700))) break;
          ctx.classList.add("is-off");
          parts.trText.textContent = D.inSrc;
          parts.tr.classList.remove("is-off");
          await scramble(parts.trText, D.inTgt, { duration: 900 });
          if (!(await wait(4200))) break;
          parts.out.classList.add("is-off");
          parts.inn.classList.add("is-off");
          if (!(await wait(700))) break;
        }
        if (id === run) playing = false;
      };
      new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible && !playing) play();
      }, { threshold: 0.25 }).observe(box);
      i18n.on(() => {
        labels();
        if (reduce.matches) { reset(); finalState(); return; }
        if (playing) { run++; playing = false; if (visible) play(); }
      });
      labels();
    });
  };

  /* ── pointer-origin hover: the fill grows from where the pointer came in ── */
  const HOVER = ".pb, .btn";
  const hoverFill = () => {
    /* the wider the element, the longer the fill takes to cover it: .45 s for a small button, .9 s for a full row */
    const grow = w => (0.45 + 0.45 * Math.min(1, Math.max(0, (w - 60) / 840))).toFixed(2) + "s";
    /* links whose text changes colour where the fill has reached carry a copy of their content in the fill colour */
    $$(".reveal").forEach(el => {
      const over = el.firstElementChild.cloneNode(true);
      over.classList.add("over");
      over.setAttribute("aria-hidden", "true");
      el.appendChild(over);
    });
    const place = (el, e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      el.style.setProperty("--x", x + "px");
      el.style.setProperty("--y", y + "px");
      el.style.setProperty("--r", Math.ceil(Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y))) + 1 + "px");
      el.style.setProperty("--pb-in", grow(r.width));
    };
    const at = e => e.target.closest && e.target.closest(HOVER);
    d.addEventListener("pointerover", e => {
      if (e.pointerType === "touch") return;
      const el = at(e);
      if (!el || el.contains(e.relatedTarget)) return;
      place(el, e);
      el.classList.add("is-hot");
    });
    d.addEventListener("pointerout", e => {
      if (e.pointerType === "touch") return;
      const el = at(e);
      if (!el || el.contains(e.relatedTarget)) return;
      place(el, e);
      el.classList.remove("is-hot");
    });
    /* on a touch screen the fill answers a tap: a finger that moves, or that the page takes for scrolling, fills nothing */
    let press = null;
    const drop = () => { if (!press) return; clearTimeout(press.t); press.el.classList.remove("is-hot"); press = null; };
    d.addEventListener("pointerdown", e => {
      if (e.pointerType === "mouse") return;
      const el = at(e);
      drop();
      if (!el) return;
      clearTimeout(el._pt);
      place(el, e);
      el.style.setProperty("--pb-in", ".3s");
      press = { el, x: e.clientX, y: e.clientY, t: setTimeout(() => { if (press && press.el === el) el.classList.add("is-hot"); }, 140) };
    }, { passive: true });
    d.addEventListener("pointermove", e => { if (press && e.pointerType !== "mouse" && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) drop(); }, { passive: true });
    d.addEventListener("pointerup", e => {
      if (!press || e.pointerType === "mouse") return;
      const el = press.el;
      clearTimeout(press.t);
      press = null;
      el.classList.add("is-hot");
      el._pt = setTimeout(() => el.classList.remove("is-hot"), 520);
    });
    d.addEventListener("pointercancel", drop);
    addEventListener("scroll", drop, { passive: true });
    $$(".reveal").forEach(el => el.addEventListener("contextmenu", e => { if (matchMedia("(pointer: coarse)").matches) e.preventDefault(); }));
    /* keyboard focus fills from the centre */
    d.addEventListener("focusin", e => {
      const el = e.target.closest && e.target.closest(HOVER);
      if (!el) return;
      el.style.removeProperty("--x");
      el.style.removeProperty("--y");
      el.style.setProperty("--r", Math.ceil(Math.hypot(el.offsetWidth, el.offsetHeight) / 2) + 1 + "px");
      el.style.setProperty("--pb-in", grow(el.offsetWidth));
    });
  };

  /* ── the cat: its eyes follow you; every tap is a new move, and a meow in some language ── */
  const MEOWS = ["мяу", "にゃー", "meow", "야옹", "miau", "喵", "miaou", "miyav"];
  const MOVES = ["hop", "wiggle", "stretch", "bounce", "spin", "shake"];
  const cats = () => {
    $$(".cat").forEach(cat => {
      const pupils = $(".pupils", cat), say = $(".cat__say", cat);
      if (pupils) addEventListener("pointermove", e => {
        const r = cat.getBoundingClientRect();
        if (r.bottom < -200 || r.top > innerHeight + 200) return;
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * 0.38);
        const m = Math.hypot(dx, dy) || 1;
        // Far away the eyes are turned all the way; near the face they look
        // straight at the pointer, so the pupils sit in the middle again.
        const reach = Math.min(1, m / (r.width * 1.2 || 1));
        pupils.style.transform = `translate(${((dx / m) * 1.9 * reach).toFixed(2)}px, ${((dy / m) * 1.2 * reach).toFixed(2)}px)`;
      }, { passive: true });
      /* a shuffled bag of moves, so none repeats until all of them have played; the first meow is in the reader's language */
      let n = 0, t, bag = [], last = "";
      const nextMove = () => {
        if (!bag.length) { bag = MOVES.slice().sort(() => Math.random() - .5); if (bag[0] === last) bag.push(bag.shift()); }
        return (last = bag.shift());
      };
      cat.addEventListener("click", () => {
        const own = i18n.t("cat.meow") || "meow", list = [own, ...MEOWS.filter(m => m !== own)];
        if (say) say.textContent = list[n++ % list.length];
        cat.classList.remove("is-happy");
        void cat.offsetWidth;
        cat.dataset.move = reduce.matches ? "" : nextMove();
        cat.classList.add("is-happy");
        clearTimeout(t);
        t = setTimeout(() => cat.classList.remove("is-happy"), 1600);
      });
      /* the cat in the footer sits on the T of the surname, measured from the letter itself */
      const mark = cat.closest(".foot__mark"), mega = mark && $(".mega", mark);
      if (!mega) return;
      const sit = () => {
        const tn = mega.firstChild, i = tn && tn.nodeType === 3 ? tn.textContent.indexOf("T") : -1;
        if (i < 0) return;
        const rg = d.createRange();
        rg.setStart(tn, i); rg.setEnd(tn, i + 1);
        const a = rg.getBoundingClientRect(), b = mark.getBoundingClientRect();
        if (a.width) cat.style.left = (a.left + a.width / 2 - b.left).toFixed(1) + "px";
      };
      sit();
      addEventListener("resize", sit);
      if (d.fonts) d.fonts.ready.then(sit);
    });
  };

  // An extension can take the clipboard over and still answer as though it had
  // written to it: uBlock Origin stops an install command like the Windows one
  // and both ways of copying come back happy, with the clipboard untouched.
  // The copy event is the one answer that cannot be faked, so the text goes on
  // the clipboard from there and a copy counts only if that event fired.
  const putOnClipboard = async (pre, text) => {
    const sel = getSelection(), r = d.createRange();
    r.selectNodeContents(pre); sel.removeAllRanges(); sel.addRange(r);

    let wrote = false, took = false;
    const give = e => { e.clipboardData.setData("text/plain", text); e.preventDefault(); wrote = true; };
    d.addEventListener("copy", give, true);
    try { took = d.execCommand("copy"); } catch {}
    d.removeEventListener("copy", give, true);

    // Refused outright rather than taken over: the asynchronous way is the
    // other door, and old browsers without it end up here too.
    if (!wrote && !took) { try { await navigator.clipboard.writeText(text); wrote = true; } catch {} }

    // Blocked, so the command stays selected and can be copied by hand.
    if (wrote) sel.removeAllRanges();
    return wrote;
  };

  /** The line under a command that says the copy was stopped, put there only then. */
  const sayBlocked = (cmd, show) => {
    const after = cmd.nextElementSibling;
    const note = after && after.classList.contains("cmd__blocked") ? after : null;

    if (!show) return void note?.remove();
    if (note) return;

    const line = d.createElement("p");
    line.className = "note cmd__blocked";
    line.dataset.i18n = "tr.s2blocked";
    line.textContent = i18n.t("tr.s2blocked");
    cmd.after(line);
  };

  const copies = () => {
    $$("[data-copy]").forEach(b => b.addEventListener("click", async () => {
      const cmd = b.closest(".cmd"), lab = $("span", b);
      const ok = await putOnClipboard($("pre", cmd), $("pre", cmd).textContent);

      sayBlocked(cmd, !ok);
      clearTimeout(b._t);
      b.classList.toggle("is-done", ok);
      lab.textContent = i18n.t(ok ? "common.copied" : "common.copy");
      if (ok) b._t = setTimeout(() => { b.classList.remove("is-done"); lab.textContent = i18n.t("common.copy"); }, 1800);
    }));
  };

  const reveal = () => {
    const els = $$(".rv");
    const all = () => els.forEach(el => el.classList.add("is-in"));
    if (reduce.matches || !("IntersectionObserver" in window)) return all();
    addEventListener("beforeprint", all);
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -10% 0px" });
    els.forEach(el => io.observe(el));
  };

  /* ── marquees (the river, the footer band) stand still while off screen ── */
  const marquees = () => {
    const els = $$(".river, .band");
    if (!els.length || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("is-still", !e.isIntersecting)));
    els.forEach(el => io.observe(el));
  };

  /* ── platform chooser: a small window with Discord and Telegram ── */
  const picker = () => {
    const dlg = $("#pick");
    if (!dlg || !dlg.showModal) return;
    let opener = null;
    const openers = $$("[data-pick]");
    const close = () => {
      if (!dlg.open || dlg.classList.contains("is-closing")) return;
      const done = () => { dlg.classList.remove("is-closing"); dlg.close(); };
      if (reduce.matches) return done();
      dlg.classList.add("is-closing");
      setTimeout(done, 220);
    };
    openers.forEach(b => b.addEventListener("click", () => {
      opener = b;
      dlg.showModal();
      openers.forEach(o => o.setAttribute("aria-expanded", "true"));
      root.classList.add("pick-lock");
      const first = $(".pick__opt", dlg);
      if (first) first.focus();
    }));
    dlg.addEventListener("close", () => {
      openers.forEach(o => o.setAttribute("aria-expanded", "false"));
      root.classList.remove("pick-lock");
      if (opener) { opener.classList.remove("is-hot"); opener.focus(); }
    });
    /* Tab and Shift+Tab go round inside the window */
    dlg.addEventListener("keydown", e => {
      if (e.key !== "Tab") return;
      const f = $$("a[href], button", dlg), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && d.activeElement === first) { last.focus(); e.preventDefault(); }
      else if (!e.shiftKey && d.activeElement === last) { first.focus(); e.preventDefault(); }
    });
    /* Escape plays the same closing animation */
    dlg.addEventListener("cancel", e => { e.preventDefault(); close(); });
    /* a click on the dimmed page around the window lands on the dialog itself */
    dlg.addEventListener("click", e => { if (e.target === dlg) close(); });
    $$("[data-pick-close]", dlg).forEach(b => b.addEventListener("click", close));
  };

  /* ── tabs: arrow keys, Home and End; the first visit opens the tab for this computer ── */
  const tabsets = () => {
    $$('[role="tablist"]').forEach(list => {
      const tabs = $$('[role="tab"]', list);
      const select = (tab, focus) => {
        tabs.forEach(t => {
          const on = t === tab;
          t.setAttribute("aria-selected", String(on));
          t.tabIndex = on ? 0 : -1;
          $("#" + t.getAttribute("aria-controls")).hidden = !on;
        });
        if (focus) tab.focus();
      };
      tabs.forEach((t, i) => {
        t.addEventListener("click", () => select(t));
        t.addEventListener("keydown", e => {
          const rtl = root.dir === "rtl";
          const next = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key];
          if (next) { e.preventDefault(); select(tabs[(i + next + tabs.length) % tabs.length], true); }
          if (e.key === "Home") { e.preventDefault(); select(tabs[0], true); }
          if (e.key === "End") { e.preventDefault(); select(tabs[tabs.length - 1], true); }
        });
      });
      const ua = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent || "";
      const mac = $("[data-os=mac]", list), linux = $("[data-os=linux]", list);
      if (mac && /mac/i.test(ua) && !/iphone|ipad/i.test(navigator.userAgent)) select(mac);
      else if (linux && /linux|x11|cros/i.test(ua) && !/android/i.test(navigator.userAgent)) select(linux);
    });
  };

  /* ── questions open and close with a little height animation ── */
  const faqs = () => {
    $$(".faq details").forEach(det => {
      const sum = $("summary", det), body = $("p", det);
      let anim = null;
      const run = (frames, opts, done) => {
        if (anim) anim.cancel();
        body.classList.add("is-moving");
        const a = anim = body.animate(frames, Object.assign({ fill: "forwards" }, opts));
        a.onfinish = () => { if (done) done(); a.cancel(); if (anim === a) anim = null; body.classList.remove("is-moving"); };
      };
      sum.addEventListener("click", e => {
        if (reduce.matches || !body.animate) return;
        e.preventDefault();
        const pad = getComputedStyle(body).paddingBlockEnd;
        if (det.open && !det.classList.contains("is-closing")) {
          det.classList.add("is-closing");
          run([{ height: body.offsetHeight + "px", paddingBlockEnd: pad, opacity: 1 }, { height: "0px", paddingBlockEnd: "0px", opacity: 0 }],
            { duration: 420, easing: "cubic-bezier(.4, 0, .2, 1)" },
            () => { det.open = false; det.classList.remove("is-closing"); });
        } else {
          det.classList.remove("is-closing");
          det.open = true;
          run([{ height: "0px", paddingBlockEnd: "0px", opacity: 0 }, { height: body.offsetHeight + "px", paddingBlockEnd: pad, opacity: 1 }],
            { duration: 480, easing: "cubic-bezier(.16, 1, .3, 1)" });
        }
      });
    });
  };

  /* ── still examples ([data-ex]) take their words from the demo texts of the home page ── */
  const examples = () => {
    const els = $$("[data-ex]");
    if (!els.length) return;
    i18n.on(() => { const D = demoData(false); els.forEach(el => { const v = D[el.dataset.ex]; if (v != null) el.textContent = v; }); });
  };

  /* ── start ── */
  /* a page script that runs after the page is ready still gets its turn */
  const whenReady = f => (root.classList.contains("is-ready") ? f() : on("ready", f));
  window.ZL = { $, $$, i18n, store, scramble, chars, sleep, reduce, on, emit, theme, world, demoData, whenReady };
  /* no transitions until the first frames are on screen, so the page never plays a sunset while it loads */
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("no-anim")));
  localLinks();
  theme.label();
  theme.meta();
  langPicker();
  nav();
  mobileMenu();
  demos();
  cats();
  copies();
  reveal();
  marquees();
  hoverFill();
  picker();
  tabsets();
  faqs();
  examples();
  i18n.set(i18n.lang).then(readyI18n);
  loader();
})();
