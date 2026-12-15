// Getij · Edge Function "send-reminders"
// Stuurt alle meldingen waarvan het tijdstip is verstreken naar de iPhones van de ontvanger.
// De functie leest géén cyclusgegevens: alleen de tekst die de app zelf heeft ingepland.
//
// Benodigde secrets (Supabase → Edge Functions → Secrets):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (bijv. mailto:jij@voorbeeld.nl)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

function serviceKey(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (keys) return JSON.parse(keys)["default"];
  throw new Error("Geen service-sleutel gevonden");
}

const sb = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey());
webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT") ?? "mailto:getij@example.com",
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

Deno.serve(async () => {
  const now = new Date().toISOString();
  const { data: due, error } = await sb
    .from("reminders")
    .select("id, user_id, title, body, kind")
    .is("sent_at", null)
    .lte("send_at", now)
    .order("send_at")
    .limit(200);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  let sent = 0;
  for (const r of due ?? []) {
    // Markeer eerst als verstuurd, zodat dubbele aanroepen niet dubbel sturen
    const { data: claimed } = await sb
      .from("reminders").update({ sent_at: now }).eq("id", r.id).is("sent_at", null).select("id");
    if (!claimed || !claimed.length) continue;

    const { data: subs } = await sb.from("push_subscriptions").select("*").eq("user_id", r.user_id);
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ title: r.title, body: r.body, tag: r.kind }),
          { TTL: 60 * 60 * 12 },
        );
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) {
          await sb.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
        }
      }
    }
  }
  // Oude verstuurde meldingen opruimen (ouder dan 30 dagen)
  await sb.from("reminders").delete().lt("sent_at", new Date(Date.now() - 30 * 864e5).toISOString());
  return Response.json({ due: due?.length ?? 0, sent });
});
