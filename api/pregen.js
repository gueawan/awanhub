const IDT_URL = "https://www.googleapis.com/identitytoolkit/v3/relyingparty";
const VERIFY_URL = "https://us-central1-alight-creative.cloudfunctions.net/verifyPurchase";

const ANDROID_HEADERS = {
  "content-type": "application/json",
  "x-android-package": "com.alightcreative.motion",
  "x-android-cert": "ECA6BF91B8715A6F810ED0BBFC65B6CD578F52A8",
  "user-agent": "dalvik/2.1.0 (linux; u; android 15; 23127pn0cc build/bp1a.250505.005)"
};

const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim().replace(/\/+$/, "");
const SUPABASE_KEY = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || "").trim();

function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.length > 0) return fwd.split(",")[0].trim();
  return req.headers["x-real-ip"] || req.socket?.remoteAddress || "unknown";
}

function getTodayWIB() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

function getCutoffDateWIB(daysBack = 6) {
  const d = new Date();
  d.setDate(d.getDate() - daysBack);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d);
}

async function checkDailyLimit(ip) {
  const today = getTodayWIB();
  const cutoff = getCutoffDateWIB(6); // Total 7 hari (hari ini + 6 hari ke belakang)

  if (!SUPABASE_URL || !SUPABASE_KEY) {
    console.error("[pregen] ENV Supabase kosong:", {
      hasUrl: Boolean(SUPABASE_URL),
      hasKey: Boolean(SUPABASE_KEY)
    });
    return { allowed: true, today };
  }

  try {
    const url = `${SUPABASE_URL}/rest/v1/pregen_logs?ip=eq.${encodeURIComponent(ip)}&used_date=gte.${cutoff}&select=used_date&order=used_date.desc&limit=1`;
    const res = await fetch(url, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`
      }
    });
    if (!res.ok) {
      console.error("[pregen] Supabase select gagal:", res.status, await res.text());
      return { allowed: true, today };
    }
    const rows = await res.json();
    return { allowed: Array.isArray(rows) ? rows.length === 0 : true, today };
  } catch (err) {
    console.error("[pregen] Supabase select error:", err.message);
    return { allowed: true, today };
  }
}

async function markDailyUsed(ip, today) {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    console.error("[pregen] Skip insert, ENV Supabase kosong.");
    return;
  }
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/pregen_logs`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "resolution=ignore-duplicates"
      },
      body: JSON.stringify({ ip, used_date: today })
    });
    if (!res.ok) {
      console.error("[pregen] Supabase insert gagal:", res.status, await res.text());
    } else {
      console.log("[pregen] Supabase insert OK:", { ip, today });
    }
  } catch (err) {
    console.error("[pregen] Supabase insert error:", err.message);
  }
}

function makeOrderId() {
  const digits = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");
  return `AWAN-${digits(4)}-${digits(4)}-${digits(4)}-${digits(5)}`;
}

function extractCode(raw) {
  if (!raw) return null;
  let value = String(raw).replace(/&amp;/g, "&").trim();
  try { value = decodeURIComponent(value); } catch {}
  const fromUrl = (src) => {
    try {
      const u = new URL(src);
      const direct = u.searchParams.get("oobCode");
      if (direct) return direct;
      for (const key of ["link", "q", "url", "continueUrl"]) {
        const nested = u.searchParams.get(key);
        if (!nested) continue;
        try {
          const inner = new URL(nested).searchParams.get("oobCode");
          if (inner) return inner;
        } catch {}
      }
    } catch {}
    return null;
  };
  const code = fromUrl(value) || value.match(/[?&]oobCode=([A-Za-z0-9_-]+)/)?.[1];
  if (code) return code.replace(/[^A-Za-z0-9_-]/g, "");
  return /^[A-Za-z0-9_-]{10,}$/.test(value) && !value.includes("://") ? value : null;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.ALIGHT_API_KEY || process.env.API_KEY;
  const purchaseToken = process.env.ALIGHT_PURCHASE_TOKEN || process.env.PURCHASE_TOKEN;
  const instanceToken = process.env.ALIGHT_INSTANCE_TOKEN || process.env.INSTANCE_TOKEN;

  if (!apiKey || !purchaseToken || !instanceToken) {
    return res.status(500).json({
      error: "Konfigurasi server belum lengkap. API_KEY, PURCHASE_TOKEN, atau INSTANCE_TOKEN belum disetel di Vercel Environment Variables."
    });
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const { action, email, link } = body;

  const ip = getClientIp(req);

  if (action === "send-link") {
    if (!email || typeof email !== "string" || !email.includes("@")) {
      return res.status(400).json({ error: "Format email tidak valid." });
    }

    const limit = await checkDailyLimit(ip);
    if (!limit.allowed) {
      return res.status(429).json({
        error: "Kuota mingguan perangkat/IP kamu udah kepakai. Coba lagi 7 hari setelah pemakaian terakhir ya."
      });
    }

    try {
      const url = `${IDT_URL}/getOobConfirmationCode?key=${encodeURIComponent(apiKey)}`;
      const upstream = await fetch(url, {
        method: "POST",
        headers: ANDROID_HEADERS,
        body: JSON.stringify({
          requestType: 6,
          email: email.trim().toLowerCase(),
          androidInstallApp: true,
          canHandleCodeInApp: true,
          continueUrl: "https://alightcreative.com?ui_sid=0366624874&ui_sd=0",
          iosBundleId: "com.alightcreative.motion",
          androidPackageName: "com.alightcreative.motion",
          androidMinimumVersion: "585",
          clientType: "CLIENT_TYPE_ANDROID"
        })
      });

      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        return res.status(upstream.status).json({ error: data?.error?.message || `Gagal mengirim link (${upstream.status})` });
      }

      // Langsung kunci kuota mingguan begitu email berhasil terkirim
      await markDailyUsed(ip, limit.today);

      return res.status(200).json({ success: true, email });
    } catch (err) {
      return res.status(500).json({ error: err.message || "Gagal menghubungi auth server." });
    }
  }

  if (action === "activate") {
    if (!email || !link) {
      return res.status(400).json({ error: "Email dan tautan aktivasi wajib diisi." });
    }

    const code = extractCode(link);
    if (!code) {
      return res.status(400).json({ error: "Kode oobCode tidak ditemukan di URL. Salin link lengkap dari email." });
    }

    try {
      const authUrl = `${IDT_URL}/emailLinkSignin?key=${encodeURIComponent(apiKey)}`;
      const authRes = await fetch(authUrl, {
        method: "POST",
        headers: ANDROID_HEADERS,
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          oobCode: code,
          clientType: "CLIENT_TYPE_ANDROID"
        })
      });

      const auth = await authRes.json().catch(() => ({}));
      if (!authRes.ok || !auth?.idToken) {
        return res.status(authRes.status || 400).json({ error: auth?.error?.message || "Gagal memverifikasi token link email." });
      }

      const orderId = makeOrderId();
      const verifyRes = await fetch(VERIFY_URL, {
        method: "POST",
        headers: {
          "content-type": "application/json; charset=utf-8",
          "user-agent": "okhttp/3.12.1",
          authorization: `Bearer ${auth.idToken}`,
          "firebase-instance-id-token": instanceToken
        },
        body: JSON.stringify({
          data: {
            productId: "am.full.sub.annual.19q4",
            token: purchaseToken,
            skuType: "subs",
            orderId
          }
        })
      });

      const verifyData = await verifyRes.json().catch(() => ({}));
      const accepted = verifyData?.result?.status === "success" || verifyData?.result?.valid === true;
      const expiry = Number(verifyData?.result?.result?.expiryTimeMillis || verifyData?.result?.expiryTimeMillis || 0);

      if (!accepted) {
        return res.status(400).json({ error: `Server menolak aktivasi (${verifyData?.result?.status || "gagal"})` });
      }

      return res.status(200).json({
        success: true,
        orderId,
        expiry,
        email: email.trim().toLowerCase()
      });
    } catch (err) {
      return res.status(500).json({ error: err.message || "Gagal memproses aktivasi." });
    }
  }

  return res.status(400).json({ error: "Action tidak dikenal." });
}
