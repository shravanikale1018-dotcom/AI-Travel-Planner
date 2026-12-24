package com.smarttravelplanner.security;

import java.util.List;
import java.util.regex.Pattern;

/**
 * Defense-in-depth sanitizer ensuring API keys, bearer tokens, or email
 * credentials are redacted before persisting client-submitted agent execution
 * logs or summaries in MySQL.
 */
public final class SensitiveDataSanitizer {

    private static final List<Pattern> SECRET_PATTERNS = List.of(
            Pattern.compile("sk-[a-zA-Z0-9_-]{16,}"),
            Pattern.compile("Bearer\\s+[a-zA-Z0-9._-]{12,}", Pattern.CASE_INSENSITIVE),
            Pattern.compile("AIza[0-9A-Za-z_-]{20,}"),
            Pattern.compile("gsk_[0-9A-Za-z]{20,}"),
            Pattern.compile("xox[baprs]-[0-9A-Za-z-]{16,}")
    );

    private SensitiveDataSanitizer() {
    }

    public static String redact(String value) {
        if (value == null || value.isEmpty()) {
            return value;
        }
        String sanitized = value;
        for (Pattern pattern : SECRET_PATTERNS) {
            sanitized = pattern.matcher(sanitized).replaceAll("[REDACTED]");
        }
        return sanitized;
    }

    public static String redactAndTruncate(String value, int maxLength) {
        String sanitized = redact(value);
        if (sanitized == null) {
            return null;
        }
        return sanitized.length() <= maxLength ? sanitized : sanitized.substring(0, maxLength);
    }
}
