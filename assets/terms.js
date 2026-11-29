/* Terms of use, mandatory acceptance and the acceptance record.
   Rule: nobody can add or change records until one person from the company (a company admin or
   staff member) accepts the terms on the company's behalf, confirming they are allowed to. One
   acceptance per company covers everyone it invites. Until then everyone can still look around,
   read, take the portal guide and invite their team.
   The acceptance is saved with the person's name, job title, email, role, the date and time and the
   terms version. In the live portal it lives in the terms_acceptances table (supabase/terms.sql),
   which can't be edited or deleted. In the demo it lives in this browser. */
(function () {
  "use strict";

  window.SRED_TERMS = function (h) {
    var esc = h.esc, icon = h.icon;
    var VERSION = "2026-11-28", VERSION_LABEL = "November 28, 2026";

    /* ---------- the terms, in plain words ---------- */
    var PROMISE = [
      "Keep your records private to your company. Only the people you invite, and our support staff when you ask for help, can see them.",
      "Date every record when it is filed. That date can’t be changed.",
      "Organize your records by project and evidence box, and show you what is missing.",
      "Help you get ready if CRA reviews your claim.",
      "Let you export your records at any time, and for 12 months after you cancel.",
      "Tell you in the portal before these terms change."
    ];
    var NOT = [
      "That your work qualifies for SR&ED. CRA decides that.",
      "Any tax credit, refund or amount, or when it will be paid.",
      "That CRA won’t review your claim, or what a review will decide.",
      "To prepare or file your T661 or your tax return.",
      "Tax, legal or accounting advice.",
      "To speak to CRA on your behalf."
    ];
    var YOURS = [
      "Deciding whether to claim, and what to claim.",
      "Making sure everything in the claim is true and complete.",
      "Meeting CRA’s deadlines.",
      "Filing only true records: never backdated, changed or made up.",
      "Keeping your own books and records, generally for at least six years.",
      "Choosing who you invite to the portal."
    ];
    var DETAILS = [
      ["Who we are", "The SR&ED Records portal is a subscription service from KV WebDesign Inc., a Manitoba company. “We” means KV WebDesign Inc. “You” means the company that subscribes, and everyone it invites."],
      ["Accepting these terms", "Before anyone can add records, one person from your company, a company admin or staff member, accepts these terms on the company’s behalf and confirms they are allowed to. That one acceptance covers everyone your company invites. These terms apply to every plan, including a free trial."],
      ["The acceptance record", "We save the acceptance with the person’s name, job title, email, role, the date and time, and the terms version. Nobody can edit or delete it, including us. Everyone in your company can see it on this page."],
      ["Scores and estimates", "The credit illustration is arithmetic on numbers you enter. Claim strength, evidence boxes and review readiness show how complete your records are. None of them predicts what CRA will decide. The real result can be lower, or nothing."],
      ["Help with a CRA review", "If CRA reviews your claim, we help you find and organize records, see which questions are not yet backed by records, practise your answers and export a review binder. We don’t attend the review as your representative or make submissions to CRA for you."],
      ["Your records and privacy", "Your records belong to your company. Emails sent to your portal address are stored as records for your company only. Don’t upload social insurance numbers, banking details or personal health information. You can export everything at any time."],
      ["Plans and payment", "Plans pay for the portal and its support. They don’t buy a credit, a refund or any review outcome."],
      ["Cancelling", "You can cancel at any time. After you cancel, you can still sign in and download your records for 12 months."],
      ["Limits on our responsibility", "To the extent the law allows, we are not responsible for a claim that is denied or reduced, for reassessments, interest or penalties, or for decisions your company makes. Our total responsibility is limited to the fees you paid in the 12 months before the issue."],
      ["Changes, law and contact", "If we change these terms, we tell you in the portal first, and someone from your company accepts the new version before more records are added. The laws of Manitoba and Canada apply. Questions: KV WebDesign Inc., kvwebdesigninc.com."]
    ];

    /* ---------- the acceptance store ---------- */
    var S = {records: [], loaded: false, err: null, busy: false};
    var DEMO_KEY = "sred-terms-demo-v2";
    var DEMO_EMAIL = "demo@tallgrass-robotics.example";
    var ROLE_NAME = {admin: "Company admin", staff: "Staff", advisor: "Advisor", kv: "KV admin"};

    function live() { return h.mode === "live"; }
    function demoLoad() {
      var raw = null; try { raw = localStorage.getItem(DEMO_KEY); } catch (e) {}
      try { S.records = raw ? JSON.parse(raw) : []; } catch (e) { S.records = []; }
      S.loaded = true; S.err = null;
    }
    function demoSave() { try { localStorage.setItem(DEMO_KEY, JSON.stringify(S.records)); } catch (e) {} }
    function fromRow(r) {
      return {id: r.id, user: r.user_id, name: r.full_name, title: r.job_title || "", email: r.email || "", role: r.role || "",
        version: r.terms_version, at: r.accepted_at, authority: !!r.authority_confirmed};
    }
    function load() {
      if (!live()) { demoLoad(); return Promise.resolve(); }
      S.loaded = false; S.err = null; S.records = [];
      return h.sb.from("terms_acceptances").select("*").eq("org_id", h.orgId).order("accepted_at").then(function (r) {
        if (r.error) S.err = r.error.message || "The acceptance record could not be loaded.";
        else S.records = (r.data || []).map(fromRow);
        S.loaded = true;
      }, function (e) { S.err = (e && e.message) || "The acceptance record could not be loaded."; S.loaded = true; });
    }
    demoLoad();

    function me() {
      if (live() && h.me) return {id: h.me.id, email: h.me.email || "", name: h.me.full_name || "", role: h.role};
      return {id: "demo-me", email: DEMO_EMAIL, name: "", role: "admin"};
    }
    function byTime(a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; }
    function current() { return S.records.filter(function (r) { return r.version === VERSION; }).sort(byTime)[0] || null; }
    function canAccept() { return !live() || h.role === "admin" || h.role === "staff"; }
    function unlocked() {
      if (live() && (!S.loaded || S.err)) return false;
      return !!current();
    }
    function hadOlder() { return S.records.some(function (r) { return r.version !== VERSION; }); }

    /* ---------- formatting ---------- */
    var stampFmt = null;
    try { stampFmt = new Intl.DateTimeFormat("en-CA", {year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short"}); } catch (e) {}
    function stamp(iso) { var d = new Date(iso); return isNaN(d) ? esc(iso || "") : esc(stampFmt ? stampFmt.format(d) : d.toLocaleString()); }
    function dateOnly(iso) { var d = new Date(iso); return isNaN(d) ? "" : h.longDate(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")); }
    function co() { return h.companyName(); }
    function coEnd() { var n = esc(co()); return /\.$/.test(n) ? n : n + "."; }   // "Acme Inc." ends a sentence without a second period
    function who(r) { return esc(r.name) + (r.title ? ", " + esc(r.title) : ""); }

    /* ---------- shared pieces ---------- */
    function listCol(title, ico, items, cls) {
      return '<section class="card tp-col ' + cls + '" aria-label="' + esc(title) + '"><h2>' + icon(ico) + esc(title) + "</h2>" +
        '<ul class="tp-list">' + items.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></section>";
    }
    function shortVersion() {
      return '<div class="tp-grid">' + listCol("What we promise", "check-circle", PROMISE, "yes") + listCol("What we don’t promise", "x-circle", NOT, "no") +
        listCol("What you’re responsible for", "buildings", YOURS, "you") + "</div>";
    }
    function detailsHtml() {
      return '<ol class="tp-details">' + DETAILS.map(function (d) { return "<li><h3>" + esc(d[0]) + "</h3><p>" + esc(d[1]) + "</p></li>"; }).join("") + "</ol>";
    }
    function steps() {
      var c = current();
      var one = function (state, n, t, sub) {
        return '<li class="' + state + '"><span class="acc-n" aria-hidden="true">' + (state === "done" ? "&#10003;" : n) + "</span>" +
          '<span class="acc-st"><b>' + t + '</b><span class="small muted">' + sub + "</span></span>" +
          '<span class="sr">' + (state === "done" ? "Done" : state === "on" ? "To do now" : "Not yet") + "</span></li>";
      };
      return '<ol class="acc-steps two" aria-label="Acceptance steps">' +
        one(c ? "done" : canAccept() ? "on" : "wait", 1, "Someone from " + esc(co()) + " accepts", c ? "Accepted " + dateOnly(c.at) + " by " + esc(c.name) : "Once, for the whole company") +
        one(c ? "done" : "next", 2, "Records unlock for everyone", c ? "Your team can add records" : "Add records, upload files, log time") + "</ol>";
    }

    /* ---------- lock banner on every page ---------- */
    function bar() {
      if (unlocked() || h.route === "accept" || h.route === "companies" || (live() && !h.orgId)) return "";
      var t, b, btn = "Review and accept";
      if (live() && S.err) { t = "Read-only: the terms record isn’t set up yet."; b = "Your portal administrator needs to finish setup before records can be added."; btn = "See details"; }
      else if (canAccept()) { t = "Your portal is read-only until " + esc(co()) + " accepts the terms."; b = "One person accepts once for the whole company. Look around as much as you like; adding records, uploading files and logging time unlock after that."; }
      else { t = "Read-only until someone from " + esc(co()) + " accepts the terms."; b = "A company admin or staff member accepts them once for the whole company. Then records unlock."; btn = "See status"; }
      return '<div class="lockbar" role="region" aria-label="Terms acceptance"><span class="lb-ico" aria-hidden="true">' + icon("lock-simple") + "</span>" +
        '<div class="lb-t"><b>' + t + "</b><span>" + b + '</span></div><a class="btn small" href="#accept">' + btn + ' <span class="arr" aria-hidden="true">&rarr;</span></a></div>';
    }

    /* ---------- the form ---------- */
    function fieldIn(id, label, name, val, opts) {
      opts = opts || {};
      return '<div class="field"><label for="' + id + '">' + label + "</label>" +
        '<input id="' + id + '" name="' + name + '" value="' + esc(val || "") + '"' + (opts.ro ? " readonly" : "") + (opts.auto ? ' autocomplete="' + opts.auto + '"' : "") +
        (opts.req ? ' required aria-required="true"' : "") + ' data-fk="' + id + '"></div>';
    }
    function checkRow(name, text) {
      return '<label class="check acc-check"><input type="checkbox" name="' + name + '" data-fk="acc-' + name + '"><span>' + text + "</span></label>";
    }
    function acceptForm() {
      var m = me();
      return '<form class="card acc-form" id="f-accept" novalidate aria-labelledby="h-accf">' +
        '<div class="stack-xs"><h2 id="h-accf">Accept for ' + esc(co()) + '</h2><p class="hint">Only one person needs to do this, once. Accept only if you are allowed to make this decision for the company.</p></div>' +
        '<div class="acc-fields">' + fieldIn("acc-name", "Your full name", "name", m.name, {req: true, auto: "name"}) + fieldIn("acc-title", "Your job title", "title", "", {req: true, auto: "organization-title"}) +
          fieldIn("acc-email", "Email", "email", m.email, {ro: true}) + "</div>" +
        '<fieldset class="acc-checks"><legend>Tick each statement</legend>' +
          checkRow("c1", "I have read the terms of use (version " + VERSION_LABEL + ").") +
          checkRow("c2", "I understand KV WebDesign Inc. does not decide whether our work qualifies, does not prepare or file our claim, and does not guarantee any credit, refund, amount or review outcome.") +
          checkRow("c3", "I understand " + esc(co()) + " is 100% responsible for its SR&amp;ED claim, its eligibility and everything filed with CRA.") +
          checkRow("c4", "I am authorized to accept these terms on behalf of " + esc(co()) + ", and they apply to everyone it invites to the portal.") +
        "</fieldset>" +
        '<p class="field-err" id="acc-err" role="alert"></p>' +
        '<div class="row acc-actions"><button class="btn" type="submit" data-fk="acc-submit">Accept for ' + esc(co()) + '</button><a class="btn alt" href="#overview" data-act="acc-later">Not now, look around first</a></div>' +
        '<p class="hint acc-note">' + icon("info") + "<span>We save a record of this: your name, job title, email, role, the date and time, and the terms version. Your team can see it, and it can’t be edited or deleted.</span></p>" +
        "</form>";
    }

    /* ---------- the acceptance record ---------- */
    function recordHtml() {
      var all = S.records.slice().sort(byTime).reverse(), c = current();
      var rows = all.map(function (r) {
        return '<tr><td data-label="Accepted by"><div class="acc-who"><b>' + esc(r.name) + "</b>" + (r.title ? '<span class="small muted">' + esc(r.title) + "</span>" : "") +
          '<span class="small muted">' + esc(r.email) + "</span></div></td>" +
          '<td data-label="Role">' + esc(ROLE_NAME[r.role] || r.role || "") + "</td>" +
          '<td data-label="Terms version">' + (r.version === VERSION ? VERSION_LABEL + ' <span class="pill good">Current</span>' : esc(r.version)) + "</td>" +
          '<td class="acc-when" data-label="Date and time">' + stamp(r.at) + "</td></tr>";
      }).join("") || '<tr><td colspan="4" data-label="" class="muted">Not accepted yet.</td></tr>';
      return '<section class="card acc-rec" aria-labelledby="h-rec"><div class="acc-rec-h"><div class="stack-xs"><h2 id="h-rec">Acceptance record</h2>' +
        '<p class="hint">' + (c ? "Accepted for " + esc(co()) + " on " + stamp(c.at) + ", by " + who(c) + "." : "Not yet accepted for " + coEnd()) +
        " One acceptance covers the whole company. Entries can’t be edited or deleted.</p></div>" +
        '<div class="row"><button class="btn alt small" type="button" data-act="acc-csv">' + icon("download-simple") + "Download record (CSV)</button>" +
        (live() ? "" : '<button class="btn alt small" type="button" data-act="acc-reset">Reset demo acceptance</button>') + "</div></div>" +
        '<div class="table-wrap flat"><table class="acc-t"><caption class="sr">Terms of use acceptance for ' + esc(co()) + "</caption>" +
        '<thead><tr><th scope="col">Accepted by</th><th scope="col">Role</th><th scope="col">Terms version</th><th scope="col">Date and time</th></tr></thead><tbody>' +
        rows + "</tbody></table></div></section>";
    }
    function csv() {
      var q = function (v) { v = String(v == null ? "" : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      var lines = [["Company", "Accepted by", "Job title", "Email", "Role", "Terms version", "Accepted at (UTC)", "Accepted at (local)", "Authority confirmed"].join(",")];
      S.records.slice().sort(byTime).forEach(function (r) {
        lines.push([co(), r.name, r.title, r.email, ROLE_NAME[r.role] || r.role, r.version, new Date(r.at).toISOString(), stampFmt ? stampFmt.format(new Date(r.at)) : r.at, r.authority ? "Yes" : "No"].map(q).join(","));
      });
      return lines.join("\r\n") + "\r\n";
    }
    function download() {
      var name = "terms-acceptance-" + co().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + new Date().toISOString().slice(0, 10) + ".csv";
      try {
        var url = URL.createObjectURL(new Blob(["﻿" + csv()], {type: "text/csv;charset=utf-8"}));
        var a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
        h.toast("Downloaded " + name + ".");
      } catch (e) { h.toast("The download did not start. Try another browser.", true); }
    }

    /* ---------- pages ---------- */
    var justAccepted = false;
    function vAccept() {
      var c = current(), head, body = "";
      var updated = hadOlder() && !c ? '<p class="notice"><b>The terms were updated on ' + VERSION_LABEL + ".</b> Please review and accept the new version.</p>" : "";
      if (live() && S.err) {
        head = h.pageHead("Terms acceptance", '<span class="soft">Almost ready.</span> The terms record isn’t set up yet.', "", "");
        body = '<div class="card stack-sm"><p>Records stay locked until the portal can save a record of who accepted the terms. Ask your portal administrator to run <code>supabase/terms.sql</code>, then reload this page.</p>' +
          '<p class="hint">Details: ' + esc(S.err) + '</p><div class="row"><button class="btn alt" type="button" data-act="reload">Reload</button></div></div>';
      } else if (c) {
        head = h.pageHead("Terms acceptance", '<span class="soft">You’re all set.</span> Records are unlocked.', "", "");
        body = '<div class="card acc-done' + (justAccepted ? " fresh" : "") + '"><span class="seal" aria-hidden="true"><span class="seal-ring"></span><span class="seal-t">Accepted<small>' + esc(dateOnly(c.at)) + "</small></span></span>" +
          '<div class="stack-sm"><p><b>' + esc(co()) + "</b> accepted the terms on " + stamp(c.at) + ", by " + who(c) + ". This covers everyone on your team.</p>" +
          '<div class="row"><button class="btn" type="button" data-act="wizard">Run guided setup</button><a class="btn alt" href="#evidence">File a record</a><a class="btn alt" href="#inbox">Set up email-in</a><a class="btn alt" href="#portal-guide">Take the portal guide</a></div></div></div>' +
          recordHtml();
        justAccepted = false;
      } else {
        var lead = canAccept() ? "You can look around now. To add records, upload files or log time, one person from your company accepts these terms, once. A company admin or any staff member can do it." :
          "You can look around now. Records unlock once a company admin or staff member from " + esc(co()) + " accepts these terms.";
        head = h.pageHead("Before you start", '<span class="soft">One step before you start.</span> Accept the terms of use.', lead, "");
        var form = canAccept() ? acceptForm() :
          '<div class="card acc-wait"><span class="acc-done-ico" aria-hidden="true">' + icon("clock") + '</span><div class="stack-xs"><b>Waiting for someone from ' + coEnd() + "</b>" +
          '<span class="hint">' + (h.role === "kv" ? "KV staff can’t accept on a client’s behalf." : "Advisors have view-only access, so a company admin or staff member accepts.") + " Let them know it’s waiting.</span></div></div>";
        body = steps() + updated + shortVersion() +
          '<details class="card acc-full"><summary><span>Read the full terms of use</span>' + icon("caret-down", "chev") + '</summary><div class="acc-full-b">' + detailsHtml() + "</div></details>" +
          form + (S.records.length ? recordHtml() : "");
      }
      return '<section class="stack acc" aria-labelledby="h-main">' + head + body + "</section>";
    }
    function statusCard() {
      var c = current();
      if (c) return '<div class="card acc-status ok"><span class="acc-done-ico" aria-hidden="true">' + icon("check-circle") + '</span><div class="stack-xs"><b>Accepted for ' + esc(co()) + " on " + stamp(c.at) + ".</b>" +
        '<span class="hint">By ' + who(c) + ". One acceptance covers the whole company.</span></div></div>";
      return '<div class="card acc-status"><span class="acc-done-ico warn" aria-hidden="true">' + icon("lock-simple") + '</span><div class="stack-xs"><b>Not accepted yet for ' + coEnd() + "</b>" +
        '<span class="hint">Records stay read-only until someone from your company accepts the terms.</span></div><a class="btn small" href="#accept">' + (canAccept() ? "Review and accept" : "See status") + "</a></div>";
    }
    function vTerms() {
      return '<section class="stack terms" aria-labelledby="h-main">' +
        h.pageHead("Terms of use", '<span class="soft">Terms of use.</span> What we promise, and what we don’t.',
          "Version " + VERSION_LABEL + ". Short and in plain words on purpose. If anything is unclear, ask us before you rely on the portal.", "") +
        statusCard() + shortVersion() +
        '<section class="card tp-more" aria-labelledby="h-more"><h2 id="h-more">The details</h2>' + detailsHtml() + "</section>" +
        recordHtml() + "</section>";
    }

    /* ---------- saving the acceptance ---------- */
    function readForm(f) {
      var name = f.elements.name.value.trim(), title = f.elements.title.value.trim(), err = f.querySelector("#acc-err");
      var boxes = [].slice.call(f.querySelectorAll("input[type=checkbox]")), focus = null, msg = "";
      [f.elements.name, f.elements.title].forEach(function (el) { el.removeAttribute("aria-invalid"); });
      if (name.length < 2) { msg = "Enter your full name."; focus = f.elements.name; }
      else if (title.length < 2) { msg = "Enter your job title."; focus = f.elements.title; }
      else if (boxes.some(function (b) { return !b.checked; })) { msg = "Tick all four statements to accept."; focus = boxes.filter(function (b) { return !b.checked; })[0]; }
      if (focus) { if (focus.type !== "checkbox") focus.setAttribute("aria-invalid", "true"); if (err) err.textContent = msg; focus.focus(); return null; }
      if (err) err.textContent = "";
      return {name: name.slice(0, 120), title: title.slice(0, 120)};
    }
    function save(d, btn) {
      var finish = function () {
        S.busy = false; justAccepted = true;
        h.toast("Accepted for " + co() + ". Recorded " + (stampFmt ? stampFmt.format(new Date()) : "") + ".");
        h.render(true);
        if (h.afterUnlock) h.afterUnlock();
      };
      var m = me();
      if (!live()) {
        S.records.push({id: "a-" + Date.now(), user: m.id, name: d.name, title: d.title, email: m.email, role: m.role, version: VERSION, at: new Date().toISOString(), authority: true});
        demoSave(); finish(); return;
      }
      S.busy = true; if (btn) { btn.disabled = true; btn.textContent = "Saving..."; }
      h.sb.from("terms_acceptances").insert({org_id: h.orgId, user_id: m.id, terms_version: VERSION, full_name: d.name, job_title: d.title,
        authority_confirmed: true, user_agent: (navigator.userAgent || "").slice(0, 300)}).select().then(function (r) {
        if (r.error) {
          S.busy = false;
          if (/duplicate|unique/i.test(r.error.message || "")) {   // someone else on the team accepted a moment ago
            load().then(function () { h.toast("Someone from " + co() + " has just accepted. Records are unlocked."); h.render(true); });
            return;
          }
          if (btn) { btn.disabled = false; btn.textContent = "Accept for " + co(); }
          var e = document.getElementById("acc-err"); if (e) e.textContent = "Not saved: " + (r.error.message || "check your connection and try again.");
          return;
        }
        (r.data || []).forEach(function (row) { S.records.push(fromRow(row)); });
        finish();
      });
    }
    document.addEventListener("submit", function (e) {
      var f = e.target; if (!f || f.id !== "f-accept") return;
      e.preventDefault(); if (S.busy) return;
      if (!canAccept()) { h.toast("A company admin or staff member accepts for the company.", true); return; }
      var d = readForm(f); if (!d) return;
      save(d, f.querySelector("button[type=submit]"));
    });

    /* ---------- the lock: nothing is added or changed until accepted ---------- */
    var WRITE_CLICK = "[data-act='drawer'],[data-act='submit-week'],[data-act='add-record'],[data-act='wizard'],[data-act='use-suggest'],[data-act='ib-file'],[data-act='ib-dismiss'],[data-needs-write]";
    var WRITE_FORMS = ["f-evidence", "f-project", "f-funding", "f-co", "f-person"];
    function prompt() {
      h.toast(live() && S.err ? "Records are locked until setup is finished." : canAccept() ? "Accept the terms first. Then you can add records." : "Waiting for someone from your company to accept the terms.");
      if (h.route !== "accept") location.hash = "accept";
    }
    document.addEventListener("click", function (e) {
      if (unlocked() || !h.state) return;
      var t = e.target.closest && e.target.closest(WRITE_CLICK);
      if (!t) return;
      e.preventDefault(); e.stopImmediatePropagation(); prompt();
    }, true);
    document.addEventListener("submit", function (e) {
      if (unlocked()) return;
      var f = e.target; if (!f || WRITE_FORMS.indexOf(f.id) < 0) return;
      e.preventDefault(); e.stopImmediatePropagation(); prompt();
    }, true);
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-act]"); if (!b) return;
      var a = b.getAttribute("data-act");
      if (a === "acc-later") { try { sessionStorage.setItem("sred-acc-later-" + (h.orgId || "demo"), "1"); } catch (x) {} return; }
      if (a === "acc-csv") { download(); return; }
      if (a === "acc-reset" && !live()) {
        S.records = []; demoSave();
        try { sessionStorage.removeItem("sred-acc-later-demo"); } catch (x) {}
        h.toast("Demo acceptance reset. The portal is read-only again.");
        if (h.route === "accept") h.render(true); else location.hash = "accept";
      }
    });
    function lockUi(root) {
      if (unlocked()) return;
      [].forEach.call(root.querySelectorAll("textarea[data-key], input[data-hours], textarea[data-rv-note], #f-co input, #f-co textarea, #f-person input, #f-funding input"), function (el) {
        el.readOnly = true; el.setAttribute("aria-readonly", "true"); el.classList.add("is-locked"); el.title = "Locked until the terms are accepted";
      });
      [].forEach.call(root.querySelectorAll("#threshold, select[data-pstatus], #f-co select"), function (el) { el.disabled = true; el.title = "Locked until the terms are accepted"; });
      [].forEach.call(root.querySelectorAll(WRITE_CLICK + ", #f-co button[type=submit], #f-person button[type=submit], #f-funding button[type=submit]"), function (el) {
        el.classList.add("locked-act"); el.title = "Locked until the terms are accepted";
        if (!el.querySelector(".lk")) el.insertAdjacentHTML("beforeend", '<span class="lk" aria-hidden="true">' + icon("lock-simple") + '</span><span class="sr"> (locked until the terms are accepted)</span>');
      });
    }
    function entry(route) {
      if (unlocked() || h.role === "kv" || route === "terms" || route === "accept") return route;
      var later = null; try { later = sessionStorage.getItem("sred-acc-later-" + (h.orgId || "demo")); } catch (e) {}
      return later ? route : "accept";
    }
    function teamNote() {
      var c = current();
      return c ? '<p class="notice team-terms">' + icon("check-circle") + "<span><b>Terms accepted for " + esc(co()) + "</b> on " + stamp(c.at) + " by " + who(c) + ". This covers everyone you invite.</span></p>" :
        '<p class="notice team-terms">' + icon("lock-simple") + '<span><b>Terms not accepted yet.</b> You or anyone on your staff can accept them once for the whole company. <a href="#accept">Review and accept</a></span></p>';
    }

    return {
      version: VERSION, versionLabel: VERSION_LABEL,
      load: load, unlocked: unlocked, bar: bar, lockUi: lockUi, entry: entry, prompt: prompt, teamNote: teamNote,
      nav: ["terms", "17", "Terms of use"],
      icons: {terms: "scroll", accept: "seal-check"},
      views: {terms: vTerms, accept: vAccept}
    };
  };
})();
