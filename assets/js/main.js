/* ==========================================================================
   Furrow — behaviour
   Loads after vendor/bootstrap.bundle.min.js. Bootstrap already runs the
   dropdowns, the navbar collapse and the FAQ accordion; everything here
   either enhances one of those or is a widget Bootstrap has no match for.

   1 Sticky header   4 Optional photos   7 Fee split       10 Preloader
   2 Nav dropdowns   5 Track-record      8 Text reveal     11 Back to top
   3 Hero slider     6 Funding bars      9 Currency        12 Cookie notice
   ========================================================================== */
(function () {
  "use strict";

  var mqNarrow = window.matchMedia("(max-width: 1199.98px)");
  var mqHover = window.matchMedia("(hover: hover)");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1 · Sticky header ---------------------------------------------------- */
  var header = document.getElementById("siteHeader");
  function onScroll() {
    if (header) header.classList.toggle("is-stuck", window.scrollY > 10);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* 2 · Nav dropdowns on hover ------------------------------------------- */
  /* Click is right on touch; where there is a pointer, add hover too. Driven
     through the Dropdown API so aria-expanded and outside-click still work.
     Leaving waits 150ms before closing, so a pointer that slips outside on
     its way into the panel does not lose it; entering another item closes
     the open one at once, so two panels never show together. */
  var navDrops = [];
  document
    .querySelectorAll(".header__bar .dropdown, .topbar__nav .dropdown")
    .forEach(function (item) {
      var trigger = item.querySelector('[data-bs-toggle="dropdown"]');
      if (!trigger || !window.bootstrap) return;
      var entry = { dd: bootstrap.Dropdown.getOrCreateInstance(trigger), timer: 0 };
      navDrops.push(entry);

      item.addEventListener("mouseenter", function () {
        if (mqNarrow.matches || !mqHover.matches) return;
        navDrops.forEach(function (other) {
          clearTimeout(other.timer);
          if (other !== entry) other.dd.hide();
        });
        entry.dd.show();
      });
      item.addEventListener("mouseleave", function () {
        if (mqNarrow.matches || !mqHover.matches) return;
        clearTimeout(entry.timer);
        entry.timer = setTimeout(function () {
          entry.dd.hide();
        }, 150);
      });
    });

  /* close the mobile sheet once a link inside it is followed */
  var navCollapse = document.getElementById("primaryNav");
  if (navCollapse && window.bootstrap) {
    /* Bootstrap animates height, which does nothing to a fixed sheet, and it
       reuses .collapsing for both directions. Flag the closing pass so the
       stylesheet can run sheetOut instead of replaying sheetIn. */
    navCollapse.addEventListener("hide.bs.collapse", function () {
      navCollapse.classList.add("is-closing");
    });
    navCollapse.addEventListener("hidden.bs.collapse", function () {
      navCollapse.classList.remove("is-closing");
    });
    navCollapse.addEventListener("click", function (e) {
      if (!mqNarrow.matches) return;
      var link = e.target.closest("a");
      if (!link || link.matches('[data-bs-toggle="dropdown"]')) return;
      bootstrap.Collapse.getOrCreateInstance(navCollapse).hide();
    });
  }

  /* 3 · Hero plot slider ------------------------------------------------- */
  document.querySelectorAll("[data-slider]").forEach(function (root) {
    var cards = Array.prototype.slice.call(root.querySelectorAll(".plot-hero"));
    var count = root.querySelector("[data-counter]");
    var prog = root.querySelector("[data-progress]");
    var i = 0,
      n = cards.length;
    if (!n) return;

    function go(k) {
      i = (k + n) % n;
      cards.forEach(function (c, x) {
        c.classList.remove("is-on", "is-next", "is-far");
        c.classList.add(x === i ? "is-on" : x === (i + 1) % n ? "is-next" : "is-far");
      });
      if (count) count.textContent = i + 1 + " / " + n;
      if (prog) prog.style.width = ((i + 1) / n) * 100 + "%";
    }

    var prev = root.querySelector("[data-prev]");
    var next = root.querySelector("[data-next]");
    if (prev)
      prev.addEventListener("click", function () {
        go(i - 1);
      });
    if (next)
      next.addEventListener("click", function () {
        go(i + 1);
      });
    /* a card behind the front one brings itself forward */
    cards.forEach(function (c) {
      c.addEventListener("click", function () {
        if (!c.classList.contains("is-on")) go(+c.dataset.slide);
      });
    });

    go(0);
  });

  /* 4 · Optional photographs --------------------------------------------- */
  /* Each panel is drawn underneath, so the photo is optional: it fades in on
     load, or removes itself on 404. Pairs are [img id, block taking .has-img]. */
  [
    ["riskPhoto", "riskBlock"],
    ["aboutPhoto", "aboutBlock"],
  ].forEach(function (pair) {
    var img = document.getElementById(pair[0]);
    var block = document.getElementById(pair[1]);
    if (!img) return;

    function show() {
      if (block) block.classList.add("has-img");
    }
    function drop() {
      img.remove();
    }

    if (img.complete) {
      if (img.naturalWidth) show();
      else drop();
    } else {
      img.addEventListener("load", show);
      img.addEventListener("error", drop);
    }
  });

  /* 5 · Track-record counters -------------------------------------------- */
  var counters = document.querySelectorAll(".count");

  function render(el, value) {
    var dec = parseInt(el.dataset.dec, 10) || 0;
    el.textContent = (el.dataset.prefix || "") + value.toFixed(dec);
  }

  function countUp(el) {
    var target = parseFloat(el.dataset.to);
    if (reduced) {
      render(el, target);
      return;
    }

    var DURATION = 1400,
      started = null;
    function frame(now) {
      if (started === null) started = now;
      var p = Math.min(1, (now - started) / DURATION);
      var eased = 1 - Math.pow(1 - p, 3); /* ease-out cubic */
      render(el, target * eased);
      if (p < 1) requestAnimationFrame(frame);
      else render(el, target);
    }
    render(el, 0);
    requestAnimationFrame(frame);
  }

  if ("IntersectionObserver" in window) {
    var co = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          countUp(entry.target);
          co.unobserve(entry.target);
        });
      },
      { threshold: 0.6 },
    );
    counters.forEach(function (el) {
      co.observe(el);
    });
  } else {
    counters.forEach(function (el) {
      render(el, parseFloat(el.dataset.to));
    });
  }

  /* 6 · Funding bars ----------------------------------------------------- */
  var bars = document.querySelectorAll("[data-fill]");
  function fill(bar) {
    bar.style.width = Math.min(100, parseFloat(bar.dataset.fill) || 0) + "%";
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          fill(entry.target);
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.4 },
    );
    bars.forEach(function (bar) {
      io.observe(bar);
    });
  } else {
    bars.forEach(fill);
  }

  /* 7 · The fee split ---------------------------------------------------- */
  /* Not a Bootstrap dropdown: a role=listbox with full keyboard support that
     sits inline inside a sentence. Stepper for the amount, one render pass. */
  function initPicker(pick, onChange) {
    var btn = pick.querySelector(".pick__btn");
    var list = pick.querySelector(".pick__list");
    var opts = Array.prototype.slice.call(pick.querySelectorAll(".pick__opt"));
    var active = 0;
    opts.forEach(function (o, i) {
      if (o.getAttribute("aria-selected") === "true") active = i;
    });

    function open(state) {
      pick.toggleAttribute("data-open", state);
      btn.setAttribute("aria-expanded", String(state));
      if (state) {
        mark(active);
        list.focus();
      }
    }
    function mark(i) {
      opts.forEach(function (o) {
        o.classList.remove("is-active");
      });
      if (opts[i]) {
        opts[i].classList.add("is-active");
        opts[i].scrollIntoView({ block: "nearest" });
      }
    }
    function choose(i) {
      var o = opts[i];
      if (!o) return;
      opts.forEach(function (x) {
        x.setAttribute("aria-selected", "false");
      });
      o.setAttribute("aria-selected", "true");
      active = i;
      pick.querySelector(".pick__val").textContent = o.dataset.name;
      open(false);
      btn.focus();
      onChange();
    }

    btn.addEventListener("click", function () {
      open(!pick.hasAttribute("data-open"));
    });
    btn.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open(true);
      }
    });
    opts.forEach(function (o, i) {
      o.addEventListener("click", function () {
        choose(i);
      });
      o.addEventListener("mouseenter", function () {
        mark(i);
      });
    });
    list.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        active = Math.min(opts.length - 1, active + 1);
        mark(active);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        active = Math.max(0, active - 1);
        mark(active);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        choose(active);
      } else if (e.key === "Escape") {
        open(false);
        btn.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (!pick.contains(e.target)) open(false);
    });

    return function () {
      return opts[active];
    };
  }

  /* 8 · Word fade-up on flat text -----------------------------------------
     Headings and paragraphs are split into words and revealed on scroll.

     Two things this has to avoid:
     - elements whose text is rewritten by JS (counters, calculator outputs,
       the currency label). Splitting those would be undone on first update.
     - the marquee, dropdown panels and overlays, where a per-word reveal
       either never runs or looks wrong.

     Stagger is capped so a long paragraph still finishes quickly: at 30ms a
     60-word paragraph would otherwise take 1.8s to land. */
  var ANIM_SKIP = [
    ".count",
    "[data-out]",
    "[data-counter]",
    "[data-currency-label]",
    ".pick__val",
    ".tape",
    ".preloader",
    ".cookie",
    ".rail__dropdown",
    ".pick__list",
    ".navbar-nav",
    ".btn",
    /* three phrases laid out as flex items; a per-word split breaks them up
       and they are too small to be worth revealing */
    ".fcta__fine",
    ".phead__sub",
    /* 13px helper text in a narrow column: the splitter makes trailing
       punctuation its own inline-block, which wraps the full stop onto a
       line of its own */
    ".kpi__note",
    /* a long read: revealing body copy word by word as you scroll through an
       article fights the reading, and it is a lot of spans */
    ".art",
    /* app pages: fields, figures and flows, not prose to reveal */
    ".layout",
    ".plot-bar",
    /* Card and panel interiors. These are animated as blocks elsewhere, so
       splitting their text into words would fight that. */
    ".faq",
    ".plot-card",
    ".plot-hero",
    ".flow__step",
    ".arrange__cell",
    ".split",
    ".risk__item",
    ".risk__note",
    ".tline",
    ".growers",
    ".hstat",
    ".setup",
    ".fmain__col",
    /* a long legal disclaimer: a per-word reveal on a risk warning reads
       badly, and it is the one block a reader may need immediately */
    ".wfoot__risk",
  ].join(",");

  function splitWords(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    var nodes = [],
      node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue.trim()) continue;
      /* Never wrap text that sits directly in a flex or grid container: each
         word would become a flex item and pick up the container gap, which
         breaks the line apart. Text nested inside a child element is fine. */
      var d = getComputedStyle(node.parentNode).display;
      if (d.indexOf("flex") > -1 || d.indexOf("grid") > -1) continue;
      nodes.push(node);
    }

    nodes.forEach(function (textNode) {
      var frag = document.createDocumentFragment();
      textNode.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part.trim()) {
          frag.appendChild(document.createTextNode(part));
          return;
        }
        var w = document.createElement("span");
        w.className = "w";
        var i = document.createElement("i");
        i.textContent = part;
        w.appendChild(i);
        frag.appendChild(w);
      });
      textNode.parentNode.replaceChild(frag, textNode);
    });
  }

  if (!reduced && "IntersectionObserver" in window) {
    var blocks = [].slice
      .call(document.querySelectorAll("main h1, main h2, main p, .footer h2, .footer p"))
      .filter(function (el) {
        if (el.closest(ANIM_SKIP)) return false;
        /* also skip a block that CONTAINS JS-written text: .count sits inside
           .hstat__num, so closest() alone would let the counter be split */
        if (el.querySelector(ANIM_SKIP)) return false;
        if (!el.textContent.trim()) return false;
        /* Anything hidden right now never intersects, so the observer would
           never reveal it and the text would stay at opacity 0 when it is
           later shown. Leave hidden content alone entirely. */
        if (!el.getClientRects().length) return false;
        return true;
      });

    blocks.forEach(function (el) {
      splitWords(el);
      el.classList.add("anim-text");
      /* data-anim-delay stages blocks that are all on screen at once, so
         the hero arrives in reading order instead of all together */
      var base = parseFloat(el.dataset.animDelay) || 0;
      if (base) el.style.setProperty("--anim-base", base + "s");
      var parts = el.querySelectorAll(".w > i");
      for (var i = 0; i < parts.length; i++) {
        parts[i].style.transitionDelay = base + Math.min(i * 0.03, 0.45) + "s";
      }
    });

    var ao = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          ao.unobserve(entry.target);
        });
      },
      { threshold: 0.2, rootMargin: "0px 0px -8% 0px" },
    );
    blocks.forEach(function (el) {
      ao.observe(el);
    });

    /* the hero eyebrow and CTA use the same observer, but reveal their own
       children rather than being word-split */
    document.querySelectorAll(".anim-hero").forEach(function (el) {
      var d = parseFloat(el.dataset.animDelay) || 0;
      if (d) el.style.setProperty("--anim-base", d + "s");
      ao.observe(el);
    });

    /* --- block reveal --------------------------------------------------
       Cards and panels that carry no text animation rise and fade instead.

       Two of these must not be touched directly:
       - .plot-card has a hover lift, so its column is animated instead. A
         transform on the card itself would win over :hover and kill it.
       - .plot-hero is positioned by the slider with its own transforms, so
         it is left out altogether. */
    var BLOCK_IN_COL = [".plot-card", ".flow__step", ".arrange__cell", ".split__key", ".hstat"];
    var BLOCK_DIRECT = [
      ".risk__item",
      ".tline__item",
      ".faq .accordion-item",
      ".growers",
      ".setup",
      ".risk__note",
      ".fmain__col",
    ];

    var hosts = [];
    BLOCK_IN_COL.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) {
        var col = el.closest('[class*="col-"]');
        if (col && hosts.indexOf(col) < 0) hosts.push(col);
      });
    });
    BLOCK_DIRECT.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) {
        if (hosts.indexOf(el) < 0) hosts.push(el);
      });
    });

    var perParent = [];
    hosts.forEach(function (el) {
      if (!el.getClientRects().length) return; /* hidden: leave it alone */
      el.classList.add("anim-block");
      /* stagger siblings that share a parent, so a row arrives in order */
      var p = el.parentNode,
        rec = null;
      for (var k = 0; k < perParent.length; k++) if (perParent[k][0] === p) rec = perParent[k];
      if (!rec) {
        rec = [p, 0];
        perParent.push(rec);
      }
      el.style.transitionDelay = Math.min(rec[1] * 0.08, 0.32) + "s";
      rec[1]++;
      ao.observe(el);
    });
  }

  /* 9 · Currency picker ---------------------------------------------------
     Front-end only: it remembers the choice and updates the label. Wire it to
     real rates by reading the stored value on load. */
  var CURRENCY_KEY = "furrow.currency";
  var currencyLabel = document.querySelector("[data-currency-label]");

  function setCurrency(code, remember) {
    if (!currencyLabel) return;
    currencyLabel.textContent = code;
    document.querySelectorAll("[data-currency]").forEach(function (b) {
      b.setAttribute("aria-current", String(b.dataset.currency === code));
    });
    if (remember) {
      try {
        localStorage.setItem(CURRENCY_KEY, code);
      } catch (e) {
        /* not fatal: the choice just will not survive a reload */
      }
    }
  }

  if (currencyLabel) {
    var saved = null;
    try {
      saved = localStorage.getItem(CURRENCY_KEY);
    } catch (e) {
      saved = null;
    }
    setCurrency(saved || currencyLabel.textContent.trim(), false);

    document.querySelectorAll("[data-currency]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setCurrency(btn.dataset.currency, true);
      });
    });
  }

  /* 10 · Preloader ---------------------------------------------------------
     Hidden on load, with a timeout so a stalled asset can never leave the
     page covered. */
  var preloader = document.getElementById("preloader");
  function hidePreloader() {
    if (preloader) preloader.classList.add("is-done");
  }
  window.addEventListener("load", hidePreloader);
  setTimeout(hidePreloader, 4000);

  /* 11 · Back to top ------------------------------------------------------ */
  var toTop = document.getElementById("toTop");
  if (toTop) {
    window.addEventListener(
      "scroll",
      function () {
        toTop.classList.toggle("is-on", window.scrollY > 600);
      },
      { passive: true },
    );
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    });
  }

  /* 12 · Cookie notice ----------------------------------------------------
     FRONT-END ONLY. The notice appears on every page load and dismissing it
     lasts for that page view. Nothing is stored, deliberately: this is a
     template, and a banner that hides itself after one click is invisible to
     anyone reviewing the demo or showing it to a client.

     BEFORE YOU GO LIVE you must add persistence, or real visitors will be
     asked on every page. The usual shape:

       localStorage.setItem("furrow.consent", JSON.stringify(choice));

     read it on load, skip the banner when it is present, and wrap both calls
     in try/catch because storage throws in private windows. Start your
     trackers from the hook in dismiss() below. */
  var cookie = document.getElementById("cookieBanner");

  if (cookie) {
    var switches = cookie.querySelectorAll("[data-consent]");

    /* the back-to-top button clears the card by its real height, which
       changes when the text wraps or the preferences panel opens */
    function measureCookie() {
      document.body.style.setProperty("--cookie-h", cookie.offsetHeight + "px");
    }

    cookie.hidden = false;
    document.body.classList.add("has-cookie");
    measureCookie();
    window.addEventListener("resize", measureCookie, { passive: true });
    requestAnimationFrame(function () {
      cookie.classList.add("is-on");
    });

    /* Choose: expand the categories in place */
    var toggle = cookie.querySelector("[data-cookie-toggle]");
    if (toggle) {
      toggle.addEventListener("click", function () {
        var open = cookie.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", String(open));
        /* remeasure across the panel transition, not just at its start */
        var t0 = Date.now();
        (function track() {
          measureCookie();
          if (Date.now() - t0 < 420) requestAnimationFrame(track);
        })();
      });
    }

    switches.forEach(function (sw) {
      sw.addEventListener("click", function () {
        sw.setAttribute(
          "aria-checked",
          sw.getAttribute("aria-checked") === "true" ? "false" : "true",
        );
      });
    });

    function dismiss(choice) {
      /* choice = { necessary, analytics, marketing } - persist it here */
      cookie.classList.remove("is-on", "is-open");
      /* the class comes off only once the card has finished sliding out,
         so the button does not drop through it on the way down */
      setTimeout(function () {
        cookie.hidden = true;
        document.body.classList.remove("has-cookie");
      }, 420);
      /* Analytics hook: start trackers here for the categories set to true,
         e.g. if (choice.analytics) { ...load your tag... } */
    }

    cookie.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-cookie]");
      if (!btn) return;
      var action = btn.dataset.cookie;
      var choice = { necessary: true, analytics: false, marketing: false };

      if (action === "accept") {
        choice.analytics = true;
        choice.marketing = true;
      } else if (action === "save") {
        switches.forEach(function (sw) {
          choice[sw.dataset.consent] = sw.getAttribute("aria-checked") === "true";
        });
      }
      /* "reject" keeps everything but necessary switched off */
      dismiss(choice);
    });
  }

  document.querySelectorAll("[data-calc]").forEach(function (root) {
    var FEE = 0.12,
      MIN = 250,
      MAX = 25000;
    var amount = 2500;
    var pick = root.querySelector("[data-pick]");
    if (!pick) return;
    var current;

    function money(n) {
      return "$" + Math.round(n).toLocaleString("en-US");
    }
    function set(key, value) {
      root.querySelectorAll('[data-out="' + key + '"]').forEach(function (el) {
        el.textContent = value;
      });
    }
    function bar(key, pct) {
      var el = root.querySelector('[data-bar="' + key + '"]');
      if (el) el.style.width = pct + "%";
    }

    function render() {
      var o = current();
      var grossPct = parseFloat(o.dataset.value) / 100;
      var gross = amount * grossPct;
      var fee = gross * FEE;
      var net = gross - fee;
      var whole = amount + gross;

      set("amount", money(amount));
      set("principal", money(amount));
      set("fee", money(fee));
      set("net", money(net));
      set("total", money(amount + net));
      set("whole", money(whole));
      set("insured", money(amount * 0.8));
      set("term", "over " + o.dataset.term + " months…");

      bar("principal", (amount / whole) * 100);
      bar("net", (net / whole) * 100);
      bar("fee", (fee / whole) * 100);
    }

    current = initPicker(pick, render);
    root.querySelectorAll("[data-step]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        amount = Math.min(MAX, Math.max(MIN, amount + parseInt(btn.dataset.step, 10)));
        render();
      });
    });
    render();
  });
  /* 13 · Password reveal --------------------------------------------------
     Swaps the icon class as well as the input type, so the glyph matches
     what the button will do next. */
  document.querySelectorAll("[data-peek]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var input = btn.parentNode.querySelector("input");
      var shown = input.type === "text";
      input.type = shown ? "password" : "text";
      btn.classList.toggle("ri-eye-line", shown);
      btn.classList.toggle("ri-eye-off-line", !shown);
      btn.classList.toggle("is-on", !shown);
      btn.setAttribute("aria-label", shown ? "Show password" : "Hide password");
    });
  });

  /* 14 · Password strength ------------------------------------------------
     Four checks, one segment each: length, mixed case, a digit, a symbol.
     A guide for the person typing, not a policy - the server decides. */
  var pw = document.querySelector("[data-pw]");
  if (pw) {
    var meter = document.querySelector("[data-pwmeter]");
    var note = document.querySelector("[data-pwnote]");
    var WORDS = [
      "Use ten characters or more, with a number.",
      "Too easy to guess.",
      "Getting there.",
      "Good.",
      "Strong.",
    ];
    pw.addEventListener("input", function () {
      var v = pw.value;
      var score = 0;
      if (v.length >= 10) score++;
      if (/[a-z]/.test(v) && /[A-Z]/.test(v)) score++;
      if (/\d/.test(v)) score++;
      if (/[^A-Za-z0-9]/.test(v)) score++;
      if (!v.length) score = 0;
      if (meter) meter.className = "pwmeter" + (score ? " is-" + score : "");
      if (note) note.textContent = WORDS[score];
    });
  }

  /* 15 · Consent gate -----------------------------------------------------
     The submit button stays disabled until every [data-gate] box is ticked.
     Front-end only: validate the same consents again on the server. */
  var gates = document.querySelectorAll("[data-gate]");
  var gated = document.querySelector("[data-submit]");
  if (gates.length && gated) {
    var syncGate = function () {
      gated.disabled = !Array.prototype.every.call(gates, function (g) {
        return g.checked;
      });
    };
    gates.forEach(function (g) {
      g.addEventListener("change", syncGate);
    });
    syncGate();
  }
  /* Shared by the "Load more" buttons in sections 16, 23 and 27: runs the
     list's own render once its limit has grown, then moves focus to the first
     item that appeared, so a keyboard user carries on where the new ones start. */
  function revealMore(items, rerender) {
    var before = [].filter.call(items, function (it) {
      return !it.hidden;
    });
    rerender();
    var fresh = [].filter
      .call(items, function (it) {
        return !it.hidden && before.indexOf(it) === -1;
      })
      .sort(function (a, b) {
        return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
      });
    if (!fresh.length) return;
    var target = fresh[0].querySelector("a, button");
    if (!target) {
      target = fresh[0];
      target.setAttribute("tabindex", "-1");
    }
    target.focus();
  }

  /* 16 · Plot listing ------------------------------------------------------
     Filter, sort and view switch for the plots index. Everything operates on
     cards already in the markup, so with JS off the page still lists every
     plot - it just shows them all, in document order. data-more on the grid
     shows that many matches at first; "Load more plots" adds as many again. */
  var plotGrid = document.querySelector("[data-plot-grid]");
  if (plotGrid) {
    var plotCols = [].slice.call(plotGrid.querySelectorAll("[data-plot]"));
    var chips = document.querySelectorAll("[data-f]");
    var sortOpts = document.querySelectorAll("[data-sort]");
    var sortLabel = document.querySelector("[data-sort-label]");
    var plotCount = document.querySelector("[data-plot-count]");
    var plotEmpty = document.querySelector("[data-plot-empty]");
    var plotMore = document.querySelector("[data-plot-more]");
    var pick = { state: "all", region: "all", sort: "closing" };
    var plotStep = parseInt(plotGrid.getAttribute("data-more"), 10) || 0;
    var plotLimit = plotStep;

    var num = function (el, key) {
      return parseFloat(el.dataset[key]);
    };

    var render = function () {
      /* order first, so the DOM order matches the sort even while filtered */
      var sorted = plotCols.slice().sort(function (a, b) {
        if (pick.sort === "net") return num(b, "net") - num(a, "net");
        if (pick.sort === "term") return num(a, "term") - num(b, "term");
        if (pick.sort === "min") return num(a, "min") - num(b, "min");
        /* closing soonest: still funding first, fullest of those first */
        var af = a.dataset.state === "funding" ? 0 : 1;
        var bf = b.dataset.state === "funding" ? 0 : 1;
        return af - bf || num(b, "pct") - num(a, "pct");
      });
      sorted.forEach(function (col) {
        plotGrid.appendChild(col);
      });

      /* the limit counts in sorted order, so "Load more" continues the list */
      var matched = 0;
      var shown = 0;
      sorted.forEach(function (col) {
        var ok =
          (pick.state === "all" || col.dataset.state === pick.state) &&
          (pick.region === "all" || col.dataset.region === pick.region);
        if (ok) matched++;
        var show = ok && (!plotLimit || matched <= plotLimit);
        col.hidden = !show;
        if (show) shown++;
      });

      if (plotCount) plotCount.textContent = String(shown);
      if (plotEmpty) plotEmpty.hidden = matched > 0;
      if (plotMore) plotMore.hidden = shown === matched;

      var filtered = pick.state !== "all" || pick.region !== "all";
      document.querySelectorAll("[data-plot-clear]").forEach(function (b) {
        /* the one inside the empty state is always visible with it */
        if (!b.closest("[data-plot-empty]")) b.hidden = !filtered;
      });
    };

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var key = chip.dataset.f;
        document.querySelectorAll('[data-f="' + key + '"]').forEach(function (c) {
          c.setAttribute("aria-pressed", String(c === chip));
        });
        pick[key] = chip.dataset.v;
        plotLimit = plotStep;
        render();
      });
    });

    sortOpts.forEach(function (opt) {
      opt.addEventListener("click", function () {
        sortOpts.forEach(function (o) {
          o.setAttribute("aria-checked", String(o === opt));
        });
        if (sortLabel) sortLabel.textContent = opt.textContent.trim();
        pick.sort = opt.dataset.sort;
        render();
      });
    });

    document.querySelectorAll("[data-plot-clear]").forEach(function (b) {
      b.addEventListener("click", function () {
        pick.state = pick.region = "all";
        chips.forEach(function (c) {
          c.setAttribute("aria-pressed", String(c.dataset.v === "all"));
        });
        plotLimit = plotStep;
        render();
      });
    });

    if (plotMore && plotStep) {
      plotMore.querySelector("button").addEventListener("click", function () {
        plotLimit += plotStep;
        revealMore(plotCols, render);
      });
    }

    document.querySelectorAll("[data-view]").forEach(function (b) {
      b.addEventListener("click", function () {
        document.querySelectorAll("[data-view]").forEach(function (x) {
          x.setAttribute("aria-pressed", String(x === b));
        });
        plotGrid.classList.toggle("is-list", b.dataset.view === "list");
      });
    });

    render();
  }
  /* 17 · The limits list --------------------------------------------------
     Strikes through each rejected practice as its row arrives. The CSS shows
     the strike already drawn under prefers-reduced-motion, so nothing here is
     needed for the content to read correctly. */
  var lims = document.querySelectorAll("[data-lim]");
  if (lims.length && !reduced && "IntersectionObserver" in window) {
    var limObs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry, i) {
          if (!entry.isIntersecting) return;
          setTimeout(function () {
            entry.target.classList.add("is-struck");
          }, i * 110);
          limObs.unobserve(entry.target);
        });
      },
      { threshold: 0.5 },
    );
    lims.forEach(function (l) {
      limObs.observe(l);
    });
  } else {
    lims.forEach(function (l) {
      l.classList.add("is-struck");
    });
  }

  /* 18 · Contact form -----------------------------------------------------
     FRONT-END ONLY. Nothing is sent: the form swaps itself for a confirmation
     so the demo reads end-to-end. Point it at your own endpoint before going
     live, and validate again on the server. */
  var contactForm = document.getElementById("contactForm");
  if (contactForm) {
    var formDone = document.querySelector("[data-form-done]");

    var checkField = function (el) {
      var v = el.value.trim();
      var bad = !v;
      if (!bad && el.hasAttribute("data-email")) {
        bad = !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v);
      }
      if (!bad && el.dataset.min) bad = v.length < parseInt(el.dataset.min, 10);
      el.closest(".fl").classList.toggle("is-bad", bad);
      return !bad;
    };

    /* clear the error as soon as they start fixing it */
    contactForm.querySelectorAll("[data-req]").forEach(function (el) {
      el.addEventListener("input", function () {
        if (el.value.trim()) el.closest(".fl").classList.remove("is-bad");
      });
    });

    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      contactForm.querySelectorAll("[data-req]").forEach(function (el) {
        if (!checkField(el)) ok = false;
      });
      if (!ok) {
        var first = contactForm.querySelector(".is-bad");
        if (first) first.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
        return;
      }
      var ref = document.querySelector("[data-form-ref]");
      if (ref) ref.textContent = "AV-MSG-" + Math.floor(1000 + Math.random() * 8999);
      contactForm.hidden = true;
      if (formDone) formDone.classList.add("is-on");
    });
  }

  /* 19 · Auth forms land on the dashboard --------------------------------
     FRONT-END ONLY, and a demo convenience: there is no account and nothing
     is checked. The target is on the form so the markup says where it goes.
     Delete this and post to your own endpoint before going live. */
  document.querySelectorAll("[data-auth-go]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      window.location.href = form.getAttribute("data-auth-go");
    });
  });

  /* 20 · Dashboard bar menus -----------------------------------------------------
     One open at a time. Escape closes and restores aria-expanded, which
     screen readers otherwise keep announcing as open. */
  var menus = document.querySelectorAll("[data-menu]");

  function closeAll() {
    menus.forEach(function (m) {
      m.removeAttribute("data-open");
      m.querySelector("button").setAttribute("aria-expanded", "false");
    });
  }

  menus.forEach(function (m) {
    var btn = m.querySelector("button");
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = m.hasAttribute("data-open");
      closeAll();
      if (!open) {
        m.setAttribute("data-open", "");
        btn.setAttribute("aria-expanded", "true");
      }
    });
  });

  document.addEventListener("click", closeAll);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var open = document.querySelector("[data-menu][data-open]");
    closeAll();
    /* send focus back to the control that opened the panel */
    if (open) open.querySelector("button").focus();
  });

  /* 21 · Dashboard season filter ------------------------------------------------
     A two-way switch. Inside the same <section>, every [data-seg-alt] holds
     the other state's markup and every [data-seg-alt-w] the other bar width;
     each change trades what is shown for what is held. Fill both from your
     own data. */
  document.querySelectorAll(".segment").forEach(function (seg) {
    var scope = seg.closest("section") || document;
    seg.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.classList.contains("is-on")) return;
        seg.querySelectorAll("button").forEach(function (x) {
          x.classList.remove("is-on");
        });
        b.classList.add("is-on");
        scope.querySelectorAll("[data-seg-alt]").forEach(function (el) {
          var next = el.getAttribute("data-seg-alt");
          el.setAttribute("data-seg-alt", el.innerHTML.trim());
          el.innerHTML = next;
        });
        scope.querySelectorAll("[data-seg-alt-w]").forEach(function (el) {
          var next = el.getAttribute("data-seg-alt-w");
          el.setAttribute("data-seg-alt-w", el.style.width);
          el.style.width = next;
        });
      });
    });
  });

  /* 22 · Dashboard nav sheet ---------------------------------------------
     Below 992 the page nav slides in over the content. Everything here is
     guarded, so on the marketing pages it finds nothing and does nothing. */
  var navBtn = document.querySelector("[data-nav]");
  var sideNav = document.getElementById("sideNav");
  var scrim = document.querySelector("[data-scrim]");

  function setSide(open) {
    if (!sideNav) return;
    sideNav.classList.toggle("is-open", open);
    if (navBtn) navBtn.setAttribute("aria-expanded", String(open));
    /* the sheet covers the page below 992, so stop the body scrolling
       underneath it */
    document.body.style.overflow = open ? "hidden" : "";
  }

  if (navBtn && sideNav) {
    navBtn.addEventListener("click", function () {
      setSide(!sideNav.classList.contains("is-open"));
    });
  }
  if (scrim)
    scrim.addEventListener("click", function () {
      setSide(false);
    });

  /* Escape closes the sheet as well as the bar menus */
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && sideNav && sideNav.classList.contains("is-open")) {
      setSide(false);
      if (navBtn) navBtn.focus();
    }
  });

  /* coming back above 992 leaves the sheet class stale */
  var wide = window.matchMedia("(min-width: 992px)");
  (wide.addEventListener
    ? wide.addEventListener.bind(wide, "change")
    : wide.addListener.bind(wide))(function (e) {
    if (e.matches) setSide(false);
  });

  /* 23 · Blog filter ------------------------------------------------------
     Same shape as section 16: the cards stay in the DOM and are hidden, so
     nothing is re-rendered and the count is a simple tally. data-more on the
     grid holds older posts back until "Load older posts" is pressed. */
  var noteGrid = document.querySelector("[data-note-grid]");
  if (noteGrid) {
    var notes = noteGrid.querySelectorAll("[data-note]");
    var noteChips = document.querySelectorAll("[data-topic-filter]");
    var noteCount = document.querySelector("[data-note-count]");
    var noteEmpty = document.querySelector("[data-note-empty]");
    var noteMore = document.querySelector("[data-note-more]");
    var noteStep = parseInt(noteGrid.getAttribute("data-more"), 10) || 0;
    var noteLimit = noteStep;
    var noteTopic = "all";

    var applyTopic = function (topic) {
      if (topic !== noteTopic) noteLimit = noteStep;
      noteTopic = topic;
      var matched = 0;
      var shown = 0;
      notes.forEach(function (n) {
        var ok = topic === "all" || n.getAttribute("data-topic") === topic;
        if (ok) matched++;
        var show = ok && (!noteLimit || matched <= noteLimit);
        n.hidden = !show;
        if (show) shown++;
      });
      if (noteCount) noteCount.textContent = shown;
      if (noteEmpty) noteEmpty.hidden = matched !== 0;
      if (noteMore) noteMore.hidden = shown === matched;
      noteChips.forEach(function (c) {
        c.setAttribute("aria-pressed", String(c.getAttribute("data-topic-filter") === topic));
      });
    };

    noteChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        applyTopic(chip.getAttribute("data-topic-filter"));
      });
    });
    document.querySelectorAll("[data-note-clear]").forEach(function (b) {
      b.addEventListener("click", function () {
        applyTopic("all");
      });
    });
    if (noteMore && noteStep) {
      noteMore.querySelector("button").addEventListener("click", function () {
        noteLimit += noteStep;
        revealMore(notes, function () {
          applyTopic(noteTopic);
        });
      });
    }
    applyTopic("all");
  }

  /* 24 · Reading progress --------------------------------------------------
     Measures the article, not the page: the header and footer are not part of
     the read, so counting them would leave the bar short of the end. */
  var progBar = document.querySelector("[data-prog]");
  var artEl = document.querySelector(".art");
  if (progBar && artEl) {
    var onProg = function () {
      var start = artEl.offsetTop;
      var span = artEl.offsetHeight - window.innerHeight;
      var p = (window.scrollY - start) / (span > 0 ? span : 1);
      progBar.style.width = Math.min(Math.max(p, 0), 1) * 100 + "%";
    };
    window.addEventListener("scroll", onProg, { passive: true });
    window.addEventListener("resize", onProg, { passive: true });
    onProg();
  }

  /* 25 · Article contents --------------------------------------------------
     Highlights the heading you are reading. The links still work without the
     observer, so this is decoration over a plain anchor list. */
  var tocLinks = [].slice.call(document.querySelectorAll(".toc ol a[href]")).filter(function (a) {
    var href = a.getAttribute("href");
    return href.length > 1 && href.charAt(0) === "#";
  });
  if (tocLinks.length && "IntersectionObserver" in window) {
    var heads = tocLinks.map(function (a) {
      return document.querySelector(a.getAttribute("href"));
    });
    var tocObs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var i = heads.indexOf(entry.target);
          tocLinks.forEach(function (a, k) {
            a.classList.toggle("is-on", k === i);
          });
        });
      },
      { rootMargin: "-12% 0px -70% 0px" },
    );
    heads.forEach(function (h) {
      if (h) tocObs.observe(h);
    });

    tocLinks.forEach(function (a) {
      a.addEventListener("click", function (e) {
        var target = document.querySelector(a.getAttribute("href"));
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      });
    });
  }

  /* 26 · Demo states -------------------------------------------------------
     The app pages show every state an account can be in (pending, approved,
     failed) without a backend. A [data-states] block holds panels marked
     [data-state]; any [data-state-to] button inside it switches panel, and any
     of those carrying aria-pressed is kept in sync as a tab. A panel can name
     several states (data-state="open answered") to stay visible in each. Blocks
     can nest: a button targets the nearest block that owns the state it names.
     Drive the real state from your server and delete the .statebar. */
  var stateRoots = document.querySelectorAll("[data-states]");
  if (stateRoots.length) {
    var ownPanels = function (root) {
      return [].slice.call(root.querySelectorAll("[data-state]")).filter(function (p) {
        return p.parentElement.closest("[data-states]") === root;
      });
    };

    /* a panel may name several states, space-separated */
    var has = function (p, name) {
      return (" " + p.getAttribute("data-state") + " ").indexOf(" " + name + " ") > -1;
    };

    var showState = function (root, name) {
      var shown = null;
      ownPanels(root).forEach(function (p) {
        var on = has(p, name);
        p.hidden = !on;
        if (on) shown = p;
      });
      root.querySelectorAll("[data-state-to][aria-pressed]").forEach(function (b) {
        if (b.closest("[data-states]") !== root) return;
        b.setAttribute("aria-pressed", String(b.getAttribute("data-state-to") === name));
      });
      root.querySelectorAll(".wizard").forEach(function (wz) {
        if (wz.closest("[data-states]") !== root) return;
        var steps = [].slice.call(wz.querySelectorAll("[data-step]"));
        var at = -1;
        steps.forEach(function (s, i) {
          if (s.getAttribute("data-step") === name) at = i;
        });
        if (at < 0) return;
        steps.forEach(function (s, i) {
          s.classList.toggle("is-done", i < at);
          s.classList.toggle("is-on", i === at);
          if (i === at) s.setAttribute("aria-current", "step");
          else s.removeAttribute("aria-current");
        });
      });
      return shown;
    };

    stateRoots.forEach(function (root) {
      var panels = ownPanels(root);
      if (!panels.length) return;
      showState(
        root,
        root.getAttribute("data-states") || panels[0].getAttribute("data-state").split(" ")[0],
      );
    });

    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-state-to]");
      if (!btn || btn.disabled) return;
      var name = btn.getAttribute("data-state-to");
      var owns = function (r) {
        return ownPanels(r).some(function (p) {
          return has(p, name);
        });
      };
      var root = btn.closest("[data-states]");
      while (root && !owns(root)) {
        root = root.parentElement ? root.parentElement.closest("[data-states]") : null;
      }
      if (!root) return;
      e.preventDefault();
      var shown = showState(root, name);

      /* A flow button, not the preview bar: the new panel can start above the
         fold, and keyboard focus should land on it rather than stay on a button
         that has just been hidden. */
      if (!btn.hasAttribute("aria-pressed") && shown) {
        var top = root.getBoundingClientRect().top;
        if (top < 90) {
          window.scrollTo({
            top: window.scrollY + top - 110,
            behavior: reduced ? "auto" : "smooth",
          });
        }
        var heading = shown.querySelector("h2");
        if (heading) {
          heading.setAttribute("tabindex", "-1");
          heading.focus({ preventScroll: true });
        }
      }
    });
  }

  /* 27 · Filter chips ------------------------------------------------------
     Generic version of section 23: chips [data-filter] show only the
     [data-filter-item] rows whose value matches. Rows stay in the DOM.
     Two optional ways to show a long list a part at a time, set on the scope:
       data-more="N"  the first N matches, then N more from the button inside
                      [data-more-wrap]
       data-page="N"  N matches per page, with numbered pages drawn into
                      [data-pager] and the range written to [data-pager-text]
     Changing the filter starts again from the first part. */
  document.querySelectorAll("[data-filter-scope]").forEach(function (scope) {
    var chips = scope.querySelectorAll("[data-filter]");
    var items = scope.querySelectorAll("[data-filter-item]");
    var count = scope.querySelector("[data-filter-count]");
    var empty = scope.querySelector("[data-filter-empty]");
    var step = parseInt(scope.getAttribute("data-more"), 10) || 0;
    var size = parseInt(scope.getAttribute("data-page"), 10) || 0;
    var moreWrap = scope.querySelector("[data-more-wrap]");
    var pager = scope.querySelector("[data-pager]");
    var pagerText = scope.querySelector("[data-pager-text]");
    var current = "all";
    var limit = step;
    var page = 1;

    var drawPager = function (pages) {
      var btn = function (go, html, label, on, off) {
        return (
          '<button type="button" data-go="' +
          go +
          '"' +
          (label ? ' aria-label="' + label + '"' : "") +
          (on ? ' aria-current="page"' : "") +
          (off ? " disabled" : "") +
          ">" +
          html +
          "</button>"
        );
      };
      var html = btn(
        "prev",
        '<i class="ri-arrow-left-line" aria-hidden="true"></i>',
        "Previous page",
        false,
        page === 1,
      );
      for (var p = 1; p <= pages; p++) html += btn(p, p, "Page " + p, p === page, false);
      html += btn(
        "next",
        '<i class="ri-arrow-right-line" aria-hidden="true"></i>',
        "Next page",
        false,
        page === pages,
      );
      pager.innerHTML = html;
    };

    var apply = function (v) {
      if (v !== current) {
        limit = step;
        page = 1;
      }
      current = v;
      var matched = [];
      items.forEach(function (it) {
        var vals = " " + it.getAttribute("data-filter-item") + " ";
        var ok = v === "all" || vals.indexOf(" " + v + " ") > -1;
        if (ok) matched.push(it);
        it.hidden = true;
      });
      var from = 0;
      var to = matched.length;
      var pages = 1;
      if (step) to = Math.min(limit, matched.length);
      if (size) {
        pages = Math.max(1, Math.ceil(matched.length / size));
        page = Math.min(page, pages);
        from = (page - 1) * size;
        to = Math.min(from + size, matched.length);
      }
      matched.forEach(function (it, i) {
        it.hidden = i < from || i >= to;
      });
      chips.forEach(function (c) {
        c.setAttribute("aria-pressed", String(c.getAttribute("data-filter") === v));
      });
      if (count) count.textContent = to - from;
      if (empty) empty.hidden = matched.length !== 0;
      if (moreWrap) moreWrap.hidden = to >= matched.length;
      if (pager) drawPager(pages);
      if (pagerText) {
        pagerText.textContent = matched.length
          ? "Showing " + (from + 1) + "–" + to + " of " + matched.length
          : "Nothing to show";
      }
    };
    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        apply(c.getAttribute("data-filter"));
      });
    });

    if (moreWrap && step) {
      moreWrap.querySelector("button").addEventListener("click", function () {
        limit += step;
        revealMore(items, function () {
          apply(current);
        });
      });
    }
    if (pager) {
      pager.addEventListener("click", function (e) {
        var b = e.target.closest("[data-go]");
        if (!b || b.disabled) return;
        var go = b.getAttribute("data-go");
        page = go === "prev" ? page - 1 : go === "next" ? page + 1 : parseInt(go, 10);
        apply(current);
        /* the buttons were redrawn: put focus back on the same one, or on
           the current page if an arrow just ran out of pages */
        var again = pager.querySelector('[data-go="' + go + '"]:not(:disabled)');
        (again || pager.querySelector('[aria-current="page"]')).focus();
      });
    }
    if (step || size) apply(current);
  });

  /* 28 · Amount field ------------------------------------------------------
     One calculator for invest, deposit and withdraw. The scope carries the
     numbers as data attributes: fee (per cent), flat (fixed fee), rate
     (expected margin, per cent), perf (performance fee on that margin, per
     cent), min and max. A radio with [data-amt-method] copies its own values
     onto the scope when chosen. Outputs are [data-amt-out="amount|fee|total|
     net|margin|perf|return|after"].
     Wallet: data-balance and data-flow ("in" or "out") give "after", the
     balance once the money has moved. On an outflow larger than the balance,
     [data-amt-short] is shown with the gap in [data-amt-gap], and every
     [data-amt-guard] button is disabled until the amount fits.
     Display only: always recompute on the server. */
  document.querySelectorAll("[data-amt-scope]").forEach(function (scope) {
    var input = scope.querySelector("[data-amt]");
    if (!input) return;
    var num = function (v) {
      var n = parseFloat(String(v).replace(/[^0-9.]/g, ""));
      return isFinite(n) ? n : 0;
    };
    var money = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    var KEYS = ["fee", "flat", "rate", "perf", "min", "max"];

    var calc = function () {
      var d = scope.dataset;
      var a = num(input.value);
      var fee = a ? (a * num(d.fee)) / 100 + num(d.flat) : 0;
      var margin = (a * num(d.rate)) / 100;
      var perf = (margin * num(d.perf)) / 100;
      var out = {
        amount: a,
        fee: fee,
        total: a + fee,
        net: Math.max(a - fee, 0),
        margin: margin,
        perf: perf,
        return: a + margin - perf,
      };
      var bal = num(d.balance);
      var gap = d.flow === "out" && "balance" in d ? a - bal : 0;
      out.after = d.flow === "in" ? bal + a : Math.max(bal - a, 0);
      scope.querySelectorAll("[data-amt-out]").forEach(function (el) {
        var k = el.getAttribute("data-amt-out");
        if (k in out) el.textContent = money.format(out[k]);
      });
      var note = scope.querySelector("[data-amt-note]");
      if (note) {
        var min = num(d.min);
        var max = num(d.max);
        note.classList.toggle("is-bad", Boolean((min && a < min) || (max && a > max)));
      }
      var short = scope.querySelector("[data-amt-short]");
      if (short) {
        short.hidden = !(gap > 0);
        var gapEl = short.querySelector("[data-amt-gap]");
        if (gapEl) gapEl.textContent = money.format(Math.max(gap, 0));
      }
      scope.querySelectorAll("[data-amt-guard]").forEach(function (b) {
        b.disabled = gap > 0;
      });
      scope.querySelectorAll("[data-amt-set]").forEach(function (b) {
        var v = b.getAttribute("data-amt-set");
        var target = v === "max" ? num(d.max) : num(v);
        b.setAttribute("aria-pressed", String(a > 0 && target === a));
      });
    };

    var adopt = function (radio) {
      KEYS.forEach(function (k) {
        if (radio.hasAttribute("data-" + k)) scope.dataset[k] = radio.getAttribute("data-" + k);
      });
    };
    scope.querySelectorAll("[data-amt-method]").forEach(function (r) {
      if (r.checked) adopt(r);
      r.addEventListener("change", function () {
        if (!r.checked) return;
        adopt(r);
        calc();
      });
    });
    scope.querySelectorAll("[data-amt-set]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-amt-set");
        input.value = String(v === "max" ? num(scope.dataset.max) : num(v));
        calc();
      });
    });
    input.addEventListener("input", calc);
    calc();
  });

  /* 29 · Copy to clipboard -------------------------------------------------
     The synchronous copy runs first: inside a click it answers true or false
     at once. The async Clipboard API is the fallback, because its promise can
     sit unresolved while a browser decides about permission, and a button that
     says nothing is worse than one that says it failed. copyText is shared
     with the share links in section 42. */
  function copyText(text, done) {
    var t = document.createElement("textarea");
    t.value = text;
    t.setAttribute("readonly", "");
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(t);
    if (ok) {
      done(true);
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(
        function () {
          done(true);
        },
        function () {
          done(false);
        },
      );
    } else {
      done(false);
    }
  }

  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    var label = btn.querySelector("[data-copy-label]");
    var say = function (text, ok) {
      btn.classList.toggle("is-done", ok);
      if (label) label.textContent = text;
      setTimeout(function () {
        btn.classList.remove("is-done");
        if (label) label.textContent = "Copy";
      }, 1600);
    };
    btn.addEventListener("click", function () {
      copyText(btn.getAttribute("data-copy"), function (ok) {
        say(ok ? "Copied" : "Copy failed", ok);
      });
    });
  });

  /* 30 · Upload box --------------------------------------------------------
     The file input covers the box, so clicking and dropping both work
     natively. This only shows which file was chosen. */
  document.querySelectorAll("[data-drop]").forEach(function (box) {
    var input = box.querySelector("input[type=file]");
    var name = box.querySelector("[data-drop-name]");
    if (!input) return;
    input.addEventListener("change", function () {
      var f = input.files && input.files[0];
      box.classList.toggle("has-file", Boolean(f));
      if (name) name.textContent = f ? f.name : "";
    });
    ["dragenter", "dragover"].forEach(function (t) {
      box.addEventListener(t, function () {
        box.classList.add("is-over");
      });
    });
    ["dragleave", "drop"].forEach(function (t) {
      box.addEventListener(t, function () {
        box.classList.remove("is-over");
      });
    });
  });

  /* 31 · Reveal on toggle --------------------------------------------------
     A checkbox with [data-reveal="#id"] shows that element while ticked. An
     element beside it with data-on / data-off swaps its label. */
  document.querySelectorAll("[data-reveal]").forEach(function (box) {
    var target = document.querySelector(box.getAttribute("data-reveal"));
    var label = box.parentNode.querySelector("[data-on]");
    var sync = function () {
      if (target) target.hidden = !box.checked;
      if (label) label.textContent = box.checked ? label.dataset.on : label.dataset.off;
    };
    box.addEventListener("change", sync);
    sync();
  });

  /* 32 · Read state --------------------------------------------------------
     [data-unread] rows lose their marker when opened, or all at once from
     [data-read-all]. The count and the button follow. Persist it on the server. */
  document.querySelectorAll("[data-read-scope]").forEach(function (scope) {
    var count = scope.querySelector("[data-unread-count]");
    var sync = function () {
      var n = scope.querySelectorAll("[data-unread]").length;
      if (count) count.textContent = n;
      scope.querySelectorAll("[data-read-all]").forEach(function (b) {
        b.disabled = n === 0;
      });
    };
    var markRead = function (row) {
      row.removeAttribute("data-unread");
      row.classList.remove("is-new");
    };
    scope.addEventListener("click", function (e) {
      if (e.target.closest("[data-read-all]")) {
        scope.querySelectorAll("[data-unread]").forEach(markRead);
        sync();
        showToast({ title: "All caught up", text: "Every notification is marked as read." });
        return;
      }
      var row = e.target.closest("[data-unread]");
      if (row) {
        markRead(row);
        sync();
      }
    });
    sync();
  });

  /* 33 · Remove a row -----------------------------------------------------
     [data-remove] deletes its [data-removable] row. With nothing left, the
     list hides and [data-remove-empty] shows. Focus moves to the next remove
     button so a keyboard user is not dropped back at the top of the page.
     [data-remove-all] deletes every row at once and then disables itself. */
  document.querySelectorAll("[data-remove-scope]").forEach(function (scope) {
    var count = scope.querySelector("[data-remove-count]");
    var empty = scope.querySelector("[data-remove-empty]");
    var list = scope.querySelector("[data-remove-list]");
    var allBtns = scope.querySelectorAll("[data-remove-all]");
    var syncAll = function () {
      var left = scope.querySelectorAll("[data-removable]").length;
      allBtns.forEach(function (b) {
        b.disabled = left === 0;
      });
      return left;
    };
    syncAll();
    scope.addEventListener("click", function (e) {
      var every = e.target.closest("[data-remove-all]");
      if (every) {
        scope.querySelectorAll("[data-removable]").forEach(function (r) {
          r.remove();
        });
        syncAll();
        if (count) count.textContent = 0;
        if (empty) empty.hidden = false;
        if (list) list.hidden = true;
        showToast({
          title: every.getAttribute("data-remove-all-toast") || "All removed",
          text: every.getAttribute("data-remove-all-text"),
          tone: "info",
        });
        return;
      }
      var btn = e.target.closest("[data-remove]");
      if (!btn) return;
      var row = btn.closest("[data-removable]");
      if (!row) return;
      var rows = [].slice.call(scope.querySelectorAll("[data-removable]"));
      var next = rows[rows.indexOf(row) + 1] || rows[rows.indexOf(row) - 1];
      var name = row.querySelector("b");
      showToast({
        title: scope.getAttribute("data-remove-toast") || "Removed",
        text: name ? name.textContent.trim() : "",
        tone: "info",
      });
      row.remove();
      var left = syncAll();
      if (count) count.textContent = left;
      if (empty) empty.hidden = left !== 0;
      if (list) list.hidden = left === 0;
      var target = next && next.querySelector("[data-remove]");
      if (target) target.focus();
      else if (empty && !empty.hidden) {
        var cta = empty.querySelector("a, button");
        if (cta) cta.focus();
      }
    });
  });

  /* 34 · Default account ---------------------------------------------------
     One [data-default-row] at a time carries the badge. Choosing another
     moves the badge and brings back the old row's button. */
  document.querySelectorAll("[data-default-scope]").forEach(function (scope) {
    scope.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-make-default]");
      if (!btn) return;
      var chosen = btn.closest("[data-default-row]");
      scope.querySelectorAll("[data-default-row]").forEach(function (r) {
        var on = r === chosen;
        r.classList.toggle("is-default", on);
        var badge = r.querySelector("[data-default-badge]");
        if (badge) badge.hidden = !on;
        var make = r.querySelector("[data-make-default]");
        if (make) make.hidden = on;
      });
      var chosenName = chosen.querySelector("b");
      showToast({
        title: "Default account updated",
        text:
          (chosenName ? chosenName.textContent.trim() : "This account") +
          " now receives your payouts.",
      });
      var badge = chosen.querySelector("[data-default-badge]");
      if (badge) badge.setAttribute("tabindex", "-1");
      if (badge) badge.focus({ preventScroll: true });
    });
  });

  /* 35 · Toasts ------------------------------------------------------------
     Short confirmations, bottom right. Mostly the dashboard; on public pages
     only the footer alerts and share links (41, 42) use them. Any [data-toast] control
     raises one on click: data-toast is the title, data-toast-text the line
     under it, data-toast-tone "ok" (the default), "info" or "bad". Scripts call
     showToast({ title, text, tone }); the handlers above already do. A toast
     closes itself after five seconds, waits while hovered or focused, and has
     its own close button. Declared as a function so the handlers above can
     call it. */
  function showToast(opts) {
    var stack = document.querySelector(".toaster");
    if (!stack) {
      stack = document.createElement("div");
      stack.className = "toaster";
      stack.setAttribute("role", "status");
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    var tone = opts.tone || "ok";
    var icons = { ok: "ri-check-line", info: "ri-information-line", bad: "ri-error-warning-line" };
    var t = document.createElement("div");
    t.className = "toaster__item toaster__item--" + tone;
    t.innerHTML =
      '<span class="toaster__icon"><i class="' +
      (icons[tone] || icons.ok) +
      '" aria-hidden="true"></i></span>' +
      '<div class="toaster__body"><b></b><p></p></div>' +
      '<button class="toaster__close" type="button" aria-label="Dismiss">' +
      '<i class="ri-close-line" aria-hidden="true"></i></button>' +
      '<span class="toaster__timer" aria-hidden="true"></span>';
    t.querySelector("b").textContent = opts.title || "";
    var line = t.querySelector("p");
    if (opts.text) line.textContent = opts.text;
    else line.remove();
    stack.appendChild(t);
    /* three at most: the oldest makes way */
    while (stack.children.length > 3) stack.firstElementChild.remove();

    var left = 5000;
    var started = 0;
    var timer = null;
    var close = function () {
      clearTimeout(timer);
      t.classList.remove("is-in");
      t.classList.add("is-out");
      setTimeout(function () {
        t.remove();
      }, 260);
    };
    var run = function () {
      started = Date.now();
      timer = setTimeout(close, left);
      t.classList.remove("is-paused");
    };
    var hold = function () {
      clearTimeout(timer);
      left -= Date.now() - started;
      t.classList.add("is-paused");
    };
    t.addEventListener("mouseenter", hold);
    t.addEventListener("mouseleave", run);
    t.addEventListener("focusin", hold);
    t.addEventListener("focusout", run);
    t.querySelector(".toaster__close").addEventListener("click", close);
    /* a tick later, so the entrance transition has a start to run from */
    setTimeout(function () {
      t.classList.add("is-in");
    }, 20);
    run();
    return t;
  }

  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-toast]");
    if (!el || el.disabled) return;
    showToast({
      title: el.getAttribute("data-toast"),
      text: el.getAttribute("data-toast-text"),
      tone: el.getAttribute("data-toast-tone"),
    });
  });

  /* 36 · Dashboard selects ---------------------------------------------------
     Each <select> in a dashboard field opens the homepage plot picker's list
     instead of the operating system's menu, with the same keyboard handling
     (initPicker, section 7). The select stays in the form, hidden and kept in
     step, so the form sends what it always did and "change" still fires. The
     field's label now points at the button that opens the list. */
  document.querySelectorAll(".shell .inp--select > select").forEach(function (sel) {
    var wrap = sel.parentElement;
    var label = sel.id ? document.querySelector('label[for="' + sel.id + '"]') : null;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pick__btn";
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    if (sel.id) {
      btn.id = sel.id + "Pick";
      if (label) label.setAttribute("for", btn.id);
    }
    btn.innerHTML =
      '<span class="pick__val"></span><i class="ri-arrow-down-s-line" aria-hidden="true"></i>';

    var list = document.createElement("ul");
    list.className = "pick__list";
    list.setAttribute("role", "listbox");
    list.tabIndex = -1;
    if (label) list.setAttribute("aria-label", label.textContent.trim());
    [].forEach.call(sel.options, function (o) {
      var li = document.createElement("li");
      li.className = "pick__opt";
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(o.selected));
      li.dataset.name = o.textContent.trim();
      li.innerHTML = "<span><b></b></span>";
      li.querySelector("b").textContent = li.dataset.name;
      list.appendChild(li);
    });
    btn.querySelector(".pick__val").textContent = sel.options[sel.selectedIndex].textContent.trim();

    sel.tabIndex = -1;
    sel.setAttribute("aria-hidden", "true");
    wrap.classList.add("pick", "sel");
    wrap.appendChild(btn);
    wrap.appendChild(list);

    var opts = [].slice.call(list.children);
    var current = initPicker(wrap, function () {
      sel.selectedIndex = opts.indexOf(current());
      sel.dispatchEvent(new Event("change", { bubbles: true }));
    });
  });

  /* 37 · Code boxes ------------------------------------------------------------
     [data-otp] holds one input per digit. Typing moves to the next box,
     Backspace on an empty box goes back, and pasting a code fills every box.
     [data-otp-submit] in the same [data-otp-scope] is enabled once all the
     digits are in. Check the code on the server. */
  document.querySelectorAll("[data-otp]").forEach(function (group) {
    var boxes = [].slice.call(group.querySelectorAll("input"));
    var scope = group.closest("[data-otp-scope]") || group.parentElement;
    var submit = scope.querySelector("[data-otp-submit]");
    var sync = function () {
      var full = boxes.every(function (b) {
        return /^\d$/.test(b.value);
      });
      group.classList.toggle("is-full", full);
      if (submit) submit.disabled = !full;
    };
    boxes.forEach(function (box, i) {
      box.addEventListener("input", function () {
        box.value = box.value.replace(/\D/g, "").slice(-1);
        if (box.value && boxes[i + 1]) boxes[i + 1].focus();
        sync();
      });
      box.addEventListener("keydown", function (e) {
        if (e.key === "Backspace" && !box.value && boxes[i - 1]) {
          boxes[i - 1].focus();
          boxes[i - 1].value = "";
          sync();
        } else if (e.key === "ArrowLeft" && boxes[i - 1]) boxes[i - 1].focus();
        else if (e.key === "ArrowRight" && boxes[i + 1]) boxes[i + 1].focus();
      });
      box.addEventListener("paste", function (e) {
        var digits = (e.clipboardData || window.clipboardData).getData("text").replace(/\D/g, "");
        if (!digits) return;
        e.preventDefault();
        boxes.forEach(function (b, k) {
          if (k >= i) b.value = digits.charAt(k - i) || b.value;
        });
        (boxes[Math.min(i + digits.length, boxes.length - 1)] || box).focus();
        sync();
      });
    });
    sync();
  });

  /* 38 · Profile photo ---------------------------------------------------------
     [data-avatar] previews a chosen image in [data-avatar-pic] and in the
     bar's avatars, straight from the file: nothing is uploaded. Anything that
     is not an image, or is over 5 MB, is refused with a toast.
     [data-avatar-remove] puts the initials back. Send the file to your server. */
  document.querySelectorAll("[data-avatar]").forEach(function (box) {
    var input = box.querySelector("[data-avatar-input]");
    var removeBtn = box.querySelector("[data-avatar-remove]");
    var targets = [box.querySelector("[data-avatar-pic]")].concat(
      [].slice.call(document.querySelectorAll(".appuser__av")),
    );
    var url = null;
    var paint = function (src) {
      targets.forEach(function (t) {
        if (!t) return;
        t.classList.toggle("has-photo", Boolean(src));
        t.style.backgroundImage = src ? 'url("' + src + '")' : "";
      });
      if (removeBtn) removeBtn.hidden = !src;
    };
    if (removeBtn) removeBtn.hidden = true;
    if (input) {
      input.addEventListener("change", function () {
        var file = input.files && input.files[0];
        if (!file) return;
        if (!/^image\//.test(file.type) || file.size > 5 * 1024 * 1024) {
          input.value = "";
          showToast({
            title: "That photo will not work",
            text: "Choose a JPG, PNG or WebP image under 5 MB.",
            tone: "bad",
          });
          return;
        }
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(file);
        paint(url);
        showToast({ title: "Photo updated", text: "It shows on your account straight away." });
      });
    }
    if (removeBtn) {
      removeBtn.addEventListener("click", function () {
        if (url) URL.revokeObjectURL(url);
        url = null;
        if (input) input.value = "";
        paint(null);
        showToast({ title: "Photo removed", text: "Your initials are back.", tone: "info" });
      });
    }
  });

  /* 39 · Lightbox ------------------------------------------------------------
     Any [data-lightbox] holder opens its photo full size. Holders that share a
     value form one gallery with previous / next; hidden ones (filtered out, or
     not loaded yet) are skipped. Built on <dialog>, so focus stays inside and
     Escape closes it natively. The caption is the photo's alt text. */
  var lbHolders = document.querySelectorAll("[data-lightbox]");
  if (lbHolders.length) {
    var lb = document.createElement("dialog");
    lb.className = "lbox";
    lb.setAttribute("aria-label", "Photo viewer");
    lb.innerHTML =
      '<figure class="lbox__fig"><img class="lbox__img" alt="">' +
      '<figcaption class="lbox__cap"><span></span><small></small></figcaption></figure>' +
      '<button class="lbox__btn lbox__btn--close" type="button" aria-label="Close">' +
      '<i class="ri-close-line" aria-hidden="true"></i></button>' +
      '<button class="lbox__btn lbox__btn--prev" type="button" aria-label="Previous photo">' +
      '<i class="ri-arrow-left-line" aria-hidden="true"></i></button>' +
      '<button class="lbox__btn lbox__btn--next" type="button" aria-label="Next photo">' +
      '<i class="ri-arrow-right-line" aria-hidden="true"></i></button>';
    document.body.appendChild(lb);
    var lbImg = lb.querySelector(".lbox__img");
    var lbCap = lb.querySelector(".lbox__cap span");
    var lbNum = lb.querySelector(".lbox__cap small");
    var lbPrev = lb.querySelector(".lbox__btn--prev");
    var lbNext = lb.querySelector(".lbox__btn--next");
    var lbSet = [];
    var lbAt = 0;
    var lbFrom = null;

    var lbShow = function (i) {
      lbAt = (i + lbSet.length) % lbSet.length;
      var img = lbSet[lbAt].querySelector("img");
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt;
      lbCap.textContent = img.alt;
      lbNum.textContent = lbSet.length > 1 ? lbAt + 1 + " / " + lbSet.length : "";
      lbPrev.hidden = lbNext.hidden = lbSet.length < 2;
    };
    var lbOpen = function (holder) {
      var group = holder.getAttribute("data-lightbox");
      lbSet = [].filter.call(
        document.querySelectorAll('[data-lightbox="' + group + '"]'),
        function (h) {
          return h === holder || !h.closest("[hidden]");
        },
      );
      lbFrom = holder;
      lbShow(lbSet.indexOf(holder));
      if (lb.showModal) lb.showModal();
      else lb.setAttribute("open", "");
      document.documentElement.classList.add("lbox-open");
      /* a tick later, so the fade has a start to run from */
      setTimeout(function () {
        lb.classList.add("is-in");
      }, 20);
    };
    var lbClose = function () {
      if (lb.close) lb.close();
      else lb.removeAttribute("open");
    };

    lb.addEventListener("close", function () {
      lb.classList.remove("is-in");
      document.documentElement.classList.remove("lbox-open");
      if (lbFrom) lbFrom.focus();
    });
    /* a click on the dark area around the photo closes, as on most sites */
    lb.addEventListener("click", function (e) {
      if (e.target === lb || e.target.classList.contains("lbox__fig")) lbClose();
    });
    lb.querySelector(".lbox__btn--close").addEventListener("click", lbClose);
    lbPrev.addEventListener("click", function () {
      lbShow(lbAt - 1);
    });
    lbNext.addEventListener("click", function () {
      lbShow(lbAt + 1);
    });
    lb.addEventListener("keydown", function (e) {
      if (lbSet.length < 2) return;
      if (e.key === "ArrowLeft") lbShow(lbAt - 1);
      if (e.key === "ArrowRight") lbShow(lbAt + 1);
    });

    lbHolders.forEach(function (h) {
      var img = h.querySelector("img");
      if (!img) return;
      h.setAttribute("role", "button");
      h.setAttribute("tabindex", "0");
      h.setAttribute("aria-label", "Enlarge photo" + (img.alt ? ": " + img.alt : ""));
      h.addEventListener("click", function () {
        lbOpen(h);
      });
      h.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        lbOpen(h);
      });
    });
  }

  /* 40 · Downloads ---------------------------------------------------------
     Files built in the browser from what is already on the page. In
     production both come from your server; these show the finished behaviour.
       [data-csv="#id"]    saves that table as CSV, every row including the
                           ones on other pages. For anything that is not a
                           table, data-csv-rows picks the rows and
                           data-csv-cols lists "Heading=selector|..." per column.
       [data-backup-codes] saves ten fresh single-use recovery codes. */
  function saveFile(name, body, type) {
    var url = URL.createObjectURL(new Blob([body], { type: type }));
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  /* "Committed to season" and "Sesame · AV-0431" sit in separate tags with no
     space between them, so join the text pieces instead of reading textContent */
  var cellText = function (el) {
    var parts = [];
    var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      var t = walk.currentNode.nodeValue.replace(/\s+/g, " ").trim();
      if (t) parts.push(t);
    }
    /* the typographic minus reads as text in a spreadsheet; a hyphen is a number */
    return parts.join(" - ").replace(/−/g, "-");
  };

  document.querySelectorAll("[data-csv]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var src = document.querySelector(btn.getAttribute("data-csv"));
      if (!src) return;
      var rows = [];
      var rowSel = btn.getAttribute("data-csv-rows");
      if (rowSel) {
        var cols = btn
          .getAttribute("data-csv-cols")
          .split("|")
          .map(function (c) {
            var at = c.indexOf("=");
            return { head: c.slice(0, at), sel: c.slice(at + 1) };
          });
        rows.push(
          cols.map(function (c) {
            return c.head;
          }),
        );
        src.querySelectorAll(rowSel).forEach(function (r) {
          rows.push(
            cols.map(function (c) {
              var el = r.querySelector(c.sel);
              return el ? cellText(el) : "";
            }),
          );
        });
      } else {
        src.querySelectorAll("tr").forEach(function (tr) {
          rows.push([].map.call(tr.cells, cellText));
        });
      }
      var csv = rows
        .map(function (r) {
          return r
            .map(function (v) {
              return '"' + String(v).replace(/"/g, '""') + '"';
            })
            .join(",");
        })
        .join("\r\n");
      var name = btn.getAttribute("data-csv-name") || "export.csv";
      /* the byte-order mark makes Excel read the file as UTF-8 */
      saveFile(name, "﻿" + csv, "text/csv;charset=utf-8");
      showToast({ title: "Export ready", text: rows.length - 1 + " rows saved to " + name + "." });
    });
  });

  document.querySelectorAll("[data-backup-codes]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      /* no 0/O or 1/I, so a code read off paper cannot be mistyped */
      var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      var rnd = new Uint32Array(80);
      window.crypto.getRandomValues(rnd);
      var lines = [
        "Furrow recovery codes",
        "",
        "Each code works once. Keep them somewhere safe, away from your phone.",
        "",
      ];
      for (var i = 0; i < 10; i++) {
        var code = "";
        for (var j = 0; j < 8; j++) {
          code += chars[rnd[i * 8 + j] % chars.length];
          if (j === 3) code += "-";
        }
        lines.push((i < 9 ? " " : "") + (i + 1) + ". " + code);
      }
      lines.push("", "Generated " + new Date().toUTCString());
      saveFile("furrow-recovery-codes.html", lines.join("\r\n"), "text/plain;charset=utf-8");
      showToast({
        title: btn.getAttribute("data-backup-toast") || "Backup codes downloaded",
        text: btn.getAttribute("data-backup-text") || "Ten single-use codes, saved as a text file.",
      });
    });
  });

  /* 41 · Season alerts -----------------------------------------------------
     The email box in every footer. Checks the address, then confirms with a
     toast. Send it to your mailing list provider where the toast is raised. */
  document.querySelectorAll(".falert__field").forEach(function (field) {
    var input = field.querySelector("input");
    var go = field.querySelector(".falert__go");
    if (!input || !go) return;
    var send = function () {
      var v = input.value.trim();
      var ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      field.classList.toggle("is-bad", !ok);
      input.setAttribute("aria-invalid", String(!ok));
      if (!ok) {
        showToast({
          title: v ? "Check that email address" : "Add your email first",
          text: v ? "It should look like name@example.com." : "We only use it for season alerts.",
          tone: "bad",
        });
        input.focus();
        return;
      }
      input.value = "";
      showToast({
        title: "You are on the list",
        text: "We will email " + v + " when a new season opens.",
      });
    };
    go.addEventListener("click", send);
    input.addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      e.preventDefault();
      send();
    });
    input.addEventListener("input", function () {
      field.classList.remove("is-bad");
      input.removeAttribute("aria-invalid");
    });
  });

  /* 42 · Share links -------------------------------------------------------
     Adds this page's address to the X and LinkedIn links, and copies it from
     [data-share="copy"]. */
  var pageUrl = location.href.split("#")[0];
  document.querySelectorAll("[data-share]").forEach(function (el) {
    var kind = el.getAttribute("data-share");
    if (kind === "x") {
      el.href =
        "https://twitter.com/intent/tweet?url=" +
        encodeURIComponent(pageUrl) +
        "&text=" +
        encodeURIComponent(document.title);
    } else if (kind === "linkedin") {
      el.href =
        "https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(pageUrl);
    } else if (kind === "copy") {
      el.addEventListener("click", function () {
        copyText(pageUrl, function (ok) {
          showToast(
            ok
              ? { title: "Link copied", text: "Paste it anywhere to share this post." }
              : { title: "Could not copy", text: "Copy the address from the browser bar.", tone: "bad" },
          );
        });
      });
    }
  });
})();
