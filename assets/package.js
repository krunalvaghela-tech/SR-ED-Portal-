/* Claim package, equipment register and pre-claim approval planner.
   The package is a worksheet in the order of CRA Form T661, version E (26), so an accountant or
   SR&ED advisor can prepare the claim from one place. It is not the form and nothing is filed from here.
   Line numbers and wording were checked against the CRA form on December 24, 2026. */
(function () {
  "use strict";
  var CUTOFF = "2024-12-15";     // capital property and leases count when acquired or used after this date
  var LINKS = {
    t661: "https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/t661.html",
    pre: "https://www.canada.ca/en/revenue-agency/services/scientific-research-experimental-development-tax-incentive-program/apply-pre-claim-approval.html"
  };

  window.SRED_PACKAGE = function (h) {
    var esc = h.esc, icon = h.icon, money = h.money;
    var cur = null, preCur = 0, eqOpen = false;

    /* ---------- data ---------- */
    function P() {
      var p = h.state.pkg || (h.state.pkg = {});
      p.projects = p.projects || {}; p.general = p.general || {}; p.equip = p.equip || []; p.pre = p.pre || [{}]; p.gate = p.gate || {};
      if (!p.pre.length) p.pre.push({});
      return p;
    }
    function row(pid) { var p = P(); return p.projects[pid] || (p.projects[pid] = {}); }
    function N(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
    function words(s) { s = String(s || "").trim(); return s ? s.split(/\s+/).length : 0; }
    function has(v) { return String(v == null ? "" : v).trim() !== ""; }
    function dis() { return h.canWrite ? "" : " disabled"; }

    /* ---------- lines 270 to 281: evidence types the portal can tick from filed records ---------- */
    var EV = [
      [270, "Project planning documents", ["Project plan", "Prior-art search", "Technical decision"]],
      [271, "Records of resources, time sheets", ["Timesheet"]],
      [272, "Design of experiments", ["Test plan"]],
      [273, "Project records, laboratory notebooks", ["Lab notes"]],
      [274, "Design, system architecture and source code", ["Design document", "Calculations", "Version history"]],
      [275, "Records of trial runs", []],
      [276, "Progress reports, minutes of meetings", ["Progress report", "Meeting minutes", "Technical email", "Partner report"]],
      [277, "Test protocols, data, results, analysis", ["Test data"]],
      [278, "Photographs and videos", ["Photo", "Video"]],
      [279, "Samples, prototypes, scrap", ["Prototype or sample"]],
      [280, "Contracts", ["Contract"]],
      [281, "Others", ["Receipt", "Invoice", "Ticket"]]
    ];
    function evidence(pid) {
      var recs = h.state.evidence.filter(function (e) { return e.project === pid; });
      return EV.map(function (b) {
        var hit = recs.filter(function (e) { return b[2].indexOf(e.type) >= 0 || (b[0] === 275 && e.type === "Test data" && /\b(run|trial|chamber)/i.test(e.title)); });
        var n = hit.length, note = n ? h.plural(n, "record", "records") : "Nothing filed yet";
        if (b[0] === 271 && !n && hours(pid) > 0) { n = 1; note = "Hours are logged"; }
        return {no: b[0], t: b[1], n: n, note: note};
      });
    }
    function hours(pid, who) { return h.yearHours(pid, who); }      // hours on file for the whole tax year
    function keyPeople(pid) {
      return h.state.people.filter(function (p) { return hours(pid, p.id) > 0; })
        .sort(function (a, b) { return hours(pid, b.id) - hours(pid, a.id); }).slice(0, 3);
    }

    /* ---------- equipment: which line each item lands on ---------- */
    function classify(e) {
      var use = N(e.use), cost = N(e.cost), proxy = method() !== "traditional";
      if (e.kind === "land") return {st: "crit", t: "Not eligible", line: "", v: 0, why: "Land, buildings and leasehold interests do not count."};
      if (!has(e.date)) return {st: "warn", t: "Date needed", line: "", v: 0, why: "Add the date you acquired it. Only equipment acquired after December 15, 2024 counts."};
      if (e.kind !== "lease" && e.date <= CUTOFF) return {st: "crit", t: "Too early", line: "", v: 0, why: "It was acquired on or before December 15, 2024, when capital equipment was not eligible."};
      if (e.kind !== "lease" && e.date > h.yearEnd()) return {st: "warn", t: "A later year", line: "", v: 0, why: "It was acquired after this tax year ended, so it belongs in a later claim."};
      if (use <= 50) return {st: "crit", t: "Not enough SR&ED use", line: "", v: 0, why: "SR&ED must take up more than half of its operating time. At " + use + "% it does not count."};
      if (e.kind === "lease") {
        if (use >= 90) return {st: "good", t: "Counts in full", line: "350", v: cost, why: "A lease used 90% or more for SR&ED. Enter only lease costs for use after December 15, 2024."};
        return proxy ? {st: "good", t: "Counts at half", line: "355", v: cost * 0.5, why: "A lease used mostly for SR&ED counts at 50% under the proxy method."} :
          {st: "warn", t: "Counts in overhead", line: "", v: 0, why: "Under the traditional method line 355 is zero. Your advisor includes the SR&ED share in overhead instead."};
      }
      if (e.cond === "used") return {st: "warn", t: "No credit", line: "", v: 0, why: "Used equipment does not earn the credit. Your advisor may still be able to deduct its cost."};
      if (use >= 90 && e.date < h.yearStart()) return {st: "warn", t: "An earlier year", line: "", v: 0, why: "The full cost belongs in the claim for the tax year you acquired it."};
      if (use >= 90) return {st: "good", t: "Counts in full", line: "390", v: cost, why: "New equipment used 90% or more for SR&ED. For a CCPC, the credit on it is 40% refundable."};
      // Shared use: a quarter counts in the first tax year that ends at least 12 months after you got it,
      // and another quarter in the first that ends at least 24 months after (CRA Shared-Use-Equipment Policy, May 2026).
      var term = [12, 24].map(function (m) { var need = h.addDays(h.addMonths(e.date, m), -1), y = h.yearEnd(); while (y < need) y = h.addMonths(y, 12); while (h.addMonths(y, -12) >= need) y = h.addMonths(y, -12); return y; });
      if (term.indexOf(h.yearEnd()) >= 0) return {st: "good", t: "Shared use", line: "504", v: cost * 0.25, why: "Used more than half the time for SR&ED, but under 90%. A quarter of the cost counts this tax year" + (h.yearEnd() === term[0] ? ", and another quarter in the year ending " + h.longDate(term[1]) + " if the use holds up." : ". This is the second and last quarter.")};
      if (h.yearEnd() < term[0]) return {st: "warn", t: "Shared use, from next year", line: "", v: 0, why: "Used more than half the time for SR&ED, but under 90%. Nothing counts this year. A quarter of the cost counts in the tax year ending " + h.longDate(term[0]) + ", and another quarter in the year ending " + h.longDate(term[1]) + ", if the use holds up."};
      return {st: "warn", t: "An earlier year", line: "", v: 0, why: "Both quarters of its cost belong in earlier claims."};
    }
    function eqTotals() {
      var t = {350: 0, 355: 0, 390: 0, 504: 0};
      P().equip.forEach(function (e) { var c = classify(e); if (c.line) t[c.line] += c.v; });
      return t;
    }

    /* ---------- the numbers: Part 3, Part 4 and Part 5 ---------- */
    function method() { return P().general.method || ""; }
    function totals() {
      var g = P().general, t = {wages: 0, materials: 0, contracts: 0, overhead: 0}, e = eqTotals(), proxy = method() !== "traditional";
      h.state.projects.forEach(function (pr) { var c = row(pr.id); ["wages", "materials", "contracts", "overhead"].forEach(function (k) { t[k] += N(c[k]); }); });
      var L = {};
      L[305] = Math.min(N(g.specified), t.wages); L[300] = t.wages - L[305]; L[306] = t.wages; L[309] = N(g.abroad); L[315] = N(g.unpaid);
      L[325] = Math.min(N(g.transformed), t.materials); L[320] = t.materials - L[325];
      L[340] = Math.max(0, t.contracts - N(g.related)); L[345] = Math.min(N(g.related), t.contracts);
      L[350] = e[350]; L[355] = proxy ? e[355] : 0; L[360] = proxy ? 0 : t.overhead; L[370] = N(g.third);
      L[380] = L[306] + L[309] + L[320] + L[325] + L[340] + L[345] + L[350] + L[355] + L[360] + L[370];
      L[390] = e[390]; L[400] = L[380] + L[390];
      L[502] = proxy ? Math.round(Math.max(0, t.wages - N(g.bonus)) * 0.55) : 0; L[504] = e[504];
      L[513] = h.fundingTotal(); L[529] = Math.round((L[340] + L[370]) * 0.2);
      L.q = Math.max(0, L[400] + L[502] + L[504] - L[513] - L[529] - L[345]);
      return {L: L, t: t, proxy: proxy};
    }

    /* ---------- readiness ---------- */
    function projChecks(pr) {
      var c = row(pr.id), ok = function (k, n) { var w = words(pr[k]); return w > 0 && w <= n; };
      return [["200", "Project title", has(pr.name)], ["202", "Start date", has(c.start)], ["204", "End date", has(c.end)], ["206", "Field of science code", has(c.field)],
        ["208", "New or continuing", has(c.status) && (c.status !== "pre" || has(c.caseNo))], ["242", "Uncertainty, up to 350 words", ok("uncertainty", 350)], ["244", "Work done, up to 700 words", ok("hypothesis", 700)],
        ["246", "Advancement, up to 350 words", ok("results", 350)], ["253", "Who prepared the write-up", has(c.prep) && has(c.prepName)], ["260", "Key people", keyPeople(pr.id).length > 0],
        ["270", "Supporting evidence", evidence(pr.id).some(function (e) { return e.n > 0; })]];
    }
    function pctOf(list) { return list.length ? Math.round(list.filter(function (x) { return x; }).length / list.length * 100) : 0; }
    function status() {
      var g = P().general, ps = h.state.projects, desc = [], ev = [];
      ps.forEach(function (pr) { projChecks(pr).forEach(function (x) { (x[0] === "270" ? ev : desc).push(x[2]); }); evidence(pr.id).filter(function (e) { return e.no !== 281 && e.no !== 280 && e.no !== 279; }).forEach(function (e) { ev.push(e.n > 0); }); });
      var costs = ps.map(function (pr) { return N(row(pr.id).wages) > 0; }).concat([has(g.method)]);
      var file = [has(h.company().business_number), has(g.fin || h.company().contact_name), has(g.tech), has(g.prep) && (g.prep === "none" || (has(g.firm) && has(g.bill)))];
      var s = {desc: pctOf(desc), ev: pctOf(ev), costs: pctOf(costs), file: pctOf(file)};
      s.all = Math.round((s.desc * 4 + s.ev * 2 + s.costs * 3 + s.file) / 10);
      return s;
    }

    /* ---------- small builders ---------- */
    // b = where the value lives: g.key (general), p.<project>.key, r.<index>.key (planned project), q.key (gate)
    function inp(b, v, o) {
      o = o || {};
      var id = "k-" + b.replace(/\W/g, "-");
      if (o.opts) return '<select id="' + id + '" data-k="' + b + '" data-fk="' + id + '"' + dis() + ">" + o.opts.map(function (x) { return '<option value="' + x[0] + '"' + (String(v || "") === x[0] ? " selected" : "") + ">" + x[1] + "</option>"; }).join("") + "</select>";
      return '<input id="' + id + '" data-k="' + b + '" data-fk="' + id + '" type="' + (o.type || "text") + '" value="' + esc(v == null ? "" : v) + '"' + (o.type === "number" ? ' min="0" step="1" inputmode="decimal"' : "") + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : "") + (o.label ? ' aria-label="' + esc(o.label) + '"' : "") + dis() + ">";
    }
    function line(no, label, b, v, o) {
      o = o || {};
      return '<div class="cp-l"><span class="cp-no">' + no + '</span><label for="k-' + b.replace(/\W/g, "-") + '">' + label + (o.hint ? '<span class="hint">' + o.hint + "</span>" : "") + "</label><div>" + inp(b, v, o) + "</div></div>";
    }
    function show(no, label, val, o) {
      o = o || {};
      return '<div class="cp-l' + (o.sum ? " sum" : "") + (o.tall ? " tall" : "") + '"><span class="cp-no">' + no + '</span><span class="cp-lb">' + label + (o.hint ? '<span class="hint">' + o.hint + "</span>" : "") + '</span><span class="val' + (o.amt ? " cp-amt" : "") + (o.miss ? " miss" : "") + '"' + (o.out ? ' data-o="' + o.out + '"' : "") + ">" + val + "</span></div>";
    }
    function meterCell(to, label, pct, key) {
      return '<button type="button" data-kk="jump" data-to="' + to + '"><span class="hint">' + label + '</span><b data-o="s.' + key + '">' + pct + '%</b><span class="pb-t" aria-hidden="true"><span data-w="' + key + '" style="width:' + pct + '%"></span></span></button>';
    }
    function sheetNote() { return '<div class="notice"><b>A worksheet, not the form.</b> It follows CRA Form T661, version E (26), line by line. Nothing is sent to CRA from here. Your accountant or SR&amp;ED advisor checks it, decides what to claim and files it. <a href="' + LINKS.t661 + '" target="_blank" rel="noopener">See the form on CRA’s site</a></div>'; }

    /* ---------- page: claim package ---------- */
    var ST = [["", "Choose one"], ["cont", "208 Continues a claimed project"], ["first", "210 First claim for this project"], ["pre", "212 Pre-approved by CRA"]];
    var WHO = [["", "Choose one"], ["253", "253 Employee on the project"], ["255", "255 Another employee"], ["257", "257 Outside consultant"]];
    var BILL = [["", "Choose one"], ["1", "1 Contingency fee"], ["2", "2 Hourly rate"], ["3", "3 Daily rate"], ["4", "4 Flat fee"], ["5", "5 Other"]];
    function vPackage() {
      if (!h.allows("export")) return '<section class="stack" aria-labelledby="h-main">' + h.pageHead("Claim package", "Claim package", "Everything your advisor needs, laid out like CRA’s Form T661.") + sheetNote() +
        h.upsell("Claim package", "Your project write-ups, evidence, people and costs, laid out line by line in the order of CRA Form T661, ready to copy, print or download for your advisor. Your records stay safe on every plan. The claim package is part of Growth and Scale.") + "</section>";
      var ps = h.state.projects, s = status(), g = P().general, co = h.company();
      if (!ps.length) return '<section class="stack" aria-labelledby="h-main">' + h.pageHead("Claim package", "Claim package", "Add a project first. Your claim package builds itself from there.") + '<div class="row"><a class="btn" href="#projects">Add a project</a></div></section>';
      if (!ps.some(function (p) { return p.id === cur; })) cur = ps[0].id;
      var pr = ps.find(function (p) { return p.id === cur; }), c = row(cur), T = totals(), L = T.L, m = money.format, k = "p." + cur + ".";
      var pick = '<div class="cp-pick" role="group" aria-label="Project">' + ps.map(function (p) { return '<button type="button" class="chip' + (p.id === cur ? " on" : "") + '" aria-pressed="' + (p.id === cur) + '" data-kk="proj" data-v="' + p.id + '" data-fk="cp-' + p.id + '">' + esc(p.name) + "</button>"; }).join("") + "</div>";
      var text = function (no, label, key, lim) {
        var w = words(pr[key]), bad = !w || w > lim;
        return show(no, label, w ? "" : "Not written yet", {tall: true, miss: !w, hint: '<span' + (bad ? ' class="val miss"' : "") + ">" + w + " of " + lim + " words</span> · <a href=\"#project/" + pr.id + '" data-kk="t661">Edit</a>'})
          .replace(/<span class="val( miss)?">[^<]*<\/span><\/div>$/, w ? '<p class="val">' + esc(pr[key]) + "</p></div>" : '<span class="val miss">Not written yet</span></div>');
      };
      var kp = keyPeople(cur), eq = P().equip.filter(function (e) { return e.project === cur && classify(e).line === "390"; });
      var part2 = '<section class="card stack-sm" id="cp-2" tabindex="-1"><div class="row between"><h2><span class="soft">Part 2.</span> Project information</h2><span class="stamp">Line 050: ' + h.plural(ps.length, "project", "projects") + "</span></div>" + pick +
        '<div class="cp-lines">' +
          show("200", "Project title", esc(pr.name)) +
          line("202", "Start date", k + "start", c.start, {type: "date"}) + line("204", "Completion or expected completion date", k + "end", c.end, {type: "date"}) +
          line("206", "Field of science or technology code", k + "field", c.field, {hint: "Pick it from the code list in CRA’s Guide T4088.", ph: "For example 2.02.03"}) +
          line("208", "New, continuing or pre-approved", k + "status", c.status, {opts: ST}) +
          line("214", "Pre-approval case number", k + "caseNo", c.caseNo, {hint: "Only if CRA pre-approved the project."}) +
          line("218", "Done jointly with other businesses?", k + "joint", c.joint, {hint: "If yes, give their names and business numbers (lines 220 and 221).", ph: "No, or names and BN"}) +
          text("242", "Technological uncertainty", "uncertainty", 350) + text("244", "Work done this tax year", "hypothesis", 700) + text("246", "Advancement", "results", 350) +
          line("253", "Who prepared this write-up", k + "prep", c.prep, {opts: WHO}) + line("254", "Their name, and firm if outside", k + "prepName", c.prepName) +
          show("260", "Key people, by hours logged", kp.length ? kp.map(function (p) { return esc(p.name) + ", " + esc(p.role || "role needed"); }).join("<br>") : "No hours logged", {miss: !kp.length, hint: "Up to three. Add their qualifications and experience (line 261)."}) +
          line("261", "Their qualifications and experience", k + "quals", c.quals, {ph: "For example P.Eng., 12 years in controls"}) +
          show("262", "Equipment claimed for this project", eq.length ? eq.map(function (e) { return esc(e.name) + ", " + N(e.use) + "%"; }).join("<br>") : "None", {hint: '<a href="#equipment">Open the equipment register</a>'}) +
        "</div></section>";
      var ev = evidence(cur), on = ev.filter(function (e) { return e.n; }).length;
      var evid = '<section class="card stack-sm" id="cp-ev" tabindex="-1"><div class="row between"><h2><span class="soft">Lines 270 to 281.</span> Evidence you hold</h2><span class="stamp">' + on + " of 12 ticked</span></div>" +
        '<p class="hint">Ticked from the records filed under ' + esc(pr.name) + ". You don’t need all twelve. CRA can ask to see anything you tick.</p>" +
        '<ul class="cp-ev">' + ev.map(function (e) { return '<li class="' + (e.n ? "on" : "") + '"><span class="cp-box" aria-hidden="true">' + (e.n ? "✓" : "") + "</span><span>" + e.t + '<span class="sr">' + (e.n ? ", ticked" : ", not ticked") + '</span></span><span class="cp-no">' + e.no + '</span><span class="small">' + e.note + "</span></li>"; }).join("") + "</ul>" +
        '<div class="row"><a class="btn alt small" href="#evidence">Add a record</a></div></section>';
      var cost = function (pid, key, name, lab) { return '<td class="r">' + inp("p." + pid + "." + key, row(pid)[key], {type: "number", label: name + ", " + lab}) + "</td>"; };
      var part6 = '<section class="card stack-sm" id="cp-6" tabindex="-1"><h2><span class="soft">Part 6A.</span> Costs by project</h2><p class="hint">Type this tax year’s SR&amp;ED costs for each project. Wages are the SR&amp;ED share only: use the hours in Timesheets to split them. The totals below fill in as you type.</p>' +
        '<div class="table-wrap cp-table"><table><thead><tr><th>Project (750)</th><th class="r">Wages (752)</th><th class="r">Materials (754)</th><th class="r">Contracts (756)</th><th class="r">Overhead (758)</th><th class="r">Hours this year</th></tr></thead><tbody>' +
        ps.map(function (p) { return "<tr><td><b>" + esc(p.name) + "</b></td>" + cost(p.id, "wages", p.name, "wages") + cost(p.id, "materials", p.name, "materials") + cost(p.id, "contracts", p.name, "contracts") + (T.proxy ? '<td class="r muted">Proxy</td>' : cost(p.id, "overhead", p.name, "overhead")) + '<td class="r num">' + h.fmt(hours(p.id)) + "</td></tr>"; }).join("") +
        '</tbody><tfoot><tr><td>Total</td><td class="r num" data-o="t.wages">' + m(T.t.wages) + '</td><td class="r num" data-o="t.materials">' + m(T.t.materials) + '</td><td class="r num" data-o="t.contracts">' + m(T.t.contracts) + '</td><td class="r num" data-o="t.overhead">' + (T.proxy ? "–" : m(T.t.overhead)) + "</td><td></td></tr></tfoot></table></div></section>";
      var a = function (no, label, key, o) { o = o || {}; o.amt = true; o.out = "L." + key; return show(no, label, m(L[key]), o); };
      var part3 = '<section class="card stack-sm" id="cp-3" tabindex="-1"><h2><span class="soft">Part 3.</span> SR&amp;ED spending</h2><div class="fields cp-grid">' +
          '<div class="field"><label for="k-g-method">Overhead method</label>' + inp("g.method", g.method, {opts: [["", "Choose with your advisor"], ["proxy", "160 Proxy: 55% of wages"], ["traditional", "162 Traditional: actual costs"]]}) + '<p class="hint">The choice cannot be changed after you file.</p></div>' +
          '<div class="field"><label for="k-g-specified">Of the wages, paid to owners and related staff</label>' + inp("g.specified", g.specified, {type: "number"}) + '<p class="hint">People with 10% or more ownership, or related to an owner.</p></div>' +
          '<div class="field"><label for="k-g-bonus">Of the wages, bonuses and taxable benefits</label>' + inp("g.bonus", g.bonus, {type: "number"}) + '<p class="hint">They come out of the proxy calculation.</p></div>' +
          '<div class="field"><label for="k-g-transformed">Of the materials, transformed into something else</label>' + inp("g.transformed", g.transformed, {type: "number"}) + '<p class="hint">The rest is treated as consumed.</p></div>' +
          '<div class="field"><label for="k-g-related">Of the contracts, with related companies</label>' + inp("g.related", g.related, {type: "number"}) + "</div>" +
          '<div class="field"><label for="k-g-third">Payments to colleges and institutes</label>' + inp("g.third", g.third, {type: "number"}) + '<p class="hint">Also needs Form T1263.</p></div>' +
          '<div class="field"><label for="k-g-abroad">Wages for SR&amp;ED outside Canada</label>' + inp("g.abroad", g.abroad, {type: "number"}) + '<p class="hint">Limited to 10% of Canadian SR&amp;ED wages.</p></div>' +
          '<div class="field"><label for="k-g-unpaid">Wages unpaid 180 days after year end</label>' + inp("g.unpaid", g.unpaid, {type: "number"}) + '<p class="hint">Reported on line 315, not added to the total.</p></div></div>' +
        '<div class="cp-lines nums">' + a("300", "Wages, employees", 300) + a("305", "Wages, owners and related staff", 305) + a("309", "Wages outside Canada", 309) + a("320", "Materials consumed", 320) + a("325", "Materials transformed", 325) +
          a("340", "Contracts, at arm’s length", 340) + a("345", "Contracts, related companies", 345) + a("350", "Leases used 90% or more for SR&amp;ED", 350, {hint: "From the equipment register"}) + a("355", "Leases used mostly for SR&amp;ED", 355) + a("360", "Overhead, traditional method", 360) + a("370", "Third-party payments", 370) +
          a("380", "Total current spending", 380, {sum: true}) + a("390", "Capital equipment", 390, {hint: "From the equipment register"}) + a("400", "Total SR&amp;ED spending", 400, {sum: true}) + "</div></section>";
      var part4 = '<section class="card stack-sm" id="cp-4" tabindex="-1"><h2><span class="soft">Part 4.</span> Towards the credit</h2><p class="hint">The main adjustments between what you spent and what earns the credit. Your advisor completes the rest, including limits on owners’ salaries and unpaid amounts.</p>' +
        '<div class="cp-lines nums">' + a("400", "Total SR&amp;ED spending", 400) + a("502", "Add the proxy amount, 55% of wages", 502, {hint: "Zero under the traditional method"}) + a("504", "Add shared-use equipment", 504, {hint: "A quarter of the cost, in the years it counts"}) +
          a("513", "Less grants and subsidies logged", 513, {hint: '<a href="#funding">Costs and grants</a>. Provincial credits also come off.'}) + a("529", "Less 20% of contracts and third-party payments", 529) + a("345", "Less related-company contracts", 345) +
          a("", "Estimated qualified spending", "q", {sum: true, hint: "Before provincial credits and your advisor’s adjustments. Compare with line 570."}) + '</div><div class="row"><button class="btn alt" type="button" data-kk="est">Use these numbers in the credit illustration</button></div></section>';
      var part9 = '<section class="card stack-sm" id="cp-9" tabindex="-1"><h2><span class="soft">Parts 1 and 9.</span> Contacts and claim preparer</h2><p class="hint">CRA can charge a $1,000 penalty when the claim preparer details are missing or wrong.</p><div class="cp-lines">' +
          show("", "Business number", esc(co.business_number || "Missing"), {miss: !has(co.business_number), hint: '<a href="#company">Company profile</a>'}) +
          line("100", "Contact for the financial information", "g.fin", g.fin == null ? co.contact_name : g.fin) + line("115", "Contact for the technical information", "g.tech", g.tech) +
          line("935", "Did a claim preparer help?", "g.prep", g.prep, {opts: [["", "Choose one"], ["yes", "Yes, a firm or person helped"], ["none", "No preparer was involved"]]}) +
          line("940", "Preparer or firm name", "g.firm", g.firm == null ? co.advisor_firm : g.firm) + line("945", "Their business number", "g.firmBn", g.firmBn) + line("950", "How they charge", "g.bill", g.bill, {opts: BILL}) + line("955", "Their rate", "g.rate", g.rate, {hint: "The percentage, hourly or daily rate, or flat fee."}) + line("965", "Total fee paid or expected", "g.fee", g.fee, {type: "number"}) +
        "</div></section>";
      var fin = h.state.records.filter(function (r) { return r.status === "missing"; }).length;
      var ck = [
        ["Part 2 is complete for every project", ps.every(function (p) { return projChecks(p).every(function (x) { return x[2]; }); }), "", missing()],
        ["Overhead method chosen, proxy or traditional", has(g.method), "", "Lines 160 and 162"],
        ["Costs entered for every project", ps.every(function (p) { return N(row(p.id).wages) > 0; }), "", "Part 6A"],
        ["Payroll, receipts and contracts on file", !fin, "funding", fin ? h.plural(fin, "record", "records") + " missing" : "Costs and grants"],
        ["Claim preparer section answered", has(g.prep), "", "Part 9"],
        ["Schedule 31 prepared with the T661", g.s31 === "1", "s31", "Your advisor claims the federal credit on it"],
        ["Provincial form prepared", g.prov === "1", "prov", h.provForm()]
      ];
      var check = '<section class="card stack-sm" id="cp-8" tabindex="-1"><h2><span class="soft">Part 8.</span> Before it goes to your advisor</h2><ul class="cp-check">' + ck.map(function (x) {
        var manual = x[2] === "s31" || x[2] === "prov";
        return "<li>" + (x[1] ? icon("check-circle") : '<span class="off" aria-hidden="true"></span>') + "<div><b>" + x[0] + '</b><span class="sr">' + (x[1] ? ": done" : ": to do") + '</span><br><span class="small muted">' + esc(x[3]) + "</span></div>" +
          (manual ? (h.canWrite ? '<button class="btn alt small" type="button" data-kk="flag" data-v="' + x[2] + '" data-fk="cpf-' + x[2] + '">' + (x[1] ? "Undo" : "Mark done") + "</button>" : "") : x[2] ? '<a class="btn alt small" href="#' + x[2] + '">Open</a>' : "") + "</li>"; }).join("") +
        '</ul><p class="hint">Claim due ' + h.longDate(h.claimDue()) + ". CRA recommends filing at least 90 days before that, by " + h.longDate(h.addDays(h.claimDue(), -90)) + ".</p></section>";
      return '<section class="stack" aria-labelledby="h-main">' +
        h.pageHead("Claim package", "Claim package", "Your write-ups, records, people and costs, laid out like CRA’s Form T661. Fill in what’s missing, then hand it to your advisor.",
          '<button class="btn alt" type="button" data-kk="csv">' + icon("download-simple") + 'Download CSV</button><button class="btn alt" type="button" data-kk="copy">' + icon("copy") + 'Copy text</button><button class="btn" type="button" data-kk="print">Print or save PDF</button>', [s.all + "% ready"]) +
        '<div class="card cp-meter">' + meterCell("cp-2", "Project information", s.desc, "desc") + meterCell("cp-ev", "Evidence", s.ev, "ev") + meterCell("cp-6", "Costs", s.costs, "costs") + meterCell("cp-9", "Contacts and preparer", s.file, "file") + "</div>" +
        sheetNote() + part2 + evid + part6 + part3 + part4 + part9 + check + "</section>";
    }
    function missing() {
      var out = [];
      h.state.projects.forEach(function (p) { var m = projChecks(p).filter(function (x) { return !x[2]; }).map(function (x) { return x[0]; }); if (m.length) out.push(p.name + ": line" + (m.length > 1 ? "s " : " ") + m.join(", ")); });
      return out.length ? "Still needed. " + out.join(". ") : "All lines filled";
    }

    /* ---------- the package as text and CSV ---------- */
    function rowsOut() {
      var g = P().general, co = h.company(), T = totals(), L = T.L, out = [], pick = function (l, v) { var o = l.find(function (x) { return x[0] === v; }); return o && v ? o[1] : ""; };
      var add = function (part, pr, no, t, v) { out.push([part, pr, no, t, v == null ? "" : v]); };
      add("Part 1", "", "", "Company", co.legal_name || h.orgName); add("Part 1", "", "", "Business number", co.business_number); add("Part 1", "", "", "Tax year", h.longDate(h.yearStart()) + " to " + h.longDate(h.yearEnd()));
      add("Part 1", "", "050", "Number of projects", h.state.projects.length); add("Part 1", "", "100", "Financial contact", g.fin == null ? co.contact_name : g.fin); add("Part 1", "", "115", "Technical contact", g.tech);
      h.state.projects.forEach(function (p) {
        var c = row(p.id), a = function (no, t, v) { add("Part 2", p.name, no, t, v); };
        a("200", "Title", p.name); a("202", "Start date", c.start); a("204", "Completion date", c.end); a("206", "Field code", c.field); a("208/210/212", "Status", pick(ST, c.status)); if (has(c.caseNo)) a("214", "Pre-approval case number", c.caseNo);
        a("218", "Joint work", c.joint || "No"); a("242", "Uncertainty", p.uncertainty); a("244", "Work done", p.hypothesis); a("246", "Advancement", p.results);
        a("253/255/257", "Prepared by", [pick(WHO, c.prep), c.prepName].filter(Boolean).join(", ")); a("260", "Key people", keyPeople(p.id).map(function (x) { return x.name + " (" + x.role + ")"; }).join("; ")); a("261", "Qualifications", c.quals);
        a("262", "Equipment and % of use", P().equip.filter(function (e) { return e.project === p.id && classify(e).line === "390"; }).map(function (e) { return e.name + " " + N(e.use) + "%"; }).join("; ") || "None");
        a("270 to 281", "Evidence held", evidence(p.id).filter(function (e) { return e.n; }).map(function (e) { return e.no + " " + e.t; }).join("; "));
      });
      add("Part 3", "", "160/162", "Overhead method", g.method ? (T.proxy ? "Proxy" : "Traditional") : "Not chosen");
      [[300, "Wages, employees"], [305, "Wages, owners and related staff"], [309, "Wages outside Canada"], [315, "Unpaid wages (not in total)"], [320, "Materials consumed"], [325, "Materials transformed"], [340, "Contracts, arm's length"], [345, "Contracts, related"], [350, "Leases, 90%+ SR&ED"], [355, "Leases, mostly SR&ED"], [360, "Overhead"], [370, "Third-party payments"], [380, "Total current"], [390, "Capital equipment"], [400, "Total SR&ED spending"]].forEach(function (x) { add("Part 3", "", x[0], x[1], Math.round(L[x[0]])); });
      [[502, "Proxy amount"], [504, "Shared-use equipment"], [513, "Grants and subsidies logged"], [529, "20% of contracts and third-party"]].forEach(function (x) { add("Part 4", "", x[0], x[1], Math.round(L[x[0]])); });
      add("Part 4", "", "", "Estimated qualified spending, before advisor adjustments", Math.round(L.q));
      h.state.projects.forEach(function (p) { var c = row(p.id); [["752", "Wages", "wages"], ["754", "Materials", "materials"], ["756", "Contracts", "contracts"], ["758", "Overhead", "overhead"]].forEach(function (x) { if (x[2] !== "overhead" || !T.proxy) add("Part 6A", p.name, x[0], x[1], N(c[x[2]])); }); });
      P().equip.forEach(function (e) { var k = classify(e); add("Equipment", h.projName(e.project), k.line, e.name, h.money.format(N(e.cost)) + ", " + (e.date || "no date") + ", " + N(e.use) + "% SR&ED: " + k.t); });
      add("Part 9", "", g.prep === "none" ? "935" : "940", "Claim preparer", g.prep === "none" ? "None involved" : g.firm == null ? co.advisor_firm : g.firm); if (g.prep !== "none") { add("Part 9", "", "945", "Preparer business number", g.firmBn); add("Part 9", "", "950", "Billing arrangement", pick(BILL, g.bill)); add("Part 9", "", "955", "Billing rate", g.rate); add("Part 9", "", "965", "Fee", N(g.fee) || ""); }
      return out;
    }
    function textOut() {
      var last = "", o = ["SR&ED CLAIM PACKAGE" + (h.mode === "demo" ? " (SAMPLE DATA)" : ""), (h.company().legal_name || h.orgName) + ", prepared " + h.longDate(h.today), "Worksheet in the order of CRA Form T661, version E (26). Not a filed form."];
      rowsOut().forEach(function (r) { var k = r[0] + (r[1] ? ": " + r[1] : ""); if (k !== last) { o.push("", k.toUpperCase()); last = k; } o.push((r[2] !== "" ? r[2] + "  " : "") + r[3] + ": " + (has(r[4]) ? r[4] : "[missing]")); });
      return o.join("\n");
    }
    function csvOut() {
      var q = function (v) { v = String(v == null ? "" : v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
      return "\ufeff" + [["Part", "Project", "Line", "Item", "Value"]].concat(rowsOut()).map(function (r) { return r.map(q).join(","); }).join("\r\n");
    }
    function copy(t, msg) {
      var bad = function () { h.toast("Copy is not available here. Use Print instead.", true); };
      try { navigator.clipboard.writeText(t).then(function () { h.toast(msg); }, bad); } catch (e) { bad(); }
    }

    /* ---------- page: equipment register ---------- */
    function vEquipment() {
      var list = P().equip, t = eqTotals(), tot = t[390] + t[504] + t[350] + t[355], m = money.format;
      var items = list.map(function (e, i) {
        var k = classify(e);
        return '<li class="eq-i"><div class="stack-xs"><h3>' + esc(e.name) + '</h3><span class="small muted">' + [e.kind === "lease" ? "Leased" : e.cond === "used" ? "Bought used" : "Bought new", has(e.date) ? h.longDate(e.date) : "no date", m(N(e.cost)), N(e.use) + "% SR&amp;ED use", esc(h.projName(e.project))].join(" · ") + '</span></div><div class="eq-v"><b>' + (k.line ? m(k.v) : "–") + '</b><span class="pill ' + k.st + '">' + esc(k.t) + (k.line ? ", line " + k.line : "") + "</span></div>" +
          '<p class="eq-why">' + esc(k.why) + (h.canWrite ? ' <button class="linkbtn" type="button" data-kk="eq-del" data-v="' + i + '" aria-label="Remove ' + esc(e.name) + '">Remove</button>' : "") + "</p></li>";
      }).join("");
      var f = function (id, label, inner, hint) { return '<div class="field"><label for="' + id + '">' + label + "</label>" + inner + (hint ? '<p class="hint">' + hint + "</p>" : "") + "</div>"; };
      var opt = function (l) { return l.map(function (x) { return '<option value="' + x[0] + '">' + esc(x[1]) + "</option>"; }).join(""); };
      var form = '<form class="form card stack-sm" id="f-equip" novalidate><h2>Add equipment</h2><div class="fields">' +
        f("eq-name", "What is it?", '<input id="eq-name" name="name" placeholder="For example: Climatic test chamber">') +
        f("eq-kind", "Bought or leased?", '<select id="eq-kind" name="kind">' + opt([["buy", "Bought"], ["lease", "Leased"], ["land", "Land, building or leasehold"]]) + "</select>") +
        f("eq-cond", "New or used?", '<select id="eq-cond" name="cond">' + opt([["new", "New"], ["used", "Used by someone before you"]]) + "</select>") +
        f("eq-date", "Date acquired", '<input id="eq-date" name="date" type="date">', "For a lease, the start date.") +
        f("eq-cost", "Cost (CAD)", '<input id="eq-cost" name="cost" type="number" min="0" step="1" inputmode="decimal">', "For a lease, this tax year’s payments.") +
        f("eq-use", "Share of operating time on SR&amp;ED (%)", '<input id="eq-use" name="use" type="number" min="0" max="100" step="1" inputmode="numeric">', "Keep a usage log to support it.") +
        f("eq-proj", "Project", '<select id="eq-proj" name="project">' + opt(h.state.projects.map(function (p) { return [p.id, p.name]; })) + "</select>") +
        '</div><p class="field-err" id="eq-err" role="alert"></p><div class="row"><button class="btn" type="submit">Add equipment</button></div></form>';
      return '<section class="stack" aria-labelledby="h-main">' +
        h.pageHead("Equipment", "Equipment", "New equipment bought or leased for SR&amp;ED since December 15, 2024 can count in your claim. Add each item and we’ll show where it goes on Form T661, and why.",
          h.canWrite && !eqOpen ? '<button class="btn" type="button" data-kk="eq-open" data-fk="eq-open">' + "Add equipment</button>" : "", list.length ? [h.plural(list.length, "item", "items"), m(tot) + " counts this year"] : []) +
        (eqOpen && h.canWrite ? form : "") +
        (items ? '<section class="area stack-sm"><h2>Your equipment</h2><ul class="eq-l">' + items + "</ul></section>" : '<div class="card empty stack-sm"><h2>Nothing here yet.</h2><p class="hint">Test chambers, instruments, prototyping machines and computers used for R&amp;D all belong here.</p></div>') +
        '<div class="card stack-sm"><h2>How equipment counts</h2><div class="table-wrap"><table><thead><tr><th>Used for SR&amp;ED</th><th>If you bought it new</th><th>If you leased it</th></tr></thead><tbody>' +
          "<tr><td><b>90% or more</b></td><td>The full cost, line 390</td><td>The full lease cost, line 350</td></tr><tr><td><b>More than 50%, under 90%</b></td><td>A quarter of the cost in the first tax year ending at least 12 months after you got it, and a quarter the year after, line 504</td><td>Half the lease cost under the proxy method, line 355</td></tr><tr><td><b>50% or less</b></td><td>Does not count</td><td>Does not count</td></tr></tbody></table></div>" +
          '<p class="hint">Land, buildings and leasehold interests never count. If you later sell the equipment or use it commercially, some of the credit may have to be paid back. Your advisor confirms each item.</p></div></section>';
    }

    /* ---------- page: pre-claim approval ---------- */
    var GATE = [["corp", "Is the company a corporation or partnership in Canada?"], ["inc", "Is gross business income under $25 million?"], ["good", "Are your tax accounts in good standing?"], ["fresh", "Has the project not started, or only just begun?"], ["new", "Is this the first time the project goes to CRA?"]];
    var Q = [["u", "042", "What technological uncertainty will you try to overcome?", 500, "What is not known, and why standard practice cannot solve it."], ["d", "043", "What have you already checked?", 700, "The searches, papers, suppliers and experts you went to before starting."], ["w", "044", "What work do you plan, over up to three years?", 900, "The hypotheses, experiments and analysis, in order."]];
    function gateHtml() {
      var g = P().gate, no = GATE.filter(function (x) { return g[x[0]] === "no"; }).length, yes = GATE.filter(function (x) { return g[x[0]] === "yes"; }).length;
      var r = no ? ["crit", "Probably not for this project.", "CRA’s conditions need a yes to all five. You can still claim the project the usual way after year end."] : yes === GATE.length ? ["good", "You look able to apply.", "Draft the three answers below, then ask CRA for a case number."] : ["warn", (GATE.length - yes) + " left to answer.", "Answer all five to see whether it is worth applying."];
      return '<div aria-live="polite" class="stack-xs"><span class="pill ' + r[0] + '">' + r[1] + '</span><p class="hint">' + r[2] + "</p></div>";
    }
    function vApproval() {
      var p = P(), g = p.gate; preCur = Math.min(preCur, p.pre.length - 1);
      var d = p.pre[preCur], b = "r." + preCur + ".";
      var by = has(d.start) ? h.addDays(d.start, -63) : "";
      var seg = function (k) { return '<div class="seg" role="group" aria-label="Answer">' + [["yes", "Yes"], ["no", "No"]].map(function (o) { var on = g[k] === o[0]; return '<button type="button" class="seg-b' + (on ? " on" : "") + '" aria-pressed="' + on + '" data-kk="gate" data-k2="' + k + '" data-v="' + o[0] + '" data-fk="gate-' + k + o[0] + '"' + dis() + ">" + o[1] + "</button>"; }).join("") + "</div>"; };
      return '<section class="stack" aria-labelledby="h-main">' +
        h.pageHead("Pre-claim approval", "Pre-claim approval", "Since April 1, 2026, smaller companies can ask CRA if a planned project qualifies before starting the work. It is free and optional. If CRA later reviews a pre-approved claim, it takes 90 days instead of 180.",
          '<a class="btn alt" href="' + LINKS.pre + '" target="_blank" rel="noopener">CRA’s page ' + icon("arrow-square-out") + "</a>") +
        '<div class="card stack-sm"><h2>How it works</h2><ol class="pa-flow"><li><b>Ask for a case number</b><span class="small muted">Use CRA’s web form. They reply in 2 business days if you have claimed before and are in good standing, 5 if not.</span></li><li><b>Fill in Form T1322</b><span class="small muted">Up to three projects. Draft the answers here.</span></li><li><b>Submit it online</b><span class="small muted">Through My Business Account, before the work starts.</span></li><li><b>Get a decision in 8 weeks</b><span class="small muted">If approved, put the case number on T661 line 214.</span></li></ol></div>' +
        '<div class="card stack-sm"><h2>Can you apply?</h2><ul class="cp-check">' + GATE.map(function (x) { return '<li style="grid-template-columns:minmax(0,1fr) auto"><b>' + x[1] + "</b>" + seg(x[0]) + "</li>"; }).join("") + "</ul>" + gateHtml() + "</div>" +
        '<div class="card stack-sm"><div class="row between"><h2>Draft your answers</h2><button class="btn alt small" type="button" data-kk="pre-copy">' + icon("copy") + "Copy draft</button></div>" +
          '<div class="cp-pick" role="group" aria-label="Planned project">' + p.pre.map(function (x, i) { return '<button type="button" class="chip' + (i === preCur ? " on" : "") + '" aria-pressed="' + (i === preCur) + '" data-kk="pre" data-v="' + i + '" data-fk="pre-' + i + '">' + esc(x.title || "Planned project " + (i + 1)) + "</button>"; }).join("") +
            (p.pre.length < 3 && h.canWrite ? '<button type="button" class="chip" data-kk="pre-add" data-fk="pre-add">+ Add another</button>' : "") + "</div>" +
          '<div class="fields"><div class="field"><label for="k-r-' + preCur + '-title">Project title</label>' + inp(b + "title", d.title) + '</div><div class="field"><label for="k-r-' + preCur + '-start">Planned start</label>' + inp(b + "start", d.start, {type: "date"}) + '<p class="hint" data-o="by">' + (by ? "Ask for your case number by " + h.longDate(by) + " to have a decision before you start." : "We work out when to apply.") + "</p></div></div>" +
          Q.map(function (q) { var id = "k-r-" + preCur + "-" + q[0], w = words(d[q[0]]);
            return '<div class="field t661"><div class="t661-head"><span class="t661-tag">T1322 line ' + q[1] + '</span><span class="wc' + (w > q[3] ? " over" : "") + '" id="' + id + '-wc">' + w + " / " + q[3] + ' words</span></div><label for="' + id + '">' + q[2] + '</label><textarea id="' + id + '" rows="6" data-k="' + b + q[0] + '" data-max="' + q[3] + '" data-fk="' + id + '"' + dis() + ">" + esc(d[q[0]]) + '</textarea><p class="hint">' + q[4] + "</p></div>"; }).join("") +
        "</div>" +
        '<div class="notice"><b>Worth knowing.</b> Approval covers whether the work qualifies, not the dollar amount. You still file the T661 by the deadline, and you still need records of the work as it happens. There is no formal objection if CRA says no, but you can still claim the project.</div></section>';
    }

    /* ---------- events ---------- */
    function put(key, v) {
      var a = key.split("."), p = P();
      if (a[0] === "g") p.general[a[1]] = v; else if (a[0] === "p") row(a[1])[a[2]] = v; else if (a[0] === "r") p.pre[Number(a[1])][a[2]] = v;
      h.savePkg();
    }
    function refresh() {
      var T = totals(), s = status(), app = document.getElementById("app");
      [].forEach.call(app.querySelectorAll("[data-o]"), function (el) {
        var k = el.getAttribute("data-o").split("."), v;
        if (k[0] === "L") v = money.format(T.L[k[1]]); else if (k[0] === "t") v = k[1] === "overhead" && T.proxy ? "–" : money.format(T.t[k[1]]); else if (k[0] === "s") v = s[k[1]] + "%"; else return;
        if (el.textContent !== v) el.textContent = v;
      });
      [].forEach.call(app.querySelectorAll("[data-w]"), function (el) { el.style.width = s[el.getAttribute("data-w")] + "%"; });
    }
    document.addEventListener("input", function (ev) {
      var t = ev.target, k = t.getAttribute && t.getAttribute("data-k");
      if (!k || k.indexOf(".") < 0 || !h.canWrite) return;
      put(k, t.value);
      if (t.tagName === "TEXTAREA") { var w = words(t.value), mx = Number(t.getAttribute("data-max")), wc = document.getElementById(t.id + "-wc"); if (wc) { wc.textContent = w + " / " + mx + " words"; wc.classList.toggle("over", w > mx); } return; }
      if (k === "g.method") { h.render(); return; }      // the overhead column depends on it
      if (/^r\.\d\.start$/.test(k)) { var o = document.querySelector('[data-o="by"]'); if (o && /^\d{4}-\d\d-\d\d$/.test(t.value)) o.textContent = "Ask for your case number by " + h.longDate(h.addDays(t.value, -63)) + " to have a decision before you start."; return; }
      refresh();
    });
    document.addEventListener("click", function (ev) {
      var b = ev.target.closest && ev.target.closest("[data-kk]"); if (!b) return;
      var k = b.getAttribute("data-kk"), v = b.getAttribute("data-v"), p = P();
      if (k === "proj") { cur = v; h.render(); }
      else if (k === "t661") h.setTab("t661");
      else if (k === "jump") { var el = document.getElementById(b.getAttribute("data-to")); if (el) { el.scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start"}); el.focus({preventScroll: true}); } }
      else if (k === "copy") copy(textOut(), "Claim package copied.");
      else if (k === "print") h.printPackage();
      else if (k === "csv") {
        var a = document.createElement("a"), u = URL.createObjectURL(new Blob([csvOut()], {type: "text/csv;charset=utf-8"}));
        a.href = u; a.download = "sred-claim-package-" + h.yearEnd() + ".csv"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); h.toast("Claim package downloaded.");
      }
      else if (k === "est") { var T = totals(), e = eqTotals(); h.fillEstimate({labour: T.t.wages, materials: T.t.materials, contracts: T.L[340], third: T.L[370], capital: e[390], overheadMode: T.proxy ? "proxy" : "actual", overhead: T.L[360], grants: h.fundingTotal()}); location.hash = "claimable"; }
      else if (k === "pre") { preCur = Number(v); h.render(); }
      else if (k === "pre-copy") copy(p.pre.map(function (d, i) { return ["PLANNED PROJECT " + (i + 1) + ": " + (d.title || "[title]"), "Planned start: " + (d.start || "[date]")].concat(Q.map(function (q) { return "\n" + q[1] + "  " + q[2] + "\n" + (d[q[0]] || "[to write]"); })).join("\n"); }).join("\n\n"), "Draft copied.");
      else if (!h.canWrite) return;
      else if (k === "flag") { p.general[v] = p.general[v] === "1" ? "" : "1"; h.savePkg(); h.render(); }
      else if (k === "gate") { p.gate[b.getAttribute("data-k2")] = v; h.savePkg(); h.render(); }
      else if (k === "pre-add") { if (p.pre.length < 3) { p.pre.push({}); preCur = p.pre.length - 1; h.savePkg(); h.render(); } }
      else if (k === "eq-open") { eqOpen = true; h.render(); var n = document.getElementById("eq-name"); if (n) n.focus(); }
      else if (k === "eq-del") { var x = p.equip.splice(Number(v), 1)[0]; h.savePkg(); h.render(); h.toast(x.name + " removed."); }
    });
    document.addEventListener("submit", function (ev) {
      var f = ev.target; if (f.id !== "f-equip") return; ev.preventDefault(); if (!h.canWrite) return;
      var e = {name: f.elements.name.value.trim()}, bad = ""; ["kind", "cond", "date", "cost", "use", "project"].forEach(function (k) { e[k] = f.elements[k].value; });
      if (!e.name) bad = "name"; else if (!N(e.cost)) bad = "cost"; else if (e.use === "" || Number(e.use) < 0 || Number(e.use) > 100) bad = "use";
      if (bad) { document.getElementById("eq-err").textContent = {name: "Say what the equipment is.", cost: "Enter a cost above zero.", use: "Enter a share from 0 to 100."}[bad]; f.elements[bad].focus(); return; }
      P().equip.push(e); eqOpen = false; h.savePkg(); h.render(); h.toast(e.name + ": " + classify(e).t.toLowerCase() + ".");
    });

    return {
      nav: {package: ["package", "17", "Claim package"], equipment: ["equipment", "18", "Equipment"], approval: ["approval", "19", "Pre-claim approval"]},
      icons: {package: "seal-check", equipment: "test-tube", approval: "shield-check"},
      views: {package: vPackage, equipment: vEquipment, approval: vApproval},
      // What carries into a new tax year: contacts, project details and equipment. Never last year's costs.
      nextYear: function (old) {
        var p = JSON.parse(JSON.stringify(old || {}));
        Object.keys(p.projects || {}).forEach(function (k) { var c = p.projects[k]; ["wages", "materials", "contracts", "overhead"].forEach(function (x) { delete c[x]; }); if (c.status) c.status = "cont"; });
        ["specified", "bonus", "transformed", "related", "third", "abroad", "unpaid", "fee", "s31", "prov", "method"].forEach(function (x) { if (p.general) delete p.general[x]; });
        return p;
      },
      status: status, classify: classify, totals: totals, csv: csvOut, text: textOut, rows: rowsOut,
      locked: function (r) { return r === "package" && !h.allows("export"); },
      sample: function () {
        return {
          general: {method: "proxy", tech: "Jordan C.", prep: "yes", bill: "", specified: 0, bonus: 0, third: 0},
          projects: {
            p1: {start: "2026-01-12", end: "2027-03-31", field: "", status: "first", prep: "253", prepName: "Jordan C.", quals: "P.Eng., 11 years in controls (sample)", wages: 148000, materials: 9800, contracts: 0},
            p2: {start: "2026-04-01", end: "2027-06-30", field: "", status: "first", prep: "", prepName: "", wages: 121000, materials: 12400, contracts: 0},
            p3: {start: "2026-02-20", end: "2026-12-31", field: "", status: "first", prep: "253", prepName: "Sam B.", quals: "", wages: 96000, materials: 15800, contracts: 42000}
          },
          equip: [
            {name: "Climatic test chamber", kind: "buy", cond: "new", date: "2026-02-20", cost: 38000, use: 95, project: "p3"},
            {name: "Radio network analyser", kind: "buy", cond: "new", date: "2026-03-02", cost: 12400, use: 65, project: "p1"},
            {name: "Imaging workstation lease", kind: "lease", cond: "new", date: "2026-04-01", cost: 5400, use: 92, project: "p2"},
            {name: "Second-hand oscilloscope", kind: "buy", cond: "used", date: "2026-05-14", cost: 2100, use: 90, project: "p1"}
          ],
          gate: {corp: "yes", inc: "yes", good: "yes"},
          pre: [{title: "Ice detection on moving conveyors", start: "2027-03-01", u: "Existing optical and capacitive sensors cannot tell clear ice from wet metal on a moving belt. It is unknown whether combining two low-cost signals can separate them reliably below -15 °C.", d: "", w: ""}]
        };
      }
    };
  };
})();
