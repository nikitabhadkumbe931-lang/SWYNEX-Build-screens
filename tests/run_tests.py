"""Browser tests for the Task 01-02 screen prototype. Usage: python tests/run_tests.py
Requires: pip install playwright && playwright install chromium"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / "output/prototype/index.html").as_uri()
EV, SHOT = ROOT / "evidence", ROOT / "screenshots"
EV.mkdir(exist_ok=True); SHOT.mkdir(exist_ok=True)
results = {}

def check(log, label, got, want):
    ok = got == want
    log.append(f"{'OK  ' if ok else 'FAIL'} {label}: expected={want!r} observed={got!r}")
    return ok

def open_page(browser, data=None):
    pg = browser.new_page(viewport={"width": 390, "height": 800})
    if data is not None:
        pg.add_init_script(f"window.__TEST_DATA__ = {json.dumps(data)};")
    pg.goto(PAGE)
    return pg

def finish(name, log, passed):
    log.append("RESULT: " + ("PASS" if passed else "FAIL"))
    (EV / f"{name}.txt").write_text("\n".join(log) + "\n")
    results[name] = passed
    print("\n".join(log)); print()

with sync_playwright() as p:
    b = p.chromium.launch()

    # T01 normal: practice data -> list, detail, confirm, done
    log, ok = ["T01 normal input: input/practice-data.csv (24 records)"], True
    pg = open_page(b)
    ok &= check(log, "cards on list", pg.locator("[data-testid=card]").count(), 24)
    ok &= check(log, "count text", pg.inner_text("[data-testid=count]"), "Showing 24 of 24 bookings")
    ok &= check(log, "chip labels", [c.inner_text() for c in pg.locator(".chip").all()], ["All (24)", "Open (3)", "Pending (10)", "Closed (11)"])
    pg.screenshot(path=str(SHOT / "01-list.png"))
    pg.click(".chip[data-chip=open]")
    ok &= check(log, "open filter cards", pg.locator("[data-testid=card]").count(), 3)
    pg.click(".chip[data-chip=all]")
    pg.click("[data-open=BOOKING-0006]")
    ok &= check(log, "detail id", pg.inner_text("[data-testid=detail-id]"), "BOOKING-0006")
    ok &= check(log, "detail text has fields", all(x in pg.inner_text("dl") for x in ["Installation", "14:00", "Tech-A", "open"]), True)
    pg.screenshot(path=str(SHOT / "02-detail.png"))
    pg.click("[data-testid=btn-cancel]")
    ok &= check(log, "confirm title", pg.inner_text("[data-testid=confirm-title]"), "Cancel BOOKING-0006?")
    pg.screenshot(path=str(SHOT / "03-confirm.png"))
    pg.click("[data-testid=btn-yes]")
    ok &= check(log, "done title", pg.inner_text("[data-testid=done-title]"), "Booking cancelled")
    ok &= check(log, "done text", pg.inner_text("[data-testid=done-text]"), "BOOKING-0006 is now cancelled.")
    pg.screenshot(path=str(SHOT / "04-result.png"))
    pg.click("[data-testid=btn-list]")
    ok &= check(log, "cancelled chip appears", "Cancelled (1)" in [c.inner_text() for c in pg.locator(".chip").all()], True)
    pg.close(); finish("t01_normal", log, ok)

    # T02 empty / missing input
    log, ok = ["T02 empty and missing input"], True
    pg = open_page(b, [])
    ok &= check(log, "empty list message", pg.inner_text("[data-testid=empty]"), "No bookings to show.\nThe input has no records.")
    ok &= check(log, "cards on empty input", pg.locator("[data-testid=card]").count(), 0)
    pg.screenshot(path=str(SHOT / "05-empty.png")); pg.close()
    data = json.loads((ROOT / "test_inputs/t02_missing_technician.json").read_text())
    pg = open_page(b, data)
    ok &= check(log, "missing marker shown (not filled)", pg.locator("[data-testid=missing]").count(), 1)
    ok &= check(log, "issue text", pg.inner_text("[data-testid=issue]"), "⚠ missing technician")
    pg.click("[data-open=BOOKING-9001]"); pg.click("[data-testid=btn-confirm]")
    ok &= check(log, "confirm blocked message", pg.inner_text("[data-testid=error]"), "Cannot confirm: technician is missing")
    ok &= check(log, "stays on detail screen", pg.locator("[data-testid=detail-id]").count(), 1)
    pg.screenshot(path=str(SHOT / "06-missing-technician.png")); pg.close()
    finish("t02_empty_missing", log, ok)

    # T03 constraint violations
    log, ok = ["T03 constraint violation"], True
    pg = open_page(b)
    pg.click("[data-open=BOOKING-0003]")      # status closed
    ok &= check(log, "closed booking: cancel button count", pg.locator("[data-testid=btn-cancel]").count(), 0)
    ok &= check(log, "closed booking: no-actions note", pg.inner_text("[data-testid=no-actions]"), "No actions available for this booking.")
    pg.screenshot(path=str(SHOT / "07-closed-no-actions.png")); pg.close()
    data = json.loads((ROOT / "test_inputs/t03_invalid_status.json").read_text())
    pg = open_page(b, data)
    ok &= check(log, "invalid status flagged on list", pg.inner_text("[data-testid=issue]"), '⚠ invalid status "reopened"')
    pg.click("[data-open=BOOKING-9002]")
    ok &= check(log, "invalid status: action buttons", pg.locator(".btn").count(), 0)
    pg.screenshot(path=str(SHOT / "08-invalid-status.png")); pg.close()
    finish("t03_constraint", log, ok)
    b.close()

sys.exit(0 if all(results.values()) else 1)
