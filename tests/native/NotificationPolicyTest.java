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
        System.out.println("PASS notification policy: " + checks + " assertions");
    }
}
