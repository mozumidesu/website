/* zolatau.com: the name that changes script, the AI Translate demo, my languages and the clock */
(() => {
  "use strict";
  const { $, $$, i18n, reduce, whenReady } = window.ZL;
  const d = document, root = d.documentElement;

  /* ── text that changes script: the letters still to come are shown as letters of the script it is written in ── */
  const ALPHA = [
    [/[؀-ۿ]/, "ابتثجحخدذرزسشصضطظعغفقكلمنهوي"], [/[฀-๿]/, "กขคงจฉชซดตถทธนบปผพฟมยรลวสหอฮ"],
    [/[가-힯]/, "가나다라마바사아자차카타파하"],
    [/[぀-ヿ一-鿿]/, "あいうえおかきくけこさしすせそたちつてとなにぬねのアイウエオカキクケコサシスセソ"],
    [/[Ѐ-ӿ]/, "абвгдежзийклмнопрстуфхцчшэюя"], [/./, "abcdefghijklmnopqrstuvwxyz"]
  ];
  const alphaFor = t => (ALPHA.find(([re]) => re.test(t)) || ALPHA[ALPHA.length - 1])[1];
  /* Arabic and Thai join or stack their letters, so they are never split into random ones */
  const joined = t => /[؀-ۿ฀-๿]/.test(t);
  const seg = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  const segs = t => (seg ? [...seg.segment(t)].map(s => s.segment) : [...t]);
  const decode = (el, to, ms, cb) => {
    const parts = joined(to) ? [...to] : segs(to), al = alphaFor(to), t0 = performance.now();
    let last = 0;
    const f = now => {
      const p = Math.min(1, (now - t0) / ms);
      if (now - last > 50 || p >= 1) {
        last = now;
        const k = Math.floor(p * parts.length);
        el.textContent = joined(to) ? to.slice(0, k) : parts.map((c, j) => (j < k || c === " " ? c : al[Math.floor(Math.random() * al.length)])).join("");
      }
      if (p < 1) el._dec = requestAnimationFrame(f);
      else { el._dec = 0; el.textContent = to; if (cb) cb(); }
    };
    cancelAnimationFrame(el._dec);
    el._dec = requestAnimationFrame(f);
  };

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

  /* ── the AI Translate demo: you write in your language, it goes out in your friend's, in your style ── */
  const PHRASES = [
    {
      en: "haha yeah, let's call tomorrow :)", ru: "ахах да, давай завтра созвонимся :)", uk: "хаха так, давай завтра зідзвонимось :)",
      de: "haha ja, lass uns morgen telefonieren :)", es: "jaja sí, hablamos mañana por llamada :)", fr: "haha oui, on s'appelle demain :)",
      id: "haha iya, besok kita telponan ya :)", pt: "haha sim, bora fazer uma call amanhã :)", ro: "haha da, hai să vorbim mâine la telefon :)",
      tr: "haha evet, yarın konuşalım :)", vi: "haha ừ, mai gọi nhau nha :)", ar: "ههه أيوه، خلينا نتكلم بكرة :)",
      th: "555 ได้เลย พรุ่งนี้โทรคุยกันนะ :)", ja: "あはは、うん、明日通話しよ :)", ko: "ㅋㅋ 응, 내일 통화하자 :)", zh: "哈哈好呀，明天通个电话吧 :)"
    },
    {
      en: "wanna play tonight? (・ω・)", ru: "го вечером поиграем? (・ω・)", uk: "го ввечері пограємо? (・ω・)",
      de: "zocken wir heute abend? (・ω・)", es: "¿jugamos esta noche? (・ω・)", fr: "on joue ce soir ? (・ω・)",
      id: "malam ini main yuk? (・ω・)", pt: "bora jogar hoje à noite? (・ω・)", ro: "jucăm diseară? (・ω・)",
      tr: "bu akşam oynayalım mı? (・ω・)", vi: "tối nay chơi game không? (・ω・)", ar: "نلعب الليلة؟ (・ω・)",
      th: "คืนนี้เล่นเกมกันไหม? (・ω・)", ja: "今夜ゲームしよ？(・ω・)", ko: "오늘 밤에 게임할래? (・ω・)", zh: "今晚一起打游戏吗？(・ω・)"
    },
    {
      en: "happy birthday!! 🎉", ru: "с днём рождения!! 🎉", uk: "з днем народження!! 🎉",
      de: "alles gute zum geburtstag!! 🎉", es: "¡¡feliz cumpleaños!! 🎉", fr: "joyeux anniversaire !! 🎉",
      id: "selamat ulang tahun!! 🎉", pt: "feliz aniversário!! 🎉", ro: "la mulți ani!! 🎉",
      tr: "doğum günün kutlu olsun!! 🎉", vi: "chúc mừng sinh nhật!! 🎉", ar: "عيد ميلاد سعيد!! 🎉",
      th: "สุขสันต์วันเกิด!! 🎉", ja: "誕生日おめでとう！！🎉", ko: "생일 축하해!! 🎉", zh: "生日快乐！！🎉"
    }
  ];
  /* the friend writes in one of these; the visitor's own language gives its place to Russian */
  const FRIENDS = ["ja", "en", "ko", "de"];
  const NATIVE = { ja: "日本語", en: "English", ko: "한국어", de: "Deutsch", ru: "Русский" };
  const KEY = { ja: "home.dmJa", en: "home.dmEn", ko: "home.dmKo", de: "home.dmDe", ru: "home.dmRu" };
  const targetsFor = L => FRIENDS.map(c => (c === L ? "ru" : c));
  const demo = () => {
    const box = $("[data-dm]");
    if (!box) return;
    const src = $("[data-src]", box), out = $("[data-out]", box), lab = $("[data-out-label]", box);
    const langs = $(".demo__langs", box), szS = $("[data-size-src]", box), szO = $("[data-size-out]", box);
    let L = "en", k = 0, to = "ja", visible = false, running = false, timer = 0, typing = 0, gen = 0;
    const span = (t, lang) => { const s = d.createElement("span"); s.textContent = t; if (lang) s.lang = lang; return s; };
    /* the bubbles keep room for their longest text in this language, so the demo never changes its size */
    const build = () => {
      L = i18n.lang;
      const tg = targetsFor(L);
      if (!tg.includes(to)) to = tg[0];
      langs.textContent = "";
      tg.forEach(c => {
        const b = d.createElement("button");
        b.type = "button";
        b.dataset.l = c;
        b.lang = c;
        b.textContent = NATIVE[c];
        b.setAttribute("aria-pressed", String(c === to));
        langs.appendChild(b);
      });
      szS.textContent = "";
      szO.textContent = "";
      PHRASES.forEach(p => {
        szS.appendChild(span(p[L] + "  ", L));
        tg.forEach(c => szO.appendChild(span(p[c], c)));
      });
      src.lang = L;
    };
    const label = () => { lab.textContent = i18n.t(KEY[to]); };
    const still = () => {
      clearInterval(typing);
      cancelAnimationFrame(out._dec);
      src.textContent = PHRASES[k][L];
      out.lang = to;
      out.textContent = PHRASES[k][to];
      label();
    };
    const translate = () => {
      label();
      out.lang = to;
      if (reduce.matches) { out.textContent = PHRASES[k][to]; return; }
      decode(out, PHRASES[k][to], 700);
    };
    const type = (text, cb) => {
      if (reduce.matches) { src.textContent = text; cb(); return; }
      const parts = segs(text), caret = d.createElement("i");
      caret.className = "caret";
      let n = 0;
      src.textContent = "";
      clearInterval(typing);
      typing = setInterval(() => {
        n++;
        src.textContent = parts.slice(0, n).join("");
        src.appendChild(caret);
        if (n >= parts.length) { clearInterval(typing); setTimeout(() => { caret.remove(); cb(); }, 350); }
      }, 34);
    };
    /* while you type, the outgoing bubble waits with three dots */
    const waiting = () => {
      cancelAnimationFrame(out._dec);
      out.textContent = "";
      const s = d.createElement("span");
      s.className = "dots";
      s.setAttribute("aria-hidden", "true");
      s.append(d.createElement("i"), d.createElement("i"), d.createElement("i"));
      out.appendChild(s);
    };
    /* one loop at a time: a loop that a change of language has replaced stops at its next step */
    const next = id => {
      if (id !== gen) return;
      if (!visible || reduce.matches) { running = false; return; }
      running = true;
      k = (k + 1) % PHRASES.length;
      waiting();
      type(PHRASES[k][L], () => { if (id !== gen) return; translate(); timer = setTimeout(() => next(id), 4200); });
    };
    const restart = () => { const id = ++gen; clearTimeout(timer); running = true; timer = setTimeout(() => next(id), 2600); };
    langs.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      to = b.dataset.l;
      $$("button", langs).forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      if (src.querySelector(".caret")) label(); else translate();
    });
    i18n.on(() => {
      gen++;
      clearTimeout(timer);
      running = false;
      build();
      still();
      if (visible && !reduce.matches) restart();
    });
    if (i18n.applied) { build(); still(); }
    new IntersectionObserver(en => {
      visible = en[0].isIntersecting;
      if (visible && !running && !reduce.matches) restart();
    }, { threshold: 0.35 }).observe(box);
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

  /* ── every script the name and the demo will show is fetched up front: a face that arrives in the middle
     of an animation makes the browser lay out and paint the page again, which shows as a stutter ── */
  const warmFonts = () => {
    if (!d.fonts || !d.fonts.load) return;
    const fam = v => getComputedStyle(root).getPropertyValue(v).split(",")[0].trim();
    const show = () => {
      const L = i18n.lang, tg = targetsFor(L);
      /* the names in the display face; the demo's phrases, and the letters its translations are decoded from, in the text face */
      const names = NAMES.join("") + own(L);
      const words = PHRASES.map(p => [L, ...tg].map(c => p[c]).join("")).join("") + tg.map(c => alphaFor(PHRASES[0][c])).join("");
      d.fonts.load(`400 32px ${fam("--font-display")}`, names).catch(() => {});
      d.fonts.load(`400 16px ${fam("--font-text")}`, words).catch(() => {});
    };
    i18n.on(show);
    if (i18n.applied) show();
  };

  warmFonts();
  nameMachine();
  demo();
  risers();
  clock();
})();
