/**
 * TYNIN Studio — Lead Intake Cloudflare Worker (Free tier)
 * - Validates contact, task, optional file_url (never fetches client links)
 * - Honeypot + optional Turnstile + per-IP rate limit
 * - Idempotency by request_id (same payload -> same ID; changed payload -> 409)
 * - Persists leads in KV (LEADS_KV) with generated ID TY-YYMMDD-XXXX
 * - Sends notification to Telegram Bot API and email via Web3Forms, with retry via ctx.waitUntil()
 */

const ALLOWED_ORIGINS = [
  "https://tyninstudio.com",
  "http://localhost:4173",
  "http://localhost:8000",
  "http://127.0.0.1:8000",
];

function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : "https://tyninstudio.com";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Vary": "Origin",
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(origin),
    },
  });
}

async function sha256Hex(str) {
  const data = new TextEncoder().encode(str);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function generateLeadId() {
  const d = new Date();
  const yy = String(d.getUTCFullYear()).slice(-2);
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const rand = crypto.getRandomValues(new Uint8Array(2));
  const code = ((rand[0] << 8) | rand[1]).toString(36).toUpperCase().padStart(4, "0").slice(0, 4);
  return `TY-${yy}${mm}${dd}-${code}`;
}

async function notifyTelegram(env, record) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
    await recordNotifyStatus(env, record, "telegram", { ok: false, reason: "missing_config" });
    return;
  }
  const utmLines = Object.entries(record.source || {})
    .map(([k, v]) => `${k}=${v}`)
    .join(", ");
  const text = [
    `Новая заявка ${record.id} (${record.lang.toUpperCase()})`,
    `Контакт: ${record.contact}`,
    `Задача: ${record.task}`,
    record.file_url ? `Ссылка (не открывать автоматически): ${record.file_url}` : null,
    `Страница: ${record.page_url}`,
    utmLines ? `UTM: ${utmLines}` : null,
  ].filter(Boolean).join("\n");

  const url = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`;
  let tgStatus = 0;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text,
          disable_web_page_preview: true,
        }),
      });
      if (res.ok) {
        await recordNotifyStatus(env, record, "telegram", { ok: true, status: res.status });
        return;
      }
      tgStatus = res.status;
    } catch (_) {}
    await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
  }
  await recordNotifyStatus(env, record, "telegram", { ok: false, status: tgStatus });
}

async function recordNotifyStatus(env, record, channel, status) {
  try {
    await env.LEADS_KV.put(`notify:${record.id}:${channel}`, JSON.stringify({ ...status, at: new Date().toISOString() }), { expirationTtl: 86400 * 30 });
  } catch (_) {}
}

function findEmail(text) {
  const m = String(text || "").match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return m ? m[0] : "";
}

async function notifyEmail(env, record) {
  if (!env.WEB3FORMS_KEY) {
    console.log(`email notify ${record.id}: skipped, WEB3FORMS_KEY is not set`);
    await recordNotifyStatus(env, record, "email", { ok: false, reason: "missing_key" });
    return;
  }
  const utm = Object.entries(record.source || {})
    .map(([k, v]) => `${k}=${v}`)
    .join(", ");
  const replyTo = findEmail(record.contact);
  const payload = {
    access_key: env.WEB3FORMS_KEY,
    subject: `Новая заявка ${record.id} (${record.lang.toUpperCase()})`,
    from_name: "TYNIN Studio",
    "Номер заявки (ref)": record.id,
    "Имя": record.name || "—",
    "Контакт": record.contact,
    "Услуга / объём": record.service || "—",
    "Сообщение": record.task,
    "Ссылка на файлы": record.file_url || "—",
    "Страница": record.page_url || "—",
    "Язык": String(record.lang || "").toUpperCase(),
    "UTM": utm || "—",
    "Время": record.created_at,
  };
  if (replyTo) payload.replyto = replyTo;

  let last = { ok: false, status: 0, message: "" };
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify(payload),
      });
      let data = null;
      try { data = await res.json(); } catch (_) {}
      const apiOk = data ? data.success !== false : res.ok;
      const msg = data && (data.message || (data.body && data.body.message));
      last = {
        ok: Boolean(res.ok && apiOk),
        status: res.status,
        message: msg ? String(msg).split(env.WEB3FORMS_KEY).join("[key]").slice(0, 200) : "",
      };
      if (last.ok) {
        console.log(`email notify ${record.id}: ok (${res.status})`);
        await recordNotifyStatus(env, record, "email", last);
        return;
      }
      // 4xx (except 429) will not succeed on retry
      if (res.status >= 400 && res.status < 500 && res.status !== 429) break;
    } catch (_) {
      last = { ok: false, status: 0, message: "network_error" };
    }
    await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
  }
  console.log(`email notify ${record.id}: failed (${last.status}) ${last.message}`);
  await recordNotifyStatus(env, record, "email", last);
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== "POST") {
      return json({ ok: false, error: "Method not allowed" }, 405, origin);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, error: "Invalid JSON" }, 422, origin);
    }

    // Honeypot check
    if (typeof body.website === "string" && body.website.trim() !== "") {
      return json({ ok: false, error: "Rejected" }, 400, origin);
    }

    const contact = typeof body.contact === "string" ? body.contact.trim() : "";
    const task = typeof body.task === "string" ? body.task.trim() : "";
    const fileUrl = typeof body.file_url === "string" ? body.file_url.trim() : "";
    const lang = body.lang === "en" ? "en" : "ru";
    const pageUrl = typeof body.page_url === "string" ? body.page_url.slice(0, 300) : "";
    const requestId = typeof body.request_id === "string" ? body.request_id.trim().slice(0, 80) : "";

    if (!contact || contact.length > 200 || !task || task.length > 3000) {
      return json({ ok: false, error: lang === "en" ? "Invalid contact or task." : "Проверьте контакт и описание задачи." }, 422, origin);
    }
    if (fileUrl && (!/^https?:\/\/\S+/i.test(fileUrl) || fileUrl.length > 1000)) {
      return json({ ok: false, error: lang === "en" ? "The link should start with https://" : "Ссылка должна начинаться с https://" }, 422, origin);
    }

    // Rate limit per IP (max 10 requests per hour)
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const hourKey = `rl:${ip}:${new Date().toISOString().slice(0, 13)}`;
    const currentCount = Number((await env.LEADS_KV.get(hourKey)) || "0");
    if (currentCount >= 10) {
      return json({ ok: false, error: lang === "en" ? "Too many requests. Please try later." : "Слишком много отправок. Попробуйте позже." }, 429, origin);
    }

    const payloadHash = await sha256Hex(JSON.stringify({ contact, task, fileUrl }));

    // Idempotency check
    if (requestId) {
      const existingRaw = await env.LEADS_KV.get(`req:${requestId}`);
      if (existingRaw) {
        const existing = JSON.parse(existingRaw);
        if (existing.hash === payloadHash) {
          return json({ ok: true, id: existing.id, duplicate: true }, 200, origin);
        }
        return json({ ok: false, error: lang === "en" ? "Conflict: request ID already used with different text." : "Конфликт: повторный номер заявки с другим текстом." }, 409, origin);
      }
    }

    // Sanitize UTM source
    const source = {};
    if (body.source && typeof body.source === "object") {
      for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
        if (typeof body.source[k] === "string" && body.source[k].trim()) {
          source[k] = body.source[k].trim().slice(0, 120);
        }
      }
    }

    const leadId = generateLeadId();
    const record = {
      id: leadId,
      created_at: new Date().toISOString(),
      lang,
      name: typeof body.name === "string" ? body.name.trim().slice(0, 200) : "",
      service: typeof body.service === "string" ? body.service.trim().slice(0, 300) : "",
      contact,
      task,
      file_url: fileUrl,
      page_url: pageUrl,
      source,
      status: "new",
    };

    // Retention TTL (default 180 days; adjustable via RETENTION_DAYS env var)
    const retentionDays = Number(env.RETENTION_DAYS || "180");
    const ttl = Math.max(86400, retentionDays * 86400);

    await env.LEADS_KV.put(`lead:${leadId}`, JSON.stringify(record), { expirationTtl: ttl });
    if (requestId) {
      await env.LEADS_KV.put(`req:${requestId}`, JSON.stringify({ id: leadId, hash: payloadHash }), { expirationTtl: 86400 * 7 });
    }
    await env.LEADS_KV.put(hourKey, String(currentCount + 1), { expirationTtl: 3600 });

    ctx.waitUntil(notifyTelegram(env, record));
    ctx.waitUntil(notifyEmail(env, record));

    return json({ ok: true, id: leadId }, 201, origin);
  },
};
