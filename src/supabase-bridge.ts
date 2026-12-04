import {createClient, type AuthChangeEvent, type Session, type SupabaseClient, type User} from '@supabase/supabase-js';

export interface SupabaseAuthResult {
  ok: boolean;
  session: Session | null;
  user: User | null;
  error: string;
}

export interface SupabaseConfigResult {
  ok: boolean;
  data: Record<string, unknown> | null;
  exists: boolean;
  error: string;
}

export interface SupabaseUploadResult {
  ok: boolean;
  publicUrl: string;
  path: string;
  error: string;
}

export interface AwanSupabaseBridge {
  isConfigured: () => boolean;
  getClient: () => SupabaseClient | null;
  getSession: () => Promise<SupabaseAuthResult>;
  signInWithPassword: (email: string, password: string) => Promise<SupabaseAuthResult>;
  signOut: () => Promise<{ok: boolean; error: string}>;
  onAuthStateChange: (callback: (event: AuthChangeEvent, session: Session | null) => void) => () => void;
  fetchSiteConfig: () => Promise<SupabaseConfigResult>;
  upsertSiteConfig: (payload: Record<string, unknown>) => Promise<{ok: boolean; error: string}>;
  uploadMedia: (fileOrBlob: Blob, folder?: string, fileName?: string) => Promise<SupabaseUploadResult>;
}

declare global {
  interface Window {
    AwanSupabase?: AwanSupabaseBridge;
  }
}

const SUPABASE_URL = String(import.meta.env.VITE_SUPABASE_URL || '').trim();
const SUPABASE_ANON_KEY = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

const HAS_VALID_ENV =
  /^https?:\/\/.+/i.test(SUPABASE_URL) &&
  SUPABASE_ANON_KEY.length > 12 &&
  SUPABASE_ANON_KEY !== 'ISI_KEY_KAMU' &&
  SUPABASE_ANON_KEY !== 'YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY';

const client: SupabaseClient | null = HAS_VALID_ENV
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'awan-hub-supabase-auth',
      },
    })
  : null;

function sanitizeFileSegment(raw: string): string {
  return String(raw || 'image')
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'image';
}

function extensionFromMime(mime: string, fallbackName: string): string {
  const m = String(mime || '').toLowerCase();
  if (m.includes('webp')) return 'webp';
  if (m.includes('png')) return 'png';
  if (m.includes('gif')) return 'gif';
  if (m.includes('jpeg') || m.includes('jpg')) return 'jpg';
  const match = String(fallbackName || '').toLowerCase().match(/\.([a-z0-9]{2,5})$/);
  return match ? match[1] : 'webp';
}

const bridge: AwanSupabaseBridge = {
  isConfigured() {
    return Boolean(client);
  },

  getClient() {
    return client;
  },

  async getSession() {
    if (!client) {
      return {ok: false, session: null, user: null, error: 'Supabase belum dikonfigurasi.'};
    }
    try {
      const {data, error} = await client.auth.getSession();
      if (error) {
        return {ok: false, session: null, user: null, error: error.message};
      }
      return {
        ok: true,
        session: data.session || null,
        user: data.session ? data.session.user : null,
        error: '',
      };
    } catch (err) {
      return {
        ok: false,
        session: null,
        user: null,
        error: err instanceof Error ? err.message : 'Gagal memeriksa sesi login.',
      };
    }
  },

  async signInWithPassword(email: string, password: string) {
    if (!client) {
      return {ok: false, session: null, user: null, error: 'Konfigurasi Supabase (URL / Anon Key) belum tersedia.'};
    }
    try {
      const {data, error} = await client.auth.signInWithPassword({
        email: String(email || '').trim(),
        password: String(password || ''),
      });
      if (error) {
        return {ok: false, session: null, user: null, error: error.message};
      }
      return {
        ok: true,
        session: data.session || null,
        user: data.user || null,
        error: '',
      };
    } catch (err) {
      return {
        ok: false,
        session: null,
        user: null,
        error: err instanceof Error ? err.message : 'Gagal masuk ke Supabase Auth.',
      };
    }
  },

  async signOut() {
    if (!client) return {ok: true, error: ''};
    try {
      const {error} = await client.auth.signOut();
      if (error) return {ok: false, error: error.message};
      return {ok: true, error: ''};
    } catch (err) {
      return {ok: false, error: err instanceof Error ? err.message : 'Gagal keluar dari sesi.'};
    }
  },

  onAuthStateChange(callback) {
    if (!client || typeof callback !== 'function') {
      return () => {};
    }
    const {data} = client.auth.onAuthStateChange((event, session) => {
      callback(event, session);
    });
    return () => {
      try {
        data.subscription.unsubscribe();
      } catch {
        // Abaikan
      }
    };
  },

  async fetchSiteConfig() {
    if (!client) {
      return {ok: false, data: null, exists: false, error: 'Supabase belum dikonfigurasi.'};
    }
    try {
      const {data, error} = await client
        .from('site_config')
        .select('data')
        .eq('id', 'main')
        .maybeSingle();
      if (error) {
        return {ok: false, data: null, exists: false, error: error.message};
      }
      if (!data || !data.data || typeof data.data !== 'object') {
        return {ok: true, data: null, exists: false, error: ''};
      }
      return {
        ok: true,
        data: data.data as Record<string, unknown>,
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
    }
  },

  async upsertSiteConfig(payload: Record<string, unknown>) {
    if (!client) {
      return {ok: false, error: 'Supabase belum dikonfigurasi.'};
    }
    try {
      const {error} = await client
        .from('site_config')
        .upsert({id: 'main', data: payload}, {onConflict: 'id'});
      if (error) {
        return {ok: false, error: error.message};
      }
      return {ok: true, error: ''};
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal menyimpan konfigurasi ke Supabase.',
      };
    }
  },

  async uploadMedia(fileOrBlob: Blob, folder = 'uploads', fileName = 'photo.webp') {
    if (!client) {
      return {ok: false, publicUrl: '', path: '', error: 'Supabase belum dikonfigurasi.'};
    }
    try {
      const cleanFolder = sanitizeFileSegment(folder || 'uploads');
      const baseName = sanitizeFileSegment(fileName || 'photo');
      const ext = extensionFromMime(fileOrBlob.type, fileName);
      const uniqueId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const objectPath = `${cleanFolder}/${uniqueId}-${baseName}.${ext}`;

      const {error: uploadError} = await client.storage
        .from('media')
        .upload(objectPath, fileOrBlob, {
          cacheControl: '31536000',
          upsert: true,
          contentType: fileOrBlob.type || (ext === 'png' ? 'image/png' : ext === 'jpg' ? 'image/jpeg' : 'image/webp'),
        });

      if (uploadError) {
        return {ok: false, publicUrl: '', path: '', error: uploadError.message};
      }

      const {data: pub} = client.storage.from('media').getPublicUrl(objectPath);
      const publicUrl = pub && pub.publicUrl ? pub.publicUrl : '';
      if (!publicUrl) {
        return {ok: false, publicUrl: '', path: objectPath, error: 'URL publik gagal dibuat dari Supabase Storage.'};
      }
      return {ok: true, publicUrl, path: objectPath, error: ''};
    } catch (err) {
      return {
        ok: false,
        publicUrl: '',
        path: '',
        error: err instanceof Error ? err.message : 'Gagal mengunggah gambar ke Supabase Storage.',
      };
    }
  },
};

if (typeof window !== 'undefined') {
  window.AwanSupabase = bridge;
  window.dispatchEvent(new CustomEvent('awan-supabase-ready'));
}

export default bridge;
