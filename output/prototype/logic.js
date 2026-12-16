/* Booking screen logic (no DOM). Works in browser (window.Logic) and Node (module.exports). */
(function (root) {
  const FIELDS = ["booking_id", "service", "slot", "status", "technician"];
  const ALLOWED_STATUS = ["open", "pending", "closed"];          // values in practice-data.csv
  // Task 01 state model: open -> pending -> closed; cancel allowed from open/pending only.
  const ACTIONS = {
    confirm: { from: ["open"], to: "pending", needs: "technician" },
    cancel:  { from: ["open", "pending"], to: "cancelled" }
  };

  function normalize(rows) {
    return (rows || []).map(function (r) {
      const issues = [];
      FIELDS.forEach(function (f) {
        if (!String(r[f] == null ? "" : r[f]).trim()) issues.push("missing " + f);
      });
      if (r.status && ALLOWED_STATUS.indexOf(r.status) === -1)
        issues.push('invalid status "' + r.status + '"');
      return Object.assign({}, r, { issues: issues });   // original values are never replaced
    });
  }
  function counts(list) {
    const c = { all: list.length, open: 0, pending: 0, closed: 0, cancelled: 0, invalid: 0 };
    list.forEach(function (b) {
      if (ALLOWED_STATUS.indexOf(b.status) > -1 || b.status === "cancelled") c[b.status]++;
      else c.invalid++;
    });
    return c;
  }
  function filter(list, status, query) {
    const q = (query || "").trim().toLowerCase();
    return list.filter(function (b) {
      const okStatus = !status || status === "all" || b.status === status;
      const okQuery = !q || (b.booking_id || "").toLowerCase().indexOf(q) > -1;
      return okStatus && okQuery;
    });
  }
  function statusIsValid(b) {
    return ALLOWED_STATUS.indexOf(b.status) > -1 || b.status === "cancelled";
  }
  function availableActions(b) {
    if (!statusIsValid(b)) return [];
    return Object.keys(ACTIONS).filter(function (a) { return ACTIONS[a].from.indexOf(b.status) > -1; });
  }
  function applyAction(b, action) {
    const rule = ACTIONS[action];
    if (!rule) return { ok: false, error: "Unknown action: " + action };
    if (!statusIsValid(b)) return { ok: false, error: 'Booking has invalid status "' + b.status + '"' };
    if (rule.from.indexOf(b.status) === -1)
      return { ok: false, error: "Cannot " + action + " a booking that is " + b.status };
    if (rule.needs && !String(b[rule.needs] || "").trim())
      return { ok: false, error: "Cannot " + action + ": " + rule.needs + " is missing" };
    return { ok: true, booking: Object.assign({}, b, { status: rule.to }) };
  }
  const api = { FIELDS, ALLOWED_STATUS, ACTIONS, normalize, counts, filter, availableActions, applyAction, statusIsValid };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Logic = api;
})(typeof window !== "undefined" ? window : globalThis);
