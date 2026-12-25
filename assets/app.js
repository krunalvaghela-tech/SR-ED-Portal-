(function () {
  "use strict";

  var TODAY = "2026-11-27";
  var WEEK_OF = "2026-11-23";
  var YEAR = "2026";
  var ORG_NAME = "Tallgrass Robotics Ltd. (sample)";
  var MODE = "demo";            // "demo" or "live"
  var ROLE = "admin";           // admin | staff | advisor | kv
  // A company whose plan or trial has ended keeps reading and downloading its records, but adds nothing new.
  function planEnded() { return MODE === "live" && ROLE !== "kv" && !!(GUIDE && GUIDE.ended()); }
  function canWrite() { return MODE === "demo" || ((ROLE === "admin" || ROLE === "staff" || ROLE === "kv") && !planEnded()); }
  function canManage() { return MODE === "demo" || ROLE === "admin" || ROLE === "kv"; }
  var MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  var TYPES = ["Test data","Lab notes","Meeting minutes","Photo","Version history","Progress report","Receipt","Contract"];
  var SOURCES = ["Upload","Email-in","Photo capture"];
  var ROUTES = ["overview","projects","evidence","time","funding","gaps","export"];
  var NAV = [
    ["overview","00","Overview"],
    ["projects","01","Projects"],
    ["evidence","02","All records"],
    ["time","03","Timesheets"],
    ["funding","04","Costs and grants"],
    ["gaps","05","To do"],
    ["export","06","Binder"]
  ];
  // The last three map to the project description on CRA form T661 (Part 2, Section B).
  var FIELDS = [
    {key:"objective", q:"What were you trying to achieve?", tag:"Goal", limit:0},
    {key:"uncertainty", q:"What technological uncertainty could you not resolve with existing knowledge?", tag:"T661 line 242", limit:350},
    {key:"hypothesis", q:"What work did you do to overcome it? Include what you tried and expected.", tag:"T661 line 244", limit:700},
    {key:"results", q:"What advancement did you achieve, or try to achieve? Add dates and numbers.", tag:"T661 line 246", limit:350}
  ];
  var NAV_ICON = {overview:"squares-four", projects:"flask", evidence:"files", time:"clock", funding:"receipt",
                  gaps:"warning-circle", export:"books", team:"users", companies:"buildings"};
  var NAV_GROUP = {overview:"", projects:"Records", gaps:"Review", team:"Admin"};
  // Words do the work. Only icons that carry meaning on their own are drawn: close, search,
  // bell, help, menu, lock, done, open and close. Everything else is a plain label.
  var ICON_KEEP = {"x": 1, "x-circle": 1, "magnifying-glass": 1, "bell": 1, "question": 1, "sidebar-simple": 1, "arrow-left": 1, "lock-simple": 1, "check-circle": 1, "caret-down": 1};
  function icon(name, cls) {
    if (!ICON_KEEP[name] && !(name === "arrow-right" && cls)) return "";
    var p = (window.SRED_ICONS || {})[name];
    return p ? '<svg class="ico' + (cls ? " " + cls : "") + '" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">' + p + "</svg>" : "";
  }
  // Solid icons for the menu, the tabs and the top bar.
  function solid(name, cls) {
    var p = (window.SRED_SOLID || {})[name], b = p ? '<path d="' + p + '"/>' : (window.SRED_ICONS || {})[name];
    return b ? '<svg class="ico' + (cls ? " " + cls : "") + '" viewBox="0 0 256 256" fill="currentColor" fill-rule="evenodd" aria-hidden="true">' + b + "</svg>" : "";
  }
  function words(s) { var t = String(s || "").trim(); return t ? t.split(/\s+/).length : 0; }
  // CRA deadline rule: if the year end is the last day of a month, a deadline n months
  // later is the last day of that month; otherwise it is the same day of that month.
  function lastDayOf(y, m) { return new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); }   // m is 0-based
  function addMonthsCRA(iso, n) {
    var y = Number(iso.slice(0, 4)), m = Number(iso.slice(5, 7)) - 1, d = Number(iso.slice(8, 10));
    var eom = d === lastDayOf(y, m);
    var t = new Date(Date.UTC(y, m + n, 1)), ty = t.getUTCFullYear(), tm = t.getUTCMonth();
    var day = eom ? lastDayOf(ty, tm) : Math.min(d, lastDayOf(ty, tm));
    return ty + "-" + String(tm + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
  }
  function yearEnd() { return (state && state.yearEnd) || YEAR + "-12-31"; }
  function yearStart() { return addDays(addMonthsCRA(yearEnd(), -12), 1); }
  function claimDue() { return addMonthsCRA(yearEnd(), 18); }   // SR&ED reporting deadline: T2 due date + 12 months
  function longDate(iso) { return MONTHS[Number(iso.slice(5, 7)) - 1] + " " + Number(iso.slice(8, 10)) + ", " + iso.slice(0, 4); }
  var KEYWORDS = {
    p1: ["mesh","slot","radio","delivery","packet","duty","network"],
    p2: ["grain","camera","image","lighting","bin","vision","model v"],
    p3: ["battery","thermal","chamber","cold","temperature","pack"]
  };
  var money = new Intl.NumberFormat("en-CA", {style:"currency", currency:"CAD", maximumFractionDigits:0});

  function seed() {
    return {
      threshold: 45,
      open: {p1: true},
      filters: {project: "all", type: "all"},
      people: [
        {id:"alex", name:"Alex R.", role:"Firmware developer", payroll:40},
        {id:"jordan", name:"Jordan C.", role:"Controls engineer", payroll:40},
        {id:"morgan", name:"Morgan O.", role:"Data scientist", payroll:37.5},
        {id:"sam", name:"Sam B.", role:"Lab technician", payroll:40}
      ],
      projects: [
        {id:"p1", name:"Low-power mesh for remote sensors", status:"Active",
          objective:"Keep a field sensor network reporting for 12 months on one battery pack at -30 °C.",
          uncertainty:"Known mesh protocols drop packets when radios sleep long enough to hit the power target. No published method we found meets both limits.",
          hypothesis:"A time-slotted schedule with adaptive slot length can keep delivery above 98% at the target power draw.",
          results:"Test run 3 (Sep 11): 96.4% delivery at target power. Slot adaptation under revision for run 4."},
        {id:"p2", name:"Grain bin level from one camera", status:"Active",
          objective:"Estimate grain level in a bin from a single camera image to within 5%.",
          uncertainty:"Dust, glare and uneven grain surfaces defeat standard depth and edge methods. Unclear whether one low-cost camera is enough.",
          hypothesis:"A model trained on augmented bin images, plus a fixed lighting ring, can reach the 5% target.",
          results:""},
        {id:"p3", name:"Battery thermal model for cold starts", status:"Active",
          objective:"Predict battery pack temperature during cold starts to protect the cells.",
          uncertainty:"Existing thermal models assume steady ambient conditions and do not capture heat flow inside our enclosure.",
          hypothesis:"A lumped model with enclosure-specific coefficients, fitted from chamber tests, predicts pack temperature within 2 °C.",
          results:"Chamber tests 1 to 4 complete. Fit error 3.1 °C; refit with door-seal data planned."}
      ],
      evidence: [
        {id:"e0a", date:"2026-02-03", title:"Search of existing mesh protocols against the power target", type:"Prior-art search", project:"p1", person:"jordan", source:"Upload", file:"mesh-prior-art.pdf"},
        {id:"e0b", date:"2026-03-10", title:"Cold-start project plan v1", type:"Project plan", project:"p3", person:"jordan", source:"Upload", file:"cold-start-plan.pdf"},
        {id:"e0c", date:"2026-03-18", title:"Chamber test plan, runs 1 to 4", type:"Test plan", project:"p3", person:"sam", source:"Upload", file:"chamber-test-plan.pdf"},
        {id:"e1", date:"2026-02-12", title:"Mesh slot schedule design notes", type:"Lab notes", project:"p1", person:"jordan", source:"Upload", file:"slot-schedule-notes.pdf"},
        {id:"e2", date:"2026-03-04", title:"Kickoff meeting minutes, mesh project", type:"Meeting minutes", project:"p1", person:"alex", source:"Email-in"},
        {id:"e3", date:"2026-03-21", title:"Cold chamber setup photos", type:"Photo", project:"p3", person:"sam", source:"Photo capture", file:"chamber-setup-photos.jpg"},
        {id:"e4", date:"2026-04-15", title:"Test run 1 delivery log", type:"Test data", project:"p1", person:"alex", source:"Upload", file:"test-run-1-log.csv"},
        {id:"e5", date:"2026-05-09", title:"Camera rig lighting trials", type:"Photo", project:"p2", person:"sam", source:"Photo capture", file:"lighting-trials.jpg"},
        {id:"e6", date:"2026-05-28", title:"Chamber tests 1 to 2 data", type:"Test data", project:"p3", person:"sam", source:"Upload", file:"chamber-tests-1-2.xlsx"},
        {id:"e7", date:"2026-06-17", title:"Grain image model v0.3 results", type:"Version history", project:"p2", person:"morgan", source:"Upload", file:"model-v0.3-results.pdf"},
        {id:"e8", date:"2026-07-08", title:"Q2 progress report, mesh project", type:"Progress report", project:"p1", person:"jordan", source:"Upload", file:"q2-progress-report.pdf"},
        {id:"e9", date:"2026-07-30", title:"Model v0.5 training notes", type:"Lab notes", project:"p2", person:"morgan", source:"Upload"},
        {id:"e10", date:"2026-08-19", title:"Thermal model fit v2", type:"Version history", project:"p3", person:"morgan", source:"Upload", file:"thermal-fit-v2.pdf"},
        {id:"e11", date:"2026-09-11", title:"Test run 3 delivery log", type:"Test data", project:"p1", person:"alex", source:"Upload", file:"test-run-3-log.csv"},
        {id:"e12", date:"2026-10-06", title:"Lighting ring comparison data", type:"Test data", project:"p2", person:"sam", source:"Upload", file:"lighting-ring-data.xlsx"},
        {id:"e13", date:"2026-10-22", title:"Chamber tests 3 to 4 data", type:"Test data", project:"p3", person:"sam", source:"Upload", file:"chamber-tests-3-4.xlsx"},
        {id:"e14", date:"2026-11-12", title:"Slot adaptation review minutes", type:"Meeting minutes", project:"p1", person:"jordan", source:"Email-in", file:"slot-review-minutes.pdf"}
      ],
      hours: {
        alex:   {p1:22, p2:8,  p3:0,  other:10},
        jordan: {p1:18, p2:0,  p3:14, other:8},
        morgan: {p1:0,  p2:28, p3:8,  other:5},
        sam:    {p1:6,  p2:10, p3:16, other:8}
      },
      weekSubmitted: false,
      history: {
        alex:   [1,1,1,1,1,1,1,1],
        jordan: [1,1,1,1,0,1,1,1],
        morgan: [1,0,1,1,1,0,1,1],
        sam:    [1,1,1,1,1,1,1,1]
      },
      records: [
        {id:"f1", label:"Payroll register, Jan to Nov 2026", status:"ok", note:""},
        {id:"f2", label:"Year-end T4 summary", status:"pending", note:"Issued after the tax year ends."},
        {id:"f3", label:"Material receipts (3)", status:"ok", note:""},
        {id:"f4", label:"Cold-chamber test lab: signed contract", status:"missing", note:"Invoices are on file, but the signed subcontract is not."},
        {id:"f5", label:"Cold-chamber test lab: invoices (4)", status:"ok", note:""},
        {id:"f6", label:"General ledger report, Jan to Oct 2026", status:"ok", note:""}
      ],
      yearEnd: "2026-12-31", sbd: true,
      company: {legal_name: "Tallgrass Robotics Ltd.", operating_name: "Tallgrass Robotics", business_number: "123456789RC0001", province: "MB", ccpc: true,
                industry: "Agriculture and agri-food", employees: 14, address: "100 Sample Street, Unit 4", city: "Winnipeg", postal_code: "R3B 0A1",
                contact_name: "Riley Chen (sample)", contact_email: "riley@example.com", contact_phone: "204-555-0142", advisor_firm: "Sample Accounting LLP", advisor_email: "sred@example.com"},
      checklist: {tests: "yes", designs: "yes", notes: "no", people: "no", payroll: "yes", specified: "no",
                  mat_inv: "yes", mat_use: "no", overhead: "yes", ct_signed: "no", ct_inv: "yes", ct_reports: "no",
                  tp_agree: "na", tp_reports: "na", cap_agree: "na", cap_use: "na", cap_new: "na",
                  fund_logged: "yes", fund_agree: "no", prior: "yes", unpaid: "no"},
      filed: {"2025-12-31": "yes"},
      funding: [
        {id:"g1", program:"YESP wage subsidy", amount:14000, period:"Apr 2026 to Mar 2027"},
        {id:"g2", program:"NRC IRAP contribution", amount:30000, period:"Jan to Dec 2026"}
      ],
      flash: null,
      generated: false,
      copied: ""
    };
  }

  // Every week of the tax year: weeks[monday][person][project] = hours, sub[monday][person] = 1 once submitted.
  // state.hours is always this week. The sample company gets a steady, believable year.
  function sampleWeeks(st) {
    st.weeks = {}; st.sub = {}; st.weeks[WEEK_OF] = st.hours; st.sub[WEEK_OF] = {};
    var begin = {p1: "2026-01-12", p2: "2026-04-06", p3: "2026-02-16"}, past = pastWeeks(8);
    for (var w = addDays(WEEK_OF, -7), n = 0; w >= "2026-01-05"; w = addDays(w, -7), n++) {
      st.weeks[w] = {}; st.sub[w] = {};
      st.people.forEach(function (p, i) {
        var at = past.indexOf(w), rec = {}, sum = 0;
        if (at >= 0 && !st.history[p.id][at]) return;      // a missed week stays empty
        ["p1", "p2", "p3"].forEach(function (k, j) {
          var base = Number(st.hours[p.id][k]) || 0;
          rec[k] = base && w >= begin[k] ? Math.max(1, base - ((n * 3 + i + j) % 4)) : 0; sum += rec[k];
        });
        rec.other = Math.max(0, p.payroll - sum);
        st.weeks[w][p.id] = rec; st.sub[w][p.id] = 1;
      });
    }
    return st;
  }
  function freshSample() { return sampleWeeks(seed()); }

  var state = null;
  var route = "overview";

  /* ---------- helpers ---------- */
  state = freshSample();
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }
  function addDays(iso, n) { var d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function syncHistory() {
    var ws = pastWeeks(8);
    state.people.forEach(function (p) { state.history[p.id] = ws.map(function (w) { return (state.sub[w] || {})[p.id] ? 1 : 0; }); });
  }
  // Hours on file this tax year, for one project (or all of a person's work when pid is empty).
  function yearHours(pid, personId) {
    var a = yearStart(), b = yearEnd(), t = 0;
    Object.keys(state.weeks || {}).forEach(function (w) {
      if (w < a || w > b) return;
      Object.keys(state.weeks[w]).forEach(function (who) {
        if (personId && who !== personId) return;
        var h = state.weeks[w][who];
        if (pid) t += Number(h[pid]) || 0; else Object.keys(h).forEach(function (k) { t += Number(h[k]) || 0; });
      });
    });
    return t;
  }
  function weekTotal(w, personId) { var h = ((state.weeks || {})[w] || {})[personId] || {}, t = 0; Object.keys(h).forEach(function (k) { t += Number(h[k]) || 0; }); return t; }
  function pastWeeks(n) { var out = []; for (var i = n; i >= 1; i--) out.push(addDays(WEEK_OF, -7 * i)); return out; }
  function uuid() { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "id-" + Date.now() + "-" + Math.round(Math.random() * 1e9); }
  function days(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); }
  function fmt(n) { return (Math.round(n * 10) / 10).toString(); }
  function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }
  function person(id) {
    var hit = function (p) { return p.id === id; };
    return state.people.find(hit) || (state.former || []).find(hit) || {name: "Not given"};
  }
  function project(id) { return state.projects.find(function (p) { return p.id === id; }) || {name:"Unassigned"}; }
  function lastEvidence(pid) {
    var ds = state.evidence.filter(function (e) { return e.project === pid; }).map(function (e) { return e.date; }).sort();
    return ds.length ? ds[ds.length - 1] : null;
  }
  function personTotal(pid) {
    var h = state.hours[pid] || {}; var t = 0;
    Object.keys(h).forEach(function (k) { t += Number(h[k]) || 0; });
    return t;
  }
  function rdHours() {
    var t = 0;
    state.people.forEach(function (p) {
      state.projects.forEach(function (pr) { t += Number((state.hours[p.id] || {})[pr.id]) || 0; });
    });
    return t;
  }
  function completion() {
    var done = 0, total = 0;
    Object.keys(state.history).forEach(function (k) {
      state.history[k].forEach(function (v) { total++; done += v; });
    });
    return {done: done, total: total, pct: total ? Math.round(done / total * 100) : 0};
  }
  function answered(pr) {
    return FIELDS.filter(function (f) { return String(pr[f.key] || "").trim(); }).length;
  }
  function fundingTotal() {
    return state.funding.reduce(function (s, g) { return s + (Number(g.amount) || 0); }, 0);
  }
  function recordCounts() {
    var c = {ok:0, pending:0, missing:0};
    state.records.forEach(function (r) { c[r.status]++; });
    return c;
  }

  function gaps() {
    var out = [];
    // A week is only checked once it is submitted, so an unfinished week never raises a false alarm.
    var checked = pastWeeks(4).reverse(); if (MODE === "demo" || state.weekSubmitted) checked.unshift(WEEK_OF);
    state.people.forEach(function (p) {
      var w = checked.find(function (x) {
        if (x !== WEEK_OF && !(state.sub[x] || {})[p.id]) return false;
        return Math.abs(weekTotal(x, p.id) - p.payroll) > 1;
      });
      if (w) {
        out.push({id:"hrs-" + p.id, sev:"high", go:"time", wk: w, label:"Fix the timesheet",
          title: p.name + ": timesheet does not match payroll",
          detail: (w === WEEK_OF ? "This week’s timesheet" : "The week of " + longDate(w)) + " totals " + fmt(weekTotal(w, p.id)) + " h. Payroll paid " + fmt(p.payroll) + " h."});
      }
    });
    // Last week not filled in, once the company has started keeping timesheets.
    var lastWk = addDays(WEEK_OF, -7), began = Object.keys(state.sub || {}).some(function (x) { return x < WEEK_OF && Object.keys(state.sub[x]).length; });
    if (began) {
      var late = state.people.filter(function (p) { return !(state.sub[lastWk] || {})[p.id] && !(p.since && p.since > addDays(lastWk, 6)); });
      if (late.length) out.push({id:"late", sev:"med", go:"time", wk: lastWk, label:"Fill it in", title: "Last week’s timesheet is not finished",
        detail: "Still needed for the week of " + longDate(lastWk) + ": " + late.map(function (p) { return p.name; }).join(", ") + "."});
    }
    state.records.forEach(function (r) {
      if (r.status === "missing") {
        out.push({id:"rec-" + r.id, sev:"high", go:"funding", label:"Add the record",
          title: "Missing: " + r.label, detail: r.note || "This record is not on file."});
      }
    });
    state.projects.forEach(function (pr) {
      var last = lastEvidence(pr.id);
      var d = last ? days(last, TODAY) : null;
      if (pr.status === "Active" && (d === null || d > state.threshold)) {
        out.push({id:"stale-" + pr.id, sev:"med", go:"evidence", label:"Add a record", open: pr.id,
          title: pr.name + ": no recent records",
          detail: d === null ? "No records filed for this project yet." :
            "Last record " + longDate(last) + ", " + d + " days ago. You asked for a reminder at " + state.threshold + "."});
      }
      if (!String(pr.results || "").trim()) {
        out.push({id:"res-" + pr.id, sev:"med", go:"project/" + pr.id, label:"Open the project",
          title: pr.name + ": results not written up",
          detail: "Add what you learned while it’s fresh, with dates and numbers."});
      }
    });
    out.sort(function (a, b) { return (a.sev === "high" ? 0 : 1) - (b.sev === "high" ? 0 : 1); });
    return out;
  }

  var ICON_CHEV = '<svg class="chev" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_LOCK = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  function recStamp(d) { return '<span class="stamp lock" title="Dated when filed. The date can\u2019t be changed">' + ICON_LOCK + longDate(d) + "</span>"; }

  function sevPill(s) {
    return s === "high" ? '<span class="pill crit">Urgent</span>' : '<span class="pill warn">Soon</span>';
  }
  function gapItem(x, i) {
    return '<li class="gap rv" style="transition-delay:' + ((i || 0) * 0.06).toFixed(2) + 's" data-cursor="Open">' + sevPill(x.sev) +
      '<div><p class="t">' + esc(x.title) + '</p><p class="d">' + esc(x.detail) + "</p></div>" +
      '<a class="btn small alt go" href="#' + x.go + '"' + (x.wk ? ' data-wk="' + x.wk + '"' : "") + (x.open ? ' data-open="' + x.open + '"' : "") + ">" + esc(x.label) + "</a></li>";
  }
  function flashHtml() {
    if (!state.flash) return "";
    var f = state.flash; state.flash = null;
    return '<p class="flash' + (f.bad ? " bad" : "") + '" role="status">' + esc(f.text) + "</p>";
  }
  function options(list, selected, valueKey, labelKey) {
    return list.map(function (it) {
      var v = valueKey ? it[valueKey] : it, l = labelKey ? it[labelKey] : it;
      return '<option value="' + esc(v) + '"' + (v === selected ? " selected" : "") + ">" + esc(l) + "</option>";
    }).join("");
  }

  /* ---------- views ---------- */
  /* ---------- small shared visuals ---------- */
  function initials(name) { return String(name || "?").replace(/\(.*\)/, "").trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join(""); }
  // A person's initial on a square of their own colour, the same everywhere in the portal.
  function mark(name, cls) {
    var h = 0; String(name || "").split("").forEach(function (c) { h = (h * 6 + c.charCodeAt(0)) % 9973; });
    return '<span class="mk mk' + (h % 5) + (cls ? " " + cls : "") + '" aria-hidden="true">' + esc(initials(name).charAt(0) || "?") + "</span>";
  }
  function avatarSm(name) { return mark(name, "sm"); }
  function fileChip(e) {
    if (!e.file) return "";
    return '<span class="file-chip">' + icon(fileIcon(fileKind(e.file, localFiles[e.id] && localFiles[e.id].type))) + "<span>" + esc(e.file) + "</span></span>";
  }

  /* ---------- today's focus: the one thing to do next ---------- */
  /* ---------- the binder, section by section ---------- */

  // Evidence trail: every record on its date, one lane per project. A project that has gone
  // longer than the alert level without a record shows a dashed break up to today.
  function trailHtml() {
    var mw = trailWidth(), compact = mw < 560;   // phones show six months; tablets get a narrower full-year chart
    var ys = yearStart(), end = addDays(yearEnd(), 1), start = ys;
    if (compact) { var s6 = addMonthsCRA(TODAY.slice(0, 8) + "01", -5); if (s6 > start) start = s6; }
    var W = compact ? 340 : mw < 900 ? 720 : 960, padL = compact ? 4 : 16, padR = compact ? 8 : 24, top = 40, lane = 72, bottom = 32;
    var projs = state.projects, H = top + lane * Math.max(projs.length, 1) + bottom;
    var t0 = Date.parse(start), t1 = Date.parse(end);
    var X = function (d) { var t = Math.min(Math.max(Date.parse(d), t0), t1); return padL + (t - t0) / (t1 - t0) * (W - padL - padR); };
    var out = "", m0 = start.slice(0, 8) + "01";
    for (var i = 0; i < 14; i++) {
      var ms = addMonthsCRA(m0, i); if (ms >= end) break;
      var mn = addMonthsCRA(m0, i + 1);
      var xa = X(ms < start ? start : ms), xb = X(mn > end ? end : mn);
      out += '<line class="tr-grid" x1="' + xa.toFixed(1) + '" x2="' + xa.toFixed(1) + '" y1="' + (top - 8) + '" y2="' + (H - bottom) + '"/>';
      if (xb - xa > 18) out += '<text class="tr-m" x="' + ((xa + xb) / 2).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + MONTHS[Number(ms.slice(5, 7)) - 1] + "</text>";
    }
    var inYear = TODAY >= start && TODAY < end, tx = X(TODAY);
    if (inYear) {
      out += '<line class="tr-today" x1="' + tx.toFixed(1) + '" x2="' + tx.toFixed(1) + '" y1="' + (top - 12) + '" y2="' + (H - bottom) + '"/>' +
        '<text class="tr-today-l" x="' + tx.toFixed(1) + '" y="' + (top - 20) + '" text-anchor="middle">Today</text>';
    }
    projs.forEach(function (pr, idx) {
      var y0 = top + idx * lane, ly = y0 + 46;
      var all = state.evidence.filter(function (e) { return e.project === pr.id; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
      var vis = all.filter(function (e) { return e.date >= start && e.date < end; });
      out += '<g><text class="tr-name" x="' + padL + '" y="' + (y0 + 20) + '">' + esc(pr.name) + "</text>" +
        '<line class="tr-rail" x1="' + padL + '" x2="' + (inYear ? tx : W - padR).toFixed(1) + '" y1="' + ly + '" y2="' + ly + '"/>';
      if (!all.length) {
        out += '<text class="tr-empty" x="' + (padL + 4) + '" y="' + (ly - 8) + '">No records yet</text>';
      } else {
        var last = all[all.length - 1].date, d = days(last, TODAY);
        var x0 = all[0].date < start ? padL : X(all[0].date), x1 = X(last);
        if (x1 > x0) out += '<path class="tr-path" pathLength="1" style="animation-delay:' + (idx * 90) + 'ms" d="M' + x0.toFixed(1) + " " + ly + "H" + x1.toFixed(1) + '"/>';
        if (inYear && (pr.status || "Active") === "Active" && d > state.threshold) {
          out += '<path class="tr-gap" d="M' + (x1 + 6).toFixed(1) + " " + ly + "H" + tx.toFixed(1) + '"/>' +
            '<text class="tr-gap-l" x="' + ((x1 + tx) / 2).toFixed(1) + '" y="' + (compact ? ly + 18 : ly - 12) + '" text-anchor="middle">' + d + " days, no record</text>";
        } else if (inYear && d > 0) {
          out += '<path class="tr-tail" d="M' + (x1 + 6).toFixed(1) + " " + ly + "H" + tx.toFixed(1) + '"/>';
        }
        vis.forEach(function (e) {
          var xd = X(e.date);
          out += '<circle class="tr-rec" style="animation-delay:' + Math.round(200 + idx * 90 + (xd - padL) / (W - padL - padR) * 700) + 'ms" data-act="rec" data-id="' + esc(e.id) + '" cx="' + xd.toFixed(1) + '" cy="' + ly + '" r="4.5"><title>' + esc(longDate(e.date) + ": " + e.title) + "</title></circle>";
        });
      }
      out += "</g>";
    });
    var aria = "Evidence trail. " + projs.map(function (pr) {
      var l = lastEvidence(pr.id), n = state.evidence.filter(function (e) { return e.project === pr.id; }).length;
      return pr.name + ": " + plural(n, "record", "records") + (l ? ", last on " + longDate(l) : "");
    }).join(". ");
    return (compact ? '<p class="hint">Showing the last six months. Open on a wider screen for the whole tax year.</p>' : "") +
      '<div class="tr-wrap"><svg class="trail' + (compact ? " compact" : "") + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(aria) + '">' + out + "</svg></div>";
  }

  function vOverview() {
    var g = gaps(), c = completion();
    var high = g.filter(function (x) { return x.sev === "high"; }).length;
    var due = claimDue(), left = days(TODAY, due);
    var monthN = state.evidence.filter(function (e) { return e.date.slice(0, 7) === TODAY.slice(0, 7); }).length;
    var sc = CLAIM ? CLAIM.score() : null, strength = sc ? sc.pct : null;
    var pk = PACKAGE ? PACKAGE.status().all : null, L = GUIDE ? GUIDE.limits() : null, t2 = addMonthsCRA(yearEnd(), 6);
    var head = pageHead("Overview", esc(companyName()), "", '<button class="btn alt" type="button" data-q="minutes">Write minutes</button><button class="btn" type="button" data-q="file">Add a record</button>',
      ["Tax year " + YEAR, GUIDE ? GUIDE.planName() : "", left >= 0 ? "Claim due " + longDate(due) : "Claim deadline passed"]);

    // the main chart
    var trailCard = '<section class="sec tr-card" aria-labelledby="h-trail"><div class="row between"><div class="stack-xs"><h2 id="h-trail">Your records through the year</h2>' +
      '<p class="hint">Each circle is a record. A steady line shows the work was written down as it happened.</p></div>' +
      '<div class="tr-legend"><span><svg viewBox="0 0 24 12" aria-hidden="true"><line x1="0" x2="24" y1="6" y2="6" class="tr-path"/><circle cx="12" cy="6" r="4" class="tr-rec"/></svg>Record</span>' +
      '<span><svg viewBox="0 0 24 12" aria-hidden="true"><line x1="0" x2="24" y1="6" y2="6" class="tr-gap"/></svg>Over ' + state.threshold + " days without a record</span></div></div>" +
      trailHtml() + "</section>";

    // what to do, most urgent first
    var needs = g.slice(0, 5).map(function (x, i) {
      return '<li><span class="bdot' + (x.sev === "high" ? " hi" : "") + '" aria-hidden="true"></span><div><b><span class="sr">' + (x.sev === "high" ? "Urgent: " : "Soon: ") + "</span>" + esc(x.title) + '</b><span class="small muted">' + esc(x.detail) + '</span></div><a class="btn small alt" href="#' + x.go + '"' + (x.wk ? ' data-wk="' + x.wk + '"' : "") + (x.open ? ' data-open="' + x.open + '"' : "") + ">" + esc(x.label) + "</a></li>";
    }).join("");
    var needsCard = '<section class="sec" aria-labelledby="h-todo"><div class="row between"><h2 id="h-todo">To do</h2>' + (g.length ? '<a class="link-sm" href="#gaps">' + (g.length > 5 ? "See all " + g.length : "See all") + "</a>" : "") + "</div>" +
      (needs ? '<ul class="needs">' + needs + "</ul>" : '<p>You’re up to date. File new records as the work happens, and log hours each Monday.</p>') + "</section>";

    var plist = state.projects.slice(0, 6).map(projectRow).join("");
    var projectsCard = '<section class="sec" aria-labelledby="h-proj"><div class="row between"><h2 id="h-proj">Projects</h2><a class="link-sm" href="#projects">' + (state.projects.length > 6 ? "See all " + state.projects.length : "All projects") + "</a></div>" +
      (plist ? '<ul class="plist">' + plist + "</ul>" : '<p>No projects yet. Add the first one and we’ll build your records around it.</p><div class="row"><button class="btn" type="button" data-act="wizard">Add your first project</button></div>') + "</section>";

    // hours by project: a list with thin bars, the largest one in full ink
    var hrs = state.projects.map(function (pr) { return [pr.name, yearHours(pr.id)]; });
    hrs.push(["Non-R&D work", yearHours("other")]);
    var hmax = Math.max.apply(null, hrs.map(function (r) { return r[1]; }).concat([1]));
    var top1 = hrs.slice(0, -1).reduce(function (b, r, i) { return r[1] > hrs[b][1] ? i : b; }, 0);
    var hb = '<ul class="hbars">' + hrs.map(function (r, i) {
      return '<li class="' + (i === top1 ? "hb-top" : i === hrs.length - 1 ? "other" : "") + '"><span class="hb-n" title="' + esc(r[0]) + '">' + esc(r[0]) + '</span><span class="hb-t" aria-hidden="true"><span style="width:' + Math.max(2, r[1] / hmax * 100).toFixed(0) + '%"></span></span><span class="hb-v num">' + fmt(r[1]) + " h</span></li>";
    }).join("") + "</ul>";
    var recentCard = '<section class="sec" aria-labelledby="h-rec"><div class="row between"><h2 id="h-rec">Latest records</h2><a class="link-sm" href="#evidence">All records</a></div>' +
      historyHtml(state.evidence.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 6), {project: true}) + "</section>";
    var go = function (h, t) { return '<a href="#' + h + '">' + t + "</a>"; };
    var nd = [["Tax year ends", yearEnd()], ["T2 return due", t2], ["SR&amp;ED claim due", due]].filter(function (d) { return d[1] >= TODAY; })[0];
    var rail = '<aside class="rail" aria-label="Your claim at a glance">' +
      (nd ? noteHtml("Next date", "In " + plural(days(TODAY, nd[1]), "day", "days"), nd[0] + " on " + longDate(nd[1]) + ".") : "") +
      dlHtml("Your claim", [strength == null ? null : [go("strength", "Claim strength"), strength + "%"], pk == null ? null : [go("package", "Claim package"), pk + "% ready"], [go("evidence", "Records on file"), String(state.evidence.length)], ["Added this month", String(monthN)]]) +
      dlHtml("Dates", [["Tax year ends", longDate(yearEnd())], ["T2 return due", longDate(t2)], ["SR&amp;ED claim due", longDate(due)], left >= 0 ? ["Time left", plural(left, "day", "days")] : null], '<a class="link-sm" href="#deadlines">All dates</a>') +
      '<section class="dcol"><div class="row between"><h2>R&amp;D hours</h2><a class="link-sm" href="#time">Timesheets</a></div><p class="hint">Tax year ' + YEAR + " so far</p>" + hb + "</section></aside>";

    return '<section class="stack ov" aria-labelledby="h-main">' +
      head + flashHtml() + setupHtml() +
      '<div class="split"><div class="split-m">' + needsCard + projectsCard + recentCard + "</div>" + rail + "</div>" + trailCard +
      "</section>";
  }

  // One project in a list: its name in full, what is on file, what is left.
  function projectPill(s, st) {
    return '<span class="pill ' + (st !== "Active" ? "quiet" : s.lines === 3 ? "good" : "warn") + '">' + (st !== "Active" ? esc(st) : s.lines === 3 ? "Written up" : plural(3 - s.lines, "answer", "answers") + " to write") + "</span>";
  }
  function projectRow(pr) {
    var s = projectStats(pr);
    return '<li><a class="prow" href="#project/' + pr.id + '"><span class="prow-t"><b>' + esc(pr.name) + "</b><span>" + plural(s.recs.length, "record", "records") + (s.last ? ", last on " + longDate(s.last) : "") + "</span></span>" + projectPill(s, pr.status || "Active") + "</a></li>";
  }
  // The Projects page: one line for each project, with its figures in columns.
  function projectLine(pr) {
    var s = projectStats(pr), st = pr.status || "Active", c = function (l, v) { return '<span class="pl-c"><span class="pl-k">' + l + "</span>" + v + "</span>"; };
    return '<li><a class="pline" href="#project/' + pr.id + '"><span class="pl-n">' + projPic(pr, "md") + "<b>" + esc(pr.name) + "</b></span>" +
      c("Records", s.recs.length) + c("Last record", s.last ? longDate(s.last) : "None yet") + c("Hours this year", fmt(s.hrs)) + '<span class="pl-c pl-s"><span class="pl-k">Status</span>' + projectPill(s, st) + "</span></a></li>";
  }

  /* ---------- overview panels ---------- */

  /* ---------- shared pieces: slide-in panels, project fields ---------- */
  function drawerHtml(id, title, inner) {
    return '<div class="drawer" id="' + id + '" hidden><div class="drawer-scrim" data-act="drawer-close"></div>' +
      '<aside class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="' + id + '-t">' +
      '<header class="drawer-head"><h2 id="' + id + '-t">' + title + '</h2><button class="icon-btn" type="button" data-act="drawer-close" aria-label="Close panel">' + icon("x") + "</button></header>" +
      '<div class="drawer-body">' + inner + "</div></aside></div>";
  }
  // The page title, the key facts beside it, one plain sentence, and what you can do here.
  function pageHead(name, h1, lead, actions, facts) {
    return '<div class="page-head"><div class="ph-main"><h1 id="h-main">' + h1 + "</h1>" + factsHtml(facts) + (lead ? '<p class="lead">' + lead + "</p>" : "") + "</div>" +
      (actions ? '<div class="row page-actions">' + actions + "</div>" : "") + "</div>";
  }
  function factsHtml(list) {
    list = (list || []).filter(Boolean);
    return list.length ? '<ul class="facts">' + list.map(function (f) { return "<li>" + f + "</li>"; }).join("") + "</ul>" : "";
  }
  // A details column: label on the left, value on the right.
  function dlHtml(title, rows, link) {
    return '<section class="dcol"><div class="row between"><h2>' + title + "</h2>" + (link || "") + '</div><dl class="dv">' + rows.filter(Boolean).map(function (r) {
      return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>"; }).join("") + "</dl></section>";
  }
  // A short note at the top of a details column.
  function noteHtml(title, label, text) {
    return '<section class="dcol"><h2>' + title + '</h2><div class="note"><span class="note-l">' + label + "</span><p>" + text + "</p></div></section>";
  }
  // Records as a dated history, newest first: who filed what, then when.
  function historyHtml(list, o) {
    var day = "", out = "";
    list.forEach(function (e) {
      var mo = e.date.slice(0, 7);
      if (mo !== day) { out += (day ? "</ol>" : "") + '<h3 class="hs-d">' + new Date(mo + "-15T12:00:00Z").toLocaleDateString("en-CA", {month: "long", year: "numeric", timeZone: "UTC"}) + '</h3><ol class="hs">'; day = mo; }
      var w = person(e.person).name;
      out += "<li>" + mark(w) + '<div><p class="hs-w"><b>' + esc(w) + '</b> filed <button class="rec-link" type="button" data-act="rec" data-id="' + esc(e.id) + '">' + esc(e.title) + '</button></p><span class="hs-s">' +
        longDate(e.date) + ", " + esc(o && o.project ? project(e.project).name : e.type) + "</span></div></li>";
    });
    return out ? out + "</ol>" : '<p class="hint">No records yet. The first one you file shows here.</p>';
  }
  /* ---------- project photos: only ever the company's own. Nothing is shown until it adds one ---------- */
  function photoOf(pr) {
    var v = String((pr && pr.photo) || "");
    return /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(v) ? v : "";
  }
  function projPic(pr, cls) {
    var v = photoOf(pr);
    return v ? '<span class="pic ' + cls + '"><img src="' + v + '" alt="" width="960" height="640" decoding="async"></span>' : "";
  }
  function photoHtml(pr) {
    var v = photoOf(pr);
    if (!v && !canWrite()) return "";
    return '<section class="dcol"><h2>Photo</h2>' + (v ? projPic(pr, "lg") : '<p class="hint">Optional. Add one of your own to help people recognize the project.</p>') +
      (canWrite() ? '<div class="row ph-act"><label class="btn alt small" for="proj-photo">' + (v ? "Change photo" : "Add a photo") + '</label><input class="sr" type="file" id="proj-photo" accept="image/*" data-pid="' + pr.id + '" data-fk="proj-photo">' +
        (v ? '<button class="linkbtn" type="button" data-act="photo-remove" data-pid="' + pr.id + '">Remove photo</button>' : "") + "</div>" : "") + "</section>";
  }
  function setProjectPhoto(pid, file) {
    var pr = state.projects.find(function (p) { return p.id === pid; });
    if (!pr || !file || !canWrite()) return;
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      var W = 960, H = 640, k = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
      var c = document.createElement("canvas"); c.width = W; c.height = H;
      var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
      URL.revokeObjectURL(url);
      pr.photo = c.toDataURL("image/jpeg", 0.78);
      persist.projectField(pid, "photo", pr.photo);
      render(); toast("Photo updated.");
    };
    im.onerror = function () { URL.revokeObjectURL(url); toast("That photo couldn’t be opened. Try a JPG or PNG.", true); };
    im.src = url;
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest('[data-act="photo-remove"]'); if (!b || !canWrite()) return;
    var pr = state.projects.find(function (p) { return p.id === b.getAttribute("data-pid"); }); if (!pr) return;
    pr.photo = null; persist.projectField(pr.id, "photo", null); render(); toast("Photo removed.");
  });
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t && t.id === "proj-photo" && t.files && t.files[0]) setProjectPhoto(t.getAttribute("data-pid"), t.files[0]);
  });
  function fieldHtml(pr, f) {
    var id = "pf-" + pr.id + "-" + f.key, w = words(pr[f.key]);
    return '<div class="field t661"><div class="t661-head"><span class="t661-tag">' + f.tag + "</span>" +
      (f.limit ? '<span class="wc' + (w > f.limit ? " over" : "") + '" id="wc-' + id + '">' + w + " / " + f.limit + " words</span>" : "") + "</div>" +
      '<label for="' + id + '">' + esc(f.q) + '</label><textarea id="' + id + '" rows="' + (f.limit > 400 ? 8 : 5) + '" data-pid="' + pr.id + '" data-key="' + f.key + '" data-limit="' + f.limit + '" data-fk="' + id + '">' + esc(pr[f.key]) + "</textarea></div>";
  }
  function projectStats(pr) {
    var recs = state.evidence.filter(function (e) { return e.project === pr.id; });
    var lines = FIELDS.filter(function (f) { return f.limit && String(pr[f.key] || "").trim(); }).length;
    var last = lastEvidence(pr.id);
    return {recs: recs, hrs: yearHours(pr.id), lines: lines, last: last, age: last ? days(last, TODAY) : null};
  }
  function evidenceForm(pid) {
    return '<form class="form" id="f-evidence" novalidate><div class="fields">' + (CAPTURE ? CAPTURE.formHtml() : "") +
      '<div class="field wide tpl-quick"><label for="ev-title">What is it?</label><input id="ev-title" name="title" maxlength="200" placeholder="For example: Chamber test 5 data" data-fk="ev-title"></div>' +
      '<div class="field wide tpl-quick" id="ev-suggest-row" hidden><p class="hint" id="ev-suggest" aria-live="polite"></p><div><button class="btn small alt" type="button" data-act="use-suggest" data-fk="use-suggest">Use this project</button></div></div>' +
      '<div class="field tpl-quick"><label for="ev-type">Type</label><select id="ev-type" name="type">' + options(TYPES, "Test data") + "</select></div>" +
      '<div class="field"><label for="ev-project">Project</label><select id="ev-project" name="project">' + options(state.projects, pid || (state.projects[0] && state.projects[0].id), "id", "name") + "</select></div>" +
      '<div class="field"><label for="ev-person">Person</label><select id="ev-person" name="person">' + options(state.people, state.people[0] && state.people[0].id, "id", "name") + "</select></div>" +
      '<div class="field"><label for="ev-source">Source</label><select id="ev-source" name="source">' + options(SOURCES, "Upload") + "</select></div>" +
      '<div class="field wide"><span class="lbl">File (optional)</span><label class="dropzone" for="ev-file"><input id="ev-file" name="file" type="file" class="dz-input" accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip">' +
        icon("upload-simple") + '<b>Drop a file here, or choose one</b><span class="small muted">Photos, PDFs and documents up to 50 MB. ' + (MODE === "live" ? "Once filed, it can’t be replaced." : "In the demo, files stay on this device.") + "</span></label>" +
        '<div id="dz-picked"></div></div>' +
      "</div>" +
      '<div class="row"><button class="btn" type="submit" data-fk="ev-add">File it</button><span class="hint">Dated ' + longDate(TODAY) + ". The date can’t be changed later.</span></div></form>";
  }
  function evidenceRows(list) {
    return list.map(function (e) {
      return '<tr><td data-v="' + e.date + '">' + recStamp(e.date) + "</td>" +
        '<td><button class="rec-link" type="button" data-act="rec" data-id="' + esc(e.id) + '">' + esc(e.title) + "</button>" + (e.file ? "<br>" + fileChip(e) : "") + "</td>" +
        "<td>" + esc(e.type) + '</td><td class="c-proj">' + esc(project(e.project).name) + "</td>" +
        '<td><span class="who">' + avatarSm(person(e.person).name) + esc(person(e.person).name) + '</span></td><td class="c-src">' + esc(e.source) + "</td></tr>";
    }).join("");
  }
  function tableTools(id, placeholder, count) {
    return '<div class="dt-tools"><label class="dt-search"><span class="sr">Search this table</span>' + icon("magnifying-glass") +
      '<input type="search" data-dt="' + id + '" placeholder="' + placeholder + '" data-fk="dt-' + id + '"></label><span class="hint dt-count" id="' + id + '-count" role="status">' + count + "</span></div>";
  }

  /* ---------- storage and plan usage ---------- */
  var GB = 1073741824;
  function fileBytes(e) {
    if (!e.file) return 0;
    if (e.size) return Number(e.size);
    if (localFiles[e.id]) return localFiles[e.id].size || 0;
    // Sample records have no real file: give them a steady, realistic size so the meter means something.
    var h = 0; String(e.id + e.file).split("").forEach(function (c) { h = (h * 33 + c.charCodeAt(0)) % 100000; });
    var kind = fileKind(e.file), base = kind === "image" ? 3.2e6 : kind === "pdf" ? 1.4e6 : 6e5;
    return Math.round(base * (0.5 + (h % 1000) / 1000));
  }
  function storageUsed() { return state.evidence.reduce(function (s, e) { return s + fileBytes(e); }, 0); }
  function bytesText(b) {
    if (b >= GB) return (b / GB).toFixed(b >= 10 * GB ? 0 : 1) + " GB";
    if (b >= 1048576) return (b / 1048576).toFixed(b >= 10485760 ? 0 : 1) + " MB";
    return Math.max(0, Math.round(b / 1024)) + " KB";
  }
  function gbText(gb) { return gb >= 1024 ? (gb / 1024) + " TB" : gb + " GB"; }
  function usage() {
    var L = GUIDE ? GUIDE.limits() : {projects: Infinity, people: Infinity, storageGB: 50, label: "Growth"};
    var active = state.projects.filter(function (p) { return (p.status || "Active") === "Active"; }).length;
    return {plan: L.label,
      projects: {used: active, max: L.projects, label: "Active projects"},
      people: {used: state.people.length, max: L.people, label: "People on the timesheet"},
      storage: {used: storageUsed(), max: L.storageGB * GB, gb: L.storageGB, label: "Storage"}};
  }
  function usagePct(u) { return isFinite(u.max) && u.max > 0 ? Math.min(100, Math.round(u.used / u.max * 100)) : 0; }
  function usageHtml() {
    var u = usage();
    var row = function (k) {
      var x = u[k], inf = !isFinite(x.max), pct = usagePct(x);
      var val = k === "storage" ? bytesText(x.used) + " of " + gbText(x.gb) : x.used + (inf ? "" : " of " + x.max);
      return '<li class="use' + (pct >= 100 ? " full" : pct >= 80 ? " near" : "") + '"><div class="pb-h"><span>' + x.label + '</span><span class="num">' + val + (inf ? '<span class="muted"> · no limit</span>' : "") + "</span></div>" +
        '<span class="pb-t" aria-hidden="true"><span style="width:' + (inf ? 8 : Math.max(2, pct)) + '%"></span></span>' +
        (pct >= 100 ? '<span class="small use-note">Limit reached</span>' : pct >= 80 ? '<span class="small use-note">' + pct + "% used</span>" : "") + "</li>";
    };
    return '<ul class="pbars usage">' + row("projects") + row("people") + row("storage") + "</ul>";
  }
  function nearLimits() {
    var u = usage(), out = [];
    ["projects", "people", "storage"].forEach(function (k) { var p = usagePct(u[k]); if (p >= 80) out.push({k: k, pct: p, label: u[k].label}); });
    return out;
  }

  /* ---------- company profile (one per client company) ---------- */
  var PROVINCE_LIST = [["AB","Alberta"],["BC","British Columbia"],["MB","Manitoba"],["NB","New Brunswick"],["NL","Newfoundland and Labrador"],["NS","Nova Scotia"],
    ["NT","Northwest Territories"],["NU","Nunavut"],["ON","Ontario"],["PE","Prince Edward Island"],["QC","Quebec"],["SK","Saskatchewan"],["YT","Yukon"]];
  var INDUSTRIES = ["Advanced manufacturing","Agriculture and agri-food","Aerospace and defence","Building and construction products","Clean technology and energy",
    "Electronics and hardware","Food and beverage processing","Life sciences and health","Mining and resources technology","Software and IT","Transportation and vehicles","Other"];
  var CO_FIELDS = [
    // key, label, group, required for a complete profile, input type, hint
    ["legal_name", "Legal name", "Business", true, "text", "As registered, for example Tallgrass Robotics Ltd."],
    ["operating_name", "Operating name", "Business", false, "text", "The name your team uses, if different. It shows at the top left."],
    ["business_number", "CRA business number", "Business", true, "text", "9 digits, with or without the RC program account, for example 123456789RC0001."],
    ["province", "Province", "Business", true, "province", "Where the R&D is done. It sets the provincial credit rate."],
    ["ccpc", "Is it a CCPC?", "Business", true, "yesno", "A Canadian-controlled private corporation. CCPCs can get the 35% refundable federal credit."],
    ["industry", "Industry", "Business", true, "industry", ""],
    ["employees", "Employees", "Business", false, "number", "Full-time equivalents, roughly."],
    ["address", "Street address", "Address", false, "text", ""],
    ["city", "City", "Address", false, "text", ""],
    ["postal_code", "Postal code", "Address", false, "text", "For example R3B 2E9."],
    ["contact_name", "Main contact", "Contacts", true, "text", "Who we talk to about the account."],
    ["contact_email", "Contact email", "Contacts", true, "email", ""],
    ["contact_phone", "Contact phone", "Contacts", false, "tel", "For example 204-555-0142."],
    ["advisor_firm", "Accountant or SR&ED advisor", "Contacts", false, "text", "The firm that files your claim."],
    ["advisor_email", "Advisor email", "Contacts", false, "email", ""]
  ];
  function company() { return state.company || (state.company = {}); }
  function companyName() { var c = company(); return c.operating_name || c.legal_name || ORG_NAME.replace(" (sample)", ""); }
  function provinceName(code) { var p = PROVINCE_LIST.find(function (x) { return x[0] === code; }); return p ? p[1] : ""; }
  function profileDone() {
    var req = CO_FIELDS.filter(function (f) { return f[3]; });
    var miss = req.filter(function (f) { var v = company()[f[0]]; return v === undefined || v === null || v === ""; });
    return {pct: Math.round((req.length - miss.length) / req.length * 100), missing: miss};
  }
  function coValid(key, v) {
    if (v === "" || v === null || v === undefined) return true;
    if (key === "business_number") return /^\d{9}(RC\d{4})?$/i.test(String(v).replace(/\s+/g, ""));
    if (key === "contact_email" || key === "advisor_email") return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
    if (key === "postal_code") return /^[A-Za-z]\d[A-Za-z] ?\d[A-Za-z]\d$/.test(v);
    if (key === "contact_phone") return String(v).replace(/\D/g, "").length >= 10;
    return true;
  }
  var CO_ERR = {business_number: "Use 9 digits, optionally followed by RC and 4 digits.", contact_email: "Enter a full email address.", advisor_email: "Enter a full email address.",
    postal_code: "Use the format A1A 1A1.", contact_phone: "Enter a 10-digit phone number."};
  function coInput(f, c, ro) {
    var k = f[0], v = c[k], id = "co-" + k, dis = ro ? " disabled" : "", inner;
    if (f[4] === "province") inner = '<select id="' + id + '" name="' + k + '"' + dis + '><option value="">Choose a province</option>' + PROVINCE_LIST.map(function (p) { return '<option value="' + p[0] + '"' + (v === p[0] ? " selected" : "") + ">" + p[1] + "</option>"; }).join("") + "</select>";
    else if (f[4] === "industry") inner = '<select id="' + id + '" name="' + k + '"' + dis + '><option value="">Choose an industry</option>' + INDUSTRIES.map(function (x) { return "<option" + (v === x ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select>";
    else if (f[4] === "yesno") inner = '<select id="' + id + '" name="' + k + '"' + dis + '><option value="">Choose</option><option value="yes"' + (v === true ? " selected" : "") + '>Yes</option><option value="no"' + (v === false ? " selected" : "") + ">No</option></select>";
    else inner = '<input id="' + id + '" name="' + k + '" type="' + f[4] + '" value="' + esc(v == null ? "" : v) + '"' + (f[4] === "number" ? ' min="0" inputmode="numeric"' : "") + dis + ">";
    return '<div class="field' + (k === "address" ? " wide" : "") + '"><label for="' + id + '">' + esc(f[1]) + (f[3] ? ' <span class="req" title="Needed for a complete profile">Required</span>' : "") + "</label>" + inner +
      (f[5] ? '<p class="hint">' + esc(f[5]) + "</p>" : "") + '<p class="field-err" id="' + id + '-err" role="alert"></p></div>';
  }
  function vCompany() {
    var c = company(), done = profileDone(), ro = !canManage(), L = GUIDE ? GUIDE.limits() : null;
    var groups = ["Business", "Address", "Contacts"].map(function (g) {
      return '<div class="card stack-sm"><h2>' + (g === "Business" ? "Business details" : g === "Address" ? "Address" : "Contacts") + '</h2><div class="fields">' +
        CO_FIELDS.filter(function (f) { return f[2] === g; }).map(function (f) { return coInput(f, c, ro); }).join("") + "</div></div>";
    }).join("");
    return '<section class="stack" aria-labelledby="h-main">' +
      pageHead("Company", "Company profile",
        "These details appear on your binder and set your provincial rate and deadlines. Every record, person and project in this portal belongs to this company only.",
        ro ? "" : '<button class="btn" type="submit" form="f-co" data-fk="co-save">Save profile</button>', [esc(companyName()), done.pct + "% complete"]) +
      flashHtml() +
      '<div class="ov-grid g2">' +
        '<form class="stack" id="f-co" novalidate>' + groups + (ro ? '<p class="hint">Only a company admin can change the profile.</p>' : '<div class="row"><button class="btn" type="submit">Save profile</button></div>') + "</form>" +
        '<div class="stack">' +
          '<div class="card stack-sm"><div class="row between"><h2>Profile</h2><span class="stamp">' + done.pct + '% complete</span></div><span class="pb-t" aria-hidden="true"><span style="width:' + done.pct + '%"></span></span>' +
            (done.missing.length ? '<p class="hint">Still needed: ' + done.missing.map(function (f) { return esc(f[1]); }).join(", ") + ".</p>" : '<p class="hint">Complete. Thank you.</p>') + "</div>" +
          '<div class="card stack-sm"><div class="row between"><h2>Membership</h2>' + (canManage() ? '<a class="link-sm" href="#plans">Manage</a>' : "") + '</div><p><span class="tag">' + (GUIDE ? GUIDE.planName() : "Growth plan") + "</span></p>" + usageHtml() + "</div>" +
          '<div class="card stack-sm"><div class="row between"><h2>Tax year</h2><a class="link-sm" href="#deadlines">Change</a></div><p>' + longDate(yearStart()) + " to " + longDate(yearEnd()) + '</p><p class="hint">Claim due ' + longDate(claimDue()) + ".</p></div>" + (BINDER ? BINDER.recordsCard() : "") +
        "</div>" +
      "</div></section>";
  }
  function canAddProject() {
    var L = GUIDE ? GUIDE.limits() : null; if (!L) return true;
    return state.projects.filter(function (p) { return (p.status || "Active") === "Active"; }).length < L.projects;
  }
  function projectLimitMsg() {
    var L = GUIDE ? GUIDE.limits() : {projects: 3, label: "Starter"};
    return L.label + " includes " + plural(L.projects, "active project", "active projects") + ". Upgrade to Growth for unlimited projects, or mark a finished project as closed.";
  }

  /* ---------- projects list ---------- */
  function vProjects() {
    var lines = state.projects.map(projectLine).join("");
    var Lp = GUIDE ? GUIDE.limits() : null, activeN = state.projects.filter(function (p) { return (p.status || "Active") === "Active"; }).length;
    var form = !canAddProject() ? '<div class="stack-sm"><p>' + esc(projectLimitMsg()) + '</p><div class="row">' + GUIDE.planBtn() + "</div></div>" :
      '<form class="form" id="f-project" novalidate>' +
      '<div class="field"><label for="np-name">Project name</label><input id="np-name" name="name" maxlength="120" placeholder="For example: Sensor enclosure heat test" data-fk="np-name"><p class="hint">Use a plain description of the technical goal. You can change it later.</p></div>' +
      '<div class="row"><button class="btn" type="submit" data-fk="np-add">Add project</button></div></form>';
    return '<section class="stack" aria-labelledby="h-main">' +
      pageHead("Projects", "Projects",
        "One project for each technical problem your team is working to solve.",
        '<button class="btn" type="button" data-act="drawer" data-target="dr-project" data-needs-write>New project</button>',
        [activeN + " active", plural(state.evidence.length, "record", "records"), Lp && isFinite(Lp.projects) ? Lp.label + " plan: up to " + Lp.projects + " active projects" : ""]) +
      flashHtml() +
      (state.projects.length ? '<section class="area stack-sm"><h2>All projects</h2><div class="plines"><div class="pl-h" aria-hidden="true"><span>Project</span><span>Records</span><span>Last record</span><span>Hours this year</span><span>Status</span></div><ul>' + lines + "</ul></div></section>"
        : '<div class="card empty stack-sm"><h2>No projects yet.</h2><p class="hint">Add the first project you are working on. The binder starts filling in from there.</p><div class="row"><button class="btn" type="button" data-act="drawer" data-target="dr-project">Add a project</button></div></div>') +
      drawerHtml("dr-project", "New project", form) +
      "</section>";
  }

  /* ---------- one project, with tabs ---------- */
  var curProject = null;
  var PTABS = [["overview", "Overview", "squares-four"], ["t661", "CRA answers", "chat-circle-dots"], ["evidence", "Records", "files"], ["boxes", "Evidence boxes", "check-circle"], ["time", "Hours", "clock"]];
  function vProject() {
    var pr = state.projects.find(function (p) { return p.id === curProject; });
    if (!pr) return '<section class="stack" aria-labelledby="h-main"><div class="card empty stack-sm"><h1 id="h-main">Project not found.</h1><p class="hint">It may have been removed, or the link is from another company.</p><p><a class="btn alt" href="#projects">Back to projects</a></p></div></section>';
    var s = projectStats(pr), tab = state.ptab || "overview", a = answered(pr);
    var tabs = '<div class="ptabs tabs-5" role="tablist" aria-label="Project sections">' + PTABS.map(function (t) {
      var on = t[0] === tab;
      return '<button type="button" role="tab" class="ptab' + (on ? " on" : "") + '" aria-selected="' + on + '" data-act="ptab" data-tab="' + t[0] + '" data-fk="ptab-' + t[0] + '">' + solid(t[2]) + "<span>" + t[1] + "</span>" +
        (t[0] === "evidence" ? ' <span class="ptab-n">' + s.recs.length + "</span>" : t[0] === "t661" ? ' <span class="ptab-n">' + s.lines + "/3</span>" : "") + "</button>";
    }).join("") + "</div>";
    var ppl = state.people.map(function (p) { return [p.name, yearHours(pr.id, p.id)]; }).filter(function (x) { return x[1] > 0; }).sort(function (x, y) { return y[1] - x[1]; });
    var projRail = function () {
      return '<aside class="rail" aria-label="Project details">' +
        dlHtml("Details", [["Status", esc(pr.status || "Active")], ["CRA answers written", s.lines + " of 3"], ["Records on file", String(s.recs.length)], ["Last record", s.last ? longDate(s.last) : "None yet"], s.age === null ? null : ["Days since then", String(s.age)]]) +
        dlHtml("Hours this tax year", ppl.length ? ppl.map(function (x) { return [esc(x[0]), fmt(x[1]) + " h"]; }).concat([["<b>Total</b>", "<b>" + fmt(s.hrs) + " h</b>"]]) : [["No hours logged yet", ""]], '<a class="link-sm" href="#time">Timesheets</a>') + photoHtml(pr) + "</aside>";
    };
    var body = "";
    if (tab === "overview") {
      var next = [];
      FIELDS.forEach(function (f) { if (f.limit && !String(pr[f.key] || "").trim()) next.push([{uncertainty: "Write what was uncertain", hypothesis: "Write what work you did", results: "Write what you learned"}[f.key] + " (" + f.tag + ")", "t661"]); });
      if (s.age === null) next.push(["File the first record for this project", "evidence"]);
      else if (pr.status === "Active" && s.age > state.threshold) next.push(["No record for " + s.age + " days. File what happened since " + longDate(s.last), "evidence"]);
      if (!s.hrs) next.push(["No hours logged to this project yet", "time"]);
      if (RECORDS) RECORDS.nextFor(pr).forEach(function (x) { next.push(x); });
      body = '<div class="split"><div class="split-m">' +
          '<section class="sec goal"><h2>Goal</h2>' + fieldHtml(pr, FIELDS[0]) + "</section>" +
          '<section class="sec"><h2>What to do next</h2>' + (next.length ? '<ul class="next">' + next.map(function (n) {
            return '<li><button type="button" class="next-i" data-act="ptab" data-tab="' + n[1] + '"><span>' + esc(n[0]) + "</span></button></li>"; }).join("") + "</ul>"
            : "<p>This project is up to date.</p>") + "</section>" +
          (RECORDS ? RECORDS.boxesStrip(pr) : "") +
          '<section class="sec"><div class="row between"><h2>History</h2><button class="linkbtn" type="button" data-act="ptab" data-tab="evidence">All records</button></div>' +
            historyHtml(s.recs.slice().sort(function (x, y) { return x.date < y.date ? 1 : -1; }).slice(0, 6)) + "</section></div>" + projRail() + "</div>";
    } else if (tab === "boxes") {
      body = RECORDS ? RECORDS.boxesTab(pr) : "";
    } else if (tab === "t661") {
      body = '<div class="split"><div class="split-m"><section class="sec"><h2>Your answers for CRA</h2><p>CRA asks three questions about every project, on Form T661. Answer them in plain words, with dates and numbers. Your work saves as you type.</p>' +
        FIELDS.filter(function (f) { return f.limit; }).map(function (f) { return fieldHtml(pr, f); }).join("") + "</section></div>" + projRail() + "</div>";
    } else if (tab === "evidence") {
      var list = s.recs.slice().sort(function (x, y) { return x.date < y.date ? 1 : -1; });
      body = '<section class="area stack-sm"><div class="row between"><h2>Records for this project</h2>' +
        '<button class="btn alt small" type="button" data-act="drawer" data-target="dr-evidence" data-needs-write>' + icon("plus") + "Add a record</button></div>" +
        (list.length ? tableTools("t-pev", "Search records", plural(list.length, "record", "records")) +
          '<div class="table-wrap"><table class="dt" id="t-pev"><thead><tr><th data-sort="date">Date</th><th data-sort="text">Record</th><th data-sort="text">Type</th><th data-sort="text" class="c-proj">Project</th><th data-sort="text">Person</th><th data-sort="text" class="c-src">Source</th></tr></thead><tbody>' + evidenceRows(list) + "</tbody></table></div>"
          : '<p class="hint">No records yet. File the first one to start the trail.</p>') + "</section>" +
        drawerHtml("dr-evidence", "Add a record", evidenceForm(pr.id));
    } else {
      var rows = state.people.map(function (p) {
        var hrs = Number((state.hours[p.id] || {})[pr.id]) || 0, tot = personTotal(p.id);
        return '<tr><td>' + esc(p.name) + '<br><span class="small muted">' + esc(p.role) + '</span></td><td class="r num" data-v="' + hrs + '">' + fmt(hrs) + '</td><td class="r num">' + fmt(tot) + '</td><td class="r num">' + fmt(yearHours(pr.id, p.id)) + '</td><td class="r num">' + (yearHours("", p.id) ? Math.round(yearHours(pr.id, p.id) / yearHours("", p.id) * 100) : 0) + "%</td></tr>";
      }).join("");
      body = '<div class="card stack-sm"><div class="row between"><h2>Hours on this project</h2><a class="link-sm" href="#time">Open Timesheets</a></div><p class="hint">This week starts ' + longDate(WEEK_OF) + ". The share of each person’s year spent on this project is what supports their wages in the claim.</p>" +
        '<div class="table-wrap"><table class="dt" id="t-ptime"><thead><tr><th data-sort="text">Person</th><th class="r" data-sort="num">This week</th><th class="r">Their whole week</th><th class="r">This tax year</th><th class="r">Share of their year</th></tr></thead><tbody>' + rows + "</tbody></table></div></div>";
    }
    return '<section class="stack" aria-labelledby="h-main">' +
      pageHead("Project", esc(pr.name), "", (canWrite() ? '<span class="st-ctl" data-v="' + esc(pr.status || "Active") + '"><label class="sr" for="pstatus">Project status</label><select id="pstatus" class="status-sel" data-pstatus="' + pr.id + '" data-fk="pstatus">' +
          ["Active", "Paused", "Closed"].map(function (o) { return "<option" + ((pr.status || "Active") === o ? " selected" : "") + ">" + o + "</option>"; }).join("") + "</select></span>" : "") +
        (ppl.length ? '<button class="who-ctl" type="button" data-act="ptab" data-tab="time" title="People with hours on this project this tax year">' + mark(ppl[0][0], "sm") + "<span>" + esc(ppl[0][0]) + (ppl.length > 1 ? " + " + (ppl.length - 1) : "") + "</span></button>" : "") +
        (tab !== "evidence" ? '<button class="btn" type="button" data-act="drawer" data-target="dr-evidence" data-needs-write>Add a record</button>' : ""),
        [plural(s.recs.length, "record", "records"), s.last ? "Last record " + longDate(s.last) : "No records yet", fmt(s.hrs) + " hours this tax year"]) +
      flashHtml() + tabs + '<div class="ptab-body" role="tabpanel">' + body + "</div>" +
      (tab !== "evidence" ? drawerHtml("dr-evidence", "Add a record", evidenceForm(pr.id)) : "") +
      "</section>";
  }

  /* ---------- getting started (shows until the basics are done) ---------- */
  function setupHtml() {
    var steps = [
      ["Complete the company profile", profileDone().pct === 100, "company", "Business number, province and contacts for your binder."],
      ["Set your year end", !!state.yearEnd, "deadlines", "All deadlines are worked out from it."],
      ["Add your first project", state.projects.length > 0, "projects", "One per technical problem you are working on."],
      ["Add your team", state.people.length > 1, MODE === "live" ? "team" : "time", "Everyone who works on R&D, so their hours count."],
      ["File your first record", state.evidence.length > 0, "evidence", "A test result, photo or meeting note."],
      ["Log a week of time", completion().done > 0 || rdHours() > 0, "time", "Two minutes each Monday."]
    ];
    var done = steps.filter(function (s) { return s[1]; }).length;
    if (done === steps.length) return "";
    return '<div class="card setup stack-sm"><div class="row between"><h2>Get set up</h2><div class="row"><span class="stamp">' + done + " of " + steps.length + ' done</span>' + (canManage() ? '<button class="btn alt small" type="button" data-act="wizard">Guided setup</button>' : "") + "</div></div>" +
      '<div class="kpi-bar" aria-hidden="true"><span style="width:' + Math.round(done / steps.length * 100) + '%"></span></div>' +
      '<ol class="setup-l">' + steps.map(function (s, i) {
        return '<li class="' + (s[1] ? "done" : "") + '"><span class="setup-n">' + (s[1] ? icon("check-circle") : i + 1) + '</span><div><b>' + s[0] + '</b><span class="small muted">' + s[3] + "</span></div>" +
          (s[1] ? "" : '<a class="btn small alt" href="#' + s[2] + '">Start</a>') + "</li>";
      }).join("") + "</ol></div>";
  }

  /* ---------- sortable, searchable tables ---------- */
  var dtState = {};
  function dtApply(table) {
    var id = table.id, st = dtState[id] || {}, tbody = table.tBodies[0];
    if (!tbody) return;
    var rows = [].slice.call(tbody.rows).filter(function (r) { return r.cells.length > 1; });
    if (st.col != null) {
      var th = table.tHead.rows[0].cells[st.col], kind = th.getAttribute("data-sort");
      var val = function (r) { var c = r.cells[st.col]; var v = c.getAttribute("data-v"); v = v == null ? c.textContent.trim() : v; return kind === "num" ? parseFloat(v) || 0 : v.toLowerCase(); };
      rows.sort(function (a, b) { var x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * (st.dir || 1); });
      rows.forEach(function (r) { tbody.appendChild(r); });
    }
    var q = (st.q || "").toLowerCase(), shown = 0;
    rows.forEach(function (r) { var hit = !q || r.textContent.toLowerCase().indexOf(q) >= 0; r.hidden = !hit; if (hit) shown++; });
    [].forEach.call(table.tHead.rows[0].cells, function (c, i) {
      if (!c.hasAttribute("data-sort")) return;
      c.setAttribute("aria-sort", st.col === i ? (st.dir === -1 ? "descending" : "ascending") : "none");
    });
    var cnt = document.getElementById(id + "-count");
    if (cnt) cnt.textContent = q ? shown + " of " + rows.length + " shown" : plural(rows.length, "row", "rows");
  }
  function enhanceTables() {
    // Label every cell with its column name, so tables can stack into readable cards on phones.
    [].forEach.call(app.querySelectorAll("table:not(.acc-t)"), function (t) {
      if (!t.tHead || !t.tHead.rows[0]) return;
      var heads = [];
      [].forEach.call(t.tHead.rows[0].cells, function (c) { var tx = c.textContent.replace(/\s+/g, " ").trim(); for (var k = 0; k < (c.colSpan || 1); k++) heads.push(tx); });
      t.classList.add("rt");
      [].concat([].slice.call(t.tBodies), t.tFoot ? [t.tFoot] : []).forEach(function (b) {
        [].forEach.call(b.rows, function (r) {
          var col = 0;
          [].forEach.call(r.cells, function (c) {
            if (!c.hasAttribute("data-label")) c.setAttribute("data-label", r.cells.length === 1 ? "" : (heads[col] || ""));
            col += c.colSpan || 1;
          });
        });
      });
    });
    [].forEach.call(app.querySelectorAll("table.dt"), function (t) {
      [].forEach.call(t.tHead.rows[0].cells, function (c, i) {
        if (!c.hasAttribute("data-sort") || c.querySelector("button")) return;
        c.innerHTML = '<button type="button" class="th-sort" data-act="dt-sort" data-table="' + t.id + '" data-col="' + i + '">' + c.innerHTML + '<span class="th-ar" aria-hidden="true"></span></button>';
      });
      var inp = app.querySelector('input[data-dt="' + t.id + '"]');
      if (inp && dtState[t.id] && dtState[t.id].q) inp.value = dtState[t.id].q;
      dtApply(t);
    });
  }

  /* ---------- slide-in panels ---------- */
  var drawerReturn = null;
  function openDrawer(id, from) {
    var d = document.getElementById(id); if (!d) return;
    if (!termsOpen()) { TERMS.prompt(); return; }
    if (!canWrite()) { toast(planEnded() ? "Your plan has ended. Choose a plan to add records again." : "Advisors can read everything but not change it.", true); return; }
    drawerReturn = from || document.activeElement;
    document.body.appendChild(d);   // out of the animated page, so it covers the whole window
    d.hidden = false; document.body.classList.add("drawer-open");
    var preType = from && from.getAttribute && from.getAttribute("data-type"), ts = preType && d.querySelector("#ev-type");
    if (ts) ts.value = preType;
    if (CAPTURE) CAPTURE.setTpl(d.querySelector("#f-evidence"), (from && from.getAttribute && from.getAttribute("data-tpl")) || (preType ? CAPTURE.tplForType(preType) : "") || "quick");
    var te = d.querySelector(".tpl-err"); if (te) te.remove();
    setTimeout(function () { var f = d.querySelector("input:not([type=file]),select,textarea"); if (f) f.focus(); }, 60);
  }
  function closeDrawer() {
    var d = document.querySelector(".drawer:not([hidden])"); if (!d) return;
    d.hidden = true; document.body.classList.remove("drawer-open");
    if (d.parentNode === document.body) d.remove();
    if (drawerReturn && drawerReturn.focus && document.contains(drawerReturn)) drawerReturn.focus();
  }

  function vEvidence() {
    var f = state.filters;
    var rows = state.evidence.filter(function (e) {
      return (f.project === "all" || e.project === f.project) && (f.type === "all" || e.type === f.type);
    }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    var projOpts = '<option value="all">All projects</option>' + options(state.projects, f.project, "id", "name");
    var typeOpts = '<option value="all">All types</option>' + options(TYPES, f.type);
    return '<section class="stack" aria-labelledby="h-main">' +
      pageHead("Records", "Records",
        "Test results, photos, emails and meeting notes. Each one belongs to a project and a person, and its date is locked when you file it.",
        '<button class="btn alt" type="button" data-act="drawer" data-target="dr-evidence" data-tpl="minutes">Write minutes</button>' +
        '<button class="btn" type="button" data-act="drawer" data-target="dr-evidence" data-needs-write>Add a record</button>',
        [plural(state.evidence.length, "record", "records"), state.evidence.filter(function (e) { return e.date.slice(0, 7) === TODAY.slice(0, 7); }).length + " added this month"]) +
      flashHtml() +
      '<section class="area stack-sm"><h2>All records</h2><div class="fields filters">' +
        '<div class="field"><label for="flt-project">Project</label><select id="flt-project" data-filter="project" data-fk="flt-project">' + projOpts + "</select></div>" +
        '<div class="field"><label for="flt-type">Record type</label><select id="flt-type" data-filter="type" data-fk="flt-type">' + typeOpts + "</select></div>" +
      "</div>" +
      tableTools("t-evidence", "Search records", plural(rows.length, "record", "records")) +
      '<div class="table-wrap"><table class="dt" id="t-evidence"><thead><tr><th data-sort="date">Date</th><th data-sort="text">Record</th><th data-sort="text">Type</th><th data-sort="text" class="c-proj">Project</th><th data-sort="text">Person</th><th data-sort="text" class="c-src">Source</th></tr></thead><tbody>' +
      (evidenceRows(rows) || '<tr><td colspan="6" class="muted">No records match these filters.</td></tr>') + "</tbody></table></div></section>" +
      drawerHtml("dr-evidence", "Add a record", evidenceForm()) +
      "</section>";
  }

  function viewWeek() { return state.viewWeek || WEEK_OF; }
  function weekOptions() {
    var out = [], from = yearStart(), w = WEEK_OF, floor = addDays(WEEK_OF, -56);
    if (from > floor) from = floor;
    for (var i = 0; i < 80 && (w >= from); i++, w = addDays(w, -7)) {
      var n = state.people.filter(function (p) { return (state.sub[w] || {})[p.id]; }).length;
      out.push('<option value="' + w + '"' + (w === viewWeek() ? " selected" : "") + ">" + longDate(w) + (w === WEEK_OF ? " (this week)" : n >= state.people.length && n ? " (submitted)" : n ? " (" + n + " of " + state.people.length + " submitted)" : " (not submitted)") + "</option>");
    }
    return out.join("");
  }
  function checkHtml(p) {
    var diff = weekTotal(viewWeek(), p.id) - p.payroll;
    if (Math.abs(diff) <= 1) return '<span class="pill good">Matches payroll</span>';
    return '<span class="pill crit">' + fmt(Math.abs(diff)) + " h " + (diff > 0 ? "over" : "under") + " payroll</span>";
  }

  function vTime() {
    var head = state.projects.map(function (pr) { return '<th class="r" title="' + esc(pr.name) + '">' + esc(pr.name) + "</th>"; }).join("");
    var vw = viewWeek(), grid = state.weeks[vw] || {}, isSub = state.people.some(function (p) { return (state.sub[vw] || {})[p.id]; });
    var rows = state.people.map(function (p) {
      var h = grid[p.id] || {};
      var cells = state.projects.concat([{id:"other", name:"Non-R&D work"}]).map(function (pr) {
        var id = "h-" + p.id + "-" + pr.id;
        return '<td class="r"><label class="sr" for="' + id + '">' + esc(p.name) + ", hours on " + esc(pr.name) + '</label><input id="' + id + '" type="number" min="0" max="80" step="0.5" inputmode="decimal" value="' + esc(h[pr.id] || 0) + '" data-hours="' + p.id + "|" + pr.id + '"></td>';
      }).join("");
      return "<tr><td><strong>" + esc(p.name) + '</strong><br><span class="small muted">' + esc(p.role) + "</span></td>" + cells +
        '<td class="r num"><strong id="tot-' + p.id + '">' + fmt(weekTotal(vw, p.id)) + "</strong></td>" +
        '<td class="r num">' + fmt(p.payroll) + '</td><td id="chk-' + p.id + '">' + checkHtml(p) + "</td></tr>";
    }).join("");

    var c = completion(), wkRd = 0;
    state.people.forEach(function (p) { state.projects.forEach(function (pr) { wkRd += Number((grid[p.id] || {})[pr.id]) || 0; }); });
    // History covers the 8 weeks before the current one.
    var wkIso = pastWeeks(8), weeks = wkIso.map(function (d) { return MONTHS[Number(d.slice(5, 7)) - 1] + " " + Number(d.slice(8, 10)); });
    var strip = '<span></span>' + weeks.map(function (w) {
      return '<span class="small muted mono" style="writing-mode:vertical-rl;transform:rotate(180deg);height:52px;line-height:20px">' + w + "</span>";
    }).join("") + '<span class="small muted">Done</span>';
    state.people.forEach(function (p) {
      var hist = state.history[p.id] || [];
      var done = hist.reduce(function (s, v) { return s + v; }, 0);
      strip += "<span>" + esc(p.name) + "</span>" + hist.map(function (v, i) {
        return '<span class="sq' + (v ? "" : " miss") + '" role="img" aria-label="' + esc(p.name) + ", week of " + longDate(wkIso[i]) + ": " + (v ? "completed" : "missed") + '"></span>';
      }).join("") + '<span class="num">' + done + "/8</span>";
    });

    return '<section class="stack" aria-labelledby="h-main">' +
      pageHead("", "Timesheets", "Each Monday, everyone splits last week’s hours by project. It takes about two minutes. We check the totals against payroll.", "", ["Week of " + longDate(vw), '<span id="wk-total">' + fmt(wkRd) + "</span> R&amp;D hours", c.pct + "% of the last 8 weeks done"]) +
      flashHtml() +
      '<section class="area stack-sm"><h2>' + (vw === WEEK_OF ? "Hours this week" : "Hours for the week of " + longDate(vw)) + "</h2>" +
      '<div class="field wk-pick"><label for="wk">Week starting Monday</label><select id="wk" data-week data-fk="wk">' + weekOptions() + '</select><p class="hint">Missed a week? Choose it here and fill it in.</p></div>' +
      (isSub ? '<p class="flash">This week is submitted. Edits now show as changes on the record.</p>' : "") +
      '<div class="table-wrap time"><table><thead><tr><th>Person</th>' + head + '<th class="r">Non-R&amp;D</th><th class="r">Total h</th><th class="r">Payroll h</th><th>Check</th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
      '<div class="row"><button class="btn" type="button" data-act="submit-week" data-fk="submit-week">' + (isSub ? "Submit changes" : "Submit week") + "</button></div></section>" +
      '<div class="card stack-sm"><div class="row between"><h2>The last 8 weeks</h2><span class="pill ' + (c.pct >= 80 ? "good" : "warn") + '">' + c.pct + "% done, target 80%</span></div>" +
      '<div class="legend"><span><span class="sq"></span>Completed</span><span><span class="sq miss"></span>Missed</span></div>' +
      '<div style="overflow-x:auto"><div class="strip">' + strip + "</div></div></div>" +
      "</section>";
  }

  function vFunding() {
    var rc = recordCounts();
    var recs = state.records.map(function (r) {
      var pill = r.status === "ok" ? '<span class="pill good">On file</span>' :
                 r.status === "pending" ? '<span class="pill quiet">Not yet due</span>' :
                 '<span class="pill crit">Missing</span>';
      return '<li><div class="rl"><span>' + esc(r.label) + "</span>" + (r.note ? '<span class="small muted">' + esc(r.note) + "</span>" : "") + "</div>" +
        '<div class="row">' + pill + (r.status !== "ok" ? '<button class="btn small alt" type="button" data-act="add-record" data-id="' + r.id + '" data-fk="rec-' + r.id + '">Mark as added</button>' :
          '<button class="btn small alt" type="button" data-act="undo-record" data-id="' + r.id + '" data-fk="rec-' + r.id + '" aria-label="Mark as missing: ' + esc(r.label) + '">Mark as missing</button>') + "</div></li>";
    }).join("");
    var fund = state.funding.map(function (g) {
      return "<tr><td>" + esc(g.program) + (g.period ? '<br><span class="small muted">' + esc(g.period) + "</span>" : "") + '</td><td class="r num">' + money.format(g.amount) + "</td>" + (canManage() ? '<td><button class="btn small alt" type="button" data-act="remove-grant" data-id="' + esc(g.id) + '" aria-label="Remove ' + esc(g.program) + '">Remove</button></td>' : "") + "</tr>";
    }).join("");
    return '<section class="stack" aria-labelledby="h-main">' +
      pageHead("", "Costs and grants", "The paperwork behind your costs, and every grant you receive. Grants reduce what you can claim, so your advisor needs to see them.", "", [rc.ok + " of " + state.records.length + " cost records on file", money.format(fundingTotal()) + " in grants and subsidies"]) +
      flashHtml() +
      '<div class="grid2">' +
        '<div class="card stack-sm"><h2>Cost records</h2><ul class="records">' + recs + "</ul>" +
          '<form class="form" id="f-cost" novalidate><h3>Add a cost record to track</h3><div class="field"><label for="cr-label">What is it?</label><input id="cr-label" name="label" maxlength="120" placeholder="For example: Signed contract, test lab" data-fk="cr-label"></div>' +
          '<div class="row"><button class="btn" type="submit" data-fk="cr-add">Add to the list</button></div></form></div>' +
        '<div class="card stack-sm"><div class="row between"><h2>Grants and subsidies</h2><span class="stamp">' + money.format(fundingTotal()) + " total</span></div>" +
          '<div class="table-wrap"><table><thead><tr><th>Program and period</th><th class="r">Amount</th>' + (canManage() ? '<th><span class="sr">Remove</span></th>' : "") + '</tr></thead><tbody>' +
          (fund || '<tr><td colspan="3" class="muted">No grants or subsidies yet.</td></tr>') + "</tbody></table></div>" +
          '<form class="form" id="f-funding" novalidate><h3>Add a grant or subsidy</h3><div class="fields">' +
            '<div class="field"><label for="fd-program">Program</label><input id="fd-program" name="program" maxlength="120" list="programs" placeholder="Manitoba IGP grant" data-fk="fd-program">' +
            '<datalist id="programs"><option value="Manitoba IGP grant"></option><option value="YESP wage subsidy"></option><option value="NRC IRAP contribution"></option><option value="Mitacs internship"></option></datalist></div>' +
            '<div class="field"><label for="fd-amount">Amount (CAD)</label><input id="fd-amount" name="amount" type="number" min="0" step="100" inputmode="numeric"></div>' +
            '<div class="field"><label for="fd-period">Period</label><input id="fd-period" name="period" placeholder="Jan to Jun 2026"></div>' +
          '</div><div class="row"><button class="btn" type="submit" data-fk="fd-add">Add funding</button></div></form>' +
        "</div>" +
      "</div></section>";
  }

  function vGaps() {
    var g = gaps();
    var list = g.map(gapItem).join("");
    return '<section class="stack" aria-labelledby="h-main">' +
      pageHead("", "To do", "We compare your records with what CRA asks for. Start at the top.", "", [g.length ? plural(g.length, "thing", "things") + " to do" : "Nothing to do", g.filter(function (x) { return x.sev === "high"; }).length + " urgent"]) +
      flashHtml() +
      '<section class="area stack-sm"><h2>Most urgent first</h2><div id="gap-list">' + (g.length ? '<ul class="gaps">' + list + "</ul>" : '<p class="flash">Nothing to do. Your binder is ready. <a href="#export">Open the binder</a></p>') + "</div></section>" +
      '<div class="card stack-sm"><h2>Reminders</h2><label for="threshold">Remind us when an active project has no new record for <span id="thr-out" class="num">' + state.threshold + "</span> days</label>" +
      '<input id="threshold" type="range" min="15" max="90" step="5" value="' + state.threshold + '" data-fk="threshold"><p class="hint">A shorter time gives you earlier reminders.</p></div>' +
      "</section>";
  }

  function yearRecords() { return state.evidence.filter(function (e) { return e.date >= yearStart() && e.date <= yearEnd(); }); }
  function yearWeeks() {
    var n = 0; Object.keys(state.sub || {}).forEach(function (w) { if (w >= yearStart() && w <= yearEnd()) n += Object.keys(state.sub[w]).length; });
    return plural(n, "weekly timesheet", "weekly timesheets");
  }
  function indexText() {
    var rc = recordCounts(), g = gaps(), c = completion();
    return [
      YEAR + " SR&ED Binder" + (MODE === "demo" ? " (sample)" : ""),
      (company().legal_name || ORG_NAME) + (company().business_number ? " · BN " + company().business_number : ""),
      "Prepared " + TODAY,
      "",
      "00 Cover and index: " + plural(g.length, "missing item", "missing items") + " listed",
      "01 Projects: " + plural(state.projects.length, "project sheet", "project sheets"),
      "02 People and time: " + plural(state.people.length, "person", "people") + ", " + yearWeeks(),
      "03 Records: " + plural(yearRecords().length, "record", "records") + " this tax year, by project and date",
      "04 Cost records: " + rc.ok + " of " + state.records.length + " on file",
      "05 Grants and subsidies: " + plural(state.funding.length, "entry", "entries") + ", " + money.format(fundingTotal()) + " total",
      "06 Equipment: " + plural(((state.pkg || {}).equip || []).length, "item", "items"),
      "07 Claim package worksheet",
      "",
      "This binder organizes records. It does not decide whether work qualifies for SR&ED."
    ].join("\n");
  }

  function vExport() {
    var rc = recordCounts(), g = gaps(), c = completion();
    var secs = [
      ["00", "Cover and index", g.length ? plural(g.length, "missing item", "missing items") + " listed on the cover" : "Nothing missing", g.length ? "warn" : "good", g.length ? "Items missing" : "Ready"],
      ["01", "Projects", plural(state.projects.length, "project sheet", "project sheets") + ", one per project", state.projects.length && state.projects.every(function (p) { return answered(p) === 4; }) ? "good" : "warn", !state.projects.length ? "None yet" : state.projects.every(function (p) { return answered(p) === 4; }) ? "Complete" : "Incomplete"],
      ["02", "People and time", plural(state.people.length, "person", "people") + ", " + yearWeeks(), c.pct >= 80 ? "good" : "warn", c.pct + "% of the last 8 weeks"],
      ["03", "Records", plural(yearRecords().length, "record", "records") + " this tax year, by project and date", yearRecords().length ? "good" : "warn", yearRecords().length ? "Locked" : "None yet"],
      ["04", "Cost records", rc.ok + " of " + state.records.length + " on file" + (rc.pending ? ", " + rc.pending + " not yet due" : ""), rc.missing ? "crit" : "good", rc.missing ? rc.missing + " missing" : "Complete"],
      ["05", "Grants and subsidies", plural(state.funding.length, "entry", "entries") + ", " + money.format(fundingTotal()) + " total", "good", state.funding.length ? "Logged" : "None"],
      ["06", "Equipment", plural(((state.pkg || {}).equip || []).length, "item", "items") + " in the register", "good", ((state.pkg || {}).equip || []).length ? "Listed" : "None"],
      ["07", "Claim package worksheet", "Laid out like Form T661", "good", "Included"]
    ];
    var items = secs.map(function (s) {
      return '<li><div class="bd-what"><b>' + esc(s[1]) + '</b><span class="small muted">' + esc(s[2]) + '</span></div><span class="pill ' + s[3] + '">' + esc(s[4]) + "</span>" +
        '<span class="bd-tab' + (s[3] === "good" ? "" : " open") + '" aria-hidden="true">' + s[0] + "</span></li>";
    }).join("");
    var copyMsg = state.copied === "ok" ? '<span class="hint" role="status">Index copied.</span>' :
                  state.copied === "fail" ? '<span class="hint" role="status">Copy is not available here. Select the text below instead.</span>' : "";
    return '<section class="stack" aria-labelledby="h-main">' +
      pageHead("", "Binder", "Everything on file for the year, in the order a CRA reviewer reads it. Anything missing is listed on the cover.", "", ["Tax year " + YEAR, g.length ? plural(g.length, "thing", "things") + " still missing" : "Ready to hand over"]) +
      flashHtml() +
      '<section class="bd area" aria-label="' + YEAR + ' SR&amp;ED binder">' +
        '<div class="bd-cover"><div class="bd-spine"><b>' + YEAR + ' SR&amp;ED binder</b><span>' + esc(company().legal_name || ORG_NAME) + "</span></div>" +
          '<span class="bd-ring" style="top:22%"></span><span class="bd-ring" style="top:50%"></span><span class="bd-ring" style="top:78%"></span></div>' +
        '<div class="bd-pages"><div class="bd-ph"><h2>Index</h2><span class="small muted">' + (company().business_number ? "BN " + esc(company().business_number) + " &middot; " : "") + longDate(yearStart()) + " to " + longDate(yearEnd()) + "</span></div>" +
          '<ol class="bd-secs">' + items + "</ol></div></section>" +
      (GUIDE && !GUIDE.allows("export") ? GUIDE.upsell("Build and hand over the binder", "Your records are all here and stay safe. The indexed binder for your advisor or CRA is part of Growth and Scale. You can download the records themselves on any plan, below.") : BINDER ? BINDER.binderCard() : "") +
      (BINDER ? BINDER.recordsCard() : "") +
      '<section class="area stack-sm"><div class="row between"><h2>Index as text</h2><button class="btn alt small" type="button" data-act="copy" data-fk="copy">Copy index text</button></div>' + copyMsg + ' <pre class="index" aria-label="Binder index text">' + esc(indexText()) + "</pre></section>" +
      '<p class="hint">The portal organizes your records. Your accountant or SR&amp;ED advisor decides what to claim.</p>' +
      "</section>";
  }

  var VIEWS = {overview:vOverview, projects:vProjects, evidence:vEvidence, time:vTime, funding:vFunding, gaps:vGaps, export:vExport,
    team:function () { return vTeam(); }, companies:function () { return vCompanies(); }, project: vProject, company: function () { return vCompany(); }};

  /* ---------- plan and learn sections (assets/guide.js) ---------- */
  var GUIDE = window.SRED_GUIDE ? window.SRED_GUIDE({
    esc: esc, icon: icon, money: money, longDate: longDate,
    get today() { return localISO(new Date()); },      // program deadlines are real dates, also in the sample
    fundingTotal: function () { return fundingTotal(); },
    render: function () { render(); },
    toast: function (t, bad) { toast(t, bad); },
    get mode() { return MODE; },
    get orgId() { return orgId; },
    get billing() { return billing; },
    get role() { return ROLE; },
    company: function () { return state && state.company; },
    usageHtml: function () { return usageHtml(); },
    nearLimits: function () { return nearLimits(); },
    openOnboard: function () { openOnboard(); },
    fetchGuides: function () { return sb ? sb.from("funding_guides").select("slug,title,kind,body,checked_on").order("sort") : Promise.resolve({data: []}); },
    get canManage() { return canManage(); },
    stripe: (window.SRED_CONFIG || {}).stripe || {}
  }) : null;
  var CLAIM = window.SRED_CLAIM ? window.SRED_CLAIM({
    pageHead: function (a, b, c, d, e) { return pageHead(a, b, c, d, e); }, esc: esc, icon: icon, money: money, longDate: longDate, plural: plural, days: days, addDays: addDays, addMonths: addMonthsCRA,
    get today() { return TODAY; }, get state() { return state; }, get mode() { return MODE; },
    get canWrite() { return canWrite() && termsOpen(); }, get canManage() { return canManage() && termsOpen(); }, get orgName() { return companyName(); },
    yearEnd: yearEnd, yearStart: yearStart, claimDue: claimDue, completion: completion, fields: FIELDS, lastEvidence: lastEvidence,
    setYearEnd: function (iso, sbd) { changeYear(iso, sbd); render(); },
    setCheck: function (item, v, ye) { if (item === "filed") state.filed[ye] = v; else state.checklist[item] = v; persist.check(item, v, ye); },
    render: function () { render(); }, toast: function (t, b) { toast(t, b); }
  }) : null;
  if (CLAIM) {
    var at = NAV.findIndex(function (n) { return n[0] === "export"; });
    CLAIM.nav.forEach(function (n, i) { NAV.splice(at + i, 0, n); ROUTES.push(n[0]); });
    Object.keys(CLAIM.icons).forEach(function (k) { NAV_ICON[k] = CLAIM.icons[k]; });
    Object.keys(CLAIM.views).forEach(function (k) { VIEWS[k] = CLAIM.views[k]; });
  }
  /* ---------- claim package, equipment, pre-claim approval (assets/package.js) ---------- */
  var PROV_FORM = {MB: "Manitoba: Schedule 380", BC: "British Columbia: Form T666", AB: "Alberta: Schedule 29 with the AT1 return", NB: "New Brunswick: Schedule 360", NS: "Nova Scotia: Schedule 340", NL: "Newfoundland and Labrador: Schedule 301", YT: "Yukon: Schedule 442", PE: "No provincial R&D credit in PEI", NT: "No territorial R&D credit", NU: "No territorial R&D credit"};
  var PACKAGE = window.SRED_PACKAGE ? window.SRED_PACKAGE({
    esc: esc, icon: icon, money: money, fmt: fmt, longDate: longDate, plural: plural, addDays: addDays, addMonths: addMonthsCRA, yearEnd: yearEnd, yearStart: yearStart, claimDue: claimDue, fundingTotal: fundingTotal,
    get state() { return state; }, get mode() { return MODE; }, get today() { return TODAY; }, get orgName() { return companyName(); }, get canWrite() { return canWrite() && termsOpen(); },
    yearHours: yearHours, company: company, projName: function (id) { return project(id).name; }, provForm: function () { return PROV_FORM[company().province] || "Your advisor confirms the form for your province"; },
    pageHead: pageHead, allows: function (f) { return !GUIDE || GUIDE.allows(f); }, upsell: function (a, b) { return GUIDE ? GUIDE.upsell(a, b) : ""; },
    fillEstimate: function (o) { if (GUIDE) GUIDE.fillEstimate(o); }, setTab: function (t) { nextTab = t; }, printPackage: function () { if (BINDER) BINDER.printDoc("Claim package, " + companyName(), "<h1>Claim package</h1><p><b>" + esc(company().legal_name || companyName()) + "</b>, tax year " + longDate(yearStart()) + " to " + longDate(yearEnd()) + "</p>" + BINDER.packageHtml()); },
    savePkg: function () { persist.pkg(); }, render: function () { render(); }, toast: function (t, b) { toast(t, b); }
  }) : null;
  /* A new tax year starts with a clean checklist and no costs, and keeps what carries over: contacts,
     equipment, project details. The old year stays as it was: change the year end back to see it. */
  function changeYear(iso, sbd) {
    var old = yearEnd(), far = Math.abs(days(old, iso)) >= 300;
    if (far) {
      var ys = state.years || (state.years = {});
      ys[old] = {checklist: state.checklist, pkg: state.pkg};
      var was = ys[iso] || {};
      state.checklist = was.checklist || {};
      state.pkg = was.pkg || (PACKAGE ? PACKAGE.nextYear(state.pkg) : {});
    }
    state.yearEnd = iso; state.sbd = sbd; YEAR = iso.slice(0, 4); state.viewWeek = null;
    persist.yearEnd(iso, sbd);
    if (!far && iso !== old && MODE === "live") {      // a corrected date: the year's answers move with it
      Object.keys(state.checklist).forEach(function (k) { persist.check(k, state.checklist[k], iso); });
      if (state.pkgOk && Object.keys(state.pkg || {}).length) persist.pkg();
    }
    if (far) {
      run("pkg");
      toast("Tax year ending " + longDate(iso) + ". Costs and the checklist are kept separately for each year.");
      if (MODE === "live") {
        var st = state, org = orgId;
        readPkg(org, iso).then(function (got) {
          if (state !== st || orgId !== org || yearEnd() !== iso) return;
          st.pkgOk = got.ok; st.pkgYear = iso; if (got.data) st.pkg = got.data; render();
        });
      }
    }
  }
  var nextTab = "";
  if (PACKAGE) {
    var putNav = function (key, before, after) {
      var i = NAV.findIndex(function (n) { return n[0] === (before || after); });
      NAV.splice(i < 0 ? NAV.length : before ? i : i + 1, 0, PACKAGE.nav[key]); ROUTES.push(key); NAV_ICON[key] = PACKAGE.icons[key]; VIEWS[key] = PACKAGE.views[key];
    };
    putNav("equipment", null, "funding"); putNav("package", "export", null);
    state.pkg = PACKAGE.sample();
  }
  var HELP = window.SRED_HELP ? window.SRED_HELP({
    esc: esc, icon: icon, get route() { return route; },
    paid: function () { return GUIDE && GUIDE.paid ? GUIDE.paid() : true; },
    locked: function () { return !termsOpen(); },
    planBtn: function (l, a) { return GUIDE ? GUIDE.planBtn(l, a) : ""; },
    canGo: function (go) { return ROUTES.indexOf(go) >= 0; },
    training: (window.SRED_CONFIG || {}).training || {}
  }) : null;
  if (GUIDE) {
    GUIDE.nav.forEach(function (n) { NAV.push(n); ROUTES.push(n[0]); });
    Object.keys(GUIDE.icons).forEach(function (k) { NAV_ICON[k] = GUIDE.icons[k]; });
    Object.keys(GUIDE.groups).forEach(function (k) { NAV_GROUP[k] = GUIDE.groups[k]; });
    var pAt = NAV.findIndex(function (n) { return n[0] === "plans"; });
    NAV.splice(pAt < 0 ? NAV.length : pAt, 0, ["company", "16", "Company profile"]); ROUTES.push("company");
    NAV_ICON.company = "buildings"; NAV_GROUP.company = "Account"; delete NAV_GROUP.plans;
    Object.keys(GUIDE.views).forEach(function (k) { VIEWS[k] = GUIDE.views[k]; });
    if (PACKAGE) putNav("approval", null, "eligibility");
  }

  /* ---------- evidence boxes and CRA review prep (assets/records.js) ---------- */
  var RECORDS = window.SRED_RECORDS ? window.SRED_RECORDS({
    esc: esc, icon: icon, longDate: longDate, plural: plural, fmt: fmt,
    yearHours: yearHours, get weekOf() { return WEEK_OF; }, get today() { return TODAY; }, get state() { return state; }, get orgId() { return orgId; },
    completion: function () { return completion(); }, pageHead: function (a, b, c, d, e) { return pageHead(a, b, c, d, e); },
    render: function () { render(); }, toast: function (t, b) { toast(t, b); }
  }) : null;
  if (RECORDS) {
    RECORDS.types.forEach(function (t) { if (TYPES.indexOf(t) < 0) TYPES.push(t); });
    var rAt = NAV.findIndex(function (n) { return n[0] === "export"; });
    RECORDS.nav.forEach(function (n, i) { NAV.splice(rAt + i, 0, n); ROUTES.push(n[0]); });
    Object.keys(RECORDS.icons).forEach(function (k) { NAV_ICON[k] = RECORDS.icons[k]; });
    Object.keys(RECORDS.views).forEach(function (k) { VIEWS[k] = RECORDS.views[k]; });
  }

  /* ---------- email inbox and record forms (assets/capture.js) ---------- */
  var CAPTURE = window.SRED_CAPTURE ? window.SRED_CAPTURE({
    mark: mark,
    esc: esc, icon: icon, longDate: longDate, pageHead: function (a, b, c, d, e) { return pageHead(a, b, c, d, e); }, flashHtml: function () { return flashHtml(); },
    get state() { return state; }, get mode() { return MODE; }, get today() { return TODAY; }, get orgId() { return orgId; }, get sb() { return sb; }, get route() { return route; },
    companyName: function () { return companyName(); }, render: function (f) { render(f); }, toast: function (t, b) { toast(t, b); }, uuid: function () { return uuid(); }, lockIcon: ICON_LOCK,
    suggestProject: function (t) { return suggestProject(t); }, boxOf: function (t) { return RECORDS && RECORDS.boxOf ? RECORDS.boxOf(t) : ""; },
    fileRecord: function (rec, o) { fileRecord(rec, o); }
  }) : null;
  if (CAPTURE) {
    var cAt = NAV.findIndex(function (n) { return n[0] === "evidence"; });
    NAV.splice(cAt + 1, 0, CAPTURE.nav); ROUTES.push(CAPTURE.nav[0]);
    NAV_ICON[CAPTURE.nav[0]] = CAPTURE.icon; VIEWS[CAPTURE.nav[0]] = CAPTURE.view;
  }
  function suggestProject(text) {
    text = String(text || "").toLowerCase();
    var kw = MODE === "live" ? liveKeywords() : KEYWORDS, hit = null;
    Object.keys(kw).some(function (pid) {
      var w = kw[pid].find(function (k) { return text.indexOf(k) >= 0; });
      if (w && state.projects.some(function (p) { return p.id === pid; })) { hit = pid; return true; }
      return false;
    });
    return hit;
  }
  function fileRecord(rec, o) {
    state.evidence.push(rec);
    persist.evidence(rec, null);
    state.flash = {text: "Filed \"" + rec.title + "\" under " + project(rec.project).name + ", dated " + longDate(rec.date) + "."};
    render();
  }

  /* ---------- binder, record download and change history (assets/binder.js) ---------- */
  var demoLog = [];
  function sampleLog() {
    var ago = function (d) { return d + "T15:" + String(10 + (d.charCodeAt(9) * 7) % 49) + ":00"; };
    return demoLog.concat(state.evidence.filter(function (e) { return !demoLog.some(function (x) { return x.new_row && x.new_row.id === e.id; }); }).map(function (e) {
      return {table_name: "evidence", action: "INSERT", who: person(e.person).name, changed_at: ago(e.date), new_row: {id: e.id, title: e.title}}; }).reverse());
  }
  function logDemo(table, action, now, was) {
    var top = demoLog[0];   // one entry while someone keeps typing in the same field
    if (action === "UPDATE" && top && top.table_name === table && top.action === action && top.key === now.id && Object.keys(was || {}).join() === top.fields) { top.new_row = Object.assign({}, top.new_row, now); return; }
    demoLog.unshift({table_name: table, action: action, who: "You (demo account)", changed_at: new Date().toISOString(), key: now && now.id, fields: Object.keys(was || {}).join(), new_row: action === "DELETE" ? null : now, old_row: action === "INSERT" ? null : Object.assign({}, now, was)});
  }
  var BINDER = window.SRED_BINDER ? window.SRED_BINDER({
    esc: esc, money: money, fmt: fmt, longDate: longDate, plural: plural, pageHead: function (a, b, c, d, e) { return pageHead(a, b, c, d, e); }, toast: function (t, b) { toast(t, b); }, render: function () { render(); },
    get state() { return state; }, get mode() { return MODE; }, get today() { return TODAY; }, get year() { return YEAR; }, get orgName() { return companyName(); }, get orgId() { return orgId; }, get sb() { return sb; }, get me() { return me; }, get route() { return route; },
    company: company, get coFields() { return CO_FIELDS; }, yearStart: yearStart, yearEnd: yearEnd, claimDue: claimDue, yearHours: yearHours, gaps: gaps, fundingTotal: fundingTotal,
    projName: function (id) { return id ? project(id).name : "No project"; }, personName: function (id) { return person(id).name; }, fileBytes: fileBytes, bytesText: bytesText,
    classify: function (e) { return PACKAGE ? PACKAGE.classify(e) : {t: "", line: ""}; }, packageRows: function () { return PACKAGE ? PACKAGE.rows() : []; }, packageCsv: function () { return PACKAGE ? PACKAGE.csv() : ""; },
    allows: function (f) { return !GUIDE || GUIDE.allows(f); }, upsell: function (a, b, c) { return GUIDE ? GUIDE.upsell(a, b, c) : ""; },
    demoLog: sampleLog, flush: function () { return flushSaves(); },
    fetchFile: async function (e) {
      var url = localFiles[e.id] && localFiles[e.id].url;
      if (!url && MODE === "live" && e.filePath) { var r = await sb.storage.from("evidence").createSignedUrl(e.filePath, 600); if (r.error) return null; url = r.data.signedUrl; }
      if (!url) return null;
      var f = await fetch(url); return f.ok ? f.blob() : null;
    }
  }) : null;
  if (BINDER) { NAV.push(BINDER.nav); ROUTES.push("history"); NAV_ICON.history = "clock"; VIEWS.history = BINDER.view; }

  /* ---------- terms of use, mandatory acceptance and the acceptance record (assets/terms.js) ---------- */
  var TERMS = window.SRED_TERMS ? window.SRED_TERMS({
    esc: esc, icon: icon, longDate: longDate, pageHead: function (a, b, c, d, e) { return pageHead(a, b, c, d, e); },
    get mode() { return MODE; }, get role() { return ROLE; }, get orgId() { return orgId; }, get me() { return me; }, get sb() { return sb; },
    get state() { return state; }, get route() { return route; }, companyName: function () { return companyName(); },
    render: function (f) { render(f); }, toast: function (t, b) { toast(t, b); },
    afterUnlock: function () { maybeWizard(); }
  }) : null;
  function termsOpen() { return !TERMS || TERMS.unlocked(); }
  if (TERMS) {
    NAV.push(TERMS.nav); ROUTES.push(TERMS.nav[0]);
    Object.keys(TERMS.icons).forEach(function (k) { NAV_ICON[k] = TERMS.icons[k]; });
    Object.keys(TERMS.views).forEach(function (k) { VIEWS[k] = TERMS.views[k]; });
  }

  /* ---------- portal guide: lessons on using the portal (assets/training.js) ---------- */
  var TRAINING = window.SRED_TRAINING ? window.SRED_TRAINING({
    esc: esc, icon: icon, get today() { return TODAY; }, get state() { return state; }, get orgId() { return orgId; },
    get reduced() { return reduced; }, pageHead: function (a, b, c, d, e) { return pageHead(a, b, c, d, e); },
    render: function () { render(); }, toast: function (t, b) { toast(t, b); }
  }) : null;
  if (TRAINING) {
    var gAt = NAV.findIndex(function (n) { return n[0] === "eligibility"; });
    NAV.splice(gAt < 0 ? NAV.length : gAt, 0, TRAINING.nav); ROUTES.push(TRAINING.nav[0]);
    NAV_ICON[TRAINING.nav[0]] = TRAINING.icon; VIEWS[TRAINING.nav[0]] = TRAINING.view;
    if (gAt >= 0 && NAV_GROUP.eligibility) { NAV_GROUP[TRAINING.nav[0]] = NAV_GROUP.eligibility; delete NAV_GROUP.eligibility; }
  }

  /* ---------- render ---------- */
  var nav = document.getElementById("nav");
  var app = document.getElementById("app");

  // The menu, in the order people use it. Pages that belong together share one entry
  // and show as tabs at the top of the page. A page not listed here gets its own entry at the end.
  var MENU = [
    ["Daily work", [["Overview", "squares-four", ["overview"]], ["Projects", "folder-simple", ["projects"]], ["Records", "files", ["evidence", "inbox"]], ["Timesheets", "clock", ["time"]], ["Costs", "receipt", ["funding", "equipment"]]]],
    ["Your claim", [["To do", "list-checks", ["gaps"]], ["Deadlines", "calendar-blank", ["deadlines", "approval"]], ["Claim file", "clipboard-text", ["strength", "package", "export"]], ["CRA review", "shield-check", ["review"]]]],
    ["Learn", [["SR&ED guide", "book-open-text", ["learn", "eligibility", "claimable", "programs"]], ["Portal guide", "graduation-cap", ["portal-guide"]]]],
    ["Account", [["All companies", "buildings", ["companies"]], ["Company", "buildings", ["company", "team", "plans", "history", "terms"]]]]
  ];
  function menuGroups() {
    var by = {}, used = {};
    NAV.forEach(function (n) { by[n[0]] = n; });
    var out = MENU.map(function (g) {
      return {label: g[0], items: g[1].map(function (m) {
        return {label: m[0], icon: m[1], pages: m[2].filter(function (k) { used[k] = 1; return by[k]; }).map(function (k) { return by[k]; })};
      }).filter(function (m) { return m.pages.length; })};
    });
    NAV.forEach(function (n) { if (!used[n[0]]) out[out.length - 1].items.push({label: n[2], icon: "file-text", pages: [n]}); });
    return out.filter(function (g) { return g.items.length; });
  }
  function isLocked(k) { return !!((GUIDE && GUIDE.locked && GUIDE.locked(k)) || (PACKAGE && PACKAGE.locked(k))); }
  function lockHtml(k) { return isLocked(k) ? '<span class="tab-lock" title="Growth and Scale plans">' + icon("lock-simple") + '<span class="sr">Included in Growth and Scale</span></span>' : ""; }
  var TAB_ICON = {evidence: "files", inbox: "envelope", funding: "receipt", equipment: "flask", deadlines: "calendar-blank", approval: "seal-check", strength: "gauge", package: "clipboard-text", export: "books",
    learn: "book-open-text", eligibility: "scales", claimable: "check-circle", programs: "hand-coins", company: "buildings", team: "users", plans: "credit-card", history: "clock", terms: "scroll"};
  // Tabs for pages that share a menu entry, placed under the page title.
  function pageTabs() {
    var fam = null;
    menuGroups().forEach(function (g) { g.items.forEach(function (m) { if (m.pages.length > 1 && m.pages.some(function (p) { return p[0] === route; })) fam = m; }); });
    var h1 = document.getElementById("h-main"); if (!h1) return;
    var head = h1.closest(".page-head");
    if (!head) { head = h1.parentElement; if (head.classList.contains("stack-sm")) head.classList.add("page-head"); }
    if (!fam || !head.classList.contains("page-head")) return;
    var ib = CAPTURE ? CAPTURE.newCount() : 0;
    head.insertAdjacentHTML("afterend", '<nav class="xtabs tabs-' + fam.pages.length + '" aria-label="' + esc(fam.label) + '">' + fam.pages.map(function (p) {
      return '<a class="xtab" href="#' + p[0] + '"' + (p[0] === route ? ' aria-current="page"' : "") + ">" + solid(TAB_ICON[p[0]]) + "<span>" + esc(p[2]) + "</span>" + (p[0] === "inbox" && ib ? '<span class="count" aria-label="' + plural(ib, "email", "emails") + ' to review">' + ib + "</span>" : "") + lockHtml(p[0]) + "</a>";
    }).join("") + "</nav>");
  }
  function quickOpen(kind) {
    var map = {file: ["dr-evidence", "evidence", "quick"], minutes: ["dr-evidence", "evidence", "minutes"], experiment: ["dr-evidence", "evidence", "experiment"], project: ["dr-project", "projects", ""]};
    var m = map[kind]; if (!m) return;
    if (!termsOpen()) { TERMS.prompt(); return; }
    if (mqNarrow.matches) setSide(false);
    var go = function () {
      if (!document.getElementById(m[0])) return false;
      openDrawer(m[0], app.querySelector('[data-act="drawer"][data-target="' + m[0] + '"]'));
      if (m[2] && CAPTURE) CAPTURE.setTpl(document.getElementById("f-evidence"), m[2]);
      return true;
    };
    if (!go()) { location.hash = m[1]; setTimeout(go, 480); }
  }
  document.addEventListener("click", function (e) {
    var q = e.target.closest && e.target.closest("[data-q]");
    if (q) { e.preventDefault(); quickOpen(q.getAttribute("data-q")); return; }
  });
  function renderNav() {
    var n = gaps().length, ib = CAPTURE ? CAPTURE.newCount() : 0;
    var badge = function (num, label) { return num ? '<span class="count" aria-label="' + label + '">' + num + "</span>" : ""; };
    nav.innerHTML = menuGroups().map(function (g, i) {
      return '<div class="mg" role="group" aria-labelledby="mg-' + i + '"><p class="mg-l" id="mg-' + i + '">' + esc(g.label) + "</p>" + g.items.map(function (m) {
        var k = m.pages[0][0], on = m.pages.some(function (p) { return p[0] === route; }) || (route === "project" && k === "projects");
        return '<a class="tab" href="#' + k + '"' + (on ? ' aria-current="page"' : "") + ">" + solid(m.icon) + '<span class="tab-label">' + esc(m.label) + "</span>" +
          (k === "gaps" ? badge(n, plural(n, "thing", "things") + " to do") : k === "evidence" ? badge(ib, plural(ib, "email", "emails") + " to review") : "") + "</a>";
      }).join("") + "</div>";
    }).join("");
    var cur = NAV.find(function (x) { return x[0] === route; });
    var cp = document.getElementById("crumbPage"), co = document.getElementById("crumbOrg");
    if (cp) cp.textContent = route === "project" ? (state.projects.find(function (p) { return p.id === curProject; }) || {name: "Project"}).name : cur ? cur[2] : route === "accept" ? "Terms acceptance" : "";
    if (co) co.textContent = ORG_NAME.replace(" (sample)", "");
    var chips = document.getElementById("topChips");
    if (chips) chips.innerHTML = '<span class="chip">' + icon("calendar-blank") + "Tax year " + YEAR + "</span>" +
      '<span class="chip strong" title="SR&amp;ED reporting deadline: 18 months after the year end">' + icon("clock") + "Claim due " + longDate(claimDue()) + "</span>";
    if (typeof updateBell === "function") updateBell();
    var mv = document.querySelector("#sideMeta .avatar"), mb = document.getElementById("meIni");
    if (mb) mb.textContent = mv ? mv.textContent : "";
    var gd = document.getElementById("greetDate"), gt = document.getElementById("greetTitle"), uc = document.getElementById("userChip");
    if (gd) gd.textContent = longDate(TODAY);
    if (gt) gt.textContent = companyName();
    if (uc) {
      var uname = MODE === "live" && me ? (me.full_name || me.email || "") : "Demo account";
      var urole = {kv: "KV admin", admin: "Company admin", staff: "Staff", advisor: "Advisor"}[ROLE] || "";
      uc.innerHTML = '<span class="avatar" aria-hidden="true">' + esc((uname || "?").charAt(0).toUpperCase()) + '</span><span class="uc-t"><b>' + esc(uname) + "</b><span>" + esc(urole) + "</span></span>";
    }
    var so = document.getElementById("sideOrg");
    if (so && (MODE === "demo" || (orgId && myOrgs.length <= 1 && ROLE !== "kv"))) so.innerHTML = orgCardHtml();
  }

  // On a computer the white panel scrolls inside the frame; on a phone the page itself scrolls.
  var mainCol = document.querySelector(".main-col");
  function pageTop(smooth) { var o = {top: 0, behavior: smooth ? "smooth" : "auto"}; mainCol.scrollTo(o); window.scrollTo(o); }
  // Tabs and switches: remember where the raised pill was, then slide it to the new choice.
  function tabSpots() {
    var out = {};
    [].forEach.call(app.querySelectorAll(".xtabs, .ptabs, .seg, .cp-pick"), function (g) {
      var on = g.querySelector('.on, [aria-current="page"]');
      if (on) out[g.className + "|" + (g.getAttribute("aria-label") || "") + "|" + g.children.length] = {x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, el: on};
    });
    return out;
  }
  function slideTabs(before) {
    if (reduced || !Element.prototype.animate) return;
    var now = tabSpots();
    Object.keys(now).forEach(function (k) {
      var a = before[k], b = now[k];
      if (!a || !a.w || !b.w || (a.x === b.x && a.y === b.y)) return;
      try {
        b.el.animate([{transform: "translate(" + (a.x - b.x) + "px," + (a.y - b.y) + "px)", width: a.w + "px"}, {transform: "none", width: b.w + "px"}],
          {duration: 260, easing: "cubic-bezier(.3,.8,.3,1)", pseudoElement: "::before"});
      } catch (e) { /* older browsers: the pill simply appears */ }
    });
  }
  function render(moveFocus) {
    var fk = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute("data-fk");
    renderNav();
    document.body.classList.remove("drawer-open");
    [].forEach.call(document.querySelectorAll("body > .drawer"), function (d) { d.remove(); });
    var before = tabSpots();
    app.innerHTML = (TERMS ? TERMS.bar() : "") + VIEWS[route]();
    pageTabs();
    slideTabs(before);
    enhanceTables();
    applyPermissions();
    motion(!!moveFocus || firstAnim);
    firstAnim = false;
    if (moveFocus) {
      try { app.focus({preventScroll: true}); } catch (e) { app.focus(); }
      pageTop();
    } else if (fk) {
      var el = app.querySelector('[data-fk="' + fk + '"]') || document.querySelector('[data-fk="' + fk + '"]');
      if (el) el.focus();
    }
  }

  function routeFromHash() {
    var h = (location.hash || "").replace("#", "");
    if (MODE === "live" && !orgId) return "companies";
    var m = /^project\/([\w-]+)$/.exec(h);
    if (m) { if (curProject !== m[1]) state.ptab = "overview"; if (nextTab) { state.ptab = nextTab; nextTab = ""; } curProject = m[1]; return "project"; }
    if (h === "accept" && TERMS) return "accept";
    return ROUTES.indexOf(h) >= 0 ? h : "overview";
  }

  window.addEventListener("hashchange", function () {
    var go = function () { route = routeFromHash(); state.copied = ""; if (state.flash && state.flash.keep) state.flash.keep = false; else state.flash = null; render(true); };
    go();
  });

  /* ---------- events ---------- */
  document.addEventListener("click", function (e) {
    var da = e.target.closest && e.target.closest("[data-act]");
    if (da) {
      var dact = da.getAttribute("data-act");
      if (dact === "drawer") { openDrawer(da.getAttribute("data-target"), da); return; }
      if (dact === "drawer-close") { closeDrawer(); return; }
      if (dact === "ptab") { state.ptab = da.getAttribute("data-tab"); render(); var tb = app.querySelector(".ptab.on"); if (tb) tb.focus(); var pbd = app.querySelector(".ptab-body"); if (pbd && !reduced) pbd.classList.add("tabin"); return; }
      if (dact === "dt-sort") {
        var tid = da.getAttribute("data-table"), col = Number(da.getAttribute("data-col")), st = dtState[tid] || (dtState[tid] = {});
        st.dir = st.col === col ? -(st.dir || 1) : 1; st.col = col;
        dtApply(document.getElementById(tid)); return;
      }
    }
    var wkA = e.target.closest("a[data-wk]"); if (wkA) state.viewWeek = wkA.getAttribute("data-wk") === WEEK_OF ? null : wkA.getAttribute("data-wk");
    var o = e.target.closest("[data-open]");
    if (o) state.open[o.getAttribute("data-open")] = true;

    var t = e.target.closest("[data-act]");
    if (!t) return;
    var act = t.getAttribute("data-act");

    if (act === "reset") {
      state = freshSample(); demoLog = []; if (PACKAGE) state.pkg = PACKAGE.sample();
      state.flash = {text: "Sample data restored."};
      render();
      return;
    }
    if (act === "use-suggest") {
      var sel = document.getElementById("ev-project");
      var sug = t.getAttribute("data-pid");
      if (sel && sug) sel.value = sug;
      return;
    }
    if (act === "submit-week") {
      var sw = viewWeek(), did = state.people.filter(function (p) { return weekTotal(sw, p.id) > 0; });
      if (!did.length) { toast("Enter some hours first, then submit the week.", true); return; }
      var none = state.people.filter(function (p) { return !weekTotal(sw, p.id); });
      if (!state.sub[sw]) state.sub[sw] = {};
      did.forEach(function (p) { state.sub[sw][p.id] = 1; });
      if (sw === WEEK_OF) state.weekSubmitted = true;
      syncHistory();
      persist.submitWeek(sw, did.map(function (p) { return p.id; }));
      var issues = did.filter(function (p) { return Math.abs(weekTotal(sw, p.id) - p.payroll) > 1; });
      state.flash = none.length ? {bad: true, text: "Submitted for " + plural(did.length, "person", "people") + ". No hours yet for " + none.map(function (p) { return p.name; }).join(", ") + "."} : issues.length ?
        {bad: true, text: "Submitted with " + plural(issues.length, "mismatch", "mismatches") + " against payroll. It stays on your to-do list until it’s fixed."} :
        {text: "Week submitted. All timesheets match payroll."};
      render();
      return;
    }
    if (act === "add-record") {
      var id = t.getAttribute("data-id");
      state.records.forEach(function (r) { if (r.id === id) r.status = "ok"; });
      persist.recordStatus(id, "ok");
      state.flash = {text: "Marked as on file. It’s off your to-do list."};
      render();
      return;
    }
    if (act === "undo-record") {
      state.records.forEach(function (r) { if (r.id === t.getAttribute("data-id")) r.status = "missing"; });
      persist.recordStatus(t.getAttribute("data-id"), "missing");
      state.flash = {text: "Marked as missing. It’s back on your to-do list."}; render();
      return;
    }
    if (act === "remove-grant") {
      if (!canManage()) return;
      var gr = state.funding.find(function (x) { return x.id === t.getAttribute("data-id"); });
      if (!gr || !confirm("Remove " + gr.program + ", " + money.format(gr.amount) + "? The change is kept in the change history.")) return;
      state.funding = state.funding.filter(function (x) { return x !== gr; }); persist.removeFunding(gr.id);
      state.flash = {text: "Removed " + gr.program + "."}; render();
      return;
    }
    if (act === "copy") {
      var text = indexText();
      var done = function (ok) { state.copied = ok ? "ok" : "fail"; render(); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
        } else { done(false); }
      } catch (err) { done(false); }
      return;
    }
  });

  document.addEventListener("input", function (e) {
    var t = e.target;
    if (t.matches("input[data-dt]")) {
      var tid = t.getAttribute("data-dt"); (dtState[tid] || (dtState[tid] = {})).q = t.value;
      var tbl = document.getElementById(tid); if (tbl) dtApply(tbl);
      return;
    }
    if (t.matches("textarea[data-key]")) {
      var pr = state.projects.find(function (p) { return p.id === t.getAttribute("data-pid"); });
      if (pr) { pr[t.getAttribute("data-key")] = t.value; persist.projectField(pr.id, t.getAttribute("data-key"), t.value); }
      var lim = Number(t.getAttribute("data-limit")), wcEl = document.getElementById("wc-" + t.id);
      if (lim && wcEl) { var wn = words(t.value); wcEl.textContent = wn + " / " + lim + " words"; wcEl.classList.toggle("over", wn > lim); }
      renderNav();
      return;
    }
    if (t.matches("input[data-hours]")) {
      var parts = t.getAttribute("data-hours").split("|");
      var v = parseFloat(t.value), hw = viewWeek(), hg = state.weeks[hw] || (state.weeks[hw] = {});
      if (v > 80) { v = 80; t.value = "80"; toast("80 hours is the most you can log for one person on one project in a week.", true); }
      if (!hg[parts[0]]) hg[parts[0]] = {};
      hg[parts[0]][parts[1]] = isNaN(v) || v < 0 ? 0 : v;
      persist.hours(hw, parts[0], parts[1], hg[parts[0]][parts[1]]);
      var p = person(parts[0]);
      var tot = document.getElementById("tot-" + p.id);
      var chk = document.getElementById("chk-" + p.id);
      var wk = document.getElementById("wk-total");
      if (tot) tot.textContent = fmt(weekTotal(hw, p.id));
      if (chk) chk.innerHTML = checkHtml(p);
      if (wk) { var rd = 0; Object.keys(hg).forEach(function (a) { Object.keys(hg[a]).forEach(function (b) { if (b !== "other") rd += Number(hg[a][b]) || 0; }); }); wk.textContent = fmt(rd); }
      renderNav();
      return;
    }
    if (t.id === "threshold") {
      state.threshold = Number(t.value);
      persist.threshold(state.threshold);
      var out = document.getElementById("thr-out");
      if (out) out.textContent = state.threshold;
      var g = gaps();
      var list = document.getElementById("gap-list");
      var h1 = document.getElementById("h-main");
      if (h1) { var fl = app.querySelector(".facts li"); if (fl) fl.textContent = g.length ? plural(g.length, "thing", "things") + " to do" : "Nothing to do"; }
      if (list) list.innerHTML = g.length ? '<ul class="gaps">' + g.map(function (x) { return gapItem(x).replace(' rv"', ' rv in"'); }).join("") + "</ul>" : '<p class="flash">Nothing to do. Your binder is ready. <a href="#export">Open the binder</a></p>';
      renderNav();
      return;
    }
    if (t.id === "ev-title") {
      var text = t.value.toLowerCase();
      var match = null;
      var kw = MODE === "live" ? liveKeywords() : KEYWORDS;
      Object.keys(kw).some(function (pid) {
        var hit = kw[pid].find(function (k) { return text.indexOf(k) >= 0; });
        if (hit && state.projects.some(function (p) { return p.id === pid; })) { match = {pid: pid, word: hit}; return true; }
        return false;
      });
      var row = document.getElementById("ev-suggest-row");
      var msg = document.getElementById("ev-suggest");
      var btn = row && row.querySelector("[data-act='use-suggest']");
      if (!row) return;
      if (match) {
        row.hidden = false;
        msg.textContent = "Suggested project: " + project(match.pid).name + " (matched the word \"" + match.word + "\").";
        btn.setAttribute("data-pid", match.pid);
      } else {
        row.hidden = true;
      }
    }
  });

  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t.matches("select[data-week]")) { state.viewWeek = t.value === WEEK_OF ? null : t.value; render(); return; }
    if (t.matches("select[data-filter]")) {
      state.filters[t.getAttribute("data-filter")] = t.value;
      render();
    }
  });

  document.addEventListener("change", function (e) {
    var t = e.target; if (!t.matches || !t.matches("select[data-pstatus]")) return;
    var pr = state.projects.find(function (p) { return p.id === t.getAttribute("data-pstatus"); }); if (!pr) return;
    if (t.value === "Active" && (pr.status || "Active") !== "Active" && !canAddProject()) { t.value = pr.status; state.flash = {bad: true, text: projectLimitMsg()}; render(); return; }
    pr.status = t.value; persist.projectField(pr.id, "status", t.value);
    state.flash = {text: pr.name + " is now " + t.value.toLowerCase() + "." + (t.value === "Closed" ? " Its records stay in the binder." : "")};
    render();
  });

  document.addEventListener("toggle", function (e) {
    var d = e.target;
    if (d && d.matches && d.matches("details[data-det]")) state.open[d.getAttribute("data-det")] = d.open;
  }, true);

  // Say what is wrong inside the form and leave everything the person typed where it is.
  function formErr(form, text, field) {
    var p = form.querySelector(".form-err");
    if (!p) { form.insertAdjacentHTML("afterbegin", '<p class="flash bad form-err" role="alert"></p>'); p = form.querySelector(".form-err"); }
    p.textContent = text;
    [].forEach.call(form.querySelectorAll("[aria-invalid]"), function (x) { x.removeAttribute("aria-invalid"); });
    if (field) { field.setAttribute("aria-invalid", "true"); field.focus(); } else if (p.scrollIntoView) p.scrollIntoView({block: "nearest"});
  }
  document.addEventListener("submit", function (e) {
    var form = e.target;
    e.preventDefault();
    if (form.id === "f-evidence") {
      var tplK = form.elements.tpl ? form.elements.tpl.value : "quick", built = tplK !== "quick" && CAPTURE ? CAPTURE.build(form, tplK) : null;
      if (built && built.error) { var fe = form.querySelector(".tpl-err") || form.insertAdjacentHTML("afterbegin", '<p class="flash bad tpl-err" role="alert"></p>') || form.querySelector(".tpl-err"); fe.textContent = built.error; if (built.focus) built.focus.focus(); return; }
      var title = built ? built.title : form.elements.title.value.trim();
      if (!title) {
        formErr(form, "Add a short description of the record, then file it.", form.elements.title);
        return;
      }
      if (!form.elements.project.value) { formErr(form, "Add a project first. Every record belongs to one."); return; }
      var fileInput = form.elements.file;
      var fileObj = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
      var rec = {
        id: uuid(),
        date: TODAY, title: title, type: built ? built.type : form.elements.type.value, project: form.elements.project.value,
        person: form.elements.person.value, source: form.elements.source.value, file: fileObj ? fileObj.name : "", notes: built ? built.notes : ""
      };
      if (fileObj && fileObj.size > 50 * 1024 * 1024) { formErr(form, fileObj.name + " is over 50 MB. Choose a smaller file."); return; }
      if (fileObj) {
        var su = usage().storage;
        if (su.used + fileObj.size > su.max) { formErr(form, "Your storage is full: " + bytesText(su.used) + " of " + gbText(su.gb) + " used. Upgrade your plan for more space, or file the record without the file."); return; }
        localFiles[rec.id] = {url: URL.createObjectURL(fileObj), type: fileObj.type, name: fileObj.name, size: fileObj.size};
        rec.size = fileObj.size;
      }
      state.evidence.push(rec);
      persist.evidence(rec, fileObj);
      state.filters = {project: "all", type: "all"};
      state.flash = {text: "Filed \"" + title + "\" under " + project(form.elements.project.value).name + ", dated " + longDate(TODAY) + "." +
        (built && built.late ? " The meeting was " + built.late + " days ago: minutes written within a few days carry more weight." : "")};
      render();
      return;
    }
    if (form.id === "f-co") {
      if (!canManage()) return;
      var c = company(), patch = {}, bad = null;
      CO_FIELDS.forEach(function (f) {
        var el = form.elements[f[0]]; if (!el) return;
        var v = el.value.trim();
        if (f[4] === "yesno") v = v === "yes" ? true : v === "no" ? false : null;
        else if (f[4] === "number") v = v === "" ? null : Math.max(0, parseInt(v, 10) || 0);
        else if (f[0] === "business_number") v = v.replace(/\s+/g, "").toUpperCase();
        else if (f[0] === "postal_code") v = v.toUpperCase().replace(/^([A-Z]\d[A-Z]) ?(\d[A-Z]\d)$/, "$1 $2");
        var err = document.getElementById("co-" + f[0] + "-err");
        if (!coValid(f[0], v)) { if (err) err.textContent = CO_ERR[f[0]] || "Check this field."; if (!bad) bad = el; }
        else if (err) err.textContent = "";
        patch[f[0]] = v === "" ? null : v;
      });
      if (bad) { bad.focus(); toast("Fix the highlighted fields, then save.", true); return; }
      Object.keys(patch).forEach(function (k) { c[k] = patch[k]; });
      if (MODE === "live" && patch.legal_name) { patch.name = patch.operating_name || patch.legal_name; }
      persist.company(patch);
      state.flash = {text: "Profile saved for " + companyName() + "."};
      render(); return;
    }
    if (form.id === "f-project") {
      if (!canAddProject()) { state.flash = {bad: true, text: projectLimitMsg()}; render(); return; }
      var name = form.elements.name.value.trim();
      if (!name) {
        formErr(form, "Give the project a name, then add it.", form.elements.name);
        return;
      }
      var id = uuid();
      var np = {id: id, name: name, status: "Active", objective: "", uncertainty: "", hypothesis: "", results: ""};
      state.projects.push(np);
      persist.addProject(np);
      state.flash = {keep: true, text: "Added \"" + name + "\". Start with the goal, then answer CRA’s questions as the work starts."};
      state.ptab = "overview";
      location.hash = "project/" + id;
      return;
    }
    if (form.id === "f-cost") {
      var lb = form.elements.label.value.trim();
      if (!lb) { formErr(form, "Say what the record is.", form.elements.label); return; }
      var cr = {id: uuid(), label: lb, status: "missing", note: ""};
      state.records.push(cr); persist.addRecord(cr);
      state.flash = {text: "Added \"" + lb + "\". Mark it as added once you have it."}; render(); return;
    }
    if (form.id === "f-funding") {
      var program = form.elements.program.value.trim();
      var amount = parseFloat(form.elements.amount.value);
      if (!program || isNaN(amount) || amount <= 0) {
        formErr(form, !program ? "Enter the program name." : "Enter an amount above zero.", !program ? form.elements.program : form.elements.amount);
        return;
      }
      var fr = {id: uuid(), program: program, amount: amount, period: form.elements.period.value.trim() || "Not given"};
      state.funding.push(fr);
      persist.addFunding(fr);
      state.flash = {text: "Logged " + money.format(amount) + " from " + program + "."};
      render();
      return;
    }
  });

  /* ---------- collapsible sidebar (rail on desktop, drawer on phones) ---------- */
  var appShell = document.getElementById("appShell");
  var scrim = document.getElementById("scrim");
  var mqNarrow = window.matchMedia("(max-width: 959px)");
  function sidePref() { try { return localStorage.getItem("sred-side"); } catch (e) { return null; } }
  function setSide(open, remember) {
    appShell.setAttribute("data-side", open ? "open" : "closed");
    var st = document.getElementById("sideToggle");
    if (st) {
      st.setAttribute("aria-expanded", String(open));
      st.title = (open ? "Hide sidebar" : "Show sidebar") + " (Ctrl or Cmd + B)";
      var sr = st.querySelector(".sr"); if (sr) sr.textContent = open ? "Hide sidebar" : "Show sidebar";
    }
    var os = document.getElementById("openSide"); if (os) os.setAttribute("aria-expanded", String(open));
    scrim.hidden = !(open && mqNarrow.matches);
    // The sample note sits at the foot of the menu, or above the page when the menu is out of sight.
    var bn = document.querySelector(".banner"), home = open && !mqNarrow.matches ? document.querySelector(".gs-bottom") : document.querySelector(".main-col");
    if (bn && home && bn.parentElement !== home) home.insertBefore(bn, home.firstChild);
    if (remember && !mqNarrow.matches) { try { localStorage.setItem("sred-side", open ? "open" : "closed"); } catch (e) {} }
  }
  function initSide() {
    [].forEach.call(document.querySelectorAll("[data-icon]"), function (el) { el.outerHTML = icon(el.getAttribute("data-icon")); });
    [].forEach.call(document.querySelectorAll("[data-solid]"), function (el) { el.outerHTML = solid(el.getAttribute("data-solid")); });
    var pref = sidePref();
    setSide(mqNarrow.matches ? false : pref ? pref === "open" : window.innerWidth >= 1100, false);
  }
  document.getElementById("sideToggle").addEventListener("click", function () { setSide(appShell.getAttribute("data-side") !== "open", true); });
  document.getElementById("openSide").addEventListener("click", function () { setSide(true, true); });
  scrim.addEventListener("click", function () { setSide(false, false); });
  // Back goes to the last page you were on in the portal, or to the Overview if there isn't one.
  var hops = 0;
  window.addEventListener("hashchange", function () { hops++; });
  document.getElementById("backBtn").addEventListener("click", function () { if (hops > 0) { hops -= 2; history.back(); } else location.hash = "overview"; });
  nav.addEventListener("click", function (e) { if (mqNarrow.matches && e.target.closest("a")) setSide(false, false); });
  document.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && (e.key === "b" || e.key === "B") && !(e.target.closest && e.target.closest("input,textarea,select"))) { e.preventDefault(); setSide(appShell.getAttribute("data-side") !== "open", true); }
    if (e.key === "Escape" && mqNarrow.matches && appShell.getAttribute("data-side") === "open") setSide(false, false);
  });
  (mqNarrow.addEventListener ? mqNarrow.addEventListener.bind(mqNarrow, "change") : mqNarrow.addListener.bind(mqNarrow))(function () {
    setSide(mqNarrow.matches ? false : sidePref() !== "closed", false);
  });
  initSide();
  function trailWidth() { var w = app && app.clientWidth; return w || window.innerWidth; }
  function trailMode() { var w = trailWidth(); return w < 560 ? "s" : w < 900 ? "m" : "l"; }
  var lastTrail = null, trailTimer = null;
  window.addEventListener("resize", function () {
    clearTimeout(trailTimer);
    trailTimer = setTimeout(function () { var m = trailMode(); if (lastTrail && m !== lastTrail && route === "overview") render(); lastTrail = m; }, 150);
  });
  setTimeout(function () { lastTrail = trailMode(); }, 0);

  /* ---------- motion (ported from the KV WebDesign site) ---------- */
  var firstAnim = false;
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var io = (!reduced && "IntersectionObserver" in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      io.unobserve(e.target);
      if (e.target.matches(".chart")) e.target.classList.add("grow");
      [].forEach.call(e.target.querySelectorAll("[data-count]"), countUp);
      if (e.target.matches("[data-count]")) countUp(e.target);
    });
  }, {threshold: 0.12, rootMargin: "0px 0px -6% 0px"}) : null;

  // Reveal on scroll, staggered, only when a page is first shown.
  // Re-renders caused by typing or filtering show content at once.
  var enterTimer = null;
  function motion() {
    [].forEach.call(app.querySelectorAll(".rv"), function (el) { el.classList.add("in"); el.style.transitionDelay = ""; });
  }

  // Stat counters: count up to the real number, keep any suffix.
  function countUp(el) {
    if (reduced || el.getAttribute("data-counted")) return;
    el.setAttribute("data-counted", "1");
    if (el.children.length) {   // a figure with a unit in <small>: animate only the leading number
      var tn = el.firstChild; if (!tn || tn.nodeType !== 3) return;
      var mm = /^([\d,]+)$/.exec(tn.nodeValue.trim()); if (!mm) return;
      var to = Number(mm[1].replace(/,/g, "")), t0 = null;
      (function step(ts) { if (t0 === null) t0 = ts; var q = Math.min((ts - t0) / 900, 1); tn.nodeValue = Math.round(to * (1 - Math.pow(1 - q, 3))).toLocaleString("en-CA"); if (q < 1) requestAnimationFrame(step); })(performance.now());
      return;
    }
    var m = /^(\$?)([\d,]+(?:\.\d+)?)(.*)$/.exec(el.textContent.trim());
    if (!m) return;
    var prefix = m[1], commas = m[2].indexOf(",") >= 0, raw = m[2].replace(/,/g, "");
    var target = parseFloat(raw), dec = (raw.split(".")[1] || "").length;
    m = [m[0], raw, m[3] || ""]; var suffix = m[2];
    if (!target) return;
    var start = null, dur = 900, done = false;
    function settle() { if (!done) { done = true; el.textContent = prefix + (commas ? Number(m[1]).toLocaleString("en-CA") : m[1]) + suffix; } }
    function frame(ts) {
      if (done) return;
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var cur = target * (1 - Math.pow(1 - p, 3));
      el.textContent = prefix + (commas ? Math.round(cur).toLocaleString("en-CA") : cur.toFixed(dec)) + suffix;
      if (p < 1) requestAnimationFrame(frame); else settle();
    }
    setTimeout(settle, dur + 400);
    requestAnimationFrame(frame);
  }

  // Back to top: shown once the banner scrolls away.
  var toTop = document.getElementById("toTop");
  if (toTop) {
    var topCheck = function () { toTop.classList.toggle("show", Math.max(window.scrollY, mainCol.scrollTop) > 700); };
    window.addEventListener("scroll", topCheck, {passive: true}); mainCol.addEventListener("scroll", topCheck, {passive: true});
    toTop.addEventListener("click", function () { pageTop(!reduced); });
  }

  // Custom cursor and magnetic buttons: mouse users only.
  // Off in the app: a custom cursor slows people down in a data-heavy tool.
  var FANCY_CURSOR = false;
  if (FANCY_CURSOR && !reduced && window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
    var root = document.documentElement;
    root.classList.add("has-cursor");
    var dot = document.createElement("div"), ring = document.createElement("div"), label = document.createElement("div");
    dot.className = "cursor-dot"; ring.className = "cursor-ring"; label.className = "cursor-label";
    [dot, ring, label].forEach(function (n) { n.setAttribute("aria-hidden", "true"); document.body.appendChild(n); });
    var mx = 0, my = 0, rx = 0, ry = 0, started = false;
    document.addEventListener("mousemove", function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = "translate(" + mx + "px," + my + "px) translate(-50%,-50%)";
      if (!started) { rx = mx; ry = my; started = true; root.classList.add("cursor-ready"); }
    }, {passive: true});
    (function trail() {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      var t = "translate(" + rx + "px," + ry + "px) translate(-50%,-50%)";
      ring.style.transform = t; label.style.transform = t;
      requestAnimationFrame(trail);
    })();
    var INTERACTIVE = "a,button,input,textarea,select,summary,label,[role='button']";
    document.addEventListener("mouseover", function (e) {
      var t = e.target.closest ? e.target : null; if (!t) return;
      root.classList.toggle("cursor-hover", !!t.closest(INTERACTIVE));
      var c = t.closest("[data-cursor]");
      if (c && !t.closest("input,textarea,select")) { label.textContent = c.getAttribute("data-cursor") + " \u2192"; root.classList.add("cursor-label-on"); }
      else root.classList.remove("cursor-label-on");
    });
    document.addEventListener("mousedown", function () { root.classList.add("cursor-down"); });
    document.addEventListener("mouseup", function () { root.classList.remove("cursor-down"); });
    document.addEventListener("mouseleave", function () { root.classList.remove("cursor-ready"); });
    document.addEventListener("mouseenter", function () { if (started) root.classList.add("cursor-ready"); });

    // Magnetic buttons (delegated, because views re-render).
    var STRENGTH = 0.25, magnet = null;
    document.addEventListener("mousemove", function (e) {
      var b = e.target.closest && e.target.closest(".btn:not(.go), .banner button");
      if (magnet && magnet !== b) { magnet.style.transform = ""; magnet = null; }
      if (!b) return;
      magnet = b;
      var r = b.getBoundingClientRect();
      b.style.transform = "translate(" + (e.clientX - (r.left + r.width / 2)) * STRENGTH + "px," + (e.clientY - (r.top + r.height / 2)) * STRENGTH + "px)";
    }, {passive: true});
  }

  /* ============================================================
     LIVE MODE: Supabase sign-in, saved data, team and companies.
     Without config.js values (or with ?demo), the sample demo runs.
     ============================================================ */
  var CFG = window.SRED_CONFIG || {};
  var sb = null, me = null, myOrgs = [], orgId = null, entryIds = {}, billing = null;
  var gate = document.getElementById("gate");
  var shell = document.getElementById("appShell");
  var banner = document.querySelector(".banner");
  var meta = document.getElementById("sideMeta");
  var DEFAULT_RECORDS = [
    "Payroll register", "Year-end T4 summary", "Material receipts",
    "Subcontractor contracts (signed)", "Subcontractor invoices", "General ledger report"
  ];

  function liveReady() {
    return !!(CFG.supabaseUrl && CFG.supabaseKey && window.supabase && window.supabase.createClient);
  }
  function wantsDemo() {
    try { if (sessionStorage.getItem("sred-demo") === "1") return true; } catch (e) {}
    return /[?&]demo(=1)?(&|$)/.test(location.search);
  }
  function localISO(d) { var z = new Date(d.getTime() - d.getTimezoneOffset() * 6e4); return z.toISOString().slice(0, 10); }
  function mondayOf(iso) { var d = new Date(iso + "T12:00:00Z"); var dow = (d.getUTCDay() + 6) % 7; return addDays(iso, -dow); }

  /* ---------- toast for save errors and confirmations ---------- */
  var toastEl = document.createElement("div");
  toastEl.className = "toast"; toastEl.setAttribute("role", "status"); toastEl.setAttribute("aria-live", "polite");
  document.body.appendChild(toastEl);
  var toastTimer = null;
  function toast(text, bad) {
    toastEl.textContent = text;
    toastEl.className = "toast show" + (bad ? " bad" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = "toast"; }, bad ? 7000 : 3500);
  }
  function check(res, what) {
    if (res && res.error) {
      console.error(what, res.error);
      toast("Could not save " + what + ". " + (res.error.message || "Check your connection and try again."), true);
      return false;
    }
    return true;
  }

  /* ---------- persistence: no-ops in demo mode ---------- */
  var timers = {};
  async function readPkg(org, ye) {
    try {
      var r = await sb.from("claim_package").select("data").eq("org_id", org).eq("year_end", ye).maybeSingle();
      return {ok: !r.error, data: r.data ? r.data.data || {} : null};
    } catch (e) { return {ok: false, data: null}; }
  }
  // Typing is saved a moment after it stops. Each field has its own queue, so saves land in order,
  // and flushSaves() sends anything still waiting (before submitting, signing out or leaving the page).
  var queue = {}, busy = {}, leaving = false;
  function run(key) {
    var fn = queue[key]; if (!fn) return busy[key] || Promise.resolve();
    clearTimeout(timers[key]); delete queue[key];
    var p = (busy[key] || Promise.resolve()).then(fn).catch(function (e) { console.error(e); toast("Not saved. Check your connection and try again.", true); });
    busy[key] = p; p.then(function () { if (busy[key] === p) delete busy[key]; });
    return p;
  }
  function later(key, fn, ms) { queue[key] = fn; clearTimeout(timers[key]); timers[key] = setTimeout(function () { run(key); }, ms || 600); }
  function flushSaves() { Object.keys(queue).forEach(run); return Promise.all(Object.keys(busy).map(function (k) { return busy[k]; })); }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") { leaving = true; flushSaves(); } else leaving = false; });
  window.addEventListener("pagehide", function () { leaving = true; flushSaves(); });
  var persist = {
    projectField: function (pid, key, value) {
      if (MODE !== "live") return;
      var patch = {}; patch[key] = value;
      later("p-" + pid + key, function () { return sb.from("projects").update(patch).eq("id", pid).then(function (r) { check(r, "the project"); }); });
    },
    addProject: function (pr) {
      if (MODE !== "live") return;
      sb.from("projects").insert({id: pr.id, org_id: orgId, name: pr.name}).then(function (r) { check(r, "the project"); });
    },
    evidence: function (rec, file) {
      if (MODE !== "live") return;
      var row = {id: rec.id, org_id: orgId, project_id: rec.project || null, person_id: rec.person || null,
                 title: rec.title, record_type: rec.type, source: rec.source};
      var go = function (path) {
        if (path) { row.file_path = path; rec.filePath = path; }
        else if (rec.filePath) row.file_path = rec.filePath;
        if (file) row.file_size = file.size;
        if (rec.notes) row.notes = rec.notes;
        var tries = 0, ins = function () {
          sb.from("evidence").insert(row).then(function (r) {
            var m = r.error && (r.error.message || "");
            if (m && tries++ < 2 && (/file_size/.test(m) && row.file_size || /notes/.test(m) && row.notes)) { if (/file_size/.test(m)) delete row.file_size; if (/notes/.test(m)) delete row.notes; return ins(); }
            if (check(r, "the record")) toast("Record saved.");
          });
        };
        ins();
      };
      if (!file) return go(null);
      if (file.size > 50 * 1024 * 1024) { toast("That file is over 50 MB. The record was saved without it.", true); return go(null); }
      var path = orgId + "/" + rec.id + "/" + file.name.replace(/[^\w.\- ]+/g, "_");
      toast("Uploading " + file.name + "...");
      sb.storage.from("evidence").upload(path, file, {upsert: false}).then(function (r) {
        if (!check(r, "the file")) return go(null);
        go(path);
      });
    },
    hours: function (week, personId, projectKey, value) {
      if (MODE !== "live") return;
      var key = week + "|" + personId + "|" + projectKey, org = orgId;
      later("h-" + key, function () {
        var id = entryIds[key];
        var q = id ? sb.from("time_entries").update({hours: value}).eq("id", id) :
          sb.from("time_entries").insert({id: (entryIds[key] = uuid()), org_id: org, person_id: personId,
            week_of: week, project_id: projectKey === "other" ? null : projectKey, hours: value});
        return q.then(function (r) { if (!check(r, "the hours") && !id) delete entryIds[key]; });
      }, 700);
    },
    submitWeek: async function (week, ids) {
      if (MODE !== "live") return;
      var org = orgId;
      await flushSaves();           // hours typed a moment ago must be saved before the week is marked submitted
      check(await sb.from("time_entries").update({submitted_at: new Date().toISOString()}).eq("org_id", org).eq("week_of", week).in("person_id", ids), "the week");
    },
    addRecord: function (x) {
      if (MODE !== "live") return;
      sb.from("financial_records").insert({id: x.id, org_id: orgId, label: x.label, status: x.status}).then(function (r) { check(r, "the cost record"); });
    },
    removeFunding: function (id) {
      if (MODE !== "live") return;
      sb.from("funding").delete().eq("id", id).then(function (r) { check(r, "the change"); });
    },
    recordStatus: function (id, status) {
      if (MODE !== "live") return;
      sb.from("financial_records").update({status: status}).eq("id", id).then(function (r) { check(r, "the record"); });
    },
    addFunding: function (f) {
      if (MODE !== "live") return;
      sb.from("funding").insert({id: f.id, org_id: orgId, program: f.program, amount: f.amount, period: f.period})
        .then(function (r) { check(r, "the funding entry"); });
    },
    company: function (patch) {
      if (MODE !== "live" || !canManage()) return;
      sb.from("organizations").update(patch).eq("id", orgId).then(function (r) { if (check(r, "the profile")) toast("Profile saved."); });
    },
    yearEnd: function (iso, sbd) {
      if (MODE !== "live" || !canManage()) return;
      later("ye", function () { return sb.from("organizations").update({fiscal_year_end: iso, ccpc_sbd: sbd}).eq("id", orgId).then(function (r) { check(r, "the year end"); }); });
    },
    check: function (item, status, ye) {
      if (MODE !== "live" || !canWrite()) return;
      sb.from("claim_checklist").upsert({org_id: orgId, year_end: ye || yearEnd(), item: item, status: status, updated_by: me && me.id}, {onConflict: "org_id,year_end,item"})
        .then(function (r) { check(r, "the checklist"); });
    },
    // One row per company and tax year holds the claim package, equipment register and pre-claim drafts.
    // It only saves over a package that loaded properly, so a failed read can never blank real data.
    pkg: function () {
      if (MODE !== "live" || !canWrite()) return;
      if (!state.pkgOk) { toast("Not saved: the claim package did not load. Reload the page and try again.", true); return; }
      var org = orgId, st = state, mine = state.pkg, wasYe = yearEnd();
      later("pkg", async function () {
        if (state !== st || orgId !== org) return;
        var ye = yearEnd(), kept = (st.years || {})[wasYe];
        if (st.pkg !== mine && kept && kept.pkg === mine) {      // edited just before switching years: save it to its own year
          check(await sb.from("claim_package").upsert({org_id: org, year_end: wasYe, data: JSON.parse(JSON.stringify(mine)), updated_by: me && me.id}, {onConflict: "org_id,year_end"}), "the claim package");
          return;
        }
        if (ye !== st.pkgYear) {      // the year end changed: use that year's package if there is one, else carry this one over
          var got = await readPkg(org, ye);
          if (!got.ok) { toast("Not saved: the claim package did not load. Reload the page and try again.", true); return; }
          st.pkgYear = ye;
          if (got.data) { st.pkg = got.data; render(); toast("Loaded the claim package saved for " + longDate(ye) + "."); return; }
        }
        var r = await sb.from("claim_package").upsert({org_id: org, year_end: ye, data: JSON.parse(JSON.stringify(st.pkg || {})), updated_by: me && me.id}, {onConflict: "org_id,year_end"});
        check(r, "the claim package");
      }, 600);
    },
    threshold: function (n) {
      if (MODE !== "live" || !canManage()) return;
      later("thr", function () { return sb.from("organizations").update({gap_threshold_days: n}).eq("id", orgId).then(function (r) { check(r, "the alert level"); }); });
    }
  };

  // The sample company keeps its own change history, so people can see how it works.
  function demoNote(k, a) {
    if (k === "addProject") logDemo("projects", "INSERT", {id: a[0].id, name: a[0].name});
    else if (k === "evidence") logDemo("evidence", "INSERT", {id: a[0].id, title: a[0].title});
    else if (k === "projectField") { var was = {}, now = {id: a[0], name: project(a[0]).name}; was[a[1]] = a[1] === "photo" ? "(image)" : ""; now[a[1]] = a[1] === "photo" ? "(new image)" : a[2]; if (a[1] === "status") was.status = "another status"; logDemo("projects", "UPDATE", now, was); }
    else if (k === "addFunding") logDemo("funding", "INSERT", {id: a[0].id, program: a[0].program, amount: a[0].amount});
    else if (k === "removeFunding") logDemo("funding", "DELETE", {id: a[0], program: "Grant or subsidy"});
    else if (k === "addRecord") logDemo("financial_records", "INSERT", {id: a[0].id, label: a[0].label});
    else if (k === "recordStatus") logDemo("financial_records", "UPDATE", {id: a[0], label: (state.records.find(function (x) { return x.id === a[0]; }) || {}).label, status: a[1]}, {status: a[1] === "ok" ? "missing" : "ok"});
    else if (k === "submitWeek") a[1].forEach(function (p) { logDemo("time_entries", "UPDATE", {id: a[0] + p, person_id: p, week_of: a[0], project_id: state.projects[0] && state.projects[0].id, submitted_at: "now"}, {submitted_at: null}); });
    else if (k === "company") logDemo("organizations", "UPDATE", {id: "org", name: companyName(), profile: "saved"}, {profile: "earlier"});
    else if (k === "yearEnd") logDemo("organizations", "UPDATE", {id: "ye", name: companyName(), fiscal_year_end: a[0]}, {fiscal_year_end: null});
  }
  Object.keys(persist).forEach(function (k) {
    var fn = persist[k];
    persist[k] = function () {
      if (MODE === "live" && !termsOpen()) { toast("Not saved: accept the terms first.", true); return; }
      if (MODE !== "live") { try { demoNote(k, arguments); } catch (e) {} }
      return fn.apply(null, arguments);
    };
  });

  function liveKeywords() {
    var out = {};
    state.projects.forEach(function (p) {
      out[p.id] = p.name.toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length >= 5; });
    });
    return out;
  }

  /* ---------- permissions: hide what this role cannot do ---------- */
  var WRITE_UI = "form, [data-act='submit-week'], [data-act='add-record'], [data-act='undo-record'], [data-act='remove-grant'], [data-act='drawer'], [data-act='wizard'], [data-act='ib-file'], [data-act='ib-dismiss'], [data-q], #ev-suggest-row, [data-needs-write]";
  function applyPermissions() {
    if (canWrite()) {
      var thr = document.getElementById("threshold");
      if (thr && !canManage()) { thr.disabled = true; var hn = thr.nextElementSibling; if (hn) hn.textContent = "Only a company admin can change the alert level."; }
      if (TERMS && !TERMS.unlocked()) TERMS.lockUi(app);
      return;
    }
    [].forEach.call(app.querySelectorAll(WRITE_UI), function (el) { el.hidden = true; el.style.display = "none"; });
    [].forEach.call(app.querySelectorAll("textarea, input[data-hours], #threshold"), function (el) { el.readOnly = true; el.disabled = true; });
    var h1 = app.querySelector("h1");
    if (h1 && !app.querySelector(".readonly-note")) h1.insertAdjacentHTML("afterend", planEnded() ?
      '<p class="flash bad readonly-note">Your plan has ended, so nothing new can be added. You can still read and download every record. ' + (canManage() ? '<a href="#plans">Choose a plan</a> to carry on.' : "Ask your company admin to choose a plan.") + "</p>" :
      '<p class="badge readonly-note">View only: advisors can read everything but not change it.</p>');
  }

  /* ---------- gate screens (sign-in, no company, loading) ---------- */
  function showGate(html) {
    shell.hidden = true; banner.hidden = true;
    document.querySelector(".foot").hidden = true;
    gate.hidden = false;
    gate.innerHTML = '<div class="gate-brand"><span class="brand-mark">' + solid("shield-check") + '</span><span>SR&amp;ED Records</span></div>' + html;
    var f = gate.querySelector("input, button, a"); if (f) f.focus();
  }
  function hideGate() { gate.hidden = true; gate.innerHTML = ""; shell.hidden = false; document.querySelector(".foot").hidden = false; }

  function signInHtml(sentTo, err, val) {
    if (sentTo) {
      return '<section class="gate-card" aria-labelledby="g-h"><h1 id="g-h">Check your inbox.</h1>' +
        '<p class="lead">We sent a sign-in link to <strong>' + esc(sentTo) + '</strong>. Open it on this device, in this browser. It works once and expires in an hour.</p>' +
        '<p class="hint">Nothing after a minute? Look in your junk folder.</p>' +
        '<div class="row"><button class="btn alt" type="button" data-act="signin-again">Use a different email</button></div></section>';
    }
    return '<section class="gate-card" aria-labelledby="g-h">' +
      '<h1 id="g-h">Sign in</h1>' +
      '<p class="lead">No password to remember. We’ll email you a link, and one click gets you in.</p>' +
      (err ? '<p class="flash bad" role="alert">' + esc(err) + '</p>' : "") +
      '<form class="form" id="f-signin" novalidate><div class="field"><label for="si-email">Work email</label>' +
      '<input id="si-email" name="email" type="email" autocomplete="email" inputmode="email" required placeholder="name@company.ca" value="' + esc(val || "") + '"></div>' +
      '<div class="row"><button class="btn" type="submit">Email me a link</button></div></form>' +
      '<p class="hint">Just looking around? <a href="?demo=1" data-act="try-demo">Try the demo with sample data</a>.</p></section>';
  }

  function noCompanyHtml() {
    return '<section class="gate-card" aria-labelledby="g-h"><h1 id="g-h">Almost there</h1>' +
      '<p class="lead">Your email, <strong>' + esc(me.email) + '</strong>, isn’t linked to a company yet. Ask your company admin to invite this exact address, then reload the page.</p>' +
      '<div class="row"><button class="btn alt" type="button" data-act="reload">Reload</button><button class="btn alt" type="button" data-act="signout">Sign out</button></div></section>';
  }

  /* ---------- loading the signed-in user and their companies ---------- */
  async function loadMe(user) {
    var pr = await sb.from("profiles").select("id,email,full_name,is_kv_admin").eq("id", user.id).maybeSingle();
    me = pr.data || {id: user.id, email: user.email, is_kv_admin: false};
    if (me.is_kv_admin) {
      var all = await sb.from("organizations").select("id,name,tax_year").order("name");
      myOrgs = (all.data || []).map(function (o) { return {id: o.id, name: o.name, tax_year: o.tax_year, role: "kv"}; });
    } else {
      var ms = await sb.from("memberships").select("role, organizations(id,name,tax_year)").eq("user_id", user.id);
      myOrgs = (ms.data || []).filter(function (m) { return m.organizations; }).map(function (m) {
        return {id: m.organizations.id, name: m.organizations.name, tax_year: m.organizations.tax_year, role: m.role};
      }).sort(function (a, b) { return a.name.localeCompare(b.name); });
    }
  }

  // The database sends at most 1,000 rows at a time, so long lists are read in pages.
  async function allRows(make) {
    var out = [], size = 1000;
    for (var from = 0; ; from += size) {
      var r = await make().range(from, from + size - 1);
      if (r.error) return r;
      out = out.concat(r.data || []);
      if ((r.data || []).length < size) return {data: out, error: null};
    }
  }
  async function loadOrg(id) {
    await flushSaves(); teamData = null; if (BINDER) BINDER.reset();
    var o = myOrgs.find(function (x) { return x.id === id; }) || myOrgs[0];
    orgId = o.id; ROLE = o.role; ORG_NAME = o.name; YEAR = String(o.tax_year);
    try { localStorage.setItem("sred-org", orgId); } catch (e) {}
    TODAY = localISO(new Date()); WEEK_OF = mondayOf(TODAY);
    var since = addDays(WEEK_OF, -7 * 80);
    var q = function (t, cols) { return sb.from(t).select(cols || "*").eq("org_id", orgId); };
    var res = await Promise.all([
      sb.from("organizations").select("gap_threshold_days").eq("id", orgId).maybeSingle(),
      q("people").order("name"),
      q("projects").order("created_at"),
      allRows(function () { return q("evidence").order("recorded_at").order("id"); }),
      allRows(function () { return q("time_entries").gte("week_of", since).order("week_of").order("id"); }),
      q("financial_records").order("label"),
      q("funding").order("created_at")
    ]);
    var bad = res.find(function (r) { return r.error; });
    if (bad) throw bad.error;
    // Billing is optional: the table only exists once supabase/billing.sql has run.
    try { var bl = await sb.from("billing").select("*").eq("org_id", orgId).maybeSingle(); billing = bl.error ? null : bl.data; } catch (e) { billing = null; }
    var people = res[1].data.filter(function (p) { return p.active !== false; }), entries = res[4].data;
    var fresh = {
      threshold: (res[0].data && res[0].data.gap_threshold_days) || 45,
      open: {}, filters: {project: "all", type: "all"},
      people: people.map(function (p) { return {id: p.id, name: p.name, role: p.job_title || "", payroll: Number(p.payroll_hours_per_week), since: (p.created_at || "").slice(0, 10)}; }),
      former: res[1].data.filter(function (p) { return p.active === false; }).map(function (p) { return {id: p.id, name: p.name, role: p.job_title || ""}; }),
      projects: res[2].data.map(function (p) { return {id: p.id, name: p.name, status: p.status, objective: p.objective, uncertainty: p.uncertainty, hypothesis: p.hypothesis, results: p.results, photo: p.photo || ""}; }),
      evidence: res[3].data.map(function (e) {
        var file = e.file_path ? e.file_path.split("/").pop() : "";
        return {id: e.id, date: localISO(new Date(e.recorded_at)), title: e.title, type: e.record_type, project: e.project_id, person: e.person_id, source: e.source, file: file, filePath: e.file_path, size: e.file_size || 0, notes: e.notes || ""};
      }),
      hours: {}, history: {}, weekSubmitted: false,
      records: res[5].data.map(function (r) { return {id: r.id, label: r.label, status: r.status, note: r.note}; }),
      funding: res[6].data.map(function (f) { return {id: f.id, program: f.program, amount: Number(f.amount), period: f.period}; }),
      flash: null, generated: false, copied: "",
      yearEnd: null, sbd: true, checklist: {}, filed: {}, weeks: {}, sub: {}, years: {}
    };
    // Year end and checklist are optional: they exist once supabase/deadlines.sql has run.
    try {
      var ye = await sb.from("organizations").select("fiscal_year_end, ccpc_sbd").eq("id", orgId).maybeSingle();
      if (!ye.error && ye.data) { fresh.yearEnd = ye.data.fiscal_year_end; fresh.sbd = ye.data.ccpc_sbd !== false; }
      // Company profile columns exist once supabase/company.sql has run.
      var cp = await sb.from("organizations").select(CO_FIELDS.map(function (f) { return f[0]; }).join(",")).eq("id", orgId).maybeSingle();
      fresh.company = !cp.error && cp.data ? cp.data : {legal_name: ORG_NAME};
      var cl = await sb.from("claim_checklist").select("year_end, item, status").eq("org_id", orgId);
      if (!cl.error) (cl.data || []).forEach(function (r) {
        if (r.item === "filed") fresh.filed[r.year_end] = r.status;
        else if (!fresh.yearEnd || r.year_end === fresh.yearEnd) fresh.checklist[r.item] = r.status;
        else { var yy = fresh.years[r.year_end] || (fresh.years[r.year_end] = {checklist: {}}); yy.checklist[r.item] = r.status; }
      });
    } catch (e) {}
    if (fresh.yearEnd) YEAR = fresh.yearEnd.slice(0, 4);
    // The claim package is optional too: it exists once supabase/claim_package.sql has run.
    fresh.pkgYear = fresh.yearEnd || YEAR + "-12-31";
    var pk = await readPkg(orgId, fresh.pkgYear);
    fresh.pkgOk = pk.ok; fresh.pkg = pk.data || {};
    entryIds = {};
    people.forEach(function (p) {
      fresh.hours[p.id] = {other: 0};
      fresh.projects.forEach(function (pr) { fresh.hours[p.id][pr.id] = 0; });
    });
    fresh.weeks[WEEK_OF] = fresh.hours; fresh.sub[WEEK_OF] = {};
    entries.forEach(function (e) {
      var k = e.project_id || "other", w = e.week_of;
      var wk = fresh.weeks[w] || (fresh.weeks[w] = {}), sub = fresh.sub[w] || (fresh.sub[w] = {});
      (wk[e.person_id] || (wk[e.person_id] = {}))[k] = Number(e.hours);
      entryIds[w + "|" + e.person_id + "|" + k] = e.id;
      if (e.submitted_at) { sub[e.person_id] = 1; if (w === WEEK_OF) fresh.weekSubmitted = true; }
    });
    if (fresh.projects[0]) fresh.open[fresh.projects[0].id] = true;
    state = fresh; syncHistory();
    if (GUIDE) GUIDE.use(orgId);
    if (TERMS) await TERMS.load();
  }

  function orgCardHtml() {
    var L = GUIDE ? GUIDE.limits() : null, c = company();
    return '<a class="org-card" href="#company" title="Company profile"><span class="org-logo" aria-hidden="true">' + esc(initials(companyName())) + '</span><span class="org-txt"><span class="org-name">' + esc(companyName()) + "</span>" +
      '<span class="org-sub">SR&amp;ED Records</span></span></a>';
  }
  function renderHeader() {
    var sw = myOrgs.length > 1 ?
      '<label class="sr" for="org-switch">Company</label><select id="org-switch" class="org-switch">' +
        myOrgs.map(function (o) { return '<option value="' + o.id + '"' + (o.id === orgId ? " selected" : "") + ">" + esc(o.name) + "</option>"; }).join("") + "</select>" :
      "";
    var roleName = {kv: "KV admin", admin: "Company admin", staff: "Staff", advisor: "Advisor"}[ROLE] || ROLE;
    document.getElementById("sideOrg").innerHTML = orgCardHtml() + sw;
    meta.innerHTML = userBlock(me.email, roleName);
  }

  function userBlock(email, roleName) {
    var nm = (me && me.full_name) || email, ini = initials(nm) || email.charAt(0).toUpperCase();
    return '<div class="user"><span class="avatar" aria-hidden="true">' + esc(ini) + '<span class="u-dot"></span></span>' +
      '<span class="user-text"><span class="user-mail">' + esc(nm) + '</span><span class="user-role">' + esc(roleName) + "</span></span>" +
      '<button class="u-act" type="button" data-act="signout">Sign out</button></div>';
  }

  function setNav() {
    NAV.length = 0; ROUTES.length = 0;
    if (MODE === "live" && !orgId) { NAV.push(["companies", "08", "Companies"]); ROUTES.push("companies"); return; }
    BASE_NAV.forEach(function (n) { if (n[0] === "plans" && MODE === "live" && !canManage()) return;
      if (n[0] === "history" && MODE === "live" && ROLE === "staff") return; NAV.push(n); ROUTES.push(n[0]); });
    if (MODE === "live" && canManage()) { NAV.push(["team", "07", "Team"]); ROUTES.push("team"); }
    if (MODE === "live" && ROLE === "kv") { NAV.push(["companies", "08", "Companies"]); ROUTES.push("companies"); }
  }

  async function openOrg(id) {
    showGate('<section class="gate-card"><p class="lead" role="status">Pulling up your records...</p></section>');
    try {
      await loadOrg(id);
    } catch (e) {
      console.error(e);
      showGate('<section class="gate-card"><h1>Could not load your records</h1><p class="lead">' + esc(e.message || "Check your connection.") + '</p><div class="row"><button class="btn alt" type="button" data-act="reload">Try again</button></div></section>');
      return;
    }
    hideGate(); setNav(); renderHeader();
    route = routeFromHash();
    if (TERMS) { var ent = TERMS.entry(route); if (ent !== route) { route = ent; history.replaceState(null, "", location.pathname + location.search + "#" + ent); } }
    firstAnim = true; render(false);
    maybeWizard();
  }

  async function afterSignIn(user) {
    await loadMe(user);
    if (!myOrgs.length) {
      if (me.is_kv_admin) { ROLE = "kv"; ORG_NAME = "KV WebDesign"; state = blankState(); setNav(); hideGate(); renderHeaderKvOnly(); location.hash = "companies"; route = "companies"; render(false); return; }
      showGate(noCompanyHtml()); return;
    }
    var last = null; try { last = localStorage.getItem("sred-org"); } catch (e) {}
    await openOrg(myOrgs.some(function (o) { return o.id === last; }) ? last : myOrgs[0].id);
  }
  function blankState() {
    return {threshold: 45, open: {}, filters: {project: "all", type: "all"}, people: [], projects: [], evidence: [], hours: {}, weeks: {}, sub: {}, history: {}, years: {}, weekSubmitted: false,
      records: [], funding: [], checklist: {}, filed: {}, company: {}, pkg: {}, pkgOk: false, yearEnd: null, sbd: true, flash: null, generated: false, copied: ""};
  }
  function renderHeaderKvOnly() {
    document.getElementById("sideOrg").innerHTML = '<a class="org-card" href="#companies"><span class="org-logo" aria-hidden="true">KV</span><span class="org-txt"><span class="org-name">KV WebDesign</span><span class="org-sub">All client companies</span></span></a>';
    meta.innerHTML = userBlock(me.email, "KV admin");
  }

  /* ---------- team and companies views ---------- */
  var teamData = null;
  async function loadTeam() {
    var r = await Promise.all([
      sb.from("memberships").select("user_id, role, profiles(email, full_name)").eq("org_id", orgId),
      sb.from("invitations").select("id,email,role,created_at").eq("org_id", orgId).is("accepted_at", null).order("created_at"),
      sb.from("people").select("id,name,job_title,payroll_hours_per_week,user_id,active").eq("org_id", orgId).order("name")
    ]);
    teamData = {members: r[0].data || [], invites: r[1].data || [], people: r[2].data || []};
    if (route === "team") render(false);
  }
  var ROLE_LABEL = {admin: "Company admin", staff: "Staff", advisor: "Advisor"};
  function roleOptions(sel) {
    return ["staff", "admin", "advisor"].map(function (r) { return '<option value="' + r + '"' + (r === sel ? " selected" : "") + ">" + ROLE_LABEL[r] + "</option>"; }).join("");
  }
  function vTeam() {
    if (!teamData) { loadTeam(); return '<section class="stack"><h1 id="h-main">Team</h1><p class="lead" role="status">Loading members...</p></section>'; }
    var mem = teamData.members.map(function (m) {
      var self = m.user_id === me.id;
      return '<li class="mem"><div class="mem-h"><div class="rl"><span><strong>' + esc((m.profiles && (m.profiles.full_name || m.profiles.email)) || "Member") + "</strong>" + (self ? ' <span class="muted">(you)</span>' : "") + "</span>" +
        '<span class="small muted">' + esc(m.profiles ? m.profiles.email : "") + "</span></div>" +
        (self ? "" : '<button class="btn small alt" type="button" data-act="remove-member" data-id="' + m.user_id + '">Remove</button>') + "</div>" +
        '<div class="mem-tags"><span class="pill quiet">' + ROLE_LABEL[m.role] + "</span></div></li>";
    }).join("") || '<li class="muted">No members yet.</li>';
    var inv = teamData.invites.map(function (i) {
      return '<li><div class="rl"><span>' + esc(i.email) + '</span><span class="small muted">Invited as ' + ROLE_LABEL[i.role] + ", waiting for first sign-in</span></div>" +
        '<button class="btn small alt" type="button" data-act="cancel-invite" data-id="' + i.id + '">Cancel</button></li>';
    }).join("");
    var ppl = teamData.people.filter(function (p) { return p.active; }).map(function (p) {
      return '<li><div class="rl"><span><strong>' + esc(p.name) + '</strong></span><span class="small muted">' + esc(p.job_title || "No job title") + " &middot; payroll " + Number(p.payroll_hours_per_week) + " h a week" + (p.user_id ? "" : " &middot; no login") + "</span></div>" +
        '<button class="btn small alt" type="button" data-act="retire-person" data-id="' + p.id + '">Remove from timesheet</button></li>';
    }).join("") || '<li class="muted">Nobody on the timesheet yet.</li>';
    return '<section class="stack" aria-labelledby="h-main">' +
      pageHead("", "Team", "Invite people by email. They get in the first time they sign in with that address.", "", []) + (TERMS ? TERMS.teamNote() : "") +
      '<div class="grid2">' +
        '<div class="card stack-sm"><h2>Members</h2><ul class="records">' + mem + "</ul>" +
          (inv ? '<h3>Waiting to sign in</h3><ul class="records">' + inv + "</ul>" : "") + "</div>" +
        '<form class="card form" id="f-invite" novalidate><h2>Invite someone</h2>' +
          '<div class="field"><label for="iv-email">Email</label><input id="iv-email" name="email" type="email" autocomplete="off" placeholder="name@company.ca"></div>' +
          '<div class="field"><label for="iv-role">Role</label><select id="iv-role" name="role">' + roleOptions("staff") + "</select>" +
          '<p class="hint">Staff file records and hours. Company admins also run the team. Advisors can look but not change. To change someone’s role, invite them again with the new one.</p></div>' +
          '<div class="row"><button class="btn" type="submit">Send invite</button></div>' +
          '<p class="hint">Then send them the portal link yourself: ' + esc(location.origin + location.pathname) + "</p></form>" +
      "</div>" +
      '<div class="grid2">' +
        '<div class="card stack-sm"><h2>On the weekly timesheet</h2><ul class="records">' + ppl + "</ul></div>" +
        '<form class="card form" id="f-person" novalidate><h2>Add someone to the timesheet</h2>' +
          '<p class="hint">For people whose hours count but who will not sign in. Staff who sign in are added automatically.</p>' +
          '<div class="fields"><div class="field"><label for="pp-name">Name</label><input id="pp-name" name="name"></div>' +
          '<div class="field"><label for="pp-title">Job title</label><input id="pp-title" name="title"></div>' +
          '<div class="field"><label for="pp-hours">Payroll hours a week</label><input id="pp-hours" name="hours" type="number" min="0" max="80" step="0.5" value="40" inputmode="decimal"></div></div>' +
          '<div class="row"><button class="btn" type="submit">Add person</button></div></form>' +
      "</div></section>";
  }

  function vCompanies() {
    if (!kvList) { loadCompanies(); }
    var list = kvList || [];
    var req = CO_FIELDS.filter(function (f) { return f[3]; });
    var rows = list.map(function (o) {
      var pct = Math.round(req.filter(function (f) { var v = o[f[0]]; return v !== null && v !== undefined && v !== ""; }).length / req.length * 100);
      var bl = o.billing, plan = bl ? (GUIDE && GUIDE.LIMITS[bl.plan] || {label: bl.plan}).label : "Not set";
      var st = !bl ? "" : bl.status === "trialing" ? (bl.trial_ends_at && Date.parse(bl.trial_ends_at) < Date.now() ? "Trial ended" : "Trial") : bl.status === "active" ? "Active" : bl.status.replace(/_/g, " ");
      return '<tr><td data-v="' + esc(o.operating_name || o.name) + '"><span class="who">' + avatarSm(o.operating_name || o.name) + "<span><b>" + esc(o.operating_name || o.name) + "</b>" + (o.legal_name && o.legal_name !== (o.operating_name || o.name) ? '<br><span class="small muted">' + esc(o.legal_name) + "</span>" : "") + "</span></span></td>" +
        '<td data-v="' + esc(plan) + '"><span class="tag' + (bl ? "" : " quiet") + '">' + esc(plan) + '</span> <span class="small muted">' + esc(st) + "</span></td>" +
        '<td data-v="' + (o.province || "") + '">' + esc(o.province || "–") + "</td>" +
        '<td data-v="' + pct + '"><span class="mini-meter" aria-label="Profile ' + pct + ' percent complete"><span style="width:' + pct + '%"></span></span> ' + pct + "%</td>" +
        '<td data-v="' + (o.fiscal_year_end || "") + '">' + (o.fiscal_year_end ? longDate(o.fiscal_year_end) : "Dec 31") + "</td>" +
        "<td>" + (o.id === orgId ? '<span class="pill good">Open now</span>' : '<button class="btn small alt" type="button" data-act="open-org" data-id="' + o.id + '">Open</button>') + "</td></tr>";
    }).join("");
    var count = function (p) { return list.filter(function (o) { return o.billing && o.billing.plan === p; }).length; };
    return '<section class="stack" aria-labelledby="h-main">' +
      pageHead("Companies", "All companies",
        "Each company has its own records, team and binder. Only KV admins see this list.",
        '<button class="btn" type="button" data-act="onboard">Add a company</button>', [plural(list.length, "company", "companies")]) +
      '<div class="minis four">' + [["Starter", "starter"], ["Growth", "growth"], ["Scale", "scale"], ["Partner", "partner"]].map(function (p) {
        return '<div class="mini"><span class="mini-ico">' + icon("buildings") + '</span><span class="mini-v num">' + count(p[1]) + '</span><span class="mini-l">' + p[0] + "</span></div>"; }).join("") + "</div>" +
      (kvList === null ? '<p class="hint" role="status">Loading companies…</p>' : list.length ?
        tableTools("t-companies", "Search companies", plural(list.length, "company", "companies")) +
        '<div class="table-wrap"><table class="dt" id="t-companies"><thead><tr><th data-sort="text">Company</th><th data-sort="text">Membership</th><th data-sort="text">Province</th><th data-sort="num">Profile</th><th data-sort="date">Year end</th><th></th></tr></thead><tbody>' + rows + "</tbody></table></div>" :
        '<div class="card empty stack-sm"><h2>No companies yet</h2><p class="hint">Onboard your first client. It takes about three minutes.</p><div class="row"><button class="btn" type="button" data-act="onboard">Onboard a company</button></div></div>') +
      "</section>";
  }

  /* ---------- KV: onboard a company, step by step ---------- */
  var ob = null;
  var OB_STEPS = ["Company", "Location and contacts", "Membership", "Access", "Review"];
  var OB_PLANS = [["starter", "Starter", "$79 / month", "3 active projects · 5 people · 5 GB"], ["growth", "Growth", "$199 / month", "Unlimited projects · 25 people · 50 GB · funding guides and training"],
    ["scale", "Scale", "$449 / month", "Unlimited people · 1 TB · up to 3 related companies"], ["partner", "Partner", "$49 per client / month", "For accounting and SR&ED advisory firms"]];
  function obField(k, label, type, req, hint, opts) {
    var v = ob.d[k] == null ? "" : ob.d[k], id = "ob-" + k, inner;
    if (type === "select") inner = '<select id="' + id + '" data-ob="' + k + '"><option value="">Choose</option>' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(v) === String(o[0]) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select>";
    else if (type === "textarea") inner = '<textarea id="' + id + '" data-ob="' + k + '" rows="3" placeholder="' + esc(hint || "") + '">' + esc(v) + "</textarea>";
    else inner = '<input id="' + id + '" data-ob="' + k + '" type="' + type + '" value="' + esc(v) + '">';
    return '<div class="field' + (type === "textarea" || k === "legal_name" || k === "address" ? " wide" : "") + '"><label for="' + id + '">' + esc(label) + (req ? ' <span class="req">Required</span>' : "") + "</label>" + inner +
      (hint && type !== "textarea" ? '<p class="hint">' + esc(hint) + "</p>" : "") + '<p class="field-err" id="' + id + '-err" role="alert"></p></div>';
  }
  function obBody() {
    var s = ob.step, d = ob.d;
    if (s === 0) return '<h2 id="ob-t">Tell us about the company</h2><p class="hint">This becomes their company profile. They can update it later.</p><div class="fields">' +
      obField("legal_name", "Legal name", "text", true, "As registered with CRA.") + obField("operating_name", "Operating name", "text", false, "Shown at the top left of their portal.") +
      obField("business_number", "CRA business number", "text", true, "9 digits, optionally followed by RC and 4 digits.") +
      obField("ccpc", "CCPC?", "select", true, "Canadian-controlled private corporations get the 35% credit.", [["yes", "Yes"], ["no", "No"]]) +
      obField("industry", "Industry", "select", true, "", INDUSTRIES.map(function (x) { return [x, x]; })) + obField("employees", "Employees", "number", false, "Full-time equivalents, roughly.") + "</div>";
    if (s === 1) return '<h2 id="ob-t">Where they are and who to talk to</h2><p class="hint">The province sets their provincial credit. The main contact gets account emails.</p><div class="fields">' +
      obField("province", "Province", "select", true, "Where the R&D is done.", PROVINCE_LIST) + obField("address", "Street address", "text", false) + obField("city", "City", "text", false) + obField("postal_code", "Postal code", "text", false, "A1A 1A1") +
      obField("contact_name", "Main contact", "text", true) + obField("contact_email", "Contact email", "email", true) + obField("contact_phone", "Contact phone", "tel", false) +
      obField("advisor_firm", "Accountant or SR&ED advisor", "text", false) + obField("advisor_email", "Advisor email", "email", false) + "</div>";
    if (s === 2) return '<h2 id="ob-t">Choose their membership</h2><div class="ob-plans" role="radiogroup" aria-label="Membership">' + OB_PLANS.map(function (p) {
        var on = d.plan === p[0];
        return '<button type="button" role="radio" aria-checked="' + on + '" class="ob-plan' + (on ? " on" : "") + '" data-act="ob-plan" data-v="' + p[0] + '"><b>' + p[1] + '</b><span class="ob-price">' + p[2] + '</span><span class="small muted">' + p[3] + "</span></button>"; }).join("") + "</div>" +
      '<div class="fields">' + obField("status", "Billing", "select", true, "A trial needs no payment. Use Active if they pay you outside Stripe.", [["trialing", "14-day free trial"], ["active", "Active"]]) +
      obField("year_end", "Tax year end", "date", true, "All their deadlines are worked out from it.") + "</div>" +
      (d.year_end && /^\d{4}-\d{2}-\d{2}$/.test(d.year_end) ? '<p class="wz-note">Their SR&amp;ED claim for that year is due <b>' + longDate(addMonthsCRA(d.year_end, 18)) + "</b>.</p>" : "");
    if (s === 3) {
      var lim = (GUIDE && GUIDE.LIMITS[d.plan || "growth"] || {}).people;
      return '<h2 id="ob-t">Who gets access</h2><p class="hint">Each person signs in with their email and lands in this company only.</p><div class="fields">' +
        obField("admin_email", "Company admin email", "email", true, "Usually the owner or controller. They manage the team and billing.") +
        obField("staff", "Staff emails (optional)", "textarea", false, "One per line. They file records and log hours.") +
        obField("advisor_invite", "Give their advisor read-only access?", "select", false, "Uses the advisor email from step 2. Advisors don't count toward the people limit.", [["no", "No"], ["yes", "Yes"]]) + "</div>" +
        (isFinite(lim) ? '<p class="hint">' + (OB_PLANS.find(function (p) { return p[0] === d.plan; }) || [0, "This plan"])[1] + " includes " + lim + " people, including the admin.</p>" : "");
    }
    var plan = (OB_PLANS.find(function (p) { return p[0] === d.plan; }) || [0, "Growth"])[1], staff = obStaff();
    var rows = [["Legal name", d.legal_name], ["Operating name", d.operating_name], ["Business number", d.business_number], ["CCPC", d.ccpc === "yes" ? "Yes" : d.ccpc === "no" ? "No" : ""], ["Industry", d.industry], ["Employees", d.employees],
      ["Province", provinceName(d.province)], ["Address", [d.address, d.city, d.postal_code].filter(Boolean).join(", ")], ["Main contact", [d.contact_name, d.contact_email, d.contact_phone].filter(Boolean).join(" · ")],
      ["Advisor", [d.advisor_firm, d.advisor_email].filter(Boolean).join(" · ")], ["Membership", plan + (d.status === "trialing" ? ", 14-day free trial" : ", active")], ["Tax year end", d.year_end ? longDate(d.year_end) : ""],
      ["Company admin", d.admin_email], ["Staff", staff.length ? staff.join(", ") : "None yet"], ["Advisor access", d.advisor_invite === "yes" && d.advisor_email ? "Read-only, " + d.advisor_email : "No"]];
    return '<h2 id="ob-t">Check and create</h2><p class="hint">' + (MODE === "live" ? "Creating the company sets up its own records, team and binder." : "This is a preview. Nothing is saved in the demo.") + "</p>" +
      '<dl class="ob-review">' + rows.filter(function (r) { return r[1] !== "" && r[1] != null; }).map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + esc(String(r[1])) + "</dd>"; }).join("") + "</dl>";
  }
  function obStaff() { return String(ob.d.staff || "").split(/[\s,;]+/).map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean); }
  function obRender() {
    var el = document.getElementById("onboard");
    if (!el) { el = document.createElement("div"); el.id = "onboard"; el.className = "wizard"; document.body.appendChild(el); }
    var s = ob.step;
    el.innerHTML = '<div class="wz-scrim"></div><div class="wz-box ob-box" role="dialog" aria-modal="true" aria-labelledby="ob-t">' +
      '<div class="wz-top"><ol class="ob-steps">' + OB_STEPS.map(function (t, i) { return '<li class="' + (i === s ? "on" : i < s ? "done" : "") + '"><span>' + (i < s ? "✓" : i + 1) + "</span>" + t + "</li>"; }).join("") + "</ol>" +
      '<button class="linkbtn" type="button" data-act="ob-close">' + (MODE === "live" ? "Cancel" : "Close") + "</button></div>" +
      '<div class="wz-body">' + obBody() + '</div><div class="wz-foot">' + (s > 0 ? '<button class="btn alt" type="button" data-act="ob-back">Back</button>' : "<span></span>") +
      '<button class="btn" type="button" data-act="ob-next">' + (s === 4 ? (MODE === "live" ? "Create company" : "Finish preview") : "Continue") + "</button></div></div>";
    document.body.classList.add("drawer-open");
    setTimeout(function () { var f = el.querySelector(".wz-body input, .wz-body select"); if (f) f.focus(); }, 40);
  }
  function openOnboard() {
    rememberFocus("ob");
    ob = {step: 0, d: {plan: "growth", status: "trialing", year_end: new Date().getFullYear() + "-12-31", province: "MB", advisor_invite: "no"}};
    if (MODE !== "live") { var c = company(); ob.d = Object.assign(ob.d, {legal_name: "Prairie Sensor Works Inc. (sample)", operating_name: "Prairie Sensor Works", business_number: "", ccpc: "yes", industry: "Electronics and hardware", contact_name: "", contact_email: ""}); }
    obRender();
  }
  function closeOnboard() { var el = document.getElementById("onboard"); if (el) el.remove(); document.body.classList.remove("drawer-open"); ob = null; returnFocus("ob"); }
  var OB_REQ = [["legal_name", "business_number", "ccpc", "industry"], ["province", "contact_name", "contact_email"], ["status", "year_end"], ["admin_email"], []];
  function obCheck() {
    var bad = null;
    OB_REQ[ob.step].forEach(function (k) {
      var v = ob.d[k], err = document.getElementById("ob-" + k + "-err");
      var msg = (v === "" || v == null) ? "This is needed." : !coValid(k === "admin_email" ? "contact_email" : k, k === "business_number" ? String(v).replace(/\s+/g, "") : v) ? (CO_ERR[k] || CO_ERR.contact_email) : "";
      if (k === "year_end" && v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) msg = "Choose a date.";
      if (err) err.textContent = msg; if (msg && !bad) bad = document.getElementById("ob-" + k);
    });
    ["postal_code", "contact_phone", "advisor_email"].forEach(function (k) {
      if (ob.step !== 1) return; var err = document.getElementById("ob-" + k + "-err"), v = ob.d[k];
      var msg = v && !coValid(k, v) ? CO_ERR[k] : ""; if (err) err.textContent = msg; if (msg && !bad) bad = document.getElementById("ob-" + k);
    });
    if (ob.step === 3) {
      var lim = (GUIDE && GUIDE.LIMITS[ob.d.plan] || {}).people, n = 1 + obStaff().length;
      var badStaff = obStaff().filter(function (x) { return !coValid("contact_email", x); });
      var e2 = document.getElementById("ob-staff-err");
      if (badStaff.length) { if (e2) e2.textContent = "Check these emails: " + badStaff.join(", "); bad = bad || document.getElementById("ob-staff"); }
      else if (isFinite(lim) && n > lim) { if (e2) e2.textContent = "This plan includes " + lim + " people. Remove " + (n - lim) + " or choose a bigger plan."; bad = bad || document.getElementById("ob-staff"); }
      else if (e2) e2.textContent = "";
    }
    if (bad) { bad.focus(); return false; }
    return true;
  }
  async function obCreate() {
    var d = ob.d, bn = String(d.business_number || "").replace(/\s+/g, "").toUpperCase(), newId = uuid();
    var row = {id: newId, name: d.operating_name || d.legal_name, tax_year: Number(d.year_end.slice(0, 4)), fiscal_year_end: d.year_end, legal_name: d.legal_name, operating_name: d.operating_name || null,
      business_number: bn || null, province: d.province, ccpc: d.ccpc === "yes", industry: d.industry || null, employees: d.employees ? Number(d.employees) : null,
      address: d.address || null, city: d.city || null, postal_code: d.postal_code ? d.postal_code.toUpperCase() : null, contact_name: d.contact_name, contact_email: d.contact_email,
      contact_phone: d.contact_phone || null, advisor_firm: d.advisor_firm || null, advisor_email: d.advisor_email || null};
    var rc = await sb.from("organizations").insert(row);
    if (rc.error) { toast("Could not create the company: " + rc.error.message + (/column/i.test(rc.error.message) ? " Run supabase/company.sql first." : ""), true); return false; }
    var rb = await sb.from("billing").upsert({org_id: newId, plan: d.plan, status: d.status, trial_ends_at: d.status === "trialing" ? new Date(Date.now() + 14 * 864e5).toISOString() : null}, {onConflict: "org_id"});
    if (rb.error) toast("Company created, but the membership was not set. Run supabase/company.sql, then set it again.", true);
    await sb.from("financial_records").insert(DEFAULT_RECORDS.map(function (l) { return {org_id: newId, label: l, status: "missing"}; }));
    var inv = [{org_id: newId, email: d.admin_email.toLowerCase(), role: "admin", invited_by: me.id}]
      .concat(obStaff().map(function (e) { return {org_id: newId, email: e, role: "staff", invited_by: me.id}; }))
      .concat(d.advisor_invite === "yes" && d.advisor_email ? [{org_id: newId, email: d.advisor_email.toLowerCase(), role: "advisor", invited_by: me.id}] : []);
    var ri = await sb.from("invitations").insert(inv);
    if (ri.error) toast("Company created. Some invitations failed: " + ri.error.message, true);
    toast("Onboarded " + (d.operating_name || d.legal_name) + ". Send them the portal link.");
    kvList = null; await loadMe({id: me.id, email: me.email});
    location.hash = "overview"; openOrg(newId);
    return true;
  }
  document.addEventListener("input", function (e) { var k = e.target.getAttribute && e.target.getAttribute("data-ob"); if (k && ob) ob.d[k] = e.target.value; });
  document.addEventListener("change", function (e) {
    var k = e.target.getAttribute && e.target.getAttribute("data-ob"); if (!k || !ob) return;
    ob.d[k] = e.target.value;
    if (k === "year_end") { var keep = document.activeElement && document.activeElement.id; obRender(); var f = keep && document.getElementById(keep); if (f) f.focus(); }
  });
  document.addEventListener("click", async function (e) {
    var b = e.target.closest && e.target.closest("[data-act]"); if (!b) return;
    var a = b.getAttribute("data-act");
    if (a === "onboard") { openOnboard(); return; }
    if (!ob) return;
    if (a === "ob-close") closeOnboard();
    else if (a === "ob-back") { ob.step--; obRender(); }
    else if (a === "ob-plan") { ob.d.plan = b.getAttribute("data-v"); obRender(); }
    else if (a === "ob-next") {
      if (!obCheck()) return;
      if (ob.step < 4) { ob.step++; obRender(); return; }
      if (MODE !== "live") { var nm = ob.d.operating_name || ob.d.legal_name; closeOnboard(); toast("Preview finished. In your live portal, " + nm + " would now be created and its admin invited."); return; }
      b.disabled = true; b.textContent = "Creating…";
      var ok = await obCreate(); if (ok) closeOnboard(); else { b.disabled = false; b.textContent = "Create company"; }
    }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && ob) { e.preventDefault(); closeOnboard(); } });

  /* ---------- KV: all client companies ---------- */
  var kvList = null;
  async function loadCompanies() {
    var cols = "id,name,tax_year,created_at," + CO_FIELDS.map(function (f) { return f[0]; }).join(",") + ",fiscal_year_end";
    var o = await sb.from("organizations").select(cols).order("name");
    if (o.error) o = await sb.from("organizations").select("id,name,tax_year,created_at").order("name");
    var b = await sb.from("billing").select("org_id,plan,status,trial_ends_at");
    var bill = {}; (b.data || []).forEach(function (x) { bill[x.org_id] = x; });
    kvList = (o.data || []).map(function (x) { x.billing = bill[x.id] || null; return x; });
    if (route === "companies") render(false);
  }

  /* ---------- live-only events ---------- */
  document.addEventListener("click", async function (e) {
    var t = e.target.closest("[data-act]"); if (!t) return;
    var act = t.getAttribute("data-act"), id = t.getAttribute("data-id");
    if (act === "try-demo") { e.preventDefault(); try { sessionStorage.setItem("sred-demo", "1"); } catch (x) {} location.href = location.pathname + "?demo=1"; return; }
    if (act === "exit-demo") { try { sessionStorage.removeItem("sred-demo"); } catch (x) {} location.href = location.pathname; return; }
    if (act === "reload") { location.reload(); return; }
    if (MODE !== "live" && act !== "signin-again" && act !== "signout") return;
    if (act === "signin-again") { showGate(signInHtml()); return; }
    if (act === "signout") { await flushSaves(); await sb.auth.signOut(); try { localStorage.removeItem("sred-org"); } catch (x) {} location.href = location.pathname; return; }
    if (act === "download") {
      var r = await sb.storage.from("evidence").createSignedUrl(t.getAttribute("data-path"), 120);
      if (check(r, "the download link")) window.open(r.data.signedUrl, "_blank", "noopener");
      return;
    }
    if (act === "open-org") { location.hash = "overview"; openOrg(id); return; }
    if (act === "remove-member" && confirm("Remove this person's access to " + ORG_NAME + "? Their filed records stay.")) {
      check(await sb.from("memberships").delete().eq("org_id", orgId).eq("user_id", id), "the change"); loadTeam(); return;
    }
    if (act === "cancel-invite") { check(await sb.from("invitations").delete().eq("id", id), "the change"); loadTeam(); return; }
    if (act === "retire-person" && confirm("Remove this person from the weekly timesheet? Past hours stay on record.")) {
      check(await sb.from("people").update({active: false}).eq("id", id), "the change"); teamData = null; await loadOrg(orgId); render(false); return;
    }
  });

  document.addEventListener("change", function (e) {
    if (e.target.id === "org-switch") { teamData = null; openOrg(e.target.value); }
  });

  document.addEventListener("submit", async function (e) {
    var f = e.target, id = f.id;
    if (id === "f-signin") {
      var email = f.elements.email.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { showGate(signInHtml(null, "Enter a full email address, like name@company.ca.", email)); return; }
      var btn = f.querySelector("button"); btn.disabled = true; btn.textContent = "Sending...";
      var r = await sb.auth.signInWithOtp({email: email, options: {emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true}});
      if (r.error) { showGate(signInHtml(null, r.error.message, email)); return; }
      showGate(signInHtml(email)); return;
    }
    if (MODE !== "live") return;
    if (id === "f-invite") {
      var em = f.elements.email.value.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { toast("Enter a full email address.", true); return; }
      var Lt = GUIDE ? GUIDE.limits() : null, roleV = f.elements.role.value;
      if (Lt && isFinite(Lt.people) && roleV !== "advisor" && teamData && !teamData.members.some(function (m) { return ((m.profiles || {}).email || "").toLowerCase() === em; }) && (teamData.members.filter(function (m) { return m.role !== "advisor"; }).length + teamData.invites.filter(function (i) { return i.role !== "advisor"; }).length) >= Lt.people) {
        toast(Lt.label + " includes " + Lt.people + " people. Upgrade to add more.", true); return;
      }
      var ri = await sb.from("invitations").upsert({org_id: orgId, email: em, role: roleV, invited_by: me.id}, {onConflict: "org_id,email"});
      if (check(ri, "the invite")) toast("Invited " + em + ". Send them the portal link.");
      loadTeam(); return;
    }
    if (id === "f-person") {
      var nm = f.elements.name.value.trim(); if (!nm) { toast("Add the person's name.", true); return; }
      var rp = await sb.from("people").insert({org_id: orgId, name: nm, job_title: f.elements.title.value.trim(), payroll_hours_per_week: Math.min(80, Math.max(0, f.elements.hours.value === "" ? 40 : Number(f.elements.hours.value) || 0))});
      if (check(rp, "the person")) { toast("Added " + nm + " to the timesheet."); teamData = null; await loadOrg(orgId); render(false); }
      return;
    }
  });

  /* ---------- search (Ctrl/Cmd + K) and notifications ---------- */
  var cmd = document.getElementById("cmd"), cmdInput = document.getElementById("cmdInput"), cmdList = document.getElementById("cmdList");
  var cmdItems = [], cmdSel = 0, cmdLastFocus = null;
  function cmdSource() {
    var out = NAV.map(function (n) { return {kind: "Page", label: n[2], icon: NAV_ICON[n[0]], go: n[0]}; });
    state.projects.forEach(function (p) { out.push({kind: "Project", label: p.name, icon: "flask", go: "project/" + p.id}); });
    [["Add a record", "evidence", "plus"], ["Write meeting minutes", "evidence", "clipboard-text", "minutes"], ["Log an experiment", "evidence", "test-tube", "experiment"], ["Record a technical decision", "evidence", "lightbulb", "decision"], ["Email inbox: CC address", "inbox", "envelope"], ["Log this week’s hours", "time", "clock"], ["Log a grant or subsidy", "funding", "receipt"],
     ["Check a project’s eligibility", "eligibility", "list-checks"], ["Credit illustration", "claimable", "calculator"],
     ["Change the year end", "deadlines", "calendar-blank"], ["Help and training", "", "question"], ["Guided setup", "", "rocket-launch"], ["Terms acceptance", "accept", "seal-check"], ["Copy the request list", "strength", "gauge"], ["Prepare the claim package", "package", "seal-check"], ["Add equipment", "equipment", "test-tube"], ["Ask CRA for pre-claim approval", "approval", "shield-check"], ["Download the binder", "export", "books"], ["Download all records", "company", "books"]
    ].forEach(function (a) { out.push({kind: "Action", label: a[0], icon: a[2], go: a[1], tpl: a[3]}); });
    state.evidence.slice().reverse().forEach(function (e) { out.push({kind: "Record", label: e.title, sub: e.date, icon: "files", go: "evidence", rec: e.id}); });
    return out;
  }
  function cmdRender() {
    var q = cmdInput.value.trim().toLowerCase();
    var all = cmdSource();
    cmdItems = (q ? all.filter(function (it) { return (it.label + " " + it.kind).toLowerCase().indexOf(q) >= 0; }) : all.filter(function (it) { return it.kind !== "Record"; })).slice(0, 12);
    cmdSel = Math.min(cmdSel, Math.max(0, cmdItems.length - 1));
    var last = "";
    cmdList.innerHTML = cmdItems.length ? cmdItems.map(function (it, i) {
      var headR = it.kind !== last ? '<li class="cmd-g" role="presentation">' + it.kind + "s</li>" : ""; last = it.kind;
      return headR + '<li id="cmd-' + i + '" role="option" aria-selected="' + (i === cmdSel) + '" class="cmd-i' + (i === cmdSel ? " on" : "") + '" data-i="' + i + '">' + icon(it.icon) +
        "<span>" + esc(it.label) + "</span>" + (it.sub ? '<span class="cmd-sub">' + esc(it.sub) + "</span>" : "") + "</li>";
    }).join("") : '<li class="cmd-empty">No matches. Try a project name or a page.</li>';
    cmdInput.setAttribute("aria-activedescendant", cmdItems.length ? "cmd-" + cmdSel : "");
    var on = cmdList.querySelector(".on"); if (on && on.scrollIntoView) on.scrollIntoView({block: "nearest"});
  }
  function cmdOpen() {
    if (!cmd || !shell || shell.hidden) return;
    cmdLastFocus = document.activeElement; cmd.hidden = false; cmdInput.value = ""; cmdSel = 0; cmdRender();
    setTimeout(function () { cmdInput.focus(); }, 0);
  }
  function cmdClose() { if (!cmd || cmd.hidden) return; cmd.hidden = true; if (cmdLastFocus && cmdLastFocus.focus) cmdLastFocus.focus(); }
  function cmdGo(it) {
    if (!it) return;
    cmdClose();
    if (it.label === "Help and training" && HELP) { HELP.open(); return; }
    if (it.label === "Guided setup") { openWizard(); return; }
    if (it.rec) { if (route !== "evidence") location.hash = "evidence"; setTimeout(function () { openRecord(it.rec); }, 60); return; }
    if (it.tpl) {
      var openTpl = function () { var b = app.querySelector('[data-act="drawer"][data-target="dr-evidence"]'); if (!b) return; openDrawer("dr-evidence", b); if (CAPTURE) CAPTURE.setTpl(document.getElementById("f-evidence"), it.tpl); };
      if (route === "evidence") openTpl(); else { location.hash = "evidence"; setTimeout(openTpl, 450); }
      return;
    }
    if (it.open) { state.open = {}; state.open[it.open] = true; }
    if (location.hash === "#" + it.go) render(true); else location.hash = it.go;
    if (it.open) setTimeout(function () {
      var d = app.querySelector('details.proj[open]');
      if (d) d.scrollIntoView({block: "start", behavior: "auto"});
    }, 60);
  }
  if (cmd) {
    cmdInput.addEventListener("input", function () { cmdSel = 0; cmdRender(); });
    cmdInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); cmdSel = Math.min(cmdItems.length - 1, cmdSel + 1); cmdRender(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); cmdSel = Math.max(0, cmdSel - 1); cmdRender(); }
      else if (e.key === "Enter") { e.preventDefault(); cmdGo(cmdItems[cmdSel]); }
      else if (e.key === "Escape") { e.preventDefault(); cmdClose(); }
    });
    cmdList.addEventListener("click", function (e) { var li = e.target.closest("[data-i]"); if (li) cmdGo(cmdItems[Number(li.getAttribute("data-i"))]); });
    cmd.addEventListener("click", function (e) { if (e.target.hasAttribute("data-cmd-close")) cmdClose(); });
    document.getElementById("cmdBtn").addEventListener("click", cmdOpen);
    var gsS = document.getElementById("gsSearch"); if (gsS) gsS.addEventListener("click", function () { if (mqNarrow.matches) setSide(false); cmdOpen(); });
    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); cmd.hidden ? cmdOpen() : cmdClose(); }
    });
  }

  var bellBtn = document.getElementById("bellBtn"), bellPop = document.getElementById("bellPop"), bellN = document.getElementById("bellN");
  function bellItems() {
    var out = gaps().slice(0, 5).map(function (x) { return {t: x.title, d: x.detail, go: x.go, open: x.open, hi: x.sev === "high"}; });
    nearLimits().forEach(function (x) {
      out.unshift({t: x.label + ": " + (x.pct >= 100 ? "limit reached" : x.pct + "% used"), d: "Your " + usage().plan + " plan is nearly full. Upgrade for more room.", go: "plans", hi: x.pct >= 100});
    });
    var due = claimDue(), t2 = addMonthsCRA(yearEnd(), 6), n1 = days(TODAY, t2), n2 = days(TODAY, due);
    if (n1 >= 0 && n1 <= 120) out.unshift({t: "T2 return due in " + plural(n1, "day", "days"), d: "File the SR&ED claim with it on " + longDate(t2) + ".", go: "deadlines", hi: n1 <= 30});
    if (n2 >= 0 && n2 <= 120) out.unshift({t: "Claim due in " + plural(n2, "day", "days"), d: "The final date is " + longDate(due) + ". No extensions.", go: "deadlines", hi: true});
    return out;
  }
  function updateBell() {
    if (!bellN) return;
    var n = bellItems().filter(function (x) { return x.hi; }).length;
    bellN.hidden = !n; bellN.textContent = n;
    bellBtn.setAttribute("aria-label", "Notifications" + (n ? ", " + n + " need attention" : ""));
  }
  function bellToggle(open) {
    var show = open == null ? bellPop.hidden : open;
    if (show) {
      var items = bellItems();
      bellPop.innerHTML = '<p class="bell-h">Needs attention</p>' + (items.length ? '<ul>' + items.map(function (x) {
        return '<li><a href="#' + x.go + '"' + (x.open ? ' data-open="' + x.open + '"' : "") + '><span class="bdot' + (x.hi ? " hi" : "") + '" aria-hidden="true"></span><span><b>' + esc(x.t) + '</b><span class="small muted">' + esc(x.d) + "</span></span></a></li>";
      }).join("") + "</ul>" : '<p class="small muted">Nothing needs attention. Nice work.</p>');
    }
    bellPop.hidden = !show; bellBtn.setAttribute("aria-expanded", String(show));
  }
  if (bellBtn) {
    bellBtn.addEventListener("click", function (e) { e.stopPropagation(); bellToggle(); });
    bellPop.addEventListener("click", function (e) { if (e.target.closest("a")) bellToggle(false); });
    document.addEventListener("click", function (e) { if (!bellPop.hidden && !e.target.closest(".bell-wrap")) bellToggle(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !bellPop.hidden) { bellToggle(false); bellBtn.focus(); } });
  }

  var meBtn = document.getElementById("meBtn"), mePop = document.getElementById("mePop");
  function meToggle(show) { mePop.hidden = !show; meBtn.setAttribute("aria-expanded", String(show)); }
  if (meBtn) {
    meBtn.addEventListener("click", function () { meToggle(mePop.hidden); });
    document.addEventListener("click", function (e) { if (!mePop.hidden && (!e.target.closest(".me-wrap") || e.target.closest("#mePop a, #mePop button"))) meToggle(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !mePop.hidden) { meToggle(false); meBtn.focus(); } });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && document.querySelector(".drawer:not([hidden])")) { e.preventDefault(); closeDrawer(); }
  });

  // While a panel or box is open, Tab stays inside it. When it closes, focus returns to what opened it.
  function topDialog() {
    var all = [].filter.call(document.querySelectorAll('[role="dialog"][aria-modal="true"]'), function (d) { return d.getClientRects().length; });
    return all[all.length - 1] || null;
  }
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Tab") return;
    var d = topDialog(); if (!d) return;
    var f = [].filter.call(d.querySelectorAll('a[href],button,input,select,textarea,summary,iframe,[tabindex]:not([tabindex="-1"])'), function (x) { return !x.disabled && x.getClientRects().length; });
    if (!f.length) { e.preventDefault(); return; }
    var a = document.activeElement, first = f[0], last = f[f.length - 1];
    if (!d.contains(a)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  });
  var opener = {};
  function rememberFocus(k) {
    var a = document.activeElement, fk = a && a.getAttribute && (a.getAttribute("data-fk") ? '[data-fk="' + a.getAttribute("data-fk") + '"]' : a.getAttribute("data-id") ? '[data-act="' + a.getAttribute("data-act") + '"][data-id="' + a.getAttribute("data-id") + '"]' : "");
    opener[k] = {el: a, sel: fk};
  }
  function returnFocus(k) {
    var o = opener[k]; delete opener[k]; if (!o) return;
    var el = o.el && document.contains(o.el) && o.el !== document.body ? o.el : o.sel ? document.querySelector(o.sel) : null;
    if (el) el.focus();
  }

  /* ---------- record viewer with photo and PDF preview ---------- */
  var localFiles = {};   // files added in this session: record id -> {url, type, name, size}
  var IMG_EXT = /\.(png|jpe?g|gif|webp|bmp|svg)$/i, PDF_EXT = /\.pdf$/i;
  function fileKind(name, type) {
    if ((type && type.indexOf("image/") === 0) || IMG_EXT.test(name || "")) return "image";
    if (type === "application/pdf" || PDF_EXT.test(name || "")) return "pdf";
    return name ? "file" : "none";
  }
  function fileIcon(kind) { return kind === "image" ? "image-square" : kind === "pdf" ? "file-pdf" : "file-text"; }
  function sizeText(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB"; }
  function previewHtml(kind, url, name) {
    if (kind === "image") return '<div class="pv pv-img"><img src="' + esc(url) + '" alt="' + esc(name) + '"></div>';
    if (kind === "pdf") return '<div class="pv pv-pdf"><iframe src="' + esc(url) + '#view=FitH" title="' + esc(name) + '"></iframe></div>';
    return '<div class="pv pv-none">' + icon("file-text") + "<p><b>" + esc(name) + "</b><br>This file type can’t be previewed here. Download it to open it.</p></div>";
  }
  function closeRecord() { var d = document.getElementById("recDrawer"); if (d) { d.remove(); document.body.classList.remove("drawer-open"); returnFocus("rec"); } }
  function notesHtml(t) {
    return String(t).split(/\n\s*\n/).map(function (blk) {
      var lines = blk.split("\n"), head = lines.length > 1 ? lines.shift() : "";
      return '<div class="rn">' + (head ? "<b>" + esc(head) + "</b>" : "") + "<p>" + esc(lines.join("\n")).replace(/\n/g, "<br>") + "</p></div>";
    }).join("");
  }
  function openRecord(id) {
    var e = state.evidence.find(function (x) { return x.id === id; }); if (!e) return;
    closeRecord(); rememberFocus("rec");
    var lf = localFiles[id], kind = fileKind(e.file, lf && lf.type);
    var meta = [["Filed", longDate(e.date)], ["Type", e.type], ["Project", project(e.project).name], ["Person", person(e.person).name], ["Source", e.source]]
      .map(function (m) { return "<dt>" + m[0] + "</dt><dd>" + esc(m[1] || "") + "</dd>"; }).join("");
    var pv;
    if (lf) pv = previewHtml(kind, lf.url, e.file);
    else if (MODE === "live" && e.filePath) pv = '<div class="pv pv-load" id="pvSlot">' + icon(fileIcon(kind)) + "<p>Loading the file…</p></div>";
    else if (e.file) pv = '<div class="pv pv-none">' + icon(fileIcon(kind)) + "<p><b>" + esc(e.file) + "</b><br>This is a sample record, so there is no file to show. Files you add preview here straight away.</p></div>";
    else pv = '<div class="pv pv-none">' + icon("file-text") + "<p>" + (e.notes ? "Written in the portal. The notes below are the record." : "No file is attached to this record. The description is the record.") + "</p></div>";
    document.body.insertAdjacentHTML("beforeend",
      '<div class="drawer rec-drawer" id="recDrawer"><div class="drawer-scrim" data-act="rec-close"></div>' +
      '<aside class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="rec-t">' +
      '<header class="drawer-head"><h2 id="rec-t">' + esc(e.title) + '</h2><button class="icon-btn" type="button" data-act="rec-close" aria-label="Close record">' + icon("x") + "</button></header>" +
      '<div class="drawer-body stack-sm">' + pv +
        '<div class="row" id="pvActions">' + (lf ? '<a class="btn alt small" href="' + esc(lf.url) + '" target="_blank" rel="noopener">' + icon("arrow-square-out") + "Open full size</a>" : "") + "</div>" +
        '<dl class="rec-meta">' + meta + "</dl>" + (e.notes ? '<div class="rec-notes">' + notesHtml(e.notes) + "</div>" : "") +
        '<p class="rec-lock small muted">' + ICON_LOCK + "Locked on " + longDate(e.date) + ". It can’t be edited or deleted.</p>" +
      "</div></aside></div>");
    document.body.classList.add("drawer-open");
    var x = document.querySelector("#recDrawer .icon-btn"); if (x) x.focus();
    if (!lf && MODE === "live" && e.filePath) {
      sb.storage.from("evidence").createSignedUrl(e.filePath, 600).then(function (r) {
        var slot = document.getElementById("pvSlot"); if (!slot) return;
        if (r.error || !r.data) { slot.innerHTML = icon("file-text") + "<p>The file could not be loaded. Check your connection and try again.</p>"; return; }
        var url = r.data.signedUrl;
        slot.outerHTML = previewHtml(kind, url, e.file);
        var acts = document.getElementById("pvActions");
        if (acts) acts.innerHTML = '<a class="btn alt small" href="' + esc(url) + '" target="_blank" rel="noopener">' + icon("arrow-square-out") + "Open full size</a>" +
          '<a class="btn alt small" href="' + esc(url) + '&download=" rel="noopener">' + icon("download-simple") + "Download</a>";
      });
    }
  }

  /* ---------- drag and drop ---------- */
  var MAX_FILE = 50 * 1024 * 1024;
  function showPicked(input) {
    var f = input.files && input.files[0], box = document.getElementById("dz-picked"), zone = input.closest(".dropzone");
    if (!box) return;
    if (!f) { box.innerHTML = ""; if (zone) zone.classList.remove("has-file"); return; }
    if (f.size > MAX_FILE) {
      box.innerHTML = '<p class="dz-err" role="alert">' + esc(f.name) + " is " + sizeText(f.size) + ". The limit is 50 MB. Choose a smaller file.</p>";
      try { input.value = ""; } catch (err) {}
      if (zone) zone.classList.remove("has-file");
      return;
    }
    var kind = fileKind(f.name, f.type), thumb = kind === "image" ? '<img src="' + URL.createObjectURL(f) + '" alt="">' : icon(fileIcon(kind));
    box.innerHTML = '<div class="dz-file">' + thumb + "<div><b>" + esc(f.name) + '</b><span class="small muted">' + sizeText(f.size) + '</span></div><button class="linkbtn" type="button" data-act="dz-clear">Remove</button></div>';
    if (zone) zone.classList.add("has-file");
    var title = document.getElementById("ev-title");
    if (title && !title.value.trim()) { var nm = f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim(); title.value = nm.charAt(0).toUpperCase() + nm.slice(1); title.dispatchEvent(new Event("input", {bubbles: true})); }
  }
  function putFile(file) {
    var input = document.getElementById("ev-file"); if (!input || !file) return;
    try { var dt = new DataTransfer(); dt.items.add(file); input.files = dt.files; } catch (err) { return; }
    showPicked(input);
  }
  function dropTarget() { return (route === "evidence" || route === "project") && canWrite() && app.querySelector("#dr-evidence, #f-evidence"); }
  var dragDepth = 0, dropVeil = null;
  function veil(on) {
    if (on && !dropVeil) {
      dropVeil = document.createElement("div"); dropVeil.className = "drop-veil";
      dropVeil.innerHTML = '<div class="drop-card">' + icon("upload-simple") + "<b>Drop your file here</b><span>Photos, PDFs and documents up to 50 MB</span></div>";
      document.body.appendChild(dropVeil);
    } else if (!on && dropVeil) { dropVeil.remove(); dropVeil = null; }
  }
  function hasFiles(e) { return e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], "Files") >= 0; }
  document.addEventListener("dragenter", function (e) {
    if (!hasFiles(e)) return;
    var zone = e.target.closest && e.target.closest(".dropzone");
    if (zone) { zone.classList.add("over"); return; }
    if (!dropTarget() || document.querySelector(".drawer:not([hidden])")) return;
    dragDepth++; veil(true);
  });
  document.addEventListener("dragover", function (e) { if (hasFiles(e) && (dropVeil || (e.target.closest && e.target.closest(".dropzone")))) e.preventDefault(); });
  document.addEventListener("dragleave", function (e) {
    var zone = e.target.closest && e.target.closest(".dropzone");
    if (zone && !zone.contains(e.relatedTarget)) zone.classList.remove("over");
    if (dropVeil && --dragDepth <= 0) { dragDepth = 0; veil(false); }
  });
  document.addEventListener("drop", function (e) {
    if (!hasFiles(e)) return;
    var zone = e.target.closest && e.target.closest(".dropzone");
    if (!zone && !dropVeil) return;
    e.preventDefault(); dragDepth = 0; veil(false);
    if (zone) zone.classList.remove("over");
    var f = e.dataTransfer.files && e.dataTransfer.files[0]; if (!f) return;
    if (!zone) openDrawer("dr-evidence");
    setTimeout(function () { putFile(f); }, zone ? 0 : 80);
  });
  document.addEventListener("change", function (e) { if (e.target.id === "ev-file") showPicked(e.target); });

  /* ---------- guided first-run setup ---------- */
  var wiz = null;
  function wizKey() { return "sred-wizard-" + (MODE === "live" ? orgId : "demo"); }
  function wizSeen() { try { return localStorage.getItem(wizKey()) === "done"; } catch (e) { return false; } }
  function wizStep() {
    var s = wiz.step, ye = wiz.ye || yearEnd(), dots = [0, 1, 2, 3, 4].map(function (i) { return '<span class="wz-dot' + (i === s ? " on" : i < s ? " done" : "") + '"></span>'; }).join("");
    var body, next = "Continue", back = s > 0 && s < 4;
    if (s === 0) {
      body = '<div class="wz-hero">' + icon("rocket-launch") + "</div><h2 id=\"wz-t\">Let’s set up " + esc(companyName()) + "</h2>" +
        '<p class="lead">Three short steps, about two minutes. You can change everything later.</p>' +
        '<ol class="wz-list"><li>Your tax year end, so every deadline is right</li><li>Your first R&amp;D project</li><li>Who works on R&amp;D</li></ol>';
      next = "Start";
    } else if (s === 1) {
      var due = addMonthsCRA(ye, 18);
      body = '<p class="eyebrow">Step 1 of 3</p><h2 id="wz-t">When does your tax year end?</h2><p class="hint">It is on your last T2 return. Most companies use December 31.</p>' +
        '<div class="field"><label for="wz-ye">Last day of the tax year</label><input id="wz-ye" type="date" value="' + ye + '"></div>' +
        '<p class="wz-note" id="wz-due">Your SR&amp;ED claim for this year is due <b>' + longDate(due) + "</b>.</p>";
    } else if (s === 2) {
      body = '<p class="eyebrow">Step 2 of 3</p><h2 id="wz-t">What are you working on?</h2><p class="hint">Name one technical problem your team is trying to solve. Add more later.</p>' +
        '<div class="field"><label for="wz-name">Project name</label><input id="wz-name" value="' + esc(wiz.name || "") + '" placeholder="For example: Sensor enclosure heat test"></div>' +
        '<div class="field"><label for="wz-goal">What are you trying to achieve? (optional)</label><textarea id="wz-goal" rows="3" placeholder="For example: keep the sensor working from −40°C to 50°C">' + esc(wiz.goal || "") + "</textarea></div>" +
        (state.projects.length ? '<p class="hint">You already have ' + plural(state.projects.length, "project", "projects") + ". Leave this blank to skip.</p>" : "");
    } else if (s === 3) {
      body = '<p class="eyebrow">Step 3 of 3</p><h2 id="wz-t">Who works on R&amp;D?</h2><p class="hint">Everyone who works on these projects logs their hours each week, so their wages count in the claim.</p>' +
        '<ul class="wz-people">' + state.people.map(function (p) { return "<li>" + icon("users") + "<span><b>" + esc(p.name) + '</b><span class="small muted">' + esc(p.role || "") + "</span></span></li>"; }).join("") + "</ul>" +
        (MODE === "live" ? '<p class="hint">Invite the rest of your team from the Team page when you finish.</p>' : '<p class="hint">In your own portal, you invite people by email from the Team page.</p>');
    } else {
      body = '<div class="wz-hero done">' + icon("check-circle") + '</div><h2 id="wz-t">You’re set up</h2><p class="lead">Here is what to do this week:</p>' +
        '<ol class="wz-list"><li>Add a record whenever a test, design change or meeting happens</li><li>Log hours by project each Monday</li><li>Answer CRA’s three questions on each project as you go</li></ol>';
      next = wiz.pid ? "Open my project" : "Go to the overview";
    }
    return '<div class="wz-box" role="dialog" aria-modal="true" aria-labelledby="wz-t"><div class="wz-top"><div class="wz-dots" aria-hidden="true">' + dots + '</div><button class="linkbtn" type="button" data-act="wz-skip">' + (s === 4 ? "Close" : "Skip for now") + "</button></div>" +
      '<div class="wz-body">' + body + '</div><div class="wz-foot">' + (back ? '<button class="btn alt" type="button" data-act="wz-back">Back</button>' : "<span></span>") +
      '<button class="btn" type="button" data-act="wz-next">' + next + "</button></div></div>";
  }
  function wizRender() {
    var el = document.getElementById("wizard");
    if (!el) { el = document.createElement("div"); el.id = "wizard"; el.className = "wizard"; document.body.appendChild(el); }
    el.innerHTML = '<div class="wz-scrim"></div>' + wizStep();
    document.body.classList.add("drawer-open");
    setTimeout(function () { var f = el.querySelector(".wz-body input, .wz-body textarea") || el.querySelector("[data-act='wz-next']"); if (f) f.focus(); }, 40);
  }
  function openWizard() { if (!termsOpen()) { TERMS.prompt(); return; } if (!canManage() || !canWrite()) { toast("Only a company admin can run the guided setup.", true); return; } rememberFocus("wiz"); wiz = {step: 0, ye: state.yearEnd || yearEnd(), name: "", goal: "", pid: null}; wizRender(); }
  function closeWizard(done) {
    var el = document.getElementById("wizard"); if (el) el.remove();
    document.body.classList.remove("drawer-open");
    try { localStorage.setItem(wizKey(), "done"); } catch (e) {}
    wiz = null;
    if (done) render();
    returnFocus("wiz");
  }
  function wizNext() {
    var s = wiz.step;
    if (s === 1) {
      var v = (document.getElementById("wz-ye") || {}).value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v || "")) { toast("Choose the last day of your tax year.", true); return; }
      wiz.ye = v; changeYear(v, state.sbd !== false);
    }
    if (s === 2) {
      wiz.name = (document.getElementById("wz-name") || {}).value.trim(); wiz.goal = (document.getElementById("wz-goal") || {}).value.trim();
      if (!wiz.name && !state.projects.length) { toast("Give your first project a name, or skip for now.", true); return; }
      if (wiz.name && !wiz.pid && !canAddProject()) { toast(projectLimitMsg(), true); return; }
      if (wiz.name && !wiz.pid) {
        var np = {id: uuid(), name: wiz.name, status: "Active", objective: wiz.goal, uncertainty: "", hypothesis: "", results: ""};
        state.projects.push(np); persist.addProject(np);
        if (wiz.goal) persist.projectField(np.id, "objective", wiz.goal);
        wiz.pid = np.id;
      }
    }
    if (s === 4) {
      var pid = wiz.pid; closeWizard(false);
      if (pid) { state.ptab = "overview"; location.hash = "project/" + pid; } else if (location.hash === "#overview") render(); else location.hash = "overview";
      return;
    }
    wiz.step++; wizRender();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-act]"); if (!b) return;
    var a = b.getAttribute("data-act");
    if (a === "rec") { openRecord(b.getAttribute("data-id")); return; }
    if (a === "rec-close") { closeRecord(); return; }
    if (a === "dz-clear") { var i = document.getElementById("ev-file"); if (i) { try { i.value = ""; } catch (err) {} showPicked(i); } return; }
    if (a === "wizard") { openWizard(); return; }
    if (!wiz) return;
    if (a === "wz-next") wizNext();
    else if (a === "wz-back") { wiz.step--; wizRender(); }
    else if (a === "wz-skip") closeWizard(true);
  });
  document.addEventListener("input", function (e) {
    if (e.target.id === "wz-ye" && /^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) {
      var d = document.getElementById("wz-due"); if (d) d.innerHTML = "Your SR&amp;ED claim for this year is due <b>" + longDate(addMonthsCRA(e.target.value, 18)) + "</b>.";
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (wiz) { e.preventDefault(); closeWizard(true); return; }
    if (document.getElementById("recDrawer")) { e.preventDefault(); closeRecord(); }
  });
  function maybeWizard() {
    if (MODE === "live" && canManage() && termsOpen() && !wizSeen() && (!state.yearEnd || !state.projects.length)) setTimeout(openWizard, 400);
  }

  /* ---------- rail tooltips ---------- */
  var railTip = document.createElement("div"); railTip.className = "rail-tip"; railTip.setAttribute("aria-hidden", "true"); document.body.appendChild(railTip);
  function tipFor(t) {
    if (!t || appShell.getAttribute("data-side") !== "closed" || mqNarrow.matches) { railTip.classList.remove("on"); return; }
    var r = t.getBoundingClientRect();
    railTip.textContent = t.getAttribute("data-label") || t.title || "";
    railTip.style.left = (r.right + 12) + "px"; railTip.style.top = (r.top + r.height / 2) + "px";
    railTip.classList.add("on");
  }
  nav.addEventListener("mouseover", function (e) { tipFor(e.target.closest(".tab")); });
  nav.addEventListener("mouseleave", function () { railTip.classList.remove("on"); });
  nav.addEventListener("focusin", function (e) { tipFor(e.target.closest(".tab")); });
  nav.addEventListener("focusout", function () { railTip.classList.remove("on"); });
  document.getElementById("side").addEventListener("scroll", function () { railTip.classList.remove("on"); }, {passive: true});

  /* ---------- start ---------- */
  var BASE_NAV = NAV.slice();
  function startDemo(data) {
    MODE = "demo"; ROLE = "admin";
    if (data && data.state) state = data.state;
    if (liveReady() && banner) banner.querySelector("span").insertAdjacentHTML("beforeend", ' <a href="./" data-act="exit-demo" style="color:inherit">Sign in instead</a>');
    meta.innerHTML = '<div class="user"><span class="avatar" aria-hidden="true">DA<span class="u-dot"></span></span><span class="user-text"><span class="user-mail">Demo account</span><span class="user-role">Company admin</span></span>' +
      '<a class="u-act" href="#company">Profile</a></div>';
    route = routeFromHash();
    if (TERMS) { var ent = TERMS.entry(route); if (ent !== route) { route = ent; history.replaceState(null, "", location.pathname + location.search + "#" + ent); } }
    firstAnim = true;
    render(false);
  }
  async function boot() {
    if (!liveReady() || wantsDemo()) {
      var hot = window.claude && window.claude.hot;
      if (hot && hot.snapshot) hot.snapshot(function () { return {state: state}; });
      if (hot && hot.ready) hot.ready(startDemo); else startDemo((hot && hot.data) || {});
      return;
    }
    MODE = "live";
    meta.innerHTML = ""; banner.hidden = true;
    sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, {auth: {flowType: "pkce", detectSessionInUrl: true, persistSession: true},
      global: {fetch: function (u, o) { return fetch(u, leaving && o && typeof o.body === "string" && o.body.length < 60000 ? Object.assign({}, o, {keepalive: true}) : o); }}});
    showGate('<section class="gate-card"><p class="lead" role="status">Checking your sign-in...</p></section>');
    var s = await sb.auth.getSession();
    if (/[?&]code=/.test(location.search)) history.replaceState(null, "", location.pathname + location.hash);
    var session = s.data && s.data.session;
    if (!session) { showGate(signInHtml()); }
    else { await afterSignIn(session.user); }
    sb.auth.onAuthStateChange(function (ev, sess) {
      if (ev === "SIGNED_IN" && sess && !me) afterSignIn(sess.user);
      if (ev === "SIGNED_OUT") { me = null; showGate(signInHtml()); }
    });
  }
  boot();
})();
