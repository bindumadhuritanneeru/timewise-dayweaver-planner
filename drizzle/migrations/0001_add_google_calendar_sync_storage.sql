CREATE TABLE public.app_user_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  connector_id text NOT NULL,
  connection_key_ciphertext text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, connector_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_user_connections TO service_role;
ALTER TABLE public.app_user_connections ENABLE ROW LEVEL SECURITY;
CREATE INDEX app_user_connections_user_id_idx ON public.app_user_connections (user_id);
CREATE TRIGGER app_user_connections_updated_at
  BEFORE UPDATE ON public.app_user_connections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.google_calendar_sync_state (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  calendar_id text NOT NULL DEFAULT 'primary',
  timezone text,
  sync_token text,
  last_synced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.google_calendar_sync_state TO service_role;
ALTER TABLE public.google_calendar_sync_state ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER google_calendar_sync_state_updated_at
  BEFORE UPDATE ON public.google_calendar_sync_state
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.google_calendar_event_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  task_id uuid NOT NULL,
  calendar_id text NOT NULL DEFAULT 'primary',
  google_event_id text NOT NULL,
  origin text NOT NULL CHECK (origin IN ('timewise', 'google')),
  sync_status text NOT NULL DEFAULT 'active' CHECK (sync_status IN ('active', 'deleted_in_google', 'deleted_in_timewise')),
  is_all_day boolean NOT NULL DEFAULT false,
  last_timewise_updated_at timestamptz,
  last_google_updated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, calendar_id, google_event_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.google_calendar_event_links TO service_role;
ALTER TABLE public.google_calendar_event_links ENABLE ROW LEVEL SECURITY;
CREATE INDEX google_calendar_event_links_user_task_idx ON public.google_calendar_event_links (user_id, task_id);
CREATE UNIQUE INDEX google_calendar_event_links_active_task_idx
  ON public.google_calendar_event_links (user_id, calendar_id, task_id)
  WHERE sync_status = 'active';
CREATE TRIGGER google_calendar_event_links_updated_at
  BEFORE UPDATE ON public.google_calendar_event_links
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();