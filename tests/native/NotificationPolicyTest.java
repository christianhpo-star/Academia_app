package br.com.forja.app;

import java.util.*;

public class NotificationPolicyTest {
    static int checks;

    static void ok(boolean yes) {
        checks++;
        if (!yes) throw new AssertionError("case " + checks);
    }

    public static void main(String[] args) {
        TimeZone sp = TimeZone.getTimeZone("America/Sao_Paulo"), manaus = TimeZone.getTimeZone("America/Manaus");
        long t = NotificationPolicy.localToEpoch("2027-01-02T13:00", sp);
        ok(t == 1798905600000L);
        ok(NotificationPolicy.localToEpoch("2027-01-02T13:00", manaus) == t + 3_600_000L);
        ok(NotificationPolicy.localToEpoch("2027-13-40T99:99", sp) == -1);
        ok(NotificationPolicy.localToEpoch(null, sp) == -1);
        List<NotificationPolicy.Item> list = Arrays.asList(
            new NotificationPolicy.Item("c", 5000),
            new NotificationPolicy.Item("a", 1000),
            new NotificationPolicy.Item("b", 2000));
        ok(NotificationPolicy.due(list, 0, 2500).size() == 2);
        ok(NotificationPolicy.due(list, 2000, 2500).isEmpty());
        ok(NotificationPolicy.due(list, 0, 5000 + NotificationPolicy.MAX_LATE_MS + 1).isEmpty());
        ok(NotificationPolicy.next(list, 0).id.equals("a"));
        ok(NotificationPolicy.next(list, 2000).id.equals("c"));
        ok(NotificationPolicy.next(list, 5000) == null);
        ok(Arrays.equals(NotificationPolicy.faceCrop(1000, 1000), new int[] {320, 40, 360}));
        int[] wide = NotificationPolicy.faceCrop(1000, 200);
        ok(wide[0] >= 0 && wide[1] >= 0 && wide[0] + wide[2] <= 1000 && wide[1] + wide[2] <= 200 && wide[2] > 0);
        // Plano vazio até agora: nada anterior a este instante é devido.
        ok(NotificationPolicy.baseline(0, 500, 900) == 900);
        ok(NotificationPolicy.baseline(3, 500, 900) == 500);
        TimeZone utc = TimeZone.getTimeZone("UTC");
        ok(NotificationPolicy.quiet(NotificationPolicy.localToEpoch("2027-01-02T22:00", utc), utc));
        ok(NotificationPolicy.quiet(NotificationPolicy.localToEpoch("2027-01-02T06:59", utc), utc));
        ok(!NotificationPolicy.quiet(NotificationPolicy.localToEpoch("2027-01-02T07:00", utc), utc));
        ok(!NotificationPolicy.quiet(NotificationPolicy.localToEpoch("2027-01-02T21:59", utc), utc));
        // Cada toque navega uma vez, mesmo que o Android recrie a tela com o mesmo pedido.
        ok("a".equals(NotificationPolicy.consume("", "a")));
        ok(NotificationPolicy.consume("a", "a") == null);
        ok("a\nb".equals(NotificationPolicy.consume("a", "b")));
        String history = "";
        for (int i = 0; i < 30; i++) history = NotificationPolicy.consume(history, "t" + i);
        ok(history.split("\n").length == 20 && history.endsWith("t29"));
        System.out.println("PASS notification policy: " + checks + " assertions");
    }
}
