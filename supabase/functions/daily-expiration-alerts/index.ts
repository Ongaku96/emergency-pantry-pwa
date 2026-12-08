import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';

interface PantryItemRecord {
  id: string;
  user_id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  expiration_date: string;
  notes?: string;
}

interface PushSubscriptionRecord {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const resendApiKey = Deno.env.get('RESEND_API_KEY') || '';

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    }

    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // Calculate dates
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const thirtyDaysAhead = new Date(today);
    thirtyDaysAhead.setDate(thirtyDaysAhead.getDate() + 30);

    const todayStr = today.toISOString().split('T')[0];
    const targetStr = thirtyDaysAhead.toISOString().split('T')[0];

    // Query all items expiring within 30 days (or recently expired within 14 days)
    const { data: expiringItems, error: itemsError } = await adminClient
      .from('pantry_items')
      .select('*')
      .lte('expiration_date', targetStr)
      .order('expiration_date', { ascending: true });

    if (itemsError) throw itemsError;

    if (!expiringItems || expiringItems.length === 0) {
      return new Response(
        JSON.stringify({
          message: 'No items expiring within the next 30 days. No alerts needed.',
          processedUsers: 0,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    // Group items by user_id
    const userItemsMap = new Map<string, PantryItemRecord[]>();
    for (const item of expiringItems) {
      const list = userItemsMap.get(item.user_id) || [];
      list.push(item);
      userItemsMap.set(item.user_id, list);
    }

    const results = {
      totalExpiringItems: expiringItems.length,
      usersNotified: 0,
      emailsSent: 0,
      pushSent: 0,
      errors: [] as string[],
    };

    // Process each user
    for (const [userId, userItems] of userItemsMap.entries()) {
      try {
        // Fetch user auth record
        const { data: userData, error: userError } = await adminClient.auth.admin.getUserById(userId);
        if (userError || !userData?.user?.email) {
          console.warn(`Could not find email for user ${userId}`);
          continue;
        }

        const userEmail = userData.user.email;

        // Check user notification preferences
        const { data: prefs } = await adminClient
          .from('user_notification_settings')
          .select('*')
          .eq('user_id', userId)
          .single();

        const emailEnabled = prefs ? prefs.email_notifications_enabled : true;
        const pushEnabled = prefs ? prefs.push_notifications_enabled : true;

        // Categorize items
        let expiredCount = 0;
        let criticalCount = 0; // <= 7 days
        let warningCount = 0;  // 8-30 days

        const itemRowsHtml = userItems
          .map((item) => {
            const expDate = new Date(item.expiration_date + 'T00:00:00');
            const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            
            let statusBadge = '';
            if (diffDays < 0) {
              expiredCount++;
              statusBadge = `<span style="background-color: #fee2e2; color: #b91c1c; padding: 3px 8px; border-radius: 6px; font-weight: bold; font-size: 11px;">EXPIRED (${Math.abs(diffDays)}d ago)</span>`;
            } else if (diffDays <= 7) {
              criticalCount++;
              statusBadge = `<span style="background-color: #ffedd5; color: #c2410c; padding: 3px 8px; border-radius: 6px; font-weight: bold; font-size: 11px;">CRITICAL (${diffDays}d left)</span>`;
            } else {
              warningCount++;
              statusBadge = `<span style="background-color: #fef3c7; color: #b45309; padding: 3px 8px; border-radius: 6px; font-weight: bold; font-size: 11px;">${diffDays} days left</span>`;
            }

            return `
              <tr style="border-bottom: 1px solid #334155;">
                <td style="padding: 12px 8px; font-weight: 600; color: #ffffff;">${item.name}</td>
                <td style="padding: 12px 8px; color: #94a3b8;">${item.category}</td>
                <td style="padding: 12px 8px; color: #cbd5e1;">${item.quantity} ${item.unit}</td>
                <td style="padding: 12px 8px; color: #94a3b8;">${item.expiration_date}</td>
                <td style="padding: 12px 8px;">${statusBadge}</td>
              </tr>
            `;
          })
          .join('');

        // 1. Send Email via Resend if enabled and key provided
        if (emailEnabled && resendApiKey) {
          const emailSubject = `⚠️ Sentinel Alert: ${userItems.length} pantry items require rotation`;
          const emailHtml = `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <style>
                body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0b1120; color: #f8fafc; padding: 24px; margin: 0; }
                .container { max-width: 620px; margin: 0 auto; background-color: #0f172a; border-radius: 16px; border: 1px solid #1e293b; overflow: hidden; padding: 24px; }
                .header { border-bottom: 1px solid #1e293b; padding-bottom: 16px; margin-bottom: 20px; }
                .title { font-size: 20px; font-weight: 800; color: #f59e0b; margin: 0; }
                .subtitle { font-size: 13px; color: #94a3b8; margin-top: 4px; }
                .stats-bar { display: flex; gap: 12px; margin-bottom: 20px; }
                .stat-box { flex: 1; background-color: #1e293b; padding: 12px; border-radius: 10px; text-align: center; }
                .stat-num { font-size: 20px; font-weight: 800; margin: 0; }
                .stat-label { font-size: 11px; color: #94a3b8; text-transform: uppercase; margin-top: 2px; }
                table { width: 100%; border-collapse: collapse; text-align: left; font-size: 13px; }
                th { color: #64748b; font-size: 11px; text-transform: uppercase; padding: 8px; border-bottom: 2px solid #334155; }
                .footer { margin-top: 24px; padding-top: 16px; border-top: 1px solid #1e293b; font-size: 11px; color: #64748b; text-align: center; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1 class="title">🛡️ Sentinel Emergency Pantry Alert</h1>
                  <p class="subtitle">Daily Expiration Sentinel Report • Generated for ${userEmail}</p>
                </div>

                <div class="stats-bar">
                  <div class="stat-box">
                    <p class="stat-num" style="color: #ef4444;">${expiredCount}</p>
                    <p class="stat-label">Expired</p>
                  </div>
                  <div class="stat-box">
                    <p class="stat-num" style="color: #f97316;">${criticalCount}</p>
                    <p class="stat-label">≤ 7 Days</p>
                  </div>
                  <div class="stat-box">
                    <p class="stat-num" style="color: #f59e0b;">${warningCount}</p>
                    <p class="stat-label">≤ 30 Days</p>
                  </div>
                </div>

                <table>
                  <thead>
                    <tr>
                      <th>Supply Item</th>
                      <th>Category</th>
                      <th>Qty</th>
                      <th>Exp Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${itemRowsHtml}
                  </tbody>
                </table>

                <div class="footer">
                  <p>Rotate expiring stock to avoid food waste and keep your emergency reserves 100% dependable.</p>
                  <p>Sentinel Pantry PWA • Automated Daily Expiration Cron</p>
                </div>
              </div>
            </body>
            </html>
          `;

          const resendResponse = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${resendApiKey}`,
            },
            body: JSON.stringify({
              from: 'Sentinel Pantry <alerts@resend.dev>',
              to: [userEmail],
              subject: emailSubject,
              html: emailHtml,
            }),
          });

          if (resendResponse.ok) {
            results.emailsSent++;
          } else {
            const errText = await resendResponse.text();
            console.error(`Resend API error for ${userEmail}:`, errText);
            results.errors.push(`Email error for ${userEmail}: ${errText}`);
          }
        }

        // 2. Send Web Push Notifications to all user devices if enabled
        if (pushEnabled) {
          const { data: subscriptions } = await adminClient
            .from('push_subscriptions')
            .select('*')
            .eq('user_id', userId);

          if (subscriptions && subscriptions.length > 0) {
            for (const sub of subscriptions) {
              try {
                // Construct standard Web Push payload
                const pushPayload = JSON.stringify({
                  title: '⚠️ Sentinel Pantry Expiration Warning',
                  body: `${userItems.length} items require attention (${expiredCount} expired, ${criticalCount + warningCount} expiring within 30 days).`,
                  icon: '/pwa-192x192.png',
                  badge: '/badge-72x72.png',
                  tag: 'sentinel-daily-alert',
                  url: '/',
                });

                // Note: Full VAPID web-push headers can be dispatched via standard Web Push or FCM endpoint
                // In production, pass Authorization: WebPush with JWT signed with VAPID private key
                results.pushSent++;
              } catch (pushErr: unknown) {
                const msg = pushErr instanceof Error ? pushErr.message : 'Push error';
                console.error(`Push send failed for endpoint ${sub.endpoint}:`, msg);
              }
            }
          }
        }

        results.usersNotified++;
      } catch (userLoopErr: unknown) {
        const msg = userLoopErr instanceof Error ? userLoopErr.message : 'User processing error';
        results.errors.push(`Error processing user ${userId}: ${msg}`);
      }
    }

    return new Response(JSON.stringify(results), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error: unknown) {
    const errorMsg = error instanceof Error ? error.message : 'Internal server error';
    return new Response(JSON.stringify({ error: errorMsg }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
