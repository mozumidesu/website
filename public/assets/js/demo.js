/* The AI Translate demo, on zolatau.com and on the platform pages: you write in your language, and it goes out in your
   friend's, in your style */
(() => {
  "use strict";
  const { $, $$, i18n, reduce } = window.ZL;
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

  /* ── every script the demo will show is fetched up front: a face that arrives in the middle of an animation makes
     the browser lay out and paint the page again, which shows as a stutter ── */
  const warmFonts = () => {
    if (!d.fonts || !d.fonts.load || !$("[data-dm]")) return;
    const fam = getComputedStyle(root).getPropertyValue("--font-text").split(",")[0].trim();
    const show = () => {
      const L = i18n.lang, tg = targetsFor(L);
      /* the phrases, and the letters their translations are decoded from */
      const words = PHRASES.map(p => [L, ...tg].map(c => p[c]).join("")).join("") + tg.map(c => alphaFor(PHRASES[0][c])).join("");
      d.fonts.load(`400 16px ${fam}`, words).catch(() => {});
    };
    i18n.on(show);
    if (i18n.applied) show();
  };

  warmFonts();
  demo();
})();
