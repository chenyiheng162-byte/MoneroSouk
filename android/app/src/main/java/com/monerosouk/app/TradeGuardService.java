package com.monerosouk.app;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import java.util.concurrent.atomic.AtomicInteger;

public class TradeGuardService extends Service {
    public static final String CHANNEL_GUARD = "msouk_trade_guard";
    public static final String CHANNEL_ALERTS = "msouk_trade_alerts";
    public static final String ACTION_START_OR_UPDATE = "com.monerosouk.app.GUARD_UPDATE";
    public static final String ACTION_STOP = "com.monerosouk.app.GUARD_STOP";
    public static final String EXTRA_TRADES = "active_trades";
    public static final String EXTRA_OFFERS = "active_offers";
    public static final String EXTRA_TRADE_ID = "trade_id";
    public static final String EXTRA_INTENT_TOKEN = "msouk_intent_token";
    public static final String INTERNAL_INTENT_TOKEN = java.util.UUID.randomUUID().toString();

    private static final int NOTIF_ID_GUARD = 3001;
    private static final AtomicInteger ALERT_SEQ = new AtomicInteger(4000);

    public static void ensureChannels(Context ctx) {
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null) return;

        NotificationChannel guard = new NotificationChannel(
                CHANNEL_GUARD,
                "Active Trade Connection Guard",
                NotificationManager.IMPORTANCE_LOW
        );
        guard.setDescription("Silent background relay guard active only during open trades or live offers.");
        guard.setShowBadge(false);
        guard.enableVibration(false);
        guard.setSound(null, null);
        guard.setLockscreenVisibility(Notification.VISIBILITY_SECRET);
        nm.createNotificationChannel(guard);

        NotificationChannel alerts = new NotificationChannel(
                CHANNEL_ALERTS,
                "Trade and Encrypted Chat Alerts",
                NotificationManager.IMPORTANCE_HIGH
        );
        alerts.setDescription("Heads-up alerts for incoming trade requests, escrow readiness, and encrypted messages.");
        alerts.setShowBadge(true);
        alerts.enableVibration(true);
        alerts.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
        nm.createNotificationChannel(alerts);
    }

    public static void postTradeAlert(Context ctx, String title, String body, String tradeId) {
        if (Build.VERSION.SDK_INT >= 33) {
            if (ctx.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                return;
            }
        }
        ensureChannels(ctx);
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null) return;

        Intent tap = new Intent(ctx, MainActivity.class);
        tap.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (tradeId != null && !tradeId.isEmpty()) {
            tap.putExtra(EXTRA_INTENT_TOKEN, INTERNAL_INTENT_TOKEN).putExtra(EXTRA_TRADE_ID, tradeId);
        }
        int reqCode = (tradeId != null && !tradeId.isEmpty()) ? (tradeId.hashCode() & 0x7fffffff) : ALERT_SEQ.incrementAndGet();
        PendingIntent pi = PendingIntent.getActivity(
                ctx,
                reqCode,
                tap,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        String safeTitle = (title == null || title.isEmpty()) ? "MoneroSouk" : title;
        String safeBody = (body == null || body.isEmpty()) ? "Encrypted trade update" : body;

        Notification notif = new Notification.Builder(ctx, CHANNEL_ALERTS)
                .setSmallIcon(R.drawable.ic_stat_lantern)
                .setContentTitle(safeTitle)
                .setContentText(safeBody)
                .setContentIntent(pi)
                .setAutoCancel(true)
                .setCategory(Notification.CATEGORY_MESSAGE)
                .setVisibility(Notification.VISIBILITY_PRIVATE)
                .build();

        int notifId = (tradeId != null && !tradeId.isEmpty())
                ? (5000 + (Math.abs(tradeId.hashCode()) % 10000))
                : ALERT_SEQ.incrementAndGet();
        nm.notify(notifId, notif);
    }

    @Override
    public void onCreate() {
        super.onCreate();
        ensureChannels(this);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : null;
        int trades = intent != null ? Math.max(0, intent.getIntExtra(EXTRA_TRADES, 0)) : 0;
        int offers = intent != null ? Math.max(0, intent.getIntExtra(EXTRA_OFFERS, 0)) : 0;

        if (ACTION_STOP.equals(action) || (trades == 0 && offers == 0)) {
            stopForeground(STOP_FOREGROUND_REMOVE);
            stopSelf();
            return START_NOT_STICKY;
        }

        Intent tap = new Intent(this, MainActivity.class);
        tap.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(
                this,
                NOTIF_ID_GUARD,
                tap,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        String status;
        if (trades > 0 && offers > 0) {
            status = "Keeping relay connection alive (" + trades + " active, " + offers + " posted)";
        } else if (trades > 0) {
            status = "Keeping encrypted trade room connection alive (" + trades + " active)";
        } else {
            status = "Listening for incoming trade requests (" + offers + " live offer)";
        }

        Notification guardNotif = new Notification.Builder(this, CHANNEL_GUARD)
                .setSmallIcon(R.drawable.ic_stat_lantern)
                .setContentTitle("MoneroSouk active trade guard")
                .setContentText(status)
                .setContentIntent(pi)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setCategory(Notification.CATEGORY_SERVICE)
                .setVisibility(Notification.VISIBILITY_SECRET)
                .build();

        try {
            if (Build.VERSION.SDK_INT >= 29) {
                startForeground(NOTIF_ID_GUARD, guardNotif, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
            } else {
                startForeground(NOTIF_ID_GUARD, guardNotif);
            }
        } catch (Throwable ignored) {
            stopSelf();
            return START_NOT_STICKY;
        }
        return START_NOT_STICKY;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
