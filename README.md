# Task 02 - Build screens (Swynex App Development Internship)

All data is **synthetic** (fictional practice case). No credentials, real customers or production systems were used.

## What this is
A clickable screen prototype for a field service booking app with:
1. **List screen** - all bookings, search by ID, filter chips by status, counts
2. **Detail screen** - booking fields, status progress, Confirm / Cancel actions
3. **Confirmation screen** - "Are you sure?" before any status change
4. **Result screen** - shows "Booking confirmed" or "Booking cancelled"

## Folder layout (original -> output workflow)
| Path | Purpose |
|---|---|
| `input/` | Original files from Swynex (practice-data.csv, data-dictionary.csv, mock-input.json), untouched |
| `output/working-copy.csv` | Separate working copy of the input (no values changed) |
| `output/prototype/index.html` | **Screen prototype** - open this file in a browser |
| `output/prototype/` (`app.js`, `logic.js`, `style.css`, `data.js`) | Screens, rules, styling, and data generated from the CSV |
| `output/validation-template.csv` | Completed validation log (T01-T03) |
| `tests/run_tests.py` | Browser tests (Playwright) that produce the evidence |
| `test_inputs/` | Synthetic files for the empty, missing-value and invalid-status tests |
| `evidence/` | Test logs; `screenshots/` has the screen images |

## How to run
- Open `output/prototype/index.html` in Chrome (double-click; no server needed).
- Re-run tests: `pip install playwright`, `playwright install chromium`, then `python tests/run_tests.py`.

## Fields (kept exactly as in the data dictionary)
booking_id (text), service, slot (HH:MM), status, technician. Missing values are **shown as "missing in data" and flagged, never filled in**.

## Rules used (built on the Task 01 flow diagram)
- Statuses in the data: open, pending, closed.
- Confirm: only from `open` -> `pending`, and only if technician is present.
- Cancel: from `open` or `pending` -> `cancelled`. `cancelled` is the **proposed** state from Task 01 (not in the source data).
- `closed` bookings and bookings with an invalid status have no actions.
- Every status change goes through the confirmation screen first.

## Validation summary
| ID | Case | Result |
|---|---|---|
| T01 | Normal: 24 records, list -> detail -> confirm -> result | PASS |
| T02 | Empty input and missing technician | PASS |
| T03 | Closed booking cannot be cancelled; invalid status flagged | PASS |

Expected vs observed text and evidence files are in `output/validation-template.csv`.

## Assumptions and limitations
- This is a **front-end prototype**: changes stay in the browser tab and are lost on refresh ("Reset demo data" restores the original). Nothing is written back to the CSV.
- Data is embedded in `data.js` (generated from `practice-data.csv`) so the page works without a server.
- Meanings of open/pending/closed are assumptions carried over from Task 01.
- The dataset has several bookings for the same technician and slot (for example Tech-B at 09:00); the prototype shows them as given and does not block double booking.
- Tested at a phone-sized viewport (390 px) in Chromium; other browsers were not tested.
