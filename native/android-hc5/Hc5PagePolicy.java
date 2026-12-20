package br.com.forja.app;

import java.util.HashSet;
import java.util.Set;

/** Isolated bounded enumeration, with all-or-nothing response. */
final class Hc5PagePolicy {
    static final int PAGE_SIZE = 100, MAX_RECORDS = 500, MAX_PAGES = 10, MAX_SAMPLES = 10000;
    static final long END = -1L;
    private final Set<Long> tokens = new HashSet<>();
    private final Set<String> ids = new HashSet<>();
    private int pages, scanned, consumed, samples;
    private boolean terminal, failed;
    boolean page(int count, long token) {
        if (failed || terminal || consumed != scanned || count < 0 || count > PAGE_SIZE
            || ++pages > MAX_PAGES || (scanned += count) > MAX_RECORDS
            || token != END && (!tokens.add(token) || pages >= MAX_PAGES || scanned >= MAX_RECORDS)) {
            failed = true; return false;
        }
        terminal = token == END; return true;
    }
    boolean record(String id) {
        if (failed || consumed >= scanned || id == null || id.isEmpty() || id.length() > 200
            || !id.equals(id.strip()) || id.indexOf(0) >= 0 || !ids.add(id)) {
            failed = true; return false;
        }
        consumed++; return true;
    }
    boolean sample() {
        if (failed || ++samples > MAX_SAMPLES) { failed = true; return false; }
        return true;
    }
    boolean complete() { return terminal && !failed && consumed == scanned; }
}
