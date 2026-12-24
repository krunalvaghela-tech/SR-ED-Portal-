/* Capture: the email inbox and the built-in record forms.
   Email inbox: each company gets one address to CC on technical emails, meeting minutes and
   partner reports. Each email arrives dated, with a suggested project, record type and evidence
   box; someone checks it and files it in one click, or marks it not SR&ED.
   Record forms: meeting minutes, experiment log and technical decision, laid out the way the RRC
   Polytech SR&ED workshop teaches strong documentation (define the uncertainty, capture the
   approach, record the experimentation, document what you learned).
   Live email-in needs an inbound mail service that writes to the inbound_emails table
   (supabase/records.sql) and SRED_CONFIG.emailIn.domain; until then the page says it is off. */
(function () {
  "use strict";

  window.SRED_CAPTURE = function (h) {
    var esc = h.esc, icon = h.icon;
    var I = window.SRED_ICONS || (window.SRED_ICONS = {});
    I.envelope = I.envelope || '<path d="M224,48H32a8,8,0,0,0-8,8V192a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A8,8,0,0,0,224,48ZM203.43,64,128,133.15,52.57,64ZM216,192H40V74.19l82.59,75.71a8,8,0,0,0,10.82,0L216,74.19V192Z"/>';
    I.copy = I.copy || '<path d="M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32ZM160,208H48V96H160Zm48-48H176V88a8,8,0,0,0-8-8H96V48H208Z"/>';
    I.paperclip = I.paperclip || '<path d="M209.66,122.34a8,8,0,0,1,0,11.32l-82.05,82a56,56,0,0,1-79.2-79.21L147.67,35.73a40,40,0,1,1,56.61,56.55L105,193A24,24,0,1,1,71,159L154.3,74.38A8,8,0,1,1,165.7,85.6L82.39,170.31a8,8,0,1,0,11.27,11.36L192.93,81A24,24,0,1,0,159,47L59.76,147.68a40,40,0,1,0,56.53,56.62l82.06-82A8,8,0,0,1,209.66,122.34Z"/>';

    function st() { return h.state; }
    function live() { return h.mode === "live"; }
    var CFG = window.SRED_CONFIG || {};
    function domain() { return live() ? ((CFG.emailIn && CFG.emailIn.domain) || "") : "in.kvwebdesigninc.com"; }

    /* ---------- record forms ---------- */
    var TPL = {
      minutes: {label: "Meeting minutes", icon: "clipboard-text", type: "Meeting minutes", box: "4 Document what you learned",
        why: "Minutes show decisions being made as results came in. Write them within a few days of the meeting.",
        fields: [["t_topic", "Meeting topic", "input", true, "For example: Thermal model review"], ["t_mdate", "Meeting date", "date", true],
          ["t_att", "Who attended", "people", true], ["t_disc", "What was discussed", "textarea", true, "Results reviewed, problems raised"],
          ["t_unc", "Technical problems or unknowns raised", "textarea", false, "What you still could not predict or solve"],
          ["t_dec", "Decisions, and why", "textarea", true, "What you decided and the reason"], ["t_next", "Next steps and owners", "textarea", false, "Who does what, by when"]],
        title: function (v) { return "Minutes: " + v.t_topic; }},
      experiment: {label: "Experiment log", icon: "test-tube", type: "Lab notes", box: "3 Record the experimentation",
        why: "One entry per test: what you expected, what you changed, what happened, and what it told you. Failed tests count.",
        fields: [["t_test", "Test or experiment", "input", true, "For example: Chamber run 6, 40 ms slot window"], ["t_hyp", "What you expected, and why", "textarea", true, "Your hypothesis"],
          ["t_method", "What you did or changed", "textarea", true, "Set-up, parameters, materials"], ["t_res", "Results", "textarea", true, "Numbers, observations, failures"],
          ["t_learn", "What you learned, and what’s next", "textarea", true, "What the result told you and the next change"]],
        title: function (v) { return "Experiment: " + v.t_test; }},
      decision: {label: "Technical decision", icon: "lightbulb", type: "Technical decision", box: "2 Capture the approach",
        why: "Shows the options you weighed and why, which is how a reviewer sees a systematic investigation.",
        fields: [["t_dtitle", "Decision", "input", true, "For example: Switch to a two-node thermal model"], ["t_opts", "Options you considered", "textarea", true, "Each option and what you knew about it"],
          ["t_why", "Why you chose this one", "textarea", true, "Tests, calculations or results behind it"], ["t_risk", "What is still uncertain", "textarea", false, "What you still need to find out"]],
        title: function (v) { return "Decision: " + v.t_dtitle; }}
    };
    var TPL_FOR_TYPE = {"Meeting minutes": "minutes", "Lab notes": "experiment", "Technical decision": "decision"};

    function fieldHtml(f) {
      var id = "tf-" + f[0], req = f[3] ? ' <span class="req-tag">Required</span>' : "";
      if (f[2] === "people") {
        return '<fieldset class="field wide tpl-people"><legend class="lbl">' + f[1] + req + '</legend><div class="tpl-chips">' +
          st().people.map(function (p) { return '<label class="tpl-chip"><input type="checkbox" name="t_att" value="' + esc(p.name) + '"><span>' + esc(p.name) + "</span></label>"; }).join("") +
          '</div><input name="t_att_other" placeholder="Others, for example a supplier or RRC researcher" aria-label="Other attendees"></fieldset>';
      }
      var input = f[2] === "textarea" ? '<textarea id="' + id + '" name="' + f[0] + '" rows="3" placeholder="' + esc(f[4] || "") + '"></textarea>' :
        f[2] === "date" ? '<input id="' + id + '" name="' + f[0] + '" type="date" max="' + h.today + '" value="' + h.today + '">' :
        '<input id="' + id + '" name="' + f[0] + '" placeholder="' + esc(f[4] || "") + '">';
      return '<div class="field' + (f[2] === "date" ? "" : " wide") + '"><label for="' + id + '">' + f[1] + req + "</label>" + input + "</div>";
    }
    function formHtml() {
      var seg = [["quick", "Quick record", "plus"]].concat(Object.keys(TPL).map(function (k) { return [k, TPL[k].label, TPL[k].icon]; }));
      return '<input type="hidden" name="tpl" value="quick">' +
        '<div class="field wide tpl-pick"><span class="lbl">Record form</span><div class="tpl-seg" role="radiogroup" aria-label="Record form">' +
        seg.map(function (s, i) { return '<button type="button" class="tpl-b' + (i === 0 ? " on" : "") + '" role="radio" aria-checked="' + (i === 0) + '" data-tpl="' + s[0] + '">' + icon(s[2]) + "<span>" + s[1] + "</span></button>"; }).join("") +
        "</div></div>" +
        Object.keys(TPL).map(function (k) {
          var t = TPL[k];
          return '<div class="tpl-sec wide" data-tpl-sec="' + k + '" hidden><p class="tpl-why">' + icon(t.icon) + "<span><b>Fills box " + esc(t.box) + ".</b> " + esc(t.why) + "</span></p>" +
            '<div class="fields">' + t.fields.map(fieldHtml).join("") + "</div></div>";
        }).join("");
    }
    function setTpl(form, k) {
      if (!form) return;
      k = TPL[k] ? k : "quick";
      form.elements.tpl.value = k;
      [].forEach.call(form.querySelectorAll(".tpl-b"), function (b) { var on = b.getAttribute("data-tpl") === k; b.classList.toggle("on", on); b.setAttribute("aria-checked", String(on)); });
      [].forEach.call(form.querySelectorAll("[data-tpl-sec]"), function (s) { s.hidden = s.getAttribute("data-tpl-sec") !== k; });
      [].forEach.call(form.querySelectorAll(".tpl-quick"), function (s) { s.hidden = k !== "quick"; });
      var sub = form.querySelector("[data-fk='ev-add']"); if (sub) sub.firstChild.nodeValue = k === "quick" ? "File it " : "File " + TPL[k].label.toLowerCase() + " ";
    }
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest(".tpl-b"); if (!b) return;
      setTpl(b.closest("form"), b.getAttribute("data-tpl"));
      var f = b.closest("form").querySelector("[data-tpl-sec]:not([hidden]) input:not([type=checkbox]):not([type=date]), [data-tpl-sec]:not([hidden]) textarea");
      if (f) f.focus();
    });
    function val(form, name) { var el = form.elements[name]; return el && el.value ? String(el.value).trim() : ""; }
    function build(form, k) {
      var t = TPL[k]; if (!t) return null;
      var v = {}, miss = null;
      t.fields.forEach(function (f) {
        if (f[2] === "people") {
          var names = [].filter.call(form.querySelectorAll("input[name=t_att]:checked"), function (x) { return true; }).map(function (x) { return x.value; });
          var other = val(form, "t_att_other"); if (other) names.push(other);
          v.t_att = names.join(", ");
        } else v[f[0]] = val(form, f[0]);
        if (f[3] && !v[f[0]] && !miss) miss = f;
      });
      if (miss) return {error: "Add " + miss[1].toLowerCase() + ", then file it.", focus: miss[2] === "people" ? form.querySelector("input[name=t_att]") : form.elements[miss[0]]};
      if (v.t_mdate && v.t_mdate > h.today) return {error: "The meeting date can’t be in the future.", focus: form.elements.t_mdate};
      var notes = t.fields.map(function (f) {
        var x = v[f[0]]; if (!x) return "";
        if (f[2] === "date") x = h.longDate(x);
        return f[1] + "\n" + x;
      }).filter(Boolean).join("\n\n");
      var late = v.t_mdate ? Math.round((Date.parse(h.today) - Date.parse(v.t_mdate)) / 864e5) : 0;
      return {title: t.title(v).slice(0, 160), type: t.type, notes: notes, late: late > 7 ? late : 0};
    }

    /* ---------- email inbox ---------- */
    function slug(s) { return String(s || "").toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 18); }
    function address() {
      var DOMAIN = domain(); if (!DOMAIN) return "";
      var key = live() ? String(h.orgId || "").replace(/-/g, "").slice(0, 6) : "7k2p";
      return "records+" + slug(h.companyName()) + "-" + key + "@" + DOMAIN;
    }
    var DEMO_INBOX = [
      {id: "m1", from: "Jordan C.", fromEmail: "jordan@tallgrass-robotics.example", to: "Alex R. <alex@tallgrass-robotics.example>", received: "2026-11-26T16:12:00",
        subject: "Re: Slot adaptation, run 4 results and next change",
        body: "Run 4 held 97.1% delivery at the target power, but packet loss came back after 9 days at −30 °C. Our guess: the slot window drifts as the crystal cools. Proposal: shorten the window to 40 ms and log crystal temperature on every wake. If loss stays under 2% for 14 days, we lock it in for the field trial.\n\nData attached.",
        files: ["run-4-delivery-log.csv"]},
      {id: "m2", from: "Sam B.", fromEmail: "sam@tallgrass-robotics.example", to: "Battery team <battery@tallgrass-robotics.example>", received: "2026-11-25T10:03:00",
        subject: "Minutes: thermal model review, Nov 25",
        body: "Attendees: Sam B., Morgan O., Jordan C.\n\nDiscussed: chamber run 5. The lumped model under-predicts cell temperature by 4 °C during cold starts.\n\nDecision: drop the lumped model and build a two-node model (core and case). Compare it against chamber runs 5 and 6.\n\nNext: Morgan builds the model by Dec 4; Sam books chamber time.",
        files: ["thermal-review-minutes.pdf"]},
      {id: "m3", from: "Prairie Test Lab", fromEmail: "reports@prairietestlab.example", to: "Sam B. <sam@tallgrass-robotics.example>", received: "2026-11-24T14:40:00",
        subject: "Report: battery enclosure, chamber run 5",
        body: "Please find attached the report for chamber run 5 (−40 °C soak, 6 cold starts). Cell core temperature lagged the case by up to 9 °C. Raw thermocouple data is in the appendix.",
        files: ["chamber-run-5-report.pdf", "thermocouple-data.xlsx"]},
      {id: "m4", from: "Morgan O.", fromEmail: "morgan@tallgrass-robotics.example", to: "Everyone <all@tallgrass-robotics.example>", received: "2026-11-23T11:20:00",
        subject: "Friday lunch order", body: "Pizza again? Reply by Thursday noon with your order.", files: []}
    ];
    var IB = {loaded: false, err: null, items: null, tab: "new"};
    function items() {
      if (live()) return IB.items || [];
      var s = st(); if (!s.inbox) s.inbox = DEMO_INBOX.map(function (m) { return Object.assign({status: "new"}, m); });
      return s.inbox;
    }
    function loadLive() {
      if (!live() || !domain() || IB.loaded || IB.busy) return;
      IB.busy = true;
      h.sb.from("inbound_emails").select("*").eq("org_id", h.orgId).order("received_at", {ascending: false}).then(function (r) {
        IB.busy = false; IB.loaded = true;
        if (r.error) { IB.err = r.error.message; IB.items = []; }
        else IB.items = (r.data || []).map(function (m) {
          return {id: m.id, from: m.from_name || m.from_email, fromEmail: m.from_email, to: m.to_line || "", cc: m.cc_line || "", received: m.received_at, subject: m.subject || "(no subject)",
            body: m.body_text || "", files: (m.attachments || []).map(function (a) { return a.name; }), paths: (m.attachments || []).map(function (a) { return a.path; }),
            status: m.status || "new", recordId: m.evidence_id};
        });
        if (h.route === "inbox") h.render();
      });
    }
    function newCount() { return items().filter(function (m) { return m.status === "new"; }).length; }
    var TYPES_EMAIL = ["Technical email", "Meeting minutes", "Test data", "Partner report", "Progress report", "Technical decision", "Design document", "Calculations", "Invoice", "Contract", "Receipt"];
    function suggest(m) {
      var text = (m.subject + " " + m.body).toLowerCase(), files = (m.files || []).join(" ").toLowerCase();
      var pid = h.suggestProject(m.subject + " " + m.body);
      var type = /minutes|meeting|attendees/.test(text) ? "Meeting minutes" :
        /\breport\b/.test(text) && !/tallgrass/.test(m.fromEmail || "") ? "Partner report" :
        /invoice/.test(text) ? "Invoice" : /decision|we decided|chose/.test(text) && !/minutes/.test(text) ? "Technical decision" :
        /\.(csv|xlsx?)\b/.test(files) && /result|data|run|log/.test(text) ? "Test data" : "Technical email";
      var person = (st().people.find(function (p) { return p.name && m.from && p.name.split(" ")[0].toLowerCase() === m.from.split(" ")[0].toLowerCase(); }) || {}).id || "";
      return {pid: pid, type: type, person: person, likelyNot: !pid && /lunch|pizza|party|order\b|holiday|parking/.test(text)};
    }
    var fmt = null; try { fmt = new Intl.DateTimeFormat("en-CA", {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}); } catch (e) {}
    function when(iso) { var d = new Date(iso); return isNaN(d) ? esc(iso) : esc(fmt ? fmt.format(d) : d.toLocaleString()); }
    function initials(n) { return String(n || "?").replace(/\(.*\)/, "").trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join(""); }
    function opt(list, sel, vk, lk) { return list.map(function (x) { var v = vk ? x[vk] : x, l = lk ? x[lk] : x; return '<option value="' + esc(v) + '"' + (v === sel ? " selected" : "") + ">" + esc(l) + "</option>"; }).join(""); }
    function itemHtml(m) {
      var s = suggest(m), body = esc(m.body), short = body.length > 260 ? body.slice(0, 260).replace(/\s+\S*$/, "") + "…" : body;
      var head = '<header class="ib-h"><span class="ib-av" aria-hidden="true">' + esc(initials(m.from)) + '</span><div class="ib-from"><b>' + esc(m.from) + '</b> <span class="small muted">' + esc(m.fromEmail) + "</span>" +
        '<span class="small muted ib-to">To: ' + esc(m.to) + (address() ? " · CC: records address" : "") + "</span></div>" +
        '<span class="stamp lock ib-when" title="Dated when it arrived. The date can’t be changed">' + h.lockIcon + when(m.received) + "</span></header>";
      var files = (m.files || []).length ? '<div class="ib-files">' + m.files.map(function (f) { return '<span class="file-chip">' + icon("paperclip") + "<span>" + esc(f) + "</span></span>"; }).join("") + "</div>" : "";
      var main = '<h3 class="ib-subj">' + esc(m.subject) + "</h3>" +
        '<p class="ib-body">' + short.replace(/\n/g, "<br>") + "</p>" +
        (body.length > 260 ? '<details class="ib-more"><summary>Show the whole email</summary><p>' + body.replace(/\n/g, "<br>") + "</p></details>" : "") + files;
      var foot = "";
      if (m.status === "new") {
        foot = '<div class="ib-file">' + (s.likelyNot ? '<p class="ib-hint">' + icon("info") + "Probably not SR&amp;ED: no project matched.</p>" : "") +
          '<div class="ib-sel"><label class="ib-f"><span class="lbl">Project</span><select data-ib="project" data-id="' + m.id + '">' + opt(st().projects, s.pid || (st().projects[0] || {}).id, "id", "name") + "</select></label>" +
          '<label class="ib-f"><span class="lbl">Record type</span><select data-ib="type" data-id="' + m.id + '">' + opt(TYPES_EMAIL, s.type) + "</select></label>" +
          '<label class="ib-f"><span class="lbl">Person</span><select data-ib="person" data-id="' + m.id + '">' + opt(st().people, s.person || (st().people[0] || {}).id, "id", "name") + "</select></label></div>" +
          '<div class="ib-act"><span class="ib-box" id="ib-box-' + m.id + '">' + boxLine(s.type) + '</span><div class="row"><button class="btn alt small" type="button" data-act="ib-dismiss" data-id="' + m.id + '">Not SR&amp;ED</button>' +
          '<button class="btn small" type="button" data-act="ib-file" data-id="' + m.id + '">' + icon("check-circle") + "File as record</button></div></div></div>";
      } else if (m.status === "filed") {
        foot = '<div class="ib-done">' + icon("check-circle") + "<span>Filed as a record, dated " + when(m.received) + '.</span><button class="linkbtn" type="button" data-act="rec" data-id="' + esc(m.recordId || "") + '">Open the record</button></div>';
      } else {
        foot = '<div class="ib-done quiet"><span>Marked not SR&amp;ED. It won’t go in the binder.</span><button class="linkbtn" type="button" data-act="ib-undo" data-id="' + m.id + '">Undo</button></div>';
      }
      return '<article class="card ib-item' + (m.status === "new" ? " is-new" : "") + '" id="ib-' + m.id + '">' + head + main + foot + "</article>";
    }
    function boxLine(type) { var b = h.boxOf(type); return b ? icon("arrow-right") + "Goes in box " + esc(b) : ""; }
    function vInbox() {
      if (live()) loadLive();
      var addr = address(), list = items();
      var counts = {"new": 0, filed: 0, dismissed: 0}; list.forEach(function (m) { counts[m.status] = (counts[m.status] || 0) + 1; });
      var tab = IB.tab, shown = list.filter(function (m) { return m.status === tab; });
      var addrCard = addr ?
        '<section class="card ib-addr-card" aria-labelledby="h-ib-addr"><div class="stack-xs"><h2 id="h-ib-addr">Your records address</h2><p class="hint">Add it to the CC line. Anyone on your team can use it, and so can partners such as a test lab or RRC.</p></div>' +
          '<div class="ib-addr"><span class="ib-at" aria-hidden="true">' + icon("envelope") + '</span><code id="ib-address">' + esc(addr) + '</code><button class="btn small" type="button" data-act="ib-copy">' + icon("copy") + '<span>Copy</span></button></div>' +
          '<ol class="ib-how"><li><b>CC the address</b><span>On technical emails, meeting minutes, test results and partner reports.</span></li>' +
          "<li><b>It arrives here, dated</b><span>Stamped with the time it arrived. Attachments come with it.</span></li>" +
          "<li><b>Check it and file it</b><span>We suggest the project, record type and evidence box. One click files it.</span></li></ol>" +
          (live() ? "" : '<p class="hint">Demo address: these sample emails show how it works. In your own portal, emails sent to your address really arrive.</p>') + "</section>" :
        '<section class="card stack-sm"><h2>Email-in isn’t switched on yet</h2><p>Your company will get one address to CC on technical emails and meeting minutes. Your portal administrator switches it on by connecting an inbound email service (supabase/records.sql and the emailIn setting).</p></section>';
      var lists = '<div class="grid2 ib-tips"><div class="card stack-sm"><h2>What to CC</h2><ul class="plain">' +
        ["Emails where a technical decision is made or a problem is raised", "Meeting minutes and design review notes", "Test results and data sent by email", "Reports from labs, colleges, RRC or contractors", "Supplier answers that show existing products didn’t solve it"].map(function (x) { return "<li>" + x + "</li>"; }).join("") +
        '</ul></div><div class="card stack-sm"><h2>Keep out of email-in</h2><ul class="plain">' +
        ["Payroll, banking and social insurance numbers", "Personal or health information", "Sales, marketing and admin emails", "Passwords and access codes"].map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul></div></div>";
      var tabs = '<div class="seg ib-tabs" role="tablist" aria-label="Inbox">' + [["new", "To review"], ["filed", "Filed"], ["dismissed", "Not SR&amp;ED"]].map(function (t) {
        return '<button class="seg-b' + (tab === t[0] ? " on" : "") + '" type="button" role="tab" aria-selected="' + (tab === t[0]) + '" data-act="ib-tab" data-tab="' + t[0] + '">' + t[1] + ' <span class="ib-n">' + (counts[t[0]] || 0) + "</span></button>"; }).join("") + "</div>";
      var listHtml = IB.err ? '<p class="flash bad">The inbox could not be loaded: ' + esc(IB.err) + "</p>" :
        shown.length ? '<div class="ib-list">' + shown.map(itemHtml).join("") + "</div>" :
        '<div class="card empty ib-empty">' + icon("envelope") + "<p>" + (tab === "new" ? "Nothing to review. CC your records address and new emails appear here." : tab === "filed" ? "Nothing filed from email yet." : "Nothing marked not SR&amp;ED.") + "</p></div>";
      return '<section class="stack ib" aria-labelledby="h-main">' +
        h.pageHead("Email inbox", '<span class="soft">Your email inbox.</span> CC one address and your emails land here.',
          "Technical emails and meeting minutes are some of the best evidence you have, because they were written at the time. CC your records address and they land here, dated, ready to file.", "") +
        h.flashHtml() + addrCard + (addr ? '<div class="ib-head"><h2>Inbox</h2>' + tabs + "</div>" + listHtml : "") + lists + "</section>";
    }
    function findItem(id) { return items().find(function (m) { return String(m.id) === String(id); }); }
    function fileItem(id) {
      var m = findItem(id); if (!m || m.status !== "new") return;
      var g = function (k) { var el = document.querySelector('select[data-ib="' + k + '"][data-id="' + id + '"]'); return el ? el.value : ""; };
      var d = new Date(m.received), day = isNaN(d) ? h.today : d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      var rec = {id: h.uuid(), date: day, title: m.subject.slice(0, 160), type: g("type") || "Technical email", project: g("project"), person: g("person"), source: "Email-in",
        file: (m.files || [])[0] || "", filePath: (m.paths || [])[0] || undefined,
        notes: "From\n" + m.from + " <" + m.fromEmail + ">\n\nTo\n" + m.to + (m.cc ? "\n\nCC\n" + m.cc : "") + "\n\nReceived\n" + (fmt ? fmt.format(d) : m.received) + "\n\nMessage\n" + m.body +
          ((m.files || []).length > 1 ? "\n\nAttachments\n" + m.files.join(", ") : "")};
      m.status = "filed"; m.recordId = rec.id;
      h.fileRecord(rec, {fromEmail: true});
      if (live()) h.sb.from("inbound_emails").update({status: "filed", evidence_id: rec.id}).eq("id", m.id).then(function (r) { if (r.error) h.toast("Filed, but the inbox could not be updated: " + r.error.message, true); });
    }
    function setStatus(id, status) {
      var m = findItem(id); if (!m) return;
      m.status = status;
      if (live()) h.sb.from("inbound_emails").update({status: status}).eq("id", m.id).then(function (r) { if (r.error) h.toast("Could not update the inbox: " + r.error.message, true); });
      h.render();
    }
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-act]"); if (!b) return;
      var a = b.getAttribute("data-act"), id = b.getAttribute("data-id");
      if (a === "ib-tab") { IB.tab = b.getAttribute("data-tab"); h.render(); return; }
      if (a === "ib-copy") {
        var t = address(), ok = function () { h.toast("Copied " + t + ". Paste it into the CC line."); };
        try { navigator.clipboard.writeText(t).then(ok, function () { h.toast("Select the address and copy it.", true); }); } catch (x) { h.toast("Select the address and copy it.", true); }
        return;
      }
      if (a === "ib-file") { fileItem(id); return; }
      if (a === "ib-dismiss") { setStatus(id, "dismissed"); h.toast("Marked not SR&ED. Undo it from the Not SR&ED tab."); return; }
      if (a === "ib-undo") { setStatus(id, "new"); return; }
    });
    document.addEventListener("change", function (e) {
      var t = e.target; if (!t.matches || !t.matches('select[data-ib="type"]')) return;
      var box = document.getElementById("ib-box-" + t.getAttribute("data-id")); if (box) box.innerHTML = boxLine(t.value);
    });

    return {
      nav: ["inbox", "02b", "Email inbox"], icon: "envelope", view: vInbox,
      formHtml: formHtml, setTpl: setTpl, build: build, tplForType: function (t) { return TPL_FOR_TYPE[t] || ""; },
      newCount: newCount, address: address
    };
  };
})();
