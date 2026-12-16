# TimeWise AI — Roadmap

## Phase 1 interface improvements (complete)
- [x] Add the daily routine option to the home empty state
- [x] Show daily planning capacity separately from waking-hour gaps; hide elapsed time from today's free intervals
- [x] Add capacity and free-time regression tests
- [x] Verify all six sections at 360px and task creation, editing, completion, deletion, conflict warnings, and reload persistence (prior signed-in preview pass); current regression suite passes 19/19 and the latest preview build is OK. A fresh signed-in rerun was unavailable because the test account could not be provisioned in this environment.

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

## Current follow-ups
- [x] Verify the existing Google sign-in setup and answer configuration questions without changing auth or database settings.
- [ ] Complete two-way Google Calendar sync after a workspace admin configures a Google OAuth client; deleting a TimeWise task removes only its link, leaving the Google event untouched.
