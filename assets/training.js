/* Portal guide: a short course on using the SR&ED Records portal.
   Eleven lessons, in the order a new company sets up and uses the portal. Each lesson says why
   it matters, what to do step by step (with a link to the page), what to upload and where it
   goes, good habits, mistakes to avoid and one question to check yourself.
   Progress is kept in the portal state and on this device. */
(function () {
  "use strict";

  window.SRED_TRAINING = function (h) {
    var esc = h.esc, icon = h.icon;

    var LESSONS = [
      {id: "start", t: "Start here: what the portal does", min: 4,
        why: "SR&ED pays back part of what Canadian companies spend on eligible research and development, but only if the work and its costs can be shown with records made at the time. This portal is where those records live, all year. It is a filing cabinet and a checklist, not a tax adviser.",
        steps: [
          ["Accept the terms of use", "One person from your company, a company admin or staff member, accepts the terms once for the whole company. Until then the portal is read-only: you can look around and take this guide, but not add records. The terms say what we promise and what we don’t: the portal stores and organizes records and helps you prepare for CRA’s questions, but it does not decide whether work qualifies or promise any credit, refund or review outcome.", "accept", "Open Terms acceptance"],
          ["Know the four questions every record answers", "CRA says documentation must show what work was done, who did it, when, and how the costs were worked out. Every page in the portal feeds one of those four answers."],
          ["Find your way around", "The sidebar groups the portal into Your records (the daily work), Your claim (checks and the binder), Learn (guidance) and Account. Press Ctrl or Cmd + K to search any page, and the question mark at the top for quick answers."],
          ["Know who does what", "Company admins set up the company, the team and the plan. Staff file records and log hours. Advisors can read everything but change nothing. Your accountant or SR&ED advisor prepares and files the claim itself."]
        ],
        glossary: [
          ["SR&ED", "Scientific Research and Experimental Development, the federal tax incentive program run by the Canada Revenue Agency (CRA)."],
          ["T661", "The CRA form used to claim SR&ED. Part 2 describes each project on lines 242, 244 and 246."],
          ["T2", "The corporation income tax return. The SR&ED claim is filed with it, or separately within the deadline."],
          ["ITC", "Investment tax credit. It reduces tax owing and, for some companies, can be paid out as a refund."],
          ["CCPC", "Canadian-controlled private corporation. CCPCs get the enhanced federal rate."],
          ["Contemporaneous", "Made at the time the work happened. These are the records reviewers trust most."],
          ["RTA and FR", "CRA’s research and technology advisor (reviews the work) and financial reviewer (reviews the costs)."]
        ],
        tips: ["Start filing records the day a project starts, not at year end.", "Treat the portal as the single place for SR&ED evidence, so nothing lives only in someone’s inbox."],
        avoid: ["Expecting the portal to tell you whether work qualifies. That is CRA’s decision, with your advisor’s help.", "Waiting until the claim is due to collect records."],
        check: ["Does a high claim strength score mean CRA will approve the claim?", "No. It measures how complete your records are. CRA decides eligibility and amounts, sometimes after a review."]},

      {id: "setup", t: "Set up your company", min: 4,
        why: "Your year end sets every deadline, and your company details appear on the binder. Ten minutes of setup now saves confusion at claim time.",
        steps: [
          ["Accept the terms first", "Nothing can be added until your company accepts the terms. One admin or staff member enters their name and job title, ticks the four statements and accepts. Their name and the time are recorded, and it covers everyone.", "accept", "Open Terms acceptance"],
          ["Run the guided setup", "The guided setup asks for your year end, your first project and your team in about two minutes. You can also open it from the question mark at the top.", "", "", "wizard"],
          ["Complete the company profile", "Add the legal name, business number, province, whether you are a CCPC, and your contacts, including your accountant or SR&ED advisor.", "company", "Open Company"],
          ["Check your deadlines", "Confirm the last day of your tax year. The portal works out the T2 return date (6 months after year end) and the SR&ED claim deadline (18 months after year end).", "deadlines", "Open Deadlines"],
          ["Add your team", "Add everyone who works on R&D, with their role, so their hours can be logged. In the live portal, admins invite people from the Team page. The Team page shows who accepted the terms for the company, and when."],
          ["Choose a plan", "Plans pay for the records portal and its support, not for a credit or a result.", "plans", "Open Membership"]
        ],
        tips: ["Add your advisor’s email in the profile so the binder can be handed over easily.", "Use the province where the R&D is done; it sets the provincial credit shown in the illustration."],
        avoid: ["Leaving the year end blank. Every deadline depends on it."],
        check: ["Your year end is December 31, 2026. When is the SR&ED claim due at the latest?", "June 30, 2028: 18 months after the year end. Filing with the T2, by June 30, 2027, lets CRA process both together."]},

      {id: "projects", t: "Create projects the way CRA reads them", min: 6,
        why: "CRA reviews SR&ED project by project. A good project is built around one technological problem you could not solve with existing knowledge, not around a product, a client or a department.",
        steps: [
          ["Add a project", "On Projects, select New project. Name it after the technical goal, for example “Battery thermal model for cold starts”, not “Client X phase 2”.", "projects", "Open Projects"],
          ["Answer the goal prompt", "On the project’s Overview tab, write what you were trying to achieve, with the numbers you were aiming for."],
          ["Write the three T661 lines", "On the T661 write-up tab: line 242 is the technological uncertainty (up to 350 words), line 244 is the work you did to overcome it (up to 700 words), line 246 is the advancement you achieved or tried to achieve (up to 350 words). The counter warns you before you go over."],
          ["Keep the status current", "Set a project to Paused or Closed when work stops, so gap alerts stop asking for new records."]
        ],
        tips: ["Write the uncertainty early, while you still remember what was unknown at the start.", "Use dates, numbers and plain words. Reviewers read a lot of buzzwords; facts stand out.", "Update line 246 as results come in, not only at year end."],
        avoid: ["One giant project for everything the company does.", "Describing the product’s features instead of the technical problem.", "Claiming that work qualifies just because it is innovative or uses AI. CRA looks for an uncertainty and a systematic investigation."],
        check: ["Is “Upgrade our website to a new framework” a good SR&ED project name?", "Usually not. It describes routine work. A project should name a technical problem that existing knowledge could not solve."]},

      {id: "records", t: "File records as the work happens", min: 7,
        why: "Records made during the work are the strongest evidence in a review. Each record you file is dated and locked, so nobody can question when it was made.",
        steps: [
          ["Select File a record", "From Evidence or from any project page. You can also drag a file onto the Evidence page.", "evidence", "Open Evidence"],
          ["CC your records address on emails", "Copy your company’s address from the Email inbox and add it to the CC line of technical emails, meeting minutes and partner reports. Each one arrives dated; check the suggested project and file it in one click.", "inbox", "Open the Email inbox"],
          ["Use a form for minutes, experiments and decisions", "In File a record, choose Meeting minutes, Experiment log or Technical decision. Each form asks for what makes the record strong: what you expected, what happened, what you decided and why."],
          ["Describe it in one line", "Say what it is and which test or step it belongs to, for example “Chamber test 5 data, door seal fitted”."],
          ["Choose the type, project and person", "The type decides which evidence box it fills. The person is who did the work. The source says how it reached you: an upload, an email or a photo."],
          ["Attach the file", "Photos, PDFs, documents, spreadsheets, text and zip files up to 50 MB. A record can also be a note without a file."],
          ["Check it in the list", "The record appears with a locked date stamp. Select its title to view it. If something was wrong, file a new record that corrects it; records cannot be edited."]
        ],
        upload: [
          ["Project plan or scope", "Project plan", "1 Define the uncertainty"],
          ["What you checked first: papers, standards, supplier answers", "Prior-art search", "1 Define the uncertainty"],
          ["Test plan, design of experiment", "Test plan", "2 Capture the approach"],
          ["Sketches, drawings, design options", "Design document", "2 Capture the approach"],
          ["Calculations and simulations", "Calculations", "2 Capture the approach"],
          ["Technical decisions and the options you weighed (use the decision form)", "Technical decision", "2 Capture the approach"],
          ["Test results, logs, data files", "Test data", "3 Record the experimentation"],
          ["Lab notebook pages, engineering notes, the experiment log form", "Lab notes", "3 Record the experimentation"],
          ["Photos and videos of rigs, prototypes, failures", "Photo or Video", "3 Record the experimentation"],
          ["Code commits, design revisions", "Version history", "3 Record the experimentation"],
          ["Bug or issue tickets", "Ticket", "3 Record the experimentation"],
          ["Prototypes, samples, scrap records", "Prototype or sample", "3 Record the experimentation"],
          ["Progress reports", "Progress report", "4 Document what you learned"],
          ["Meeting minutes (the minutes form, or CC the records address)", "Meeting minutes", "4 Document what you learned"],
          ["Technical emails with decisions (CC the records address)", "Technical email", "4 Document what you learned"],
          ["College, university or partner reports", "Partner report", "4 Document what you learned"],
          ["Timesheets from outside the portal", "Timesheet", "5 Connect people and costs"],
          ["Material receipts", "Receipt", "5 Connect people and costs"],
          ["Contractor invoices", "Invoice", "5 Connect people and costs"],
          ["Signed contracts and leases", "Contract", "5 Connect people and costs"]
        ],
        tips: ["File within a day or two of the work. A few records a week beats a pile at year end.", "Failed tests count. File them with a note on what you learned.", "Photograph whiteboards after design meetings."],
        avoid: ["Backdating, altering or recreating records later. File what exists, when it exists.", "Uploading social insurance numbers, health information, passwords or personal documents that are not about the work.", "Relying on a partner’s report alone. Keep your own plans, test records and contracts too."],
        check: ["A test failed last Tuesday. Should you file it?", "Yes. Failed tests show the experimentation. File the data and a short note on what it told you and what you changed next."]},

      {id: "boxes", t: "Fill the five evidence boxes", min: 5,
        why: "The five boxes follow how SR&ED is documented well: define the uncertainty, capture the approach, record the experimentation, document what you learned, and connect people and costs. A project with every box filled can answer a reviewer’s questions with dated evidence.",
        steps: [
          ["Open a project, then Evidence boxes", "Each box shows its records and a status: Strong, Started or Empty. The project overview shows all five at a glance.", "projects", "Open Projects"],
          ["Use the Good to add buttons", "Each box suggests record types it is missing. Selecting one opens the filing form with that type already chosen."],
          ["Write the matching T661 line", "Boxes 1, 2 and 4 also check that lines 242, 244 and 246 are written."],
          ["Keep box 5 connected to the money", "Box 5 shows the hours logged to the project, how complete timesheets are, and any financial record that is missing."]
        ],
        tips: ["Aim for at least two records in each box per project, spread across the year.", "Box 1 is the one most often empty. A dated note on what you checked before starting is enough to begin."],
        avoid: ["Filing everything as Test data. The right type puts it in the right box and makes the binder clearer."],
        check: ["Which box does a photo of a broken prototype go in?", "Box 3, Record the experimentation. Choose the Photo type and add a line on what failed."]},

      {id: "time", t: "Log weekly time", min: 4,
        why: "Wages are usually the largest SR&ED cost, and CRA expects to see who worked on what. Weekly timesheets tie each person’s pay to the projects they worked on.",
        steps: [
          ["Every Monday, open Weekly time", "Each person splits last week’s hours by project, plus non-R&D work such as production, sales or support.", "time", "Open Weekly time"],
          ["Check the payroll match", "The total for each person is compared with the hours payroll paid. A difference of more than an hour is flagged."],
          ["Select Submit week", "Changes made after submitting are kept as changes on the record."],
          ["Watch the 8-week strip", "It shows missed weeks. The target is at least 80% of weekly entries done."]
        ],
        tips: ["Log non-R&D time honestly. Showing the split is what makes the R&D share believable.", "Two minutes each Monday is much easier than rebuilding a year from memory."],
        avoid: ["Putting 100% of everyone’s time on R&D by default.", "Leaving payroll mismatches open. They are one of the first things a financial reviewer checks."],
        check: ["Morgan logged 41 hours but payroll paid 37.5. What should you do?", "Correct the split so it matches the hours paid, or ask your bookkeeper whether payroll is wrong. The gap alert clears when they agree."]},

      {id: "finance", t: "Keep finance and funding records", min: 4,
        why: "Every dollar claimed needs proof that it was spent and how it relates to the work. Grants and subsidies for the same work reduce what can be claimed, so they must be logged too.",
        steps: [
          ["Open Costs and grants", "Mark payroll registers, T4s, receipts, contracts, invoices and ledger reports as on file. Missing items become gap alerts.", "funding", "Open Costs and grants"],
          ["Log every grant, subsidy and contribution", "For example IRAP, YESP or Manitoba IGP, with the amount and period. The credit illustration and the binder pick them up."],
          ["Sign contracts before the work starts", "A contractor’s invoice without a signed contract is a common gap."]
        ],
        tips: ["Ask contractors for invoices that name the work and the dates.", "Keep receipts for materials used up or destroyed in tests, and note which test."],
        avoid: ["Forgetting a wage subsidy. It reduces the claim, and leaving it out is an error CRA will find."],
        check: ["You received a $14,000 wage subsidy for an R&D employee. Where does it go?", "Log it in Costs and grants. Grants and subsidies for the same work come off the costs claimed."]},

      {id: "checks", t: "Use gap alerts, claim strength and deadlines", min: 4,
        why: "These pages tell you what a reviewer would question before anyone else does.",
        steps: [
          ["Check What’s missing weekly", "They flag payroll mismatches, missing contracts, projects with no recent record and projects with no results written up. Set how many days without a record should raise an alert.", "gaps", "Open What’s missing"],
          ["Open Claim strength monthly", "It lists the proof CRA expects for each cost and scores how complete your records are. It is not a prediction of CRA’s decision.", "strength", "Open Claim strength"],
          ["Keep an eye on Deadlines", "It lists the year-end steps, the records lock (30 days after year end, for collecting what is missing), the T2 return and the final claim deadline.", "deadlines", "Open Deadlines"]
        ],
        tips: ["Clear high-priority gaps first: payroll mismatches and missing contracts."],
        avoid: ["Ignoring a project that has gone quiet. Either file what happened or set it to Paused."],
        check: ["What does the evidence trail on the Overview show?", "Every record on its date, one row per project. A dashed line means a project has gone longer than your alert level without a record."]},

      {id: "review", t: "Prepare for a CRA review", min: 5,
        why: "Every claim goes through CRA’s risk assessment, and some are selected for review. Reviewers ask about the work and the costs and interview the people involved. Preparing during the year makes a review far less stressful.",
        steps: [
          ["Open CRA review prep and choose a project", "You see the ten issues CRA says its reviewers raise, and whether evidence is on file for each.", "review", "Open CRA review prep"],
          ["Draft an answer to each question", "Write it in plain words, in order: what you knew at the start, what you tried, what failed and what you concluded. Drafts save on this device as you type."],
          ["Fix questions marked Needs evidence", "Each question names the evidence box that supports it. Fill that box."],
          ["Know who to have ready", "Reviewers interview the people who did or supervised the work, plus someone who can explain the records."]
        ],
        tips: ["Practise the answers out loud with the person who did the work.", "If CRA writes to you, reply by the deadline in the letter, often 30 days."],
        avoid: ["Answering with opinions or policy quotes. Reviewers want the facts of your work.", "Assuming we answer CRA for you. You, or a representative you authorize, answer CRA."],
        check: ["Who is legally responsible for the claim if your accountant represents you in a review?", "Your company. A representative can attend and speak for you, but the claimant stays responsible."]},

      {id: "export", t: "Export the binder and work with your advisor", min: 3,
        why: "The binder puts everything in the order a reviewer reads it: cover and index, projects, people and time, evidence, financial records and other funding. Open gaps are listed on the cover, not hidden.",
        steps: [
          ["Open Your binder", "Each section shows its status. Close the open gaps first if you can.", "export", "Open Your binder"],
          ["Build the binder", "Build it at each quarter end and at year end, and share it with your accountant or SR&ED advisor."],
          ["Let your advisor prepare the claim", "They use the binder and the T661 lines to prepare the claim. The credit illustration on What you can claim is arithmetic only; the real figures come from them.", "claimable", "Open What you can claim"]
        ],
        tips: ["Book a short check-in with your advisor each quarter, binder in hand."],
        avoid: ["Treating the illustrated credit as the amount you will receive."],
        check: ["When should you first export the binder?", "At the end of the first quarter. Early exports show gaps while there is still time to fix them."]},

      {id: "routine", t: "Your routine", min: 3,
        why: "A few minutes a week keeps the binder ready all year. Use this as your checklist.",
        routine: [
          ["Every week", "Log last week’s hours and submit the week. File the week’s records. Glance at What’s missing.", "time"],
          ["Every month", "Upload receipts, invoices and contracts. Log new grants. Open Claim strength and fill the weakest box.", "funding"],
          ["Every quarter", "Update the T661 lines, especially results. Export the binder and check in with your advisor.", "export"],
          ["At year end", "Close finished projects, finish the write-ups, collect what is missing before the records lock, export the binder and hand it to your advisor.", "deadlines"],
          ["Within 18 months", "Your advisor files the claim, ideally with the T2 return 6 months after year end.", "deadlines"],
          ["If CRA writes", "Open CRA review prep, gather the evidence for each question and reply by the date in the letter.", "review"]
        ],
        tips: ["Put the Monday timesheet in everyone’s calendar.", "Name one person as the binder owner who checks What’s missing each week."],
        avoid: ["Letting a month pass with no records on an active project."],
        check: ["You have five minutes on a Monday. What is the most valuable thing to do?", "Submit last week’s timesheets and file any records from the week."]}
    ];

    function st() { return h.state; }
    function key() { return "sred-guide-" + (h.orgId || "demo"); }
    function done() {
      var s = st();
      if (!s.guideDone) {
        s.guideDone = {};
        try { var raw = localStorage.getItem(key()); if (raw) s.guideDone = JSON.parse(raw) || {}; } catch (e) {}
      }
      return s.guideDone;
    }
    function save() { try { localStorage.setItem(key(), JSON.stringify(done())); } catch (e) {} }
    function curIdx() {
      var i = LESSONS.findIndex(function (l) { return l.id === st().guideLesson; });
      if (i >= 0) return i;
      var first = LESSONS.findIndex(function (l) { return !done()[l.id]; });
      return first < 0 ? 0 : first;
    }
    function totalMin() { return LESSONS.reduce(function (s, l) { return s + l.min; }, 0); }
    function goLink(route, label) { return route ? '<a class="btn alt small" href="#' + route + '">' + esc(label) + ' <span class="arr" aria-hidden="true">&rarr;</span></a>' : ""; }

    function lessonHtml(l, i) {
      var isDone = !!done()[l.id], last = i === LESSONS.length - 1;
      var steps = (l.steps || []).map(function (s) {
        var action = s[4] === "wizard" ? '<button class="btn alt small" type="button" data-act="wizard">Run guided setup</button>' : goLink(s[2], s[3]);
        return '<li><div class="gl-step"><b>' + esc(s[0]) + "</b><p>" + esc(s[1]) + "</p>" + (action ? '<div class="gl-go">' + action + "</div>" : "") + "</div></li>";
      }).join("");
      var upload = l.upload ? '<div class="stack-sm"><h3>What to upload, and where it goes</h3><div class="table-wrap"><table class="gl-up"><thead><tr><th>What you have</th><th>Record type</th><th>Evidence box</th></tr></thead><tbody>' +
        l.upload.map(function (r) { return "<tr><td>" + esc(r[0]) + "</td><td><span class=\"tag\">" + esc(r[1]) + "</span></td><td>" + esc(r[2]) + "</td></tr>"; }).join("") + "</tbody></table></div></div>" : "";
      var gloss = l.glossary ? '<div class="stack-sm"><h3>Words you will see</h3><dl class="gl-gloss">' + l.glossary.map(function (g) { return "<div><dt>" + esc(g[0]) + "</dt><dd>" + esc(g[1]) + "</dd></div>"; }).join("") + "</dl></div>" : "";
      var routine = l.routine ? '<div class="table-wrap"><table class="gl-up"><thead><tr><th>When</th><th>What to do</th><th>Where</th></tr></thead><tbody>' +
        l.routine.map(function (r) { return "<tr><td><b>" + esc(r[0]) + "</b></td><td>" + esc(r[1]) + '</td><td><a class="link-sm" href="#' + r[2] + '">Open</a></td></tr>'; }).join("") + "</tbody></table></div>" : "";
      return '<article class="card gl-lesson" aria-labelledby="gl-h">' +
        '<p class="eyebrow">Lesson ' + (i + 1) + " of " + LESSONS.length + " &middot; " + l.min + " min" + (isDone ? " &middot; done" : "") + "</p>" +
        '<h2 id="gl-h">' + esc(l.t) + "</h2>" +
        '<p class="gl-why"><b>Why it matters.</b> ' + esc(l.why) + "</p>" +
        (steps ? '<div class="stack-sm"><h3>Step by step</h3><ol class="gl-steps">' + steps + "</ol></div>" : "") +
        routine + upload + gloss +
        '<div class="gl-two"><div class="gl-col"><h3>Good habits</h3><ul>' + l.tips.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></div>" +
          '<div class="gl-col avoid"><h3>Avoid</h3><ul>' + l.avoid.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></div></div>" +
        '<details class="gl-check"><summary>Check yourself: ' + esc(l.check[0]) + "</summary><p>" + esc(l.check[1]) + "</p></details>" +
        '<div class="gl-nav">' +
          (i > 0 ? '<button class="btn alt" type="button" data-act="gl-go" data-i="' + (i - 1) + '" data-fk="gl-prev"><span aria-hidden="true">&larr;</span> Previous</button>' : "<span></span>") +
          (isDone ? (last ? '<a class="btn" href="#overview">Go to the overview <span class="arr" aria-hidden="true">&rarr;</span></a>' : '<button class="btn" type="button" data-act="gl-go" data-i="' + (i + 1) + '" data-fk="gl-next">Next lesson <span class="arr" aria-hidden="true">&rarr;</span></button>')
            : '<button class="btn" type="button" data-act="gl-done" data-i="' + i + '" data-fk="gl-done">' + (last ? "Finish the guide" : "Mark as done, next lesson") + ' <span class="arr" aria-hidden="true">&rarr;</span></button>') +
        "</div></article>";
    }

    function vGuide() {
      var i = curIdx(), d = done(), n = LESSONS.filter(function (l) { return d[l.id]; }).length;
      var pct = Math.round(n / LESSONS.length * 100);
      var list = LESSONS.map(function (l, k) {
        var on = k === i;
        return '<li><button type="button" class="gl-item' + (on ? " on" : "") + (d[l.id] ? " done" : "") + '" data-act="gl-go" data-i="' + k + '"' + (on ? ' aria-current="step"' : "") + ' data-fk="gl-i' + k + '">' +
          '<span class="gl-n" aria-hidden="true">' + (d[l.id] ? icon("check-circle") : k + 1) + '</span><span class="gl-t">' + esc(l.t) + '</span><span class="gl-m">' + l.min + " min</span></button></li>";
      }).join("");
      return '<section class="stack" aria-labelledby="h-main">' +
        h.pageHead("Portal guide", '<span class="soft">Learn the portal.</span> ' + LESSONS.length + " short lessons, about " + totalMin() + " minutes.",
          "Take them in order the first time. Each lesson explains why it matters, what to do step by step, what to upload and where it goes, and ends with one question to check yourself. Your progress is saved on this device.",
          n === LESSONS.length ? '<button class="btn alt" type="button" data-act="gl-reset" data-fk="gl-reset">Start again</button>' : "") +
        '<div class="card gl-progress"><div class="row between"><b>' + (n === LESSONS.length ? "Guide complete. Well done." : n + " of " + LESSONS.length + " lessons done") + '</b><span class="small muted num">' + pct + "%</span></div>" +
          '<span class="pb-t" aria-hidden="true"><span style="width:' + pct + '%"></span></span></div>' +
        '<div class="gl-grid"><nav class="card gl-list" aria-label="Lessons"><ol>' + list + "</ol></nav>" +
          '<div class="gl-main" id="gl-main">' + lessonHtml(LESSONS[i], i) + "</div></div>" +
        "</section>";
    }

    function show(i) {
      st().guideLesson = LESSONS[Math.max(0, Math.min(LESSONS.length - 1, i))].id;
      h.render();
      var m = document.getElementById("gl-main");
      if (m) {
        var a = m.querySelector(".gl-lesson"); if (a && !h.reduced) a.classList.add("tabin");
        var top = m.getBoundingClientRect().top + window.scrollY - 88;
        if (window.scrollY > top) window.scrollTo({top: top, behavior: h.reduced ? "auto" : "smooth"});
        var hd = m.querySelector("h2"); if (hd) { hd.setAttribute("tabindex", "-1"); hd.focus({preventScroll: true}); }
      }
    }
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-act]"); if (!b) return;
      var a = b.getAttribute("data-act");
      if (a === "gl-go") { show(Number(b.getAttribute("data-i"))); return; }
      if (a === "gl-done") {
        var i = Number(b.getAttribute("data-i")); done()[LESSONS[i].id] = h.today; save();
        if (i === LESSONS.length - 1) { h.toast("Guide complete. You know your way around the portal."); h.render(); }
        else show(i + 1);
        return;
      }
      if (a === "gl-reset") { st().guideDone = {}; save(); st().guideLesson = LESSONS[0].id; h.render(); return; }
    });

    return {
      lessons: LESSONS.length, minutes: totalMin(),
      progress: function () { var d = done(); return LESSONS.filter(function (l) { return d[l.id]; }).length; },
      nav: ["portal-guide", "08b", "Portal guide"], icon: "graduation-cap",
      view: vGuide
    };
  };
})();
