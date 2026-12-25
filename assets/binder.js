/* The binder, the full record download and the change history.
   Binder: one zip folder for the advisor or CRA, holding a print-ready binder, the same records as
   spreadsheets, and the uploaded files sorted by project. Growth and Scale (and any plan that has ended).
   Record download: the spreadsheets and files, on every plan, at any time. The terms promise it.
   Change history: every change to company data, read from audit_log. Its spreadsheet is part of Scale.
   Everything is built in the browser. Nothing is sent anywhere. */
(function () {
  "use strict";

  window.SRED_BINDER = function (h) {
    var esc = h.esc, money = h.money;
    var MAX = 1.5 * 1024 * 1024 * 1024;       // a browser can't build a bigger zip safely
    var pickFiles = "all", working = "";

    /* ---------- zip: plain "stored" entries, no library needed ---------- */
    var CRC = (function () { var t = [], c; for (var n = 0; n < 256; n++) { c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
    function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
    function zip(files) {
      var enc = new TextEncoder(), parts = [], dir = [], at = 0, d = new Date();
      var time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, date = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
      files.forEach(function (f) {
        var name = enc.encode(f.name), data = typeof f.data === "string" ? enc.encode(f.data) : f.data, crc = crc32(data);
        var head = function (central) {
          var b = new DataView(new ArrayBuffer(central ? 46 : 30)), o = central ? 2 : 0;
          b.setUint32(0, central ? 0x02014b50 : 0x04034b50, true);
          if (central) b.setUint16(4, 20, true);
          b.setUint16(4 + o, 20, true); b.setUint16(6 + o, 0x0800, true); b.setUint16(8 + o, 0, true); b.setUint16(10 + o, time, true); b.setUint16(12 + o, date, true);
          b.setUint32(14 + o, crc, true); b.setUint32(18 + o, data.length, true); b.setUint32(22 + o, data.length, true); b.setUint16(26 + o, name.length, true);
          if (central) b.setUint32(42, at, true);
          return new Uint8Array(b.buffer);
        };
        dir.push(head(true), name);
        parts.push(head(false), name, data); at += 30 + name.length + data.length;
      });
      var size = dir.reduce(function (s, x) { return s + x.length; }, 0), e = new DataView(new ArrayBuffer(22));
      e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
      return new Blob(parts.concat(dir, [new Uint8Array(e.buffer)]), {type: "application/zip"});
    }
    function save(blob, name) {
      var a = document.createElement("a"), u = URL.createObjectURL(blob);
      a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
    }
    // Text that starts with = + - or @ could run as a formula in a spreadsheet, so it is kept as text.
    function csv(rows) {
      var q = function (v) { if (typeof v === "number") return String(v); v = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
      return "\ufeff" + rows.map(function (r) { return r.map(q).join(","); }).join("\r\n");
    }
    function safe(s, n) { return String(s || "").replace(/[\\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").replace(/^[. ]+|[. ]+$/g, "").slice(0, n || 80) || "Untitled"; }

    /* ---------- what is on file ---------- */
    function inYear(d) { return d >= h.yearStart() && d <= h.yearEnd(); }
    function records() { return h.state.evidence.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }); }
    function everyone() { return h.state.people.concat(h.state.former || []); }
    // People on the timesheet now, plus anyone who has left but logged hours this tax year.
    function timed() { return h.state.people.concat((h.state.former || []).filter(function (p) { return h.yearHours("", p.id) > 0; }).map(function (p) { return Object.assign({}, p, {name: p.name + " (no longer on the timesheet)"}); })); }
    function weeksOnFile(all) { return Object.keys(h.state.weeks || {}).filter(function (w) { return all || inYear(w); }).sort(); }
    function coRows() { var c = h.company(); return [["Item", "Value"]].concat(h.coFields.map(function (f) { var v = c[f[0]]; return [f[1], v === true ? "Yes" : v === false ? "No" : v]; }), [["Tax year", h.yearStart() + " to " + h.yearEnd()], ["SR&ED claim due", h.claimDue()]]); }
    function timeRows() {
      var out = [["Week starting", "Person", "Project", "Hours", "Submitted", "In this tax year"]];
      weeksOnFile(true).forEach(function (w) {
        everyone().forEach(function (p) {
          var r = h.state.weeks[w][p.id]; if (!r) return;
          Object.keys(r).forEach(function (k) { if (Number(r[k])) out.push([w, p.name, k === "other" ? "Non-R&D work" : h.projName(k), Number(r[k]), (h.state.sub[w] || {})[p.id] ? "Yes" : "No", inYear(w) ? "Yes" : "No"]); });
        });
      });
      return out;
    }
    function sheets() {
      var s = h.state, eq = (s.pkg && s.pkg.equip) || [];
      return [
        ["Company", coRows()],
        ["Projects", [["Project", "Status", "Goal", "T661 line 242: uncertainty", "T661 line 244: work done", "T661 line 246: advancement"]].concat(s.projects.map(function (p) { return [p.name, p.status || "Active", p.objective, p.uncertainty, p.hypothesis, p.results]; }))],
        ["Records", [["Date filed", "Record", "Type", "Project", "Person", "Source", "File", "In this tax year", "Notes"]].concat(records().map(function (e) { return [e.date, e.title, e.type, h.projName(e.project), h.personName(e.person), e.source, e.file || "", inYear(e.date) ? "Yes" : "No", e.notes || ""]; }))],
        ["People", [["Name", "Job title", "Payroll hours a week", "R&D hours this tax year", "All hours this tax year"]].concat(timed().map(function (p) { return [p.name, p.role, p.payroll == null ? "" : p.payroll, h.yearHours("", p.id) - h.yearHours("other", p.id), h.yearHours("", p.id)]; }))],
        ["Timesheets", timeRows()],
        ["Cost records", [["Record", "Status", "Note"]].concat(s.records.map(function (r) { return [r.label, {ok: "On file", pending: "Not yet due", missing: "Missing"}[r.status], r.note]; }))],
        ["Grants and subsidies", [["Program", "Amount (CAD)", "Period"]].concat(s.funding.map(function (g) { return [g.program, Number(g.amount), g.period]; }))],
        ["Equipment", [["Item", "Bought or leased", "Condition", "Date", "Cost (CAD)", "SR&ED use %", "Project", "How it counts", "T661 line"]].concat(eq.map(function (e) { var c = h.classify(e); return [e.name, e.kind, e.cond, e.date, Number(e.cost) || 0, Number(e.use) || 0, h.projName(e.project), c.t, c.line]; }))]
      ];
    }

    /* ---------- the printed binder ---------- */
    var CSS = "body{font:15px/1.55 Inter,Helvetica,Arial,sans-serif;color:#15182b;max-width:900px;margin:0 auto;padding:32px}h1{font-size:30px;line-height:1.2;margin:0 0 6px}h2{font-size:21px;margin:0 0 10px;padding:0 0 6px;border-bottom:2px solid #20253f}h3{font-size:16px;margin:20px 0 4px}p{margin:0 0 8px}section{margin:0 0 34px;break-before:page}section.cover{break-before:auto}.sub{color:#4b5270}table{width:100%;border-collapse:collapse;margin:8px 0 14px;font-size:13.5px}th,td{text-align:left;vertical-align:top;padding:6px 8px;border:1px solid #c5cbdb}th{background:#e9edf5}td.r,th.r{text-align:right}td.r{white-space:nowrap}tr{break-inside:avoid}thead{display:table-header-group}.t{white-space:pre-wrap}.miss{color:#a01f16;font-weight:600}ol,ul{margin:6px 0 12px;padding-left:22px}.foot{margin-top:28px;font-size:13px;color:#4b5270}@page{margin:16mm}@media print{body{padding:0;max-width:none}}";
    function doc(title, body) { return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + esc(title) + "</title><style>" + CSS + "</style></head><body>" + body + "</body></html>"; }
    function table(rows, num) {
      num = num || [];
      if (rows.length < 2) return '<p class="sub">Nothing on file.</p>';
      return "<table><thead><tr>" + rows[0].map(function (c, i) { return "<th" + (num.indexOf(i) >= 0 ? ' class="r"' : "") + ">" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
        rows.slice(1).map(function (r) { return "<tr>" + r.map(function (c, i) { return "<td" + (num.indexOf(i) >= 0 ? ' class="r"' : "") + ">" + esc(c == null ? "" : c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
    }
    function binderHtml() {
      var s = h.state, c = h.company(), g = h.gaps(), recs = records().filter(function (e) { return inYear(e.date); }), later = records().length - recs.length, name = c.legal_name || h.orgName;
      var secs = ["Projects", "People and time", "Records", "Cost records", "Grants and subsidies", "Equipment", "Claim package worksheet"];
      var ans = function (q, tag, t) { return "<h3>" + q + '</h3><p class="sub">' + tag + "</p>" + (String(t || "").trim() ? '<p class="t">' + esc(t) + "</p>" : '<p class="miss">Not written yet.</p>'); };
      // One row for each person and project, so the table fits the page however many projects there are.
      var team = timed(), hrs = [["Person", "Job title", "Project", "Hours", "Share of their time"]], keys = s.projects.map(function (x) { return [x.id, x.name]; }).concat([["other", "Non-R&D work"]]);
      team.forEach(function (p) {
        var all = h.yearHours("", p.id), first = true;
        keys.forEach(function (k) { var v = h.yearHours(k[0], p.id); if (!v) return; hrs.push([first ? p.name : "", first ? p.role : "", k[1], h.fmt(v), Math.round(v / all * 100) + "%"]); first = false; });
        hrs.push(all ? ["", "", "Total for " + p.name, h.fmt(all), "100%"] : [p.name, p.role, "No hours this tax year", "0", ""]);
      });
      // Weekly totals, six people to a table.
      var weekly = ""; for (var i = 0; i < team.length; i += 6) (function (part) {
        weekly += table([["Week starting"].concat(part.map(function (p) { return p.name; }))].concat(weeksOnFile().map(function (w) {
          return [h.longDate(w)].concat(part.map(function (p) { var r = s.weeks[w][p.id], t = 0; if (r) Object.keys(r).forEach(function (k) { t += Number(r[k]) || 0; }); return t ? h.fmt(t) + ((s.sub[w] || {})[p.id] ? "" : " (not submitted)") : "None"; })); })), [1, 2, 3, 4, 5, 6]);
      })(team.slice(i, i + 6));
      return '<section class="cover"><h1>' + h.year + " SR&amp;ED binder" + (h.mode === "demo" ? " (sample)" : "") + "</h1><p><b>" + esc(name) + "</b>" + (c.business_number ? ", business number " + esc(c.business_number) : "") + "</p>" +
          '<p class="sub">Tax year ' + h.longDate(h.yearStart()) + " to " + h.longDate(h.yearEnd()) + ". Claim due " + h.longDate(h.claimDue()) + ". Prepared " + h.longDate(h.today) + ".</p><h3>Index</h3><ol>" + secs.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ol>" +
          "<h3>Still missing</h3>" + (g.length ? "<ul>" + g.map(function (x) { return "<li><b>" + esc(x.title) + ".</b> " + esc(x.detail) + "</li>"; }).join("") + "</ul>" : "<p>Nothing on the to-do list.</p>") +
          '<p class="foot">This binder organizes records. It does not decide whether work qualifies for SR&amp;ED, and it is not a tax form. The company is responsible for its claim.</p></section>' +
        "<section><h2>1. Projects</h2>" + (s.projects.length ? s.projects.map(function (p) {
          return '<h3 style="font-size:18px">' + esc(p.name) + " (" + esc(p.status || "Active") + ")</h3>" + ans("Goal", "What the project set out to achieve", p.objective) + ans("Technological uncertainty", "T661 line 242", p.uncertainty) + ans("Work done", "T661 line 244", p.hypothesis) + ans("Advancement", "T661 line 246", p.results); }).join("<hr>") : "<p>No projects yet.</p>") + "</section>" +
        "<section><h2>2. People and time</h2><h3>Hours by person and project, this tax year</h3>" + table(hrs, [3, 4]) + "<h3>Weekly totals</h3>" + (weekly || '<p class="sub">Nothing on file.</p>') + "</section>" +
        "<section><h2>3. Records</h2><p>" + h.plural(recs.length, "record", "records") + " filed in this tax year, in date order. Each date was set when the record was filed and can’t be changed." + (later ? " " + h.plural(later, "record", "records") + " from other years " + (later === 1 ? "is" : "are") + " in the spreadsheet." : "") + "</p>" +
          s.projects.concat([{id: null, name: "Not linked to a project"}]).map(function (p) {
            var l = recs.filter(function (e) { return p.id ? e.project === p.id : !s.projects.some(function (x) { return x.id === e.project; }); }); if (!l.length) return "";
            return "<h3>" + esc(p.name) + "</h3>" + table([["Date", "Record", "Type", "Person", "File"]].concat(l.map(function (e) { return [h.longDate(e.date), e.title, e.type, h.personName(e.person), e.file || "None"]; }))) +
              l.filter(function (e) { return e.notes; }).map(function (e) { return "<p><b>" + esc(h.longDate(e.date) + ": " + e.title) + '</b></p><p class="t">' + esc(e.notes) + "</p>"; }).join("");
          }).join("") + "</section>" +
        "<section><h2>4. Cost records</h2>" + table(sheets()[5][1]) + "</section>" +
        "<section><h2>5. Grants and subsidies</h2>" + table([["Program", "Amount", "Period"]].concat(s.funding.map(function (x) { return [x.program, money.format(x.amount), x.period]; })), [1]) + "<p>Total: <b>" + money.format(h.fundingTotal()) + "</b>. Grants reduce the costs that can be claimed.</p></section>" +
        "<section><h2>6. Equipment</h2>" + table([["Item", "Date", "Cost", "SR&ED use", "How it counts"]].concat(((s.pkg && s.pkg.equip) || []).map(function (e) { var k = h.classify(e); return [e.name, e.date ? h.longDate(e.date) : "No date", money.format(Number(e.cost) || 0), (Number(e.use) || 0) + "%", k.t + (k.line ? ", line " + k.line : "")]; })), [2, 3]) + "</section>" +
        "<section><h2>7. Claim package worksheet</h2>" + packageHtml() + "</section>";
    }
    // The claim package, one table for each part of Form T661.
    function packageHtml() {
      var rows = h.packageRows(), groups = [], last = "";
      rows.forEach(function (r) { var k = r[0] + (r[1] ? ": " + r[1] : ""); if (k !== last) { groups.push([k, []]); last = k; } groups[groups.length - 1][1].push([r[2], r[3], typeof r[4] === "number" && r[0] !== "Part 1" ? money.format(r[4]) : r[4]]); });
      return '<p class="sub">A worksheet in the order of CRA Form T661, version E (26). It is not the form, and nothing has been filed. An accountant or SR&amp;ED advisor checks it and decides what to claim.</p>' +
        groups.map(function (g) { return "<h3>" + esc(g[0]) + "</h3>" + table([["Line", "Item", "Value"]].concat(g[1])).replace(/<td><\/td><\/tr>/g, '<td class="miss">Missing</td></tr>').replace(/<td>/g, '<td class="t">'); }).join("");
    }
    // Printing happens in its own page, so none of the portal's colours or menus come along.
    function printDoc(title, body) {
      var f = document.createElement("iframe"); f.setAttribute("aria-hidden", "true"); f.tabIndex = -1; f.className = "print-frame"; f.title = title;
      f.onload = function () {
        try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { h.toast("Printing is not available here. Download the binder and print it from the file.", true); }
        setTimeout(function () { f.remove(); }, 120000);
      };
      f.srcdoc = doc(title, body); document.body.appendChild(f);
    }

    /* ---------- building the zip ---------- */
    function withFiles(which) { return which === "none" ? [] : records().filter(function (e) { return e.file && (which === "all" || e.project === which); }); }
    function sizeOf(list) { return list.reduce(function (t, e) { return t + h.fileBytes(e); }, 0); }
    async function collect(list, say) {
      var out = [], missed = [], used = {};
      for (var i = 0; i < list.length; i++) {
        var e = list[i], data = null; say("Adding file " + (i + 1) + " of " + list.length + "…");
        try { var b = await h.fetchFile(e); if (b) data = new Uint8Array(await b.arrayBuffer()); } catch (x) {}
        if (!data) { missed.push(e); continue; }
        var base = "Files/" + safe(h.projName(e.project), 60) + "/" + e.date + " " + safe(e.file, 100), name = base, n = 2;
        while (used[name.toLowerCase()]) name = base.replace(/(\.[^.\/]*)?$/, " (" + n++ + ")$1");
        used[name.toLowerCase()] = 1; out.push({name: name, data: data});
      }
      return {out: out, missed: missed};
    }
    async function build(kind) {
      if (working) return;
      var list = withFiles(pickFiles), total = sizeOf(list), root = kind === "binder" ? h.year + " SR&ED binder" : "SR&ED records", files = [];
      if (total > MAX) { h.toast("Those files add up to " + h.bytesText(total) + ", more than one download can hold. Choose one project at a time.", true); return; }
      var say = function (t) { working = t; [].forEach.call(document.querySelectorAll("[data-bn-status]"), function (x) { x.textContent = t; }); };
      say("Putting your records together…"); buttons(true);
      try {
        if (h.flush) await h.flush();
        sheets().forEach(function (s) { files.push({name: "Spreadsheets/" + s[0] + ".csv", data: csv(s[1])}); });
        if (kind === "binder") {
          files.unshift({name: "Binder.html", data: doc(h.year + " SR&ED binder, " + h.orgName, binderHtml())});
          files.push({name: "Spreadsheets/Claim package.csv", data: h.packageCsv()});
        }
        var got = await collect(list, say);
        files = files.concat(got.out);
        files.unshift({name: "Read me first.txt", data: ["\ufeff" + root + ": " + h.orgName, "Prepared " + h.longDate(h.today) + ". Tax year " + h.longDate(h.yearStart()) + " to " + h.longDate(h.yearEnd()) + ".", ""]
          .concat(kind === "binder" ? ["Binder.html: open it in any browser. To make a PDF, print it and choose Save as PDF."] : [], ["Spreadsheets: every record, project, timesheet, cost and grant. They open in Excel, Numbers or Google Sheets.", "Files: the uploaded files, sorted by project."],
            pickFiles === "none" ? ["", "Uploaded files were left out of this download."] : pickFiles !== "all" ? ["", "Only the files for " + h.projName(pickFiles) + " are included."] : [],
            got.missed.length ? ["", h.mode === "demo" ? "This is the sample company, so these files do not exist:" : "These files could not be downloaded. Open them from the Records page:"].concat(got.missed.map(function (e) { return "- " + e.date + " " + e.title + " (" + e.file + ")"; })) : []).join("\r\n")});
        files.forEach(function (f) { f.name = safe(root) + "/" + f.name; });
        save(zip(files), safe((kind === "binder" ? h.year + " SR-ED binder " : "SR-ED records ") + h.orgName, 90) + ".zip");
        h.toast((kind === "binder" ? "Binder" : "Your records") + " downloaded." + (got.missed.length && h.mode !== "demo" ? " " + h.plural(got.missed.length, "file", "files") + " could not be added; see Read me first." : ""), got.missed.length > 0 && h.mode !== "demo");
      } catch (e) { console.error(e); h.toast("The download could not be built. Try again, or leave the uploaded files out.", true); }
      working = ""; say(""); working = ""; buttons(false);
    }
    function buttons(off) { [].forEach.call(document.querySelectorAll("[data-bn='binder'],[data-bn='records']"), function (b) { b.disabled = off; }); }
    function filesField(id) {
      var o = function (v, t) { var n = withFiles(v); return '<option value="' + esc(v) + '"' + (pickFiles === v ? " selected" : "") + ">" + esc(t) + (v === "none" ? "" : ", " + h.plural(n.length, "file", "files") + (n.length ? ", " + h.bytesText(sizeOf(n)) : "")) + "</option>"; };
      return '<div class="field bn-files"><label for="' + id + '">Uploaded files to include</label><select id="' + id + '" data-bn-files data-fk="' + id + '">' + o("all", "All projects") + h.state.projects.map(function (p) { return o(p.id, p.name); }).join("") + o("none", "None, records only") + "</select></div>";
    }
    var status = '<p class="hint" role="status" data-bn-status></p>';
    function binderCard() {
      return '<section class="area stack-sm"><h2>Hand over the binder</h2><p>One folder for your advisor or CRA: the binder ready to print, the same records as spreadsheets, and your uploaded files sorted by project.</p>' + filesField("bn-files") +
        '<div class="row"><button class="btn" type="button" data-bn="binder" data-fk="bn-binder">Download the binder</button><button class="btn alt" type="button" data-bn="print" data-fk="bn-print">Print or save as PDF</button></div>' + status + "</section>";
    }
    function recordsCard() {
      return '<section class="card stack-sm"><h2>Download all your records</h2><p>Every project, record, timesheet, cost and grant as spreadsheets, with your uploaded files. Included in every plan, and for 12 months after you cancel.</p>' + filesField("bn-files-r") +
        '<div class="row"><button class="btn alt" type="button" data-bn="records" data-fk="bn-records">Download all records</button></div>' + status + "</section>";
    }

    /* ---------- change history ---------- */
    var H = {org: null, rows: null, more: false, err: "", names: {}, busy: false}, PAGE = 100;
    var NOUN = {projects: "project", evidence: "record", time_entries: "hours", financial_records: "cost record", funding: "grant or subsidy", people: "person on the timesheet", claim_package: "claim package", claim_checklist: "claim checklist", organizations: "company profile", memberships: "team member", invitations: "invitation", terms_acceptances: "terms of use"};
    var FIELD = {name: "name", status: "status", objective: "goal", uncertainty: "uncertainty (line 242)", hypothesis: "work done (line 244)", results: "advancement (line 246)", photo: "photo", hours: "hours", submitted_at: "submitted", project_id: "project", note: "note", label: "name", amount: "amount", period: "period", job_title: "job title", payroll_hours_per_week: "payroll hours", active: "on the timesheet", fiscal_year_end: "year end", role: "role", data: "contents", gap_threshold_days: "reminder days"};
    function who(id) { return !id ? "The portal" : H.names[id] || (h.me && h.me.id === id ? h.me.full_name || h.me.email : "Someone no longer on the team"); }
    function subject(r) {
      var n = r.new_row || r.old_row || {};
      if (r.table_name === "time_entries") return h.personName(n.person_id) + ", week of " + h.longDate(n.week_of) + ", " + (n.project_id ? h.projName(n.project_id) : "non-R&D work");
      if (r.table_name === "claim_checklist") return n.item === "filed" ? "Claim marked as filed" : String(n.item || "").replace(/_/g, " ");
      if (r.table_name === "memberships") return who(n.user_id) + (n.role ? ", " + n.role : "");
      if (r.table_name === "terms_acceptances") return n.full_name || "";
      return n.title || n.name || n.label || n.program || n.email || (n.year_end ? "year ending " + h.longDate(n.year_end) : "");
    }
    function changed(r) {
      if (r.action !== "UPDATE" || !r.old_row || !r.new_row) return "";
      var out = []; Object.keys(r.new_row).forEach(function (k) {
        if (k === "updated_at" || k === "updated_by" || JSON.stringify(r.old_row[k]) === JSON.stringify(r.new_row[k])) return;
        var a = r.old_row[k], b = r.new_row[k], short = function (v) { return v == null || v === "" ? "empty" : typeof v === "object" ? "" : String(v); };
        out.push((FIELD[k] || k.replace(/_/g, " ")) + (short(a).length <= 40 && short(b).length <= 40 && typeof b !== "object" && !/_at$|_id$|^photo$/.test(k) ? " from " + short(a) + " to " + short(b) : ""));
      });
      return out.length ? "Changed " + out.join(", ") : "";
    }
    function shown() { return h.mode === "live" ? (H.rows || []) : h.demoLog(); }
    function load(reset) {
      if (H.busy) return; H.busy = true; if (reset) { H.rows = null; H.names = {}; H.err = ""; } H.org = h.orgId;
      var org = h.orgId, from = (H.rows || []).length;
      Promise.all([h.sb.from("audit_log").select("id,table_name,action,changed_by,changed_at,old_row,new_row").eq("org_id", org).order("id", {ascending: false}).range(from, from + PAGE - 1), h.sb.from("profiles").select("id,email,full_name")]).then(function (r) {
        H.busy = false; if (h.orgId !== org) return;
        if (r[0].error) H.err = r[0].error.message || "It could not be loaded."; else { H.more = r[0].data.length === PAGE; H.rows = (H.rows || []).concat(r[0].data); }
        ((r[1] && r[1].data) || []).forEach(function (p) { H.names[p.id] = p.full_name || p.email; });
        if (h.route === "history") h.render();
      }, function (e) { H.busy = false; H.err = (e && e.message) || "It could not be loaded."; if (h.route === "history") h.render(); });
    }
    function when(iso) { var d = new Date(iso); return isNaN(d) ? "" : d.toLocaleString("en-CA", {year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}); }
    var VERB = {INSERT: "Added", UPDATE: "Changed", DELETE: "Removed"};
    function vHistory() {
      if (h.mode === "live" && (H.org !== h.orgId || (H.rows === null && !H.err))) load(H.org !== h.orgId);
      var rows = shown(), can = h.allows("audit");
      var body = H.err && h.mode === "live" ? '<p class="flash bad">The change history could not be loaded. ' + esc(H.err) + "</p>" : h.mode === "live" && H.rows === null ? '<p role="status">Loading the change history…</p>' : !rows.length ? "<p>No changes yet. Every record, project, hour and cost you add shows here.</p>" :
        '<div class="table-wrap"><table><thead><tr><th>When</th><th>Who</th><th>Change</th><th>Details</th></tr></thead><tbody>' + rows.map(function (r) {
          return "<tr><td class=\"nowrap\">" + esc(when(r.changed_at)) + "</td><td class=\"nowrap\">" + esc(r.who || who(r.changed_by)) + "</td><td>" + (VERB[r.action] || esc(r.action)) + " " + esc(NOUN[r.table_name] || r.table_name.replace(/_/g, " ")) + "</td><td><b>" + esc(subject(r)) + "</b>" + (changed(r) ? '<br><span class="small muted">' + esc(changed(r)) + "</span>" : "") + "</td></tr>"; }).join("") + "</tbody></table></div>" +
        (h.mode === "live" && H.more ? '<div class="row"><button class="btn alt" type="button" data-bn="more" data-fk="bn-more">Show older changes</button></div>' : "");
      return '<section class="stack" aria-labelledby="h-main">' + h.pageHead("", "Change history", "Who added, changed or removed what, and when. It is written automatically and nobody can edit it.",
          can ? '<button class="btn" type="button" data-bn="history" data-fk="bn-history">Download the history</button>' : "", []) +
        '<section class="area stack-sm"><h2>Latest changes</h2>' + body + "</section>" +
        (can ? "" : h.upsell("Download the change history", "Take the whole history away as a spreadsheet, with the value before and after every change. Included in Scale.", "See the Scale plan")) + "</section>";
    }
    async function historyCsv() {
      var rows = [];
      if (h.mode === "live") {
        for (var from = 0; ; from += 1000) {
          var r = await h.sb.from("audit_log").select("id,table_name,action,changed_by,changed_at,old_row,new_row").eq("org_id", h.orgId).order("id").range(from, from + 999);
          if (r.error) { h.toast("The history could not be downloaded. " + r.error.message, true); return; }
          rows = rows.concat(r.data); if (r.data.length < 1000) break;
        }
      } else rows = h.demoLog().slice().reverse();
      var J = function (o) { return o ? JSON.stringify(Object.assign({}, o, o.photo ? {photo: "(image)"} : {})) : ""; };
      save(new Blob([csv([["When", "Who", "Change", "What", "Item", "Details", "Before", "After"]].concat(rows.map(function (r) { return [r.changed_at, r.who || who(r.changed_by), VERB[r.action] || r.action, NOUN[r.table_name] || r.table_name, subject(r), changed(r), J(r.old_row), J(r.new_row)]; })))], {type: "text/csv;charset=utf-8"}), safe("SR-ED change history " + h.orgName, 90) + ".csv");
      h.toast("Change history downloaded.");
    }

    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-bn]"); if (!b) return;
      var a = b.getAttribute("data-bn");
      if (a === "binder" && h.allows("export")) build("binder");
      else if (a === "records") build("records");
      else if (a === "print" && h.allows("export")) printDoc(h.year + " SR&ED binder, " + h.orgName, binderHtml());
      else if (a === "more") load(false);
      else if (a === "history" && h.allows("audit")) historyCsv();
    });
    document.addEventListener("change", function (e) { if (e.target.matches && e.target.matches("[data-bn-files]")) { pickFiles = e.target.value; [].forEach.call(document.querySelectorAll("[data-bn-files]"), function (s) { s.value = pickFiles; }); } });

    return {nav: ["history", "20", "Change history"], view: vHistory, binderCard: binderCard, recordsCard: recordsCard, printDoc: printDoc, packageHtml: packageHtml, zip: zip, csv: csv, binderHtml: binderHtml, sheets: sheets,
      reset: function () { H.rows = null; H.org = null; H.err = ""; pickFiles = "all"; }};
  };
})();
