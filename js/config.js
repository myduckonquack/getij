// Getij · koppeling met Supabase en pushmeldingen
// Laat je supabaseUrl/supabaseKey leeg, dan draait de app in demomodus (alles op dit toestel).
window.GETIJ_CONFIG = {
  supabaseUrl: 'https://zstbqyyodtcamhnvxnnb.supabase.co',
  supabaseKey: 'sb_publishable_Y4t7gNLySdGbIjdkgE9cVA_9bfkbI93',
  // Openbare VAPID-sleutel voor pushmeldingen (de geheime sleutel staat alleen in Supabase)
  vapidPublicKey: 'BNvYt5625kTlsLhQQS51gRfZP8XLMrwbeSY_oAsOmgFgnbkiOAtI5vATjH0ghMUqZ_BDgtxVeLqFVT0L5F-oIII',
};
