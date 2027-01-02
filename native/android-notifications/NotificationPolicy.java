package br.com.forja.app;

import java.util.*;

/** Quando disparar. Sem API Android, para poder ser testado com javac. */
final class NotificationPolicy {
    /** Aviso atrasado além disto (celular desligado, relógio adiantado) é descartado. */
    static final long MAX_LATE_MS = 7_200_000L;

    static final class Item {
        final String id;
        final long at;
        Item(String id, long at) { this.id = id; this.at = at; }
    }

    private NotificationPolicy() {}

    /** "AAAA-MM-DDTHH:mm" na hora local do fuso informado; -1 se inválido. */
    static long localToEpoch(String when, TimeZone zone) {
        if (when == null || !when.matches("\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}")) return -1;
        Calendar calendar = new GregorianCalendar(zone, Locale.US);
        calendar.clear();
        calendar.setLenient(false);
        calendar.set(number(when, 0, 4), number(when, 5, 7) - 1, number(when, 8, 10),
            number(when, 11, 13), number(when, 14, 16));
        try { return calendar.getTimeInMillis(); }
        catch (IllegalArgumentException invalid) { return -1; }
    }

    private static int number(String text, int from, int to) {
        return Integer.parseInt(text.substring(from, to));
    }

    /** O que deve aparecer agora: vencido depois do último disparo e ainda recente. */
    static List<Item> due(List<Item> items, long lastFired, long now) {
        List<Item> out = new ArrayList<>();
        for (Item item : items)
            if (item.at > lastFired && item.at <= now && now - item.at <= MAX_LATE_MS) out.add(item);
        return out;
    }

    /** Recorte do rosto nas artes de corpo inteiro dos heróis: {x, y, lado}. */
    static int[] faceCrop(int width, int height) {
        int side = Math.max(1, Math.min((int) (width * 0.36), height));
        int x = Math.max(0, Math.min((int) (width * 0.32), width - side));
        int y = Math.max(0, Math.min((int) (height * 0.04), height - side));
        return new int[] {x, y, side};
    }

    static Item next(List<Item> items, long now) {
        Item best = null;
        for (Item item : items)
            if (item.at > now && (best == null || item.at < best.at)) best = item;
        return best;
    }
}
