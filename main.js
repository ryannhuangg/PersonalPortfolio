(function () {
  var nav = document.querySelector("nav");
  function onScroll() {
    var y = window.scrollY;
    if (y > 50) nav.classList.add("shrunk");
    else if (y < 10) nav.classList.remove("shrunk");
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var root = document.documentElement;
  var queued = null;
  var last = null;
  var R = 150;
  var mqe = document.querySelector(".mq");
  var items = [];
  var dirty = true;
  var tick = false;
  var navUntil = 0;
  function measure() {
    items = Array.prototype.map.call(document.querySelectorAll(".glass"), function (el) {
      return { el: el, r: el.getBoundingClientRect(), t: 0, mq: el.classList.contains("mq__c"), nav: el === nav };
    });
    dirty = false;
  }
  function paint() {
    var e = queued || last;
    queued = null;
    if (!e) return;
    last = e;
    if (dirty) measure();
    var mr = mqe && mqe.offsetParent ? mqe.getBoundingClientRect() : null;
    var near = mr && e.clientY > mr.top - R && e.clientY < mr.bottom + R;
    var navMoving = performance.now() < navUntil;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.mq) {
        if (!near && it.t === 0) continue;
        it.r = it.el.getBoundingClientRect();
      } else if (it.nav && (navMoving || it.t)) {
        it.r = it.el.getBoundingClientRect();
      }
      var r = it.r;
      var dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
      var dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
      var t = Math.max(0, 1 - Math.hypot(dx, dy) / R);
      t = Math.round(t * t * 100) / 100;
      if (t === 0 && it.t === 0) continue;
      it.t = t;
      it.el.style.setProperty("--so", t);
      var k = it.nav && r.width ? nav.offsetWidth / r.width : 1;
      it.el.style.setProperty("--mx", (e.clientX - r.left) * k + "px");
      it.el.style.setProperty("--my", (e.clientY - r.top) * k + "px");
    }
    if (!tick && (near || navMoving)) {
      tick = true;
      requestAnimationFrame(function () { tick = false; paint(); });
    }
  }
  function stale() {
    dirty = true;
    if (last && !queued) requestAnimationFrame(paint);
  }
  window.addEventListener("scroll", stale, { passive: true });
  window.addEventListener("resize", stale);
  nav.addEventListener("transitionrun", function (e) {
    if (e.target !== nav) return;
    navUntil = performance.now() + 500;
    stale();
  });
  document.addEventListener("transitionend", function (e) {
    if (e.target === nav || (e.target.classList && e.target.classList.contains("panel"))) stale();
  });
  document.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    if (!queued) requestAnimationFrame(paint);
    queued = e;
  }, { passive: true });
  function off() {
    last = null;
    for (var j = 0; j < items.length; j++) {
      items[j].el.style.setProperty("--so", "0");
      items[j].t = 0;
    }
  }
  root.addEventListener("mouseleave", off);

  var strip = document.querySelector(".strip");
  if (!strip) return;
  var panels = Array.prototype.slice.call(strip.querySelectorAll(".panel"));
  var hooks = {};

  var typer;
  hooks.orange = function (p) {
    var el = p.querySelector(".term");
    var lines = el.dataset.lines.split("|");
    var li = 0;
    var ci = 0;
    var html = "";
    clearInterval(typer);
    el.innerHTML = "";
    typer = setInterval(function () {
      var s = lines[li];
      ci++;
      var cmd = s.charAt(0) === "$";
      var shown = s.slice(0, ci);
      var cls = cmd ? "p" : "o";
      el.innerHTML = html + '<span class="' + cls + '">' + shown + "</span>";
      if (ci >= s.length) {
        html += '<span class="' + cls + '">' + s + "</span>\n";
        li++;
        ci = 0;
        if (li >= lines.length) clearInterval(typer);
      }
    }, 28);
  };

  var cube = document.getElementById("p-cubing");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var cubeRaf;
  function fmt(cs) {
    var m = Math.floor(cs / 6000), s = ((cs % 6000) / 100).toFixed(2);
    return m ? m + ":" + (s < 10 ? "0" : "") + s : s;
  }
  function showEv(b, anim) {
    var bs = cube.querySelectorAll(".events button");
    for (var i = 0; i < bs.length; i++) bs[i].setAttribute("aria-pressed", bs[i] === b);
    cube.querySelector(".timer__ev").textContent = "WCA personal best · " + b.dataset.n + " average";
    cube.querySelector(".timer__r").textContent = (b.dataset.ny ? "#" + b.dataset.ny + " NY · " : "") + "#" + b.dataset.us + " US";
    var t = cube.querySelector(".timer__t"), t0 = null;
    cancelAnimationFrame(cubeRaf);
    cubeRaf = 0;
    t.parentNode.removeAttribute("aria-busy");
    if (!anim || still.matches) { t.textContent = fmt(+b.dataset.t); return; }
    t.parentNode.setAttribute("aria-busy", "true");
    cubeRaf = requestAnimationFrame(function f(now) {
      t0 = t0 || now;
      var k = Math.min(1, (now - t0) / 1200);
      t.textContent = fmt(Math.round(b.dataset.t * (1 - Math.pow(1 - k, 3))));
      cubeRaf = k < 1 ? requestAnimationFrame(f) : 0;
      if (!cubeRaf) t.parentNode.removeAttribute("aria-busy");
    });
  }
  if (cube) {
    hooks.red = function () { showEv(cube.querySelector('[aria-pressed="true"]'), true); };
    cube.querySelector(".events").addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (b) showEv(b, true);
    });
    fetch("https://www.worldcubeassociation.org/api/v0/persons/2024HUAN18")
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (d) {
        document.getElementById("wca-c").textContent = d.competition_count;
        document.getElementById("wca-s").textContent = d.total_solves;
        var bs = cube.querySelectorAll(".events button");
        for (var i = 0; i < bs.length; i++) {
          var a = (d.personal_records[bs[i].dataset.ev] || {}).average;
          if (a) { bs[i].dataset.t = a.best; bs[i].dataset.us = a.country_rank; }
        }
        if (!cubeRaf) showEv(cube.querySelector('[aria-pressed="true"]'), false);
      })
      .catch(function () {});
  }

  var tlc = strip.querySelector(".tlc");
  if (tlc) {
    var inner = document.getElementById("tl-in");
    var dEl = strip.querySelector(".tlhead__d");
    var sEl = strip.querySelector(".tlhead__s");
    var PX = 16;
    var LH = 30;
    var MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var mi = function (s) {
      var p = s.split("-");
      return (+p[0] - 2022) * 12 + (+p[1] - 1) + (+p[2] - 1) / 30;
    };
    var now = new Date();
    var nowM = Math.max(0, Math.min(107, (now.getFullYear() - 2022) * 12 + now.getMonth() + (now.getDate() - 1) / 30));
    var bars = [
      ["school", 0, "Jericho High School", "2022-01-01", "2026-06-30"],
      ["school", 0, "Cooper Union", "2026-08-01", "2030-05-31", "plan"],
      ["cube", 1, "Cubing", "2023-10-01", null],
      ["work", 2, "USSCL captain", "2025-08-01", "2026-06-30"],
      ["work", 2, "µLab", "2026-09-01", null],
      ["proj", 3, "Bursar", "2026-06-01", null],
      ["proj", 4, "Reliquary", "2026-09-01", null],
      ["proj", 5, "PiVisualize", "2026-11-01", null]
    ];
    var events = [
      ["cube", 5, "Cubes on the Bayside Spring 2024", "2024-03-16", "", "", "https://www.worldcubeassociation.org/competitions/CubesontheBaysideSpring2024"],
      ["cube", 5, "Cubes on the Bayside Summer 2024", "2024-06-01", "", "", "https://www.worldcubeassociation.org/competitions/CubesontheBaysideSummer2024"],
      ["cube", 5, "Flushing Glow PM 2024", "2024-12-07", "", "", "https://www.worldcubeassociation.org/competitions/FlushingGlowPM2024"],
      ["cube", 5, "Manhattan Mini PM 2024", "2024-12-15", "", "", "https://www.worldcubeassociation.org/competitions/ManhattanMiniPM2024"],
      ["cube", 5, "Manhattan Megaminx Mayhem 2025", "2025-03-01", "", "", "https://www.worldcubeassociation.org/competitions/ManhattanMegaminxMayhem2025"],
      ["cube", 5, "PBs in Palisades Winter 2025", "2025-03-08", "", "", "https://www.worldcubeassociation.org/competitions/PBsinPalisadesWinter2025"],
      ["cube", 5, "Tokai Summer 2025", "2025-07-27", "", "maj", "https://www.worldcubeassociation.org/competitions/TokaiSummer2025"],
      ["cube", 5, "Flushing Glow at Night II 2025", "2025-12-15", "", "", "https://www.worldcubeassociation.org/competitions/FlushingGlowatNightII2025"],
      ["cube", 5, "Side Events in Palisades 2026", "2026-04-05", "", "", "https://www.worldcubeassociation.org/competitions/SideEventsinPalisades2026"],
      ["cube", 5, "Mid-Atlantic Speedcubing Championship 2026", "2026-08-14", "", "maj", "https://www.worldcubeassociation.org/competitions/MidAtlanticChampionship2026"],
      ["cube", 5, "Long Island Back to School 2026", "2026-09-05", "", "", "https://www.worldcubeassociation.org/competitions/LongIslandBacktoSchool2026"],
      ["cube", 5, "Rockland Rounds 2026", "2026-10-25", "", "", "https://www.worldcubeassociation.org/competitions/RocklandRounds2026"],
      ["school", 0, "ICPC, Cooper Union Team B", "2026-11-08", "29th of 66 in the Greater New York Region"],
      ["cube", 5, "USSCL National Championship, national champions", "2026-06-17", "", "maj"]
    ];
    inner.style.width = 65 * PX + "px";
    for (var y = 0; y < 6; y++) {
      var tk = document.createElement("div");
      tk.className = "tk";
      tk.style.left = y * 12 * PX + "px";
      tk.innerHTML = "<span>" + (2022 + y) + "</span>";
      inner.appendChild(tk);
    }
    var spans = bars.map(function (b) {
      var s = mi(b[3]);
      var e = b[4] ? mi(b[4]) : null;
      var el = document.createElement("div");
      el.className = "tb";
      el.dataset.l = b[0];
      el.style.top = b[1] * LH + "px";
      el.style.left = s * PX + "px";
      var end = Math.min(65, e === null ? Math.max(nowM, s) + 6 : e);
      el.style.width = (end - s) * PX + "px";
      var solid = Math.max(0, Math.min(100, ((nowM - s) / (end - s)) * 100)) + "%";
      if (e === null) {
        el.className += " fut";
        el.style.setProperty("--solid", solid);
      } else if (b[5] === "plan") {
        el.className += " plan";
        el.style.setProperty("--solid", solid);
      }
      el.innerHTML = "<span>" + b[2] + "</span>";
      inner.appendChild(el);
      return { l: b[0], n: b[2], s: s, e: e === null ? 1e9 : e };
    });
    var hold = null;
    var read = function () {
      var m = tlc.scrollLeft / PX;
      dEl.textContent = MN[Math.floor(m) % 12] + " " + (2022 + Math.floor(m / 12));
      if (hold) return;
      var names = [];
      var pn = 0;
      spans.forEach(function (s) {
        if (m < s.s || m > s.e) return;
        if (s.l === "proj") pn++;
        else names.push(s.n);
      });
      if (pn) names.push(pn + (pn === 1 ? " project" : " projects"));
      sEl.textContent = names.join(" · ");
    };
    var evs = [];
    var hot = null;
    var pop = document.createElement("div");
    pop.className = "tlpop";
    pop.hidden = true;
    inner.appendChild(pop);
    var popClose = function () { pop.hidden = true; };
    var popOpen = function (mx, ln, urls) {
      pop.innerHTML = "";
      urls.forEach(function (e) {
        var a = document.createElement("a");
        a.href = e[6];
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = e[2] + " ↗";
        pop.appendChild(a);
      });
      pop.hidden = false;
      pop.style.top = ln * LH + 28 + "px";
      pop.style.left = Math.max(4, Math.min(mx - 10, inner.offsetWidth - pop.offsetWidth - 4)) + "px";
    };
    pop.addEventListener("click", popClose);
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".tlc")) popClose();
    });
    tlc.addEventListener("scroll", popClose, { passive: true });
    var groups = [];
    events.slice().sort(function (a, b) { return a[3] < b[3] ? -1 : 1; }).forEach(function (c) {
      var g = groups[groups.length - 1];
      if (c[0] === "cube" && g && g[0][0] === "cube" && mi(c[3]) * PX - mi(g[g.length - 1][3]) * PX < 20) g.push(c);
      else groups.push([c]);
    });
    groups.forEach(function (g) {
      var c = g[0];
      var n = g.length;
      var hasMaj = g.some(function (e) { return e[5]; });
      var d = document.createElement("button");
      d.type = "button";
      d.className = n > 1 ? "ev grp multi" : (hasMaj ? "ev maj" : "ev grp");
      d.dataset.l = c[0];
      d.style.setProperty("--n", Math.min(n, 3));
      for (var k = 0; n > 1 && k < Math.min(n, 3); k++) d.insertAdjacentHTML("beforeend", '<i style="left:' + k * 6 + 'px"></i>');
      var mx = g.reduce(function (s, e) { return s + mi(e[3]) * PX; }, 0) / n;
      d.style.left = mx - 3 + "px";
      var ln = c[0] === "cube" ? 1 : 0;
      d.style.top = ln * LH + "px";
      var urls = g.filter(function (e) { return e[6]; });
      var url = n === 1 && urls.length ? urls[0][6] : null;
      var info = g.map(function (e) {
        var dt = new Date(e[3] + "T12:00:00");
        return e[2] + ", " + MN[dt.getMonth()] + " " + dt.getDate() + (e[4] ? ". " + e[4] : "");
      }).join(" · ");
      d.setAttribute("aria-label", info);
      var on = function () {
        hold = info;
        sEl.textContent = info;
      };
      var off = function () {
        hold = null;
        read();
      };
      var pp = n > 1 && urls.length ? function () { popOpen(mx, ln, urls); } : null;
      evs.push({ el: d, x: mx - 2, y: ln * LH + 12, on: on, url: url, pop: pp });
      if (url) d.addEventListener("click", function () { window.open(url, "_blank", "noopener"); });
      if (pp) d.addEventListener("click", pp);
      d.addEventListener("focus", on);
      d.addEventListener("blur", off);
      d.addEventListener("click", on);
      inner.appendChild(d);
    });
    var pick = function (e) {
      if (e.pointerType !== "mouse" || dragX !== null) return;
      var b = inner.getBoundingClientRect();
      var px = e.clientX - b.left;
      var py = e.clientY - b.top;
      var best = null;
      var bd = 1e9;
      evs.forEach(function (v) {
        var dx = Math.abs(v.x - px);
        var dy = Math.abs(v.y - py);
        if (dx > 14 || dy > 18) return;
        var d = dx + dy * 0.6;
        if (d < bd) {
          bd = d;
          best = v;
        }
      });
      if (best === hot) return;
      if (hot) hot.el.classList.remove("hot");
      hot = best;
      tlc.classList.toggle("link", !!(hot && (hot.url || hot.pop)));
      if (hot) {
        hot.el.classList.add("hot");
        hot.on();
      } else {
        hold = null;
        read();
      }
    };
    tlc.addEventListener("pointermove", pick);
    tlc.addEventListener("click", function (e) {
      if (e.target.closest(".tlpop")) return;
      if (e.target.closest(".ev")) return;
      if (hot && hot.url) window.open(hot.url, "_blank", "noopener");
      else if (hot && hot.pop) hot.pop();
      else popClose();
    });
    tlc.addEventListener("pointerleave", function () {
      if (hot) hot.el.classList.remove("hot");
      hot = null;
      hold = null;
      read();
    });
    tlc.addEventListener("scroll", read, { passive: true });
    tlc.scrollLeft = nowM * PX;
    read();
    var dragX = null;
    var startL = 0;
    tlc.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.target.closest(".ev, .tlpop")) return;
      dragX = e.clientX;
      startL = tlc.scrollLeft;
      tlc.classList.add("drag");
      tlc.setPointerCapture(e.pointerId);
    });
    tlc.addEventListener("pointermove", function (e) {
      if (dragX !== null) tlc.scrollLeft = startL - (e.clientX - dragX);
    });
    var endDrag = function () {
      dragX = null;
      tlc.classList.remove("drag");
    };
    tlc.addEventListener("pointerup", endDrag);
    tlc.addEventListener("pointercancel", endDrag);
    tlc.addEventListener("lostpointercapture", endDrag);
    window.addEventListener("blur", endDrag);
    tlc.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") tlc.scrollLeft += PX * 2;
      if (e.key === "ArrowLeft") tlc.scrollLeft -= PX * 2;
    });
  }

  var tlAnim;
  hooks.violet = function () {
    if (!tlc) return;
    cancelAnimationFrame(tlAnim);
    var to = nowM * PX;
    var from = Math.max(0, to - 36 * PX);
    var t0 = null;
    function step(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / 1100);
      var e = 1 - Math.pow(1 - k, 3);
      tlc.scrollLeft = from + (to - from) * e;
      read();
      if (k < 1) tlAnim = requestAnimationFrame(step);
    }
    tlc.scrollLeft = from;
    tlAnim = requestAnimationFrame(step);
  };
  var seq = [];
  var first = true;
  window.__homeInit = function () {
    seq.forEach(clearTimeout);
    seq = [];
    var base = 0;
    if (first && strip.offsetParent) {
      base = 0.5;
      first = false;
    }
    strip.classList.remove("go");
    var term = strip.querySelector(".term");
    if (term) {
      clearInterval(typer);
      term.innerHTML = "";
    }
    var mw = document.querySelector(".mqw");
    if (mw) {
      mw.style.animationDelay = base + "s";
      mw.classList.remove("go");
      void mw.offsetWidth;
      mw.classList.add("go");
    }
    void strip.offsetWidth;
    strip.classList.add("go");
    panels.forEach(function (p, i) {
      p.style.animationDelay = base + (i + 1) * 0.45 + "s";
      var h = hooks[p.dataset.c];
      seq.push(setTimeout(function () {
        if (h) h(p);
      }, base * 1000 + (i + 1) * 450 + 200));
    });
  };
  window.__homeInit();
})();

(function () {
  var box = document.getElementById("gh");
  if (!box) return;
  fetch("https://github-contributions-api.jogruber.de/v4/ryannhuangg?y=last")
    .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
    .then(function (d) {
      var days = d.contributions;
      if (!days || !days.length) return Promise.reject();
      var grid = document.getElementById("gh-grid");
      var day = function (s) { return new Date(s + "T00:00:00"); };
      var fmt = function (s, o) { return day(s).toLocaleDateString("en-US", o); };
      var first = day(days[0].date).getDay();
      var weeks = Math.ceil((first + days.length) / 7);
      var html = "", mo = "", total = 0;
      var label = function (s, col) { return '<span style="grid-column:' + (col + 1) + ' / span 3">' + fmt(s, { month: "short" }) + "</span>"; };
      for (var i = 0; i < first; i++) html += "<i></i>";
      days.forEach(function (x, j) {
        total += x.count;
        var col = Math.floor((first + j) / 7);
        if (x.date.slice(8) === "01" && weeks - col >= 2) {
          if (!mo && col >= 3) mo = label(days[0].date, 0);
          mo += label(x.date, col);
        }
        html += '<i role="img" data-l="' + +x.level + '" aria-label="' + (x.count || "No") + (x.count === 1 ? " contribution" : " contributions") + " on " + fmt(x.date, { month: "long", day: "numeric" }) + '."></i>';
      });
      grid.innerHTML = html;
      var tip = document.createElement("div");
      tip.className = "gh__tip";
      document.body.appendChild(tip);
      grid.addEventListener("mouseover", function (e) {
        var t = e.target.getAttribute("aria-label");
        if (!t) return;
        var r = e.target.getBoundingClientRect();
        tip.textContent = t;
        var cx = r.left + r.width / 2, half = tip.offsetWidth / 2 + 8;
        var x = Math.min(innerWidth - half, Math.max(half, cx));
        var below = r.top < tip.offsetHeight + 16;
        tip.style.left = x + "px";
        tip.style.top = (below ? r.bottom : r.top) + "px";
        tip.style.setProperty("--ax", cx - x + "px");
        tip.classList.toggle("below", below);
        tip.classList.add("on");
      });
      grid.addEventListener("mouseleave", function () { tip.classList.remove("on"); });
      window.addEventListener("scroll", function () { tip.classList.remove("on"); }, true);
      var mr = document.getElementById("gh-mo");
      mr.style.gridTemplateColumns = "repeat(" + weeks + ", 1fr)";
      mr.innerHTML = mo;
      var cal = mr.parentNode;
      cal.scrollLeft = cal.scrollWidth;
      var range = { month: "short", year: "numeric" };
      document.getElementById("gh-n").textContent = total + " contributions, " + fmt(days[0].date, range) + " – " + fmt(days[days.length - 1].date, range);
    })
    .catch(function () {
      var g = document.getElementById("gh-grid");
      var cells = "";
      for (var i = 0; i < 371; i++) cells += "<i></i>";
      g.innerHTML = cells;
      document.getElementById("gh-n").textContent = "Couldn't load GitHub activity. Placeholder for now.";
    });
})();

(function(){
var root=document.getElementById("sl");
if(!root)return;
var BI=["assets/bursar-logo.png","assets/bursar-dashboard.png","assets/bursar-setup.png","assets/bursar-loans.png"];
var PI=["assets/pivisualize-logo.png","assets/pivisualize-home.png","assets/pivisualize-anim.png"];
var WI=["assets/wiki-logo.png","assets/wiki-photos.png","assets/wiki-guide.png","assets/wiki-council.png"];
var SI=["assets/cubingtools.png"];
var data=[
["Bursar","Desktop finance tracker for college students' expenses, with budgets, loans and CSV export.",["Electron","Supabase"],"blue","https://github.com/ryannhuangg/Bursar-College-Finance-Tracker","Download from GitHub",BI],
["PiVisualize","Interactive math site with step-by-step animations, built in HTML/CSS/JS and animated with Python.",["Manim","Python","Live"],"violet","https://pivisualize.vercel.app","Try it out",PI],
["Our Streets Trenton","Community wiki on local urban planning.",["HTML/CSS/JS","Supabase","Live"],"aqua","https://ryannhuangg.github.io/WikiForBetterTrenton/","Try it out",WI],
["Am I Sub-X?","Drop a csTimer export and get a bootstrapped answer to what you are sub at your chosen confidence.",["JavaScript","Statistics","Live"],"red","https://ryannhuangg.github.io/cubingtools/","Try it out",SI],
["Reliquary","NeoForge 1.21.1 Minecraft mod adding custom accessories and talismans via Curios.",["Java","NeoForge","Curios API"],"yellow","https://github.com/ryannhuangg/Reliquary","View on GitHub"],
["colab2 JupyterHub","Bug testing and fixes on a second JupyterHub cluster.",["JupyterHub","uLab"],"aqua","https://github.com/ryannhuangg","View on GitHub"],
["Morse-code LED circuit","Truth table, K-maps and a six-chip logic build.",["CD4000","ECE 150"],"green","https://github.com/ryannhuangg","View on GitHub"],
["Vending machine FSM","D flip-flop state machine, simulated in Logisim and built on a breadboard.",["Logisim","ECE 150"],"green","https://github.com/ryannhuangg","View on GitHub"]
];
var n=root.querySelector(".sl__n");
var t=root.querySelector(".sl__t");
var d=root.querySelector(".sl__d");
var tags=root.querySelector(".sl__tags");
var go=root.querySelector(".sl__go");
var bar=root.querySelector(".sl__bar");
var dots=root.querySelector(".sl__dots");
var i=0;
data.forEach(function(_,k){
  var b=document.createElement("button");
  b.type="button";
  b.setAttribute("aria-label","Project "+(k+1));
  b.addEventListener("click",function(){set(k)});
  dots.appendChild(b);
});
function fill(){
  var p=data[i];
  root.dataset.c=p[3];
  n.textContent=String(i+1).padStart(2,"0")+" / "+String(data.length).padStart(2,"0");
  t.textContent=p[0];
  d.textContent=p[1];
  tags.innerHTML="";
  p[2].forEach(function(x){
    var s=document.createElement("s");
    s.textContent=x;
    if(x==="Live")s.className="lv";
    tags.appendChild(s);
  });
  go.href=p[4];
  go.textContent=p[5]+" ↗";
  var box=root.querySelector(".sl__img");
  Array.prototype.slice.call(box.querySelectorAll("img")).forEach(function(x){x.remove()});
  box.classList.toggle("has-img",!!p[6]);
  box.classList.remove("rdy");
  if(p[6])p[6].forEach(function(u,k){
    var m=document.createElement("img");
    m.src=u;
    m.alt="";
    if(k===0)m.className="on";
    box.appendChild(m);
  });
  if(window.__dots)window.__dots(box);
  if(window.__ready&&p[6])window.__ready(box);
  Array.prototype.forEach.call(dots.children,function(b,k){b.classList.toggle("on",k===i)});
}
var ids=["bursar","pivisualize","wiki","subx","reliquary","colab2","morse","vending"];
window.__slGo=function(id){
  var k=ids.indexOf(id);
  if(k<0)return;
  i=k;
  fill();
  root.classList.remove("out");
  root.classList.add("stop");
};
function set(k){
  i=(k+data.length)%data.length;
  root.classList.remove("stop");
  root.classList.add("out");
  setTimeout(function(){fill();root.classList.remove("out")},180);
  rearm();
}
bar.addEventListener("animationend",function(){set(i+1)});
function rearm(){
  if(root.classList.contains("stop"))return;
  bar.style.animation="none";
  void bar.offsetWidth;
  bar.style.animation="";
}
root.addEventListener("pointerleave",rearm);
root.addEventListener("focusout",function(e){
  if(!root.contains(e.relatedTarget))rearm();
});
Array.prototype.forEach.call(root.querySelectorAll("[data-d]"),function(b){
  b.addEventListener("click",function(){set(i+Number(b.dataset.d))});
});
fill();
})();

(function(){
var m=document.querySelector(".mq"),t=m&&m.querySelector(".mq__t"),c=t&&t.querySelector(".mq__c");
if(!t||!c)return;
var done=false;
function go(){
  if(done||!m.clientWidth||!c.offsetWidth)return;
  done=true;
  var d=t.scrollWidth/2+6,p=1-(m.clientWidth-c.offsetWidth)/2/d;
  p=Math.max(0,Math.min(1,p));
  t.style.animationDelay=(-p*40)+"s";
  if(ro)ro.disconnect();
}
var ro=window.ResizeObserver?new ResizeObserver(go):null;
if(ro)ro.observe(m);
go();
window.addEventListener("load",go);
})();

(function(){
var btns=document.querySelectorAll(".pm");
function sync(){
  var off=document.documentElement.classList.contains("motion-off");
  Array.prototype.forEach.call(btns,function(b){b.textContent=off?"Play":"Pause"});
}
Array.prototype.forEach.call(btns,function(b){
  b.addEventListener("click",function(){
    document.documentElement.classList.toggle("motion-off");
    sync();
  });
});
})();

(function(){
var live=matchMedia("(hover:hover)").matches&&!matchMedia("(prefers-reduced-motion:reduce)").matches;
function sync(box){
  var im=box.querySelectorAll("img");
  var d=box.querySelectorAll(".idots b");
  for(var k=0;k<d.length;k++)d[k].classList.toggle("on",!!im[k]&&im[k].classList.contains("on"));
}
window.__dots=function(box){
  var old=box.querySelector(".idots");
  if(old)old.remove();
  var n=box.querySelectorAll("img").length;
  if(n<2)return;
  var w=document.createElement("span");
  w.className="idots";
  for(var k=0;k<n;k++)w.appendChild(document.createElement("b"));
  box.appendChild(w);
  sync(box);
};
window.__ready=function(box){
  var f=box.querySelector("img");
  if(!f)return;
  function done(){box.classList.add("rdy")}
  if(f.complete&&f.naturalWidth)done();
  else{
    f.addEventListener("load",done);
    f.addEventListener("error",done);
  }
};
function tick(box){
  var im=box.querySelectorAll("img");
  if(im.length<2)return;
  var c=-1;
  for(var k=0;k<im.length;k++)if(im[k].classList.contains("on"))c=k;
  if(c>=0)im[c].classList.remove("on");
  im[(c+1)%im.length].classList.add("on");
  sync(box);
}
function reset(box){
  var im=box.querySelectorAll("img");
  for(var k=0;k<im.length;k++)im[k].classList.toggle("on",k===0);
  sync(box);
}
function bind(el){
  var box=el.querySelector(".mq__img");
  if(!box)return;
  var t=null;
  function on(){
    if(t)return;
    t=setInterval(function(){tick(box)},1500);
  }
  function off(){
    clearInterval(t);
    t=null;
    reset(box);
  }
  el.addEventListener("pointerenter",on);
  el.addEventListener("pointerleave",off);
  el.addEventListener("focusin",on);
  el.addEventListener("focusout",off);
}
Array.prototype.forEach.call(document.querySelectorAll(".mq__img.has-img"),function(b){
  window.__dots(b);
  window.__ready(b);
});
if(live)Array.prototype.forEach.call(document.querySelectorAll(".mq__c,.sl"),bind);
})();

const views=[...document.querySelectorAll("[data-view]")];
const links=[...document.querySelectorAll("nav a[data-nav]")];
const titles={home:"Ryan Huang",projects:"Projects · Ryan Huang",about:"About · Ryan Huang"};
function show(){
  const p=(location.hash.slice(1)||"home").split("/");
  const h=p[0];
  const t=views.some(m=>m.dataset.view===h)?h:"home";
  views.forEach(m=>{m.hidden=m.dataset.view!==t});
  links.forEach(a=>a.classList.toggle("on",a.dataset.nav===t));
  document.title=titles[t];
  scrollTo(0,0);
  if(t==="home"&&window.__homeInit)window.__homeInit();
  if(t==="projects"&&p[1]&&window.__slGo)window.__slGo(p[1]);
}
addEventListener("hashchange",show);
show();
