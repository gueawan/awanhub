export interface PublicSupabaseConfigResult {
  ok: boolean;
  data: Record<string, unknown> | null;
  exists: boolean;
  error: string;
}

export interface PublicAwanSupabaseBridge {
  isConfigured: () => boolean;
  fetchSiteConfig: () => Promise<PublicSupabaseConfigResult>;
}

const SUPABASE_URL = String(import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SUPABASE_ANON_KEY = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

const HAS_VALID_ENV =
  /^https?:\/\/.+/i.test(SUPABASE_URL) &&
  SUPABASE_ANON_KEY.length > 12 &&
  SUPABASE_ANON_KEY !== 'ISI_KEY_KAMU' &&
  SUPABASE_ANON_KEY !== 'YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY';

const publicBridge: PublicAwanSupabaseBridge = {
  isConfigured() {
    return HAS_VALID_ENV;
  },

  async fetchSiteConfig(): Promise<PublicSupabaseConfigResult> {
    if (!HAS_VALID_ENV) {
      return {ok: false, data: null, exists: false, error: 'Supabase belum dikonfigurasi.'};
    }
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), 5000) : 0;
    try {
      const endpoint = `${SUPABASE_URL}/rest/v1/site_config?id=eq.main&select=data&limit=1`;
      const res = await fetch(endpoint, {
        method: 'GET',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          Accept: 'application/json',
        },
        signal: controller ? controller.signal : undefined,
      });
      if (!res.ok) {
        return {ok: false, data: null, exists: false, error: `HTTP ${res.status}`};
      }
      const rows = (await res.json()) as Array<{data?: unknown}>;
      const row = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
      if (!row || !row.data || typeof row.data !== 'object' || Array.isArray(row.data)) {
        return {ok: true, data: null, exists: false, error: ''};
      }
      return {
        ok: true,
        data: row.data as Record<string, unknown>,
        exists: true,
        error: '',
      };
    } catch (err) {
      return {
        ok: false,
        data: null,
        exists: false,
        error: err instanceof Error ? err.message : 'Gagal memuat konfigurasi dari Supabase.',
      };
    } finally {
      if (timer) window.clearTimeout(timer);
    }
  },
};

if (typeof window !== 'undefined') {
  (window as unknown as {AwanSupabase?: PublicAwanSupabaseBridge}).AwanSupabase = publicBridge;
  window.dispatchEvent(new CustomEvent('awan-supabase-ready'));
}

export default publicBridge;
