/* Evidence boxes, CRA review prep and interaction polish. (Terms of use and acceptance: assets/terms.js.)
   The five boxes follow the documentation practices taught at the RRC Polytech SR&ED workshop
   (define the uncertainty, capture the approach, record the experimentation, document what you
   learned, connect people and costs) and the record types CRA lists in "Get ready to claim".
   The review questions follow the issues CRA lists in "The SR&ED Review Process: A Guide for Claimants" (July 2025). */
(function () {
  "use strict";

  window.SRED_RECORDS = function (h) {
    var esc = h.esc, icon = h.icon;

    var BOXES = [
      {k: "uncertainty", n: "1", t: "Define the uncertainty", field: "uncertainty",
        q: "What could not be achieved with existing knowledge or standard practice?",
        types: ["Project plan", "Prior-art search"],
        tip: "Keep the project plan and a dated note of what you checked first: suppliers, papers, standards and products that did not solve it."},
      {k: "approach", n: "2", t: "Capture the approach", field: "hypothesis",
        q: "Which alternatives, hypotheses or possible solutions did you consider?",
        types: ["Test plan", "Design document", "Calculations", "Technical decision"],
        tip: "Write the hypothesis before the test. Keep design options, sketches, drawings and the calculations that ruled options in or out."},
      {k: "experiment", n: "3", t: "Record the experimentation",
        q: "Which tests did you run, what did you change, and what failed or surprised you?",
        types: ["Test data", "Lab notes", "Photo", "Video", "Prototype or sample", "Version history", "Ticket"],
        tip: "Log every run with its parameters, including failures and odd results. Photos, code commits, tickets and scrap records all count."},
      {k: "learned", n: "4", t: "Document what you learned", field: "results",
        q: "What did each result tell you, what changed next, and what knowledge was gained?",
        types: ["Progress report", "Meeting minutes", "Technical email", "Partner report"],
        tip: "After each result, note what it told you and what you changed next. A partner or college report helps, but is not enough on its own."},
      {k: "costs", n: "5", t: "Connect people and costs",
        q: "Who did the work, when, and which time, materials and contractor costs relate to it?",
        types: ["Timesheet", "Receipt", "Invoice", "Contract"],
        tip: "Weekly timesheets tie wages to the work. Keep receipts for materials used, and a signed contract behind every contractor invoice."}
    ];
    var NEW_TYPES = ["Project plan", "Prior-art search", "Test plan", "Design document", "Calculations", "Technical decision", "Video", "Prototype or sample", "Ticket",
      "Technical email", "Partner report", "Timesheet", "Invoice"];

    function st() { return h.state; }
    function txt(v) { return String(v || "").trim(); }
    function recsOf(pid) { return st().evidence.filter(function (e) { return e.project === pid; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }); }
    function projHours(pid) { return st().people.reduce(function (s, p) { return s + (Number((st().hours[p.id] || {})[pid]) || 0); }, 0); }
    function missingFinance() { return (st().records || []).filter(function (r) { return r.status === "missing"; }); }

    function boxData(pr) {
      var recs = recsOf(pr.id), c = h.completion();
      return BOXES.map(function (b) {
        var items = recs.filter(function (e) { return b.types.indexOf(e.type) >= 0; });
        var written = b.field ? !!txt(pr[b.field]) : null;
        var lines = [], level;
        if (b.k === "costs") {
          var hrs = projHours(pr.id), miss = missingFinance();
          lines.push(hrs ? h.fmt(hrs) + " h logged to this project in the week of " + h.longDate(h.weekOf) : "No hours logged to this project this week");
          lines.push("Timesheets " + c.pct + "% complete over the last 8 weeks");
          if (miss.length) lines.push("Missing: " + miss.map(function (r) { return r.label; }).join(", "));
          level = hrs && c.pct >= 80 && !miss.length ? "strong" : hrs || items.length ? "started" : "empty";
        } else {
          if (b.field) lines.push(written ? "Written on the T661 sheet" : "Not yet written on the T661 sheet");
          level = items.length >= 2 && written !== false ? "strong" : items.length || written ? "started" : "empty";
        }
        var have = {}; items.forEach(function (e) { have[e.type] = true; });
        return {b: b, items: items, written: written, lines: lines, level: level,
          missing: b.types.filter(function (t) { return !have[t]; }).slice(0, 3)};
      });
    }
    var LEVEL = {strong: "Strong", started: "Started", empty: "Empty"};
    var CHECK = '<svg class="box-check" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m7.5 12.5 3 3 6-6.5"/></svg>';

    function levelHtml(l) { return '<span class="box-level ' + l + '">' + (l === "strong" ? CHECK : '<span class="box-ring" aria-hidden="true"></span>') + LEVEL[l] + "</span>"; }

    // the five boxes for one project, full size (project page tab)
    function boxesTab(pr) {
      var data = boxData(pr), strong = data.filter(function (d) { return d.level === "strong"; }).length;
      var cards = data.map(function (d) {
        var list = d.items.slice(0, 3).map(function (e) {
          return '<li><button class="rec-link" type="button" data-act="rec" data-id="' + esc(e.id) + '">' + esc(e.title) + '</button><span class="small muted">' + esc(e.type) + " &middot; " + h.longDate(e.date) + "</span></li>";
        }).join("");
        var more = d.items.length > 3 ? '<li class="small muted">and ' + (d.items.length - 3) + " more</li>" : "";
        return '<article class="card box box-' + d.level + '" aria-labelledby="bx-' + d.b.k + '">' +
          '<div class="box-h"><span class="box-n" aria-hidden="true">' + d.b.n + '</span><div class="stack-xs"><h3 id="bx-' + d.b.k + '">' + d.b.t + '</h3><p class="small muted">' + esc(d.b.q) + "</p></div>" + levelHtml(d.level) + "</div>" +
          (d.lines.length ? '<ul class="box-lines">' + d.lines.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>" : "") +
          (list ? '<ul class="box-recs">' + list + more + "</ul>" : '<p class="hint">No records in this box yet.</p>') +
          (d.missing.length ? '<p class="box-miss"><span class="small muted">Good to add:</span> ' + d.missing.map(function (t) {
            return '<button class="chip-btn" type="button" data-act="drawer" data-target="dr-evidence" data-type="' + esc(t) + '" data-needs-write>' + icon("plus") + esc(t) + "</button>"; }).join("") + "</p>" : "") +
          '<p class="box-tip">' + esc(d.b.tip) + "</p></article>";
      }).join("");
      return '<div class="stack-sm"><div class="row between"><p class="hint">' + strong + " of 5 boxes are strong for this project. Filling every box is what lets you answer a reviewer’s questions with dated evidence.</p>" +
        '<a class="link-sm" href="#review">Practise the review questions</a></div><div class="boxes">' + cards + "</div></div>";
    }

    // compact strip of the five boxes (project overview tab)
    function boxesStrip(pr) {
      var data = boxData(pr);
      return '<div class="card stack-sm"><div class="row between"><h2>Evidence boxes</h2><button class="linkbtn" type="button" data-act="ptab" data-tab="boxes">Open the boxes</button></div>' +
        '<ol class="box-strip">' + data.map(function (d) {
          return '<li class="box-' + d.level + '"><span class="bs-n" aria-hidden="true">' + d.b.n + '</span><span class="bs-t">' + d.b.t + '</span><span class="bs-c">' + levelHtml(d.level) + '<span class="small muted">' + h.plural(d.items.length, "record", "records") + "</span></span></li>";
        }).join("") + "</ol></div>";
    }

    /* ---------- CRA review prep ---------- */
    var QUESTIONS = [
      {k: "objective", q: "What were the scientific or technological objectives?", box: "uncertainty",
        ok: function (pr) { return !!txt(pr.objective); }, tip: "One or two sentences on the goal, with the numbers you were aiming for."},
      {k: "uncertain", q: "What was uncertain at the start, and why couldn’t standard practice solve it?", box: "uncertainty",
        ok: function (pr, d) { return !!txt(pr.uncertainty) && d.uncertainty.items.length > 0; }, tip: "Say what was known at the outset, what you checked, and why it fell short."},
      {k: "systematic", q: "How was the work systematic: hypotheses, tests and analysis?", box: "approach",
        ok: function (pr, d) { return !!txt(pr.hypothesis) && (d.approach.items.length + d.experiment.items.length) >= 2; }, tip: "Walk through it in order: what you expected, what you tested, what the results showed."},
      {k: "who", q: "What work was done, by whom, and when?", box: "experiment",
        ok: function (pr, d) { return d.experiment.items.length >= 2 && projHours(pr.id) > 0; }, tip: "Name who did each piece of work and when, during the tax year."},
      {k: "span", q: "When did the SR&ED start and end?", box: "experiment",
        ok: function (pr, d) { return recsOf(pr.id).length >= 2; }, tip: "Point to the first and last dated records, and where in the process the experimental work sat."},
      {k: "mixed", q: "How did you separate SR&ED from other work?", box: "costs",
        ok: function (pr) { return projHours(pr.id) > 0 && st().people.some(function (p) { return Number((st().hours[p.id] || {}).other) > 0; }); }, tip: "Show how timesheets split R&D from routine work such as production, testing to a standard or support."},
      {k: "materials", q: "Which materials were used in the SR&ED, and how much?", box: "costs",
        ok: function (pr, d) { return d.costs.items.some(function (e) { return e.type === "Receipt" || e.type === "Invoice"; }) || (st().records || []).some(function (r) { return /material/i.test(r.label) && r.status === "ok"; }); }, tip: "Tie each receipt to the test it was used or destroyed in."},
      {k: "contracts", q: "What did contractors do, and under what contract?", box: "costs",
        ok: function () { return !missingFinance().some(function (r) { return /contract/i.test(r.label); }); }, tip: "Have the signed contract, the invoices and the contractor’s results together."},
      {k: "tracking", q: "How were costs tracked and linked to the work, and which estimates did you use?", box: "costs",
        ok: function () { return h.completion().pct >= 80; }, tip: "Explain your timesheet routine and any estimate, with how it was calculated."},
      {k: "assistance", q: "What government assistance did the work receive?", box: "costs",
        ok: function () { return (st().funding || []).length > 0; }, tip: "List every grant, subsidy and contribution. They reduce the claimable amount."}
    ];
    function notes() { var s = st(); return s.reviewNotes || (s.reviewNotes = {}); }
    function noteKey() { return "sred-review-" + (h.orgId || "demo"); }
    function loadNotes() {
      if (st().reviewNotesLoaded) return; st().reviewNotesLoaded = true;
      try { var raw = localStorage.getItem(noteKey()); if (raw) { var o = JSON.parse(raw); Object.keys(o).forEach(function (k) { notes()[k] = o[k]; }); } } catch (e) {}
    }
    function saveNotes() { try { localStorage.setItem(noteKey(), JSON.stringify(notes())); } catch (e) {} }

    var STEPS = [
      ["First contact", "A research and technology advisor, a financial reviewer, or both, call to explain the review and the issues. A letter follows with the information they need, generally due within 30 days."],
      ["Review meeting", "Usually virtual. Reviewers interview the people who did or supervised the work, may ask for a virtual tour, and may ask to see the supporting information listed on form T661."],
      ["More requests", "Anything still missing is confirmed in writing with a deadline. If it doesn’t arrive, the review continues with what CRA already has."],
      ["Findings", "If CRA proposes changes, you get a proposal letter. Written representations are generally due within 30 days."],
      ["Assessment", "A notice of assessment or reassessment follows. If you disagree, a formal objection is generally due within 90 days."]
    ];
    var TIPS = ["Describe the work in order, in words you are comfortable with.", "Cover objectives, plans, failures and conclusions, not only the final result.",
      "Explain what was known at the outset and what limited you.", "Say who did what, and when, during the tax year.", "Show where each answer on form T661 comes from."];

    function vReview() {
      loadNotes();
      var s = st(), projs = s.projects;
      if (!projs.length) return '<section class="stack" aria-labelledby="h-main">' + h.pageHead("CRA review prep", '<span class="soft">Nothing to prepare yet.</span> Add a project first.', "", '<a class="btn" href="#projects">Add a project</a>') + "</section>";
      var pid = projs.some(function (p) { return p.id === s.rvProject; }) ? s.rvProject : projs[0].id;
      var pr = projs.find(function (p) { return p.id === pid; });
      var bd = {}; boxData(pr).forEach(function (d) { bd[d.b.k] = d; });
      var n = notes()[pid] || {};
      var ready = QUESTIONS.filter(function (x) { return x.ok(pr, bd); }).length;
      var pick = '<div class="seg rv-pick" role="group" aria-label="Project">' + projs.map(function (p) {
        var on = p.id === pid;
        return '<button type="button" class="seg-b' + (on ? " on" : "") + '" aria-pressed="' + on + '" data-act="rv-project" data-id="' + esc(p.id) + '" data-fk="rv-' + esc(p.id) + '">' + esc(p.name) + "</button>"; }).join("") + "</div>";
      var qs = QUESTIONS.map(function (x, i) {
        var ok = x.ok(pr, bd), box = bd[x.box];
        var id = "rvn-" + x.k, val = n[x.k] || "";
        return '<li class="rv-q' + (ok ? " ok" : "") + '"><div class="rv-qh"><span class="rv-i" aria-hidden="true">' + (i + 1) + '</span><div class="stack-xs"><b>' + esc(x.q) + "</b>" +
          '<span class="small muted">Evidence: ' + esc(box.b.t) + ", " + h.plural(box.items.length, "record", "records") + "</span></div>" +
          '<span class="pill ' + (ok ? "good" : "warn") + '">' + (ok ? "Evidence on file" : "Needs evidence") + "</span></div>" +
          '<details class="rv-d"' + (val ? " open" : "") + '><summary>' + (val ? "Your draft answer" : "Draft your answer") + "</summary>" +
            '<label class="sr" for="' + id + '">Draft answer: ' + esc(x.q) + "</label>" +
            '<textarea id="' + id + '" rows="4" data-rv-note="' + esc(pid) + "|" + x.k + '" placeholder="' + esc(x.tip) + '">' + esc(val) + "</textarea>" +
            '<p class="hint">Saved on this device as you type. Practise it out loud with the person who did the work.</p></details></li>';
      }).join("");
      var people = s.people.map(function (p) {
        var hrs = Number((s.hours[p.id] || {})[pid]) || 0;
        return hrs ? '<li><span class="who">' + esc(p.name) + '</span><span class="small muted">' + esc(p.role) + " &middot; " + h.fmt(hrs) + " h this week</span></li>" : "";
      }).join("");
      return '<section class="stack" aria-labelledby="h-main">' +
        h.pageHead("CRA review prep", '<span class="soft">Ready if CRA asks.</span> The questions, and the evidence behind each answer.',
          "Every claim goes through CRA’s risk assessment, and some are selected for review. These are the issues CRA says its reviewers raise. Draft your answers here and keep the evidence for each one in the right box.",
          '<a class="btn alt" href="#export">' + icon("books") + "Review binder</a>") +
        '<div class="notice"><b>We help you prepare. You answer CRA.</b> This page organizes evidence and practice answers. It does not predict or guarantee the outcome of a review. Your company stays responsible for its claim, even if an accountant or advisor represents you. <a href="#terms">Terms of use</a></div>' +
        pick +
        '<div class="ov-grid g2">' +
          '<div class="card stack-sm"><div class="row between"><h2>Questions reviewers raise</h2><span class="small muted num">' + ready + " of " + QUESTIONS.length + " with evidence</span></div>" +
            '<span class="pb-t" aria-hidden="true"><span style="width:' + Math.round(ready / QUESTIONS.length * 100) + '%"></span></span>' +
            '<ol class="rv-list">' + qs + "</ol></div>" +
          '<div class="stack">' +
            '<div class="card stack-sm"><h2>How a review works</h2><ol class="rv-steps">' + STEPS.map(function (x) { return "<li><b>" + x[0] + "</b><span>" + x[1] + "</span></li>"; }).join("") + "</ol>" +
              '<p class="hint">CRA aims to finish reviews of refundable claims within 180 days of receiving a complete claim, or 90 days if every project was pre-approved. Source: <a href="https://www.canada.ca/en/revenue-agency/services/scientific-research-experimental-development-tax-incentive-program/technical-review-a-guide-claimants.html" target="_blank" rel="noopener">The SR&amp;ED Review Process: A Guide for Claimants</a>, CRA.</p></div>' +
            '<div class="card stack-sm"><h2>Who to have ready</h2><p class="hint">Reviewers interview the people who did or supervised the work, plus someone who can explain the records.</p>' +
              (people ? '<ul class="rv-people">' + people + "</ul>" : '<p class="hint">No hours logged to this project this week.</p>') + "</div>" +
            '<div class="card stack-sm"><h2>In the interview</h2><ul class="plain">' + TIPS.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul></div>" +
          "</div>" +
        "</div></section>";
    }

    /* ---------- events this module owns ---------- */
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-act]"); if (!b) return;
      var a = b.getAttribute("data-act");
      if (a === "rv-project") { st().rvProject = b.getAttribute("data-id"); h.render(); return; }
    });
    document.addEventListener("input", function (e) {
      var t = e.target; if (!t.matches || !t.matches("textarea[data-rv-note]")) return;
      var p = t.getAttribute("data-rv-note").split("|");
      (notes()[p[0]] || (notes()[p[0]] = {}))[p[1]] = t.value; saveNotes();
      var sum = t.closest("details") && t.closest("details").querySelector("summary"); if (sum) sum.textContent = t.value ? "Your draft answer" : "Draft your answer";
    });

    /* ---------- interaction polish: a soft ripple from the press point ---------- */
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.addEventListener("pointerdown", function (e) {
      if (reduced || e.button) return;
      var el = e.target.closest && e.target.closest(".btn, .icon-btn, .tool-btn, .seg-b, .chip-btn, .banner button");
      if (!el || el.disabled) return;
      var r = el.getBoundingClientRect(), size = Math.max(r.width, r.height) * 2;
      var dot = document.createElement("span");
      dot.className = "ripple";
      dot.style.width = dot.style.height = size + "px";
      dot.style.left = (e.clientX - r.left - size / 2) + "px";
      dot.style.top = (e.clientY - r.top - size / 2) + "px";
      el.appendChild(dot);
      setTimeout(function () { if (dot.parentNode) dot.parentNode.removeChild(dot); }, 650);
    });

    return {
      types: NEW_TYPES,
      boxesTab: boxesTab, boxesStrip: boxesStrip,
      boxOf: function (type) { var b = BOXES.find(function (x) { return x.types.indexOf(type) >= 0; }); return b ? b.n + ": " + b.t : ""; },
      nextFor: function (pr) { return boxData(pr).filter(function (d) { return d.level !== "strong"; }).slice(0, 2).map(function (d) { return ["Add evidence to box " + d.b.n + ": " + d.b.t, "boxes"]; }); },
      nav: [["review", "15b", "CRA review prep"]],
      icons: {review: "shield-check"},
      views: {review: vReview}
    };
  };
})();
