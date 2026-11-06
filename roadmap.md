# TimeWise AI — Roadmap

## Phase 1 interface improvements (in progress)
- [x] Add the daily routine option to the home empty state
- [x] Show daily planning capacity separately from waking-hour gaps; hide elapsed time from today's free intervals
- [x] Add capacity and free-time regression tests
- [ ] Verify six app sections and task workflows at Android widths; record any signed-in test limits

## Phase 1 (core complete)
- Core timetable, task management, dashboard, planner (day/week), profile & settings, onboarding, auth (email, Google, Lovable, password reset)
- Database-backed tasks/profiles with row-level security; conflict warnings only, never auto-move tasks
- Insights and Shared: honest "Coming soon" screens

## Phase 2 (recommended sequence)
1. Notifications & adaptive reminders (notification preference already a placeholder in Settings)
2. Automatic rescheduling + missed-task recovery (scheduling service already has extension points)
3. Progress insights on the Insights screen (tasks history already accumulates)
4. Shared reminders & groups (Shared screen placeholder ready)
5. Night-before preparation and energy-based scheduling
6. Voice-to-task input and AI routine coach (needs AI provider decision, Lovable AI Gateway recommended)
