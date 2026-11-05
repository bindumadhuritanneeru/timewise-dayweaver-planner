# Finish the Phase 1 interface improvements

## Scope
- Complete the existing mobile form and dashboard work without changing TimeWise AI's established design or starting Phase 2.
- Add a planner capacity summary that clearly separates the waking window from the daily planning budget; keep free intervals grounded in scheduled tasks.
- Wire the starter routine into the empty dashboard, with overlap-safe task creation.
- Improve shared mobile navigation spacing and bottom safe-area clearance where needed.

## Implementation details
- Preserve the current task/profile services and semantic design tokens.
- Add focused tests for the daily capacity calculations, including cancelled tasks and over-budget schedules.
- Check all six app sections and task flows at common Android widths, then run the existing test suite and inspect preview diagnostics.

## Verification limits
- The preview currently reports signed-out status, so authenticated create/edit/delete and persistence checks may require a usable test session. Any unavailable checks will be reported explicitly.
