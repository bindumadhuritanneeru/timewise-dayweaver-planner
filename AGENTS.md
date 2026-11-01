<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Project rules

- Database `time` columns serialize as `HH:mm:ss`; task/profile services normalize every returned row to `HH:mm` so form validation (`TIME_RE`) and `<input type="time">` stay consistent.
- All app screens live under `src/routes/_authenticated/` (client-only gate owned by the integration layout); the public landing stays at `src/routes/index.tsx` — never create another `/` claimant.
- Task-conflict overlaps are warnings only: the scheduling service never silently moves tasks (product decision for Phase 1).
- Phase 2+ features (Insights, Shared, notifications) render honest "Coming soon" states, never fake functionality.
