import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const vapidPublicKey = Deno.env.get("VAPID_PUBLIC_KEY") || "";
    const vapidPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY") || "";
    const vapidSubject = Deno.env.get("VAPID_SUBJECT") || "mailto:admin@englishmaster.app";

    if (!vapidPublicKey || !vapidPrivateKey) {
      return new Response(
        JSON.stringify({ error: "VAPID keys belum diset di Supabase Edge Function Secrets." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
    const admin = createClient(supabaseUrl, serviceRoleKey);

    let body: { test?: boolean; device_id?: string } = {};
    try {
      body = await req.json();
    } catch (_) {}

    // Mode 1: Immediate test push for the currently signed-in user
    if (body.test) {
      const authHeader = req.headers.get("Authorization") || "";
      const token = authHeader.replace(/^Bearer\s+/i, "");
      const { data: userRes, error: authErr } = await admin.auth.getUser(token);
      if (authErr || !userRes?.user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: subs } = await admin
        .from("push_subscriptions")
        .select("*")
        .eq("user_id", userRes.user.id)
        .eq("enabled", true);

      // Deduplicate per device_id, prioritizing installed app (is_standalone = true)
      const byDevice = new Map<string, any>();
      for (const s of subs || []) {
        const prev = byDevice.get(s.device_id);
        if (!prev || (s.is_standalone && !prev.is_standalone)) {
          byDevice.set(s.device_id, s);
        }
      }

      let sent = 0;
      for (const sub of byDevice.values()) {
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth_key } },
            JSON.stringify({
              title: "English Master",
              body: "Notifikasi pengingat belajar aktif! Hanya 1 notif per perangkat (anti-dobel).",
              tag: "english-master-test",
              url: "./index.html",
            })
          );
          sent++;
        } catch (err: any) {
          if (err?.statusCode === 404 || err?.statusCode === 410) {
            await admin.from("push_subscriptions").delete().eq("id", sub.id);
          }
        }
      }

      return new Response(JSON.stringify({ ok: true, sent }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Mode 2: Scheduled Daily Reminder (anti-double per device + skip if studied today)
    const now = new Date();
    const { data: allSubs } = await admin
      .from("push_subscriptions")
      .select("*")
      .eq("enabled", true);

    const grouped = new Map<string, any>();
    for (const s of allSubs || []) {
      const key = `${s.user_id}::${s.device_id}`;
      const prev = grouped.get(key);
      if (!prev || (s.is_standalone && !prev.is_standalone)) {
        grouped.set(key, s);
      }
    }

    let sentCount = 0;
    for (const sub of grouped.values()) {
      const offsetMs = (sub.timezone_offset ?? 7) * 3600 * 1000;
      const localNow = new Date(now.getTime() + offsetMs);
      const localHour = localNow.getUTCHours();
      const localToday = localNow.toISOString().split("T")[0];

      if (localHour !== sub.reminder_hour) continue;
      if (sub.last_notified_date === localToday) continue;

      const { data: syncState } = await admin
        .from("user_sync_state")
        .select("last_active_date, streak_count")
        .eq("user_id", sub.user_id)
        .maybeSingle();

      // Skip if user already studied today!
      if (syncState?.last_active_date === localToday) continue;

      const streak = syncState?.streak_count || 0;
      const msg = streak > 0
        ? `Jaga streak ${streak} harimu! Luangkan 5 menit review kosakata atau listening hari ini.`
        : "Waktunya latihan Bahasa Inggris! Yuk review kosakata atau tonton 1 video listening hari ini.";

      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth_key } },
          JSON.stringify({
            title: "Waktunya Belajar — English Master",
            body: msg,
            tag: "english-master-daily-reminder",
            url: "./index.html",
          })
        );
        await admin
          .from("push_subscriptions")
          .update({ last_notified_date: localToday })
          .eq("id", sub.id);
        sentCount++;
      } catch (err: any) {
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          await admin.from("push_subscriptions").delete().eq("id", sub.id);
        }
      }
    }

    return new Response(JSON.stringify({ ok: true, sent: sentCount }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message || String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
