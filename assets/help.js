/* Help and training panel.
   Answers to common questions are open to every plan, so nobody gets stuck.
   Live training (onboarding, webinars, walkthroughs) is part of Growth and Scale. */
(function () {
  "use strict";

  window.SRED_HELP = function (h) {
    var esc = h.esc, icon = h.icon;
    // Each answer lists the pages it belongs to, so the panel shows the relevant ones first.
    var FAQ = [
      {q: "What is the claim package?", a: "Your write-ups, records, people and costs, laid out like CRA’s Form T661. Fill in what’s missing, then print it, copy it or download a CSV for your advisor. It is a worksheet: your accountant or SR&ED advisor checks it, decides what to claim and files it.", go: "package", goT: "Open the claim package", on: ["package", "export", "review"]},
      {q: "Does equipment count for SR&ED?", a: "New equipment acquired after December 15, 2024 can count when more than half its operating time is SR&ED. At 90% or more the full cost counts. Between 50% and 90%, a quarter counts in the first tax year ending at least 12 months after you got it, and another quarter the year after. Used equipment earns no credit, and land and buildings never count.", go: "equipment", goT: "Open the equipment register", on: ["equipment", "funding", "claimable"]},
      {q: "Should we ask CRA for approval before we start?", a: "It is optional and free. It suits a planned project where you want to know early whether the work qualifies. You still file the claim after year end, and you still need records of the work.", go: "approval", goT: "Plan a request", on: ["approval", "eligibility"]},
      {q: "Why can’t I add records yet?", a: "Records unlock once someone from your company, a company admin or staff member, accepts the terms of use. It is done once for the whole company. Until then you can look around, read and take the Portal guide. The Terms of use page shows who accepted and when.", go: "accept", goT: "Open Terms acceptance", lock: true, on: ["accept", "terms", "overview", "evidence", "time", "project"]},
      {q: "How do I file emails and meeting minutes?", a: "CC your company’s records address on technical emails, meeting minutes and partner reports. They arrive in the Email inbox, dated when they arrived, with a suggested project and evidence box, and you file them in one click. You can also write minutes in the portal: select Add a record, then choose Meeting minutes.", go: "inbox", goT: "Open the Email inbox", on: ["inbox", "evidence", "overview", "project"]},
      {q: "How do I learn to use the portal?", a: "Take the Portal guide: short lessons on every part of the portal, from setup to filing records, timesheets, the evidence boxes, the CRA review page and the binder. Each lesson says what to upload and where it goes.", go: "portal-guide", goT: "Open the Portal guide", on: ["overview", "portal-guide"]},
      {q: "What counts as SR&ED?", a: "Work that tries to resolve a technological uncertainty through a systematic investigation: a hypothesis, tests and analysis. Routine testing, debugging and using a supplier’s technology as intended do not count.", go: "eligibility", goT: "Run the eligibility check", on: ["eligibility", "learn", "overview"]},
      {q: "When is our claim due?", a: "18 months after your tax year ends. Filing it with your T2 return, 6 months after year end, lets CRA process both together. The exact dates are worked out from your year end.", go: "deadlines", goT: "See your deadlines", on: ["deadlines", "overview"]},
      {q: "How do I add a record?", a: "Select Add a record on the Records page or on a project page. Describe it, choose the project and person, and attach a file if you have one. It is dated the day you file it.", go: "evidence", goT: "Open Records", on: ["evidence", "project", "overview"]},
      {q: "Can I change a record after filing it?", a: "No. Records are locked so the date and content can be trusted in a CRA review. If something was wrong, file a new record that corrects it.", go: "evidence", goT: "Open Records", on: ["evidence", "project"]},
      {q: "How do I fill in my timesheet?", a: "Each Monday, split last week’s hours by project on the Timesheets page, then select Submit week. Choose the week at the top. It takes about two minutes per person.", go: "time", goT: "Open Timesheets", on: ["time", "project"]},
      {q: "Why doesn’t my timesheet match payroll?", a: "The hours logged for the week are more than 1 hour away from the hours payroll paid. Correct the split, or ask your bookkeeper to check the payroll hours.", go: "time", goT: "Open Timesheets", on: ["time", "gaps"]},
      {q: "What should I write for CRA’s three questions?", a: "They are lines 242, 244 and 246 on Form T661. Line 242: what you could not do with existing knowledge. Line 244: what you tried and why. Line 246: what you learned, with dates and numbers. Plain language works best.", go: "projects", goT: "Open Projects", on: ["projects", "project"]},
      {q: "What goes on the to-do list?", a: "Anything a CRA reviewer would question: a timesheet that does not match payroll, a missing contract, a project with no recent records, or results not written up. Clear the list and your binder is ready.", go: "gaps", goT: "Open To do", on: ["gaps", "overview"]},
      {q: "How is claim strength scored?", a: "Each item CRA expects has a weight from 1 to 3. The score is the weight of what you have divided by the weight of everything that applies. 85% and up is strong.", go: "strength", goT: "Open Claim strength", on: ["strength"]},
      {q: "How much could we get back?", a: "Nobody can promise an amount, and this portal doesn’t. The credit illustration on What you can claim applies published rates to the costs you type. CRA decides what qualifies and what is paid, sometimes after a review. Your accountant or SR&ED advisor prepares the real figures.", go: "claimable", goT: "Estimate your credit", on: ["claimable", "overview"]},
      {q: "Do grants reduce our claim?", a: "Yes. Government grants and subsidies for the same work come off the costs you claim. Log every one in Costs and grants so the claim stays accurate.", go: "funding", goT: "Open Costs and grants", on: ["funding", "programs", "claimable"]},
      {q: "Who can see our records?", a: "Only people you invite. Company admins manage the team, staff file records and log hours, and advisors can read everything but change nothing.", go: "overview", goT: "Go to the overview", on: ["team", "overview"]},
      {q: "How do I hand the binder to my advisor?", a: "Clear your to-do list, then download the binder and send your advisor the folder. It holds the binder ready to print, the same records as spreadsheets, and your files sorted by project. Anything missing is listed on the cover.", go: "export", goT: "Open the binder", on: ["export"]},
      {q: "Can I take my records with me?", a: "Yes, on every plan. Company profile and Binder both have Download all records: every project, record, timesheet, cost and grant as spreadsheets, with your uploaded files. It keeps working for 12 months after you cancel.", go: "company", goT: "Open Company profile", on: ["company", "export", "plans"]},
      {q: "Who changed something?", a: "The Change history page shows who added, changed or removed what, and when. It is written automatically and nobody can edit it.", go: "history", goT: "Open Change history", on: ["history", "team"]},
      {q: "I missed a week. Can I still log it?", a: "Yes. On Timesheets, choose the week at the top, fill in the hours and select Submit week. The change history shows when it was entered, so fill it in as soon as you can.", go: "time", goT: "Open Timesheets", on: ["time"]},
      {q: "How do I change plans or cancel?", a: "Company admins can do both on the Membership page, through Stripe’s secure billing page. Changes are prorated.", go: "plans", goT: "Open Membership", on: ["plans"]},
      {q: "Are there keyboard shortcuts?", a: "Yes. Ctrl or Cmd + K searches the whole portal. Ctrl or Cmd + B shows or hides the menu. Esc closes any panel.", go: "", goT: "", on: []}
    ];
    var TRAINING = [
      ["Onboarding session", "45 minutes with your team: set up projects, timesheets and evidence the right way from the first day.", "booking", "Book a session"],
      ["Monthly SR&ED training", "A live webinar each month on answering CRA’s questions, keeping records and avoiding common mistakes.", "webinar", "Join the next webinar"],
      ["Guided claim walkthrough", "Before you file, we walk through your binder and claim strength with you and your advisor.", "booking", "Book a walkthrough"],
      ["Funding application coaching", "Step-by-step help applying to IRAP, Mitacs, PrairiesCan and the clean technology credit.", "booking", "Book coaching"]
    ];
    var q = "", returnTo = null;

    function faqHtml() {
      var route = h.route, term = q.trim().toLowerCase();
      // "Why can't I add records yet?" leads only while the portal is still locked
      var on = function (f) { return f.lock && !(h.locked && h.locked()) ? ["accept", "terms"] : f.on; };
      var list = FAQ.filter(function (f) { return !term || (f.q + " " + f.a).toLowerCase().indexOf(term) >= 0; });
      if (!term) list.sort(function (a, b) { return (on(b).indexOf(route) >= 0) - (on(a).indexOf(route) >= 0); });
      var here = term ? 0 : list.filter(function (f) { return on(f).indexOf(route) >= 0; }).length;
      if (!list.length) return '<p class="hint">No answers match. Try other words, or use Search (Ctrl or Cmd + K) to find a page.</p>';
      return list.map(function (f, i) {
        return (i === 0 && here ? '<p class="help-g">On this page</p>' : i === here && here ? '<p class="help-g">More answers</p>' : "") +
          '<details class="help-q"' + (i === 0 && here ? " open" : "") + "><summary>" + esc(f.q) + icon("caret-down", "help-car") + "</summary>" +
          "<p>" + esc(f.a) + "</p>" + (f.go && h.canGo(f.go) ? '<a class="link-sm" href="#' + f.go + '" data-help-close>' + esc(f.goT) + "</a>" : "") + "</details>";
      }).join("");
    }
    function trainingHtml() {
      var paid = h.paid();
      var links = h.training || {};
      var items = TRAINING.map(function (t) {
        var url = /^https:\/\//.test(links[t[2]] || "") ? links[t[2]] : "";
        var action = !paid ? "" : url ? '<a class="btn alt small" href="' + esc(url) + '" target="_blank" rel="noopener">' + t[3] + "</a>" :
          '<span class="small muted">Booking opens soon. Ask KV WebDesign for a time.</span>';
        return '<li class="tr-i' + (paid ? "" : " locked") + '">' + icon(paid ? "graduation-cap" : "lock-simple") + "<div><b>" + esc(t[0]) + '</b><span class="small muted">' + esc(t[1]) + "</span>" + (action ? '<div class="tr-a">' + action + "</div>" : "") + "</div></li>";
      }).join("");
      return '<div class="help-train"><div class="row between"><h3>Training and support</h3>' + (paid ? '<span class="pill good">In your plan</span>' : '<span class="pill quiet">Growth and Scale</span>') + "</div>" +
        '<ul class="tr-l">' + items + "</ul>" +
        (paid ? "" : '<p class="small">Answers above are free on every plan. Live training with your team is part of Growth and Scale.</p>' + h.planBtn("", " data-help-close")) + "</div>";
    }
    function panel() {
      return '<div class="drawer help-drawer" id="helpDrawer"><div class="drawer-scrim" data-help-close></div>' +
        '<aside class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="help-t">' +
        '<header class="drawer-head"><h2 id="help-t">Help and training</h2><button class="icon-btn" type="button" data-help-close aria-label="Close help">' + icon("x") + "</button></header>" +
        '<div class="drawer-body stack-sm">' +
          '<label class="dt-search help-search"><span class="sr">Search help</span>' + icon("magnifying-glass") + '<input type="search" id="helpQ" placeholder="Search answers, for example deadline" value="' + esc(q) + '"></label>' +
          '<div id="helpList">' + faqHtml() + "</div>" +
          '<div class="help-setup"><div><b>Learn the portal step by step</b><span class="small muted">The Portal guide: short lessons on what to do, what to upload and where it goes.</span></div><a class="btn small" href="#portal-guide" data-help-close>Open the guide</a></div>' +
          '<div class="help-setup"><div><b>New to the portal?</b><span class="small muted">A two-minute guided setup: year end, first project and team.</span></div><button class="btn alt small" type="button" data-act="wizard" data-help-close>Run guided setup</button></div>' +
          trainingHtml() +
        "</div></aside></div>";
    }
    function open() {
      close(true);
      returnTo = document.activeElement;
      document.body.insertAdjacentHTML("beforeend", panel());
      document.body.classList.add("drawer-open");
      setTimeout(function () { var i = document.getElementById("helpQ"); if (i) i.focus(); }, 60);
    }
    function close(silent) {
      var d = document.getElementById("helpDrawer"); if (!d) return;
      d.remove(); document.body.classList.remove("drawer-open");
      if (!silent && returnTo && returnTo.focus && document.contains(returnTo)) returnTo.focus();
    }
    document.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("#helpBtn")) { open(); return; }
      var c = e.target.closest && e.target.closest("[data-help-close]");
      if (c) close(!!c.getAttribute("href"));
    });
    document.addEventListener("input", function (e) {
      if (e.target.id !== "helpQ") return;
      q = e.target.value;
      var l = document.getElementById("helpList"); if (l) l.innerHTML = faqHtml();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && document.getElementById("helpDrawer")) { e.preventDefault(); close(); } });
    return {open: open};
  };
})();
