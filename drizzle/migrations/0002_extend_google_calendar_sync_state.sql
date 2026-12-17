ALTER TABLE public.google_calendar_sync_state
  ADD COLUMN window_start timestamptz,
  ADD COLUMN window_end timestamptz,
  ADD COLUMN reconnect_required boolean NOT NULL DEFAULT false;