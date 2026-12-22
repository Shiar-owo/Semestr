package com.semestr.backend.shared.infrastructure.web;

import jakarta.servlet.http.HttpServletRequest;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class ClientIpResolver {

    private static final String UNKNOWN_CLIENT = "unknown";
    private static final String HEADER_TRUE_CLIENT_IP = "True-Client-IP";
    private static final String HEADER_CF_CONNECTING_IP = "CF-Connecting-IP";
    private static final int MAX_IP_LENGTH = 64;

    private static final Pattern STRICT_IPV4_PATTERN = Pattern.compile(
            "^((25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\.){3}(25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)$"
    );
    private static final Pattern IPV6_CANDIDATE_PATTERN = Pattern.compile("^[0-9a-fA-F:.]{2,45}$");

    private final boolean trustedEdgeHeadersEnabled;

    public ClientIpResolver(
            @Value("${app.security.trusted-edge-headers-enabled:false}") boolean trustedEdgeHeadersEnabled
    ) {
        this.trustedEdgeHeadersEnabled = trustedEdgeHeadersEnabled;
    }

    public String resolve(HttpServletRequest request) {
        if (request == null) {
            return UNKNOWN_CLIENT;
        }

        if (trustedEdgeHeadersEnabled) {
            String trueClientIp = parseCanonicalIpLiteral(request.getHeader(HEADER_TRUE_CLIENT_IP));
            if (trueClientIp != null) {
                return trueClientIp;
            }
            String cfConnectingIp = parseCanonicalIpLiteral(request.getHeader(HEADER_CF_CONNECTING_IP));
            if (cfConnectingIp != null) {
                return cfConnectingIp;
            }
        }

        String remoteAddr = parseCanonicalIpLiteral(request.getRemoteAddr());
        return remoteAddr != null ? remoteAddr : UNKNOWN_CLIENT;
    }

    static String parseCanonicalIpLiteral(String raw) {
        if (raw == null) {
            return null;
        }
        String candidate = raw.trim();
        if (candidate.isEmpty() || candidate.length() > MAX_IP_LENGTH || hasDisallowedCharacters(candidate)) {
            return null;
        }

        String normalized = stripBracketsAndScope(candidate);
        if (normalized == null) {
            return null;
        }

        if (STRICT_IPV4_PATTERN.matcher(normalized).matches()) {
            return normalized;
        }
        return parseCanonicalIpv6(normalized);
    }

    private static boolean hasDisallowedCharacters(String value) {
        for (int i = 0; i < value.length(); i++) {
            char ch = value.charAt(i);
            if (ch == ',' || Character.isWhitespace(ch) || ch == '\r' || ch == '\n') {
                return true;
            }
        }
        return false;
    }

    private static String stripBracketsAndScope(String candidate) {
        String value = candidate;
        if (value.startsWith("[") && value.endsWith("]") && value.length() > 2) {
            value = value.substring(1, value.length() - 1);
        }
        int pct = value.indexOf('%');
        if (pct == 0) {
            return null;
        }
        return pct > 0 ? value.substring(0, pct) : value;
    }

    private static String parseCanonicalIpv6(String candidate) {
        if (candidate.indexOf(':') < 0 || !IPV6_CANDIDATE_PATTERN.matcher(candidate).matches()) {
            return null;
        }
        try {
            // Bracketed IPv6 literal forces numeric-only parsing in Java 21 without DNS lookup.
            return InetAddress.getByName("[" + candidate + "]").getHostAddress().toLowerCase(Locale.ROOT);
        } catch (UnknownHostException ex) {
            return null;
        }
    }
}
