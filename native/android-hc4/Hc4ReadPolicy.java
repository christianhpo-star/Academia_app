package br.com.forja.app;

import java.util.HashSet;
import java.util.Set;

/** Bounded, upsert-only read policy. No Android APIs, storage, logging or health writes. */
final class Hc4ReadPolicy {
    static final int PAGE_SIZE = 100;
    static final int MAX_RECORDS = 500; // health-sessions.js MAX_BATCH
    static final int MAX_PAGES = 10;
    static final long END = -1L;
    static final long MAX_TIME = 8640000000000000L;

    private final long windowStart;
    private final long windowEnd;
    private final Set<Long> nextTokens = new HashSet<>();
    private final Set<String> identities = new HashSet<>();
    private int pages, scanned, accepted, ongoing, unknownOffsets;
    private boolean terminal, failed;
    private String reason;

    Hc4ReadPolicy(long windowStart, long windowEnd) {
        if (windowStart < 0 || windowEnd <= windowStart || windowEnd > MAX_TIME
            || windowEnd - windowStart > 29L * 86400000L) {
            throw new IllegalArgumentException("invalid_window");
        }
        this.windowStart = windowStart;
        this.windowEnd = windowEnd;
    }

    /** Validate every page before any row can reach the bridge response. */
    boolean page(int count, long nextToken) {
        if (failed || terminal || accepted + ongoing != scanned) return fail("unexpected_page");
        if (count < 0 || count > PAGE_SIZE || pages >= MAX_PAGES
            || scanned + count > MAX_RECORDS) return fail("read_limit");
        pages++;
        scanned += count;
        if (nextToken != END && !nextTokens.add(nextToken)) return fail("page_cycle");
        // A continuation after reaching our cap is not a complete read.
        if (nextToken != END && (scanned >= MAX_RECORDS || pages >= MAX_PAGES)) return fail("read_limit");
        terminal = nextToken == END;
        return true;
    }

    enum Row { ACCEPT, ONGOING, INVALID }

    /** Keep real elapsed instants, including records crossing the first boundary. */
    Row row(String origin, String id, long start, long end, long modifiedAt, Integer startOffset, Integer endOffset) {
        if (failed || accepted + ongoing >= scanned || !validOrigin(origin) || !validId(id)
            || start < 0 || end <= start || end > MAX_TIME || modifiedAt < 0
            || start >= windowEnd || end <= windowStart
            || !validOffset(startOffset) || !validOffset(endOffset)) {
            fail("invalid_record");
            return Row.INVALID;
        }
        // NUL cannot occur in either validated identity, so the composite is unambiguous.
        if (!identities.add(origin + "\u0000" + id)) {
            fail("duplicate_record");
            return Row.INVALID;
        }
        if (end > windowEnd) { ongoing++; return Row.ONGOING; }
        if (modifiedAt > windowEnd) {
            fail("changed_during_read");
            return Row.INVALID;
        }
        if (startOffset == null || endOffset == null) unknownOffsets++;
        accepted++;
        return Row.ACCEPT;
    }

    private static boolean validOrigin(String s) {
        return s != null && s.length() <= 255 && s.matches("[A-Za-z0-9_]+(?:\\.[A-Za-z0-9_]+)+");
    }
    private static boolean validId(String s) {
        return s != null && !s.isEmpty() && s.length() <= 200 && s.equals(s.strip())
            && s.indexOf(0) < 0;
    }
    private static boolean validOffset(Integer v) { return v == null || Math.abs((long)v) <= 1080; }
    private boolean fail(String why) { failed = true; reason = why; return false; }
    boolean complete() { return terminal && !failed && accepted + ongoing == scanned; }
    String reason() { return reason == null ? "incomplete_read" : reason; }
    int pages() { return pages; }
    int scanned() { return scanned; }
    int accepted() { return accepted; }
    int ongoing() { return ongoing; }
    int unknownOffsets() { return unknownOffsets; }
}
