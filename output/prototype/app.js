/* Screen prototype: list -> detail -> confirmation -> result. Data is synthetic and held in memory only. */
(function () {
  const L = window.Logic;
  const source = window.__TEST_DATA__ || window.BOOKINGS_DATA || [];
  let bookings = L.normalize(source);
  const state = { screen: "list", id: null, action: null, filter: "all", query: "", error: "" };
  const app = document.getElementById("app");

  const esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  const find = function (id) { return bookings.filter(function (b) { return b.booking_id === id; })[0]; };
  const val = function (v, label) { return String(v || "").trim() ? esc(v) : '<span class="missing" data-testid="missing">— missing in data —</span>'; };
  const badge = function (b) {
    const cls = L.statusIsValid(b) ? b.status : "invalid";
    return '<span class="badge ' + cls + '" data-testid="badge">' + esc(b.status || "no status") + "</span>";
  };
  const go = function (screen, extra) { Object.assign(state, { screen: screen, error: "" }, extra || {}); render(); window.scrollTo(0, 0); };
  const header = function (title, back) {
    return "<header>" + (back ? '<button class="back" data-testid="back" data-go="' + back + '">‹ Back</button>' : "") + "<h1>" + esc(title) + "</h1></header>";
  };

  function listScreen() {
    const c = L.counts(bookings);
    const shown = L.filter(bookings, state.filter, state.query);
    const chips = ["all", "open", "pending", "closed", "cancelled"].filter(function (s) { return s !== "cancelled" || c.cancelled > 0; })
      .map(function (s) { return '<button class="chip" data-chip="' + s + '" aria-pressed="' + (state.filter === s) + '">' + s[0].toUpperCase() + s.slice(1) + " (" + c[s] + ")</button>"; }).join("");
    let body;
    if (!bookings.length) body = '<div class="empty" data-testid="empty">No bookings to show.<br>The input has no records.</div>';
    else if (!shown.length) body = '<div class="empty" data-testid="empty">No bookings match your filter.</div>';
    else body = shown.map(function (b) {
      return '<button class="card" data-testid="card" data-open="' + esc(b.booking_id) + '"><div class="row"><span class="id">' + esc(b.booking_id || "(no id)") + "</span>" + badge(b) + "</div>" +
        '<div class="sub">' + val(b.service) + " · " + val(b.slot) + " · " + val(b.technician) + "</div>" +
        (b.issues.length ? '<div class="warn" data-testid="issue">⚠ ' + esc(b.issues.join("; ")) + "</div>" : "") + "</button>";
    }).join("");
    return header("Bookings") + "<main>" +
      '<input class="search" data-testid="search" placeholder="Search booking ID" value="' + esc(state.query) + '" aria-label="Search booking ID">' +
      '<div class="chips">' + chips + "</div>" +
      '<div class="note" data-testid="count">Showing ' + shown.length + " of " + bookings.length + " bookings</div>" + body +
      '<p class="note">Synthetic practice data. Changes stay in this browser tab and are not saved.</p>' +
      '<button class="btn ghost" data-testid="reset" data-reset="1">Reset demo data</button></main>';
  }

  function detailScreen() {
    const b = find(state.id), acts = L.availableActions(b);
    const steps = ["open", "pending", "closed"].map(function (s) { return '<div class="step' + (b.status === s ? " on" : "") + '">' + s + "</div>"; }).join("");
    return header("Booking details", "list") + "<main>" +
      '<div class="row" style="display:flex;justify-content:space-between;align-items:center"><h2 data-testid="detail-id" style="margin:0">' + esc(b.booking_id) + "</h2>" + badge(b) + "</div>" +
      (b.status === "cancelled" ? '<div class="error" data-testid="cancelled-note">This booking was cancelled (proposed state, not in the source data).</div>' : '<div class="steps">' + steps + "</div>") +
      (b.issues.length ? '<div class="warn" data-testid="issue">⚠ ' + esc(b.issues.join("; ")) + "</div>" : "") +
      "<dl><div><dt>Service</dt><dd>" + val(b.service) + "</dd></div><div><dt>Slot</dt><dd>" + val(b.slot) + "</dd></div>" +
      "<div><dt>Technician</dt><dd>" + val(b.technician) + "</dd></div><div><dt>Status</dt><dd>" + esc(b.status || "—") + "</dd></div></dl>" +
      '<div class="error" data-testid="error" ' + (state.error ? "" : "hidden") + ">" + esc(state.error) + "</div>" +
      (acts.indexOf("confirm") > -1 ? '<button class="btn primary" data-testid="btn-confirm" data-act="confirm">Confirm booking</button>' : "") +
      (acts.indexOf("cancel") > -1 ? '<button class="btn danger" data-testid="btn-cancel" data-act="cancel">Cancel booking</button>' : "") +
      (!acts.length ? '<p class="note" data-testid="no-actions">No actions available for this booking.</p>' : "") + "</main>";
  }

  function confirmScreen() {
    const b = find(state.id), isCancel = state.action === "cancel";
    return header(isCancel ? "Cancel booking?" : "Confirm booking?", "detail") + "<main>" +
      '<div class="center"><div class="tick ' + (isCancel ? "red" : "") + '">' + (isCancel ? "!" : "?") + "</div>" +
      '<h2 data-testid="confirm-title">' + (isCancel ? "Cancel " : "Confirm ") + esc(b.booking_id) + "?</h2>" +
      '<p class="note">' + esc(b.service) + " · " + esc(b.slot) + " · " + esc(b.technician) + "<br>Status will change from <b>" + esc(b.status) + "</b> to <b>" + (isCancel ? "cancelled" : "pending") + "</b>.</p></div>" +
      '<div class="error" data-testid="error" ' + (state.error ? "" : "hidden") + ">" + esc(state.error) + "</div>" +
      '<button class="btn ' + (isCancel ? "danger" : "primary") + '" data-testid="btn-yes" data-do="1">' + (isCancel ? "Yes, cancel booking" : "Yes, confirm booking") + "</button>" +
      '<button class="btn ghost" data-testid="btn-no" data-go="detail">No, go back</button></main>';
  }

  function doneScreen() {
    const b = find(state.id), isCancel = state.action === "cancel";
    return header(isCancel ? "Booking cancelled" : "Booking confirmed") + "<main>" +
      '<div class="center"><div class="tick ' + (isCancel ? "red" : "") + '">' + (isCancel ? "✕" : "✓") + "</div>" +
      '<h2 data-testid="done-title">' + (isCancel ? "Booking cancelled" : "Booking confirmed") + "</h2>" +
      '<p class="note" data-testid="done-text">' + esc(b.booking_id) + " is now <b>" + esc(b.status) + "</b>.</p></div>" +
      '<button class="btn primary" data-testid="btn-list" data-go="list">Back to bookings</button></main>';
  }

  function render() {
    app.innerHTML = state.screen === "detail" ? detailScreen() : state.screen === "confirm" ? confirmScreen() : state.screen === "done" ? doneScreen() : listScreen();
    const s = app.querySelector(".search");
    if (s) { s.addEventListener("input", function (e) { state.query = e.target.value; const p = e.target.selectionStart; render(); const n = app.querySelector(".search"); n.focus(); n.setSelectionRange(p, p); }); }
  }

  app.addEventListener("click", function (e) {
    const t = e.target.closest("[data-open],[data-go],[data-chip],[data-act],[data-do],[data-reset]");
    if (!t) return;
    if (t.dataset.open) return go("detail", { id: t.dataset.open });
    if (t.dataset.chip) { state.filter = t.dataset.chip; return render(); }
    if (t.dataset.reset) { bookings = L.normalize(source); state.filter = "all"; state.query = ""; return render(); }
    if (t.dataset.act) {
      const r = L.applyAction(find(state.id), t.dataset.act);     // check first so errors show on this screen
      if (!r.ok) { state.error = r.error; return render(); }
      return go("confirm", { action: t.dataset.act });
    }
    if (t.dataset.do) {
      const r = L.applyAction(find(state.id), state.action);
      if (!r.ok) { state.error = r.error; return render(); }
      bookings = bookings.map(function (b) { return b.booking_id === state.id ? Object.assign({}, r.booking, { issues: b.issues }) : b; });
      return go("done");
    }
    if (t.dataset.go) return go(t.dataset.go);
  });
  render();
})();
