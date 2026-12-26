package com.semestr.backend.shared.infrastructure.web;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.UUID;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.web.filter.OncePerRequestFilter;

public class RequestCorrelationLoggingFilter extends OncePerRequestFilter {

    public static final String REQUEST_ID_HEADER = "X-Request-Id";
    public static final String MDC_REQUEST_ID = "requestId";
    public static final String MDC_USER_ID = "userId";
    public static final String ATTR_USER_ID = "semestr.userId";

    private static final Logger log = LoggerFactory.getLogger(RequestCorrelationLoggingFilter.class);
    private static final Pattern SAFE_REQUEST_ID = Pattern.compile("^[a-zA-Z0-9._-]{1,64}$");

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String requestId = resolveRequestId(request.getHeader(REQUEST_ID_HEADER));
        long startNanos = System.nanoTime();

        MDC.put(MDC_REQUEST_ID, requestId);
        response.setHeader(REQUEST_ID_HEADER, requestId);

        try {
            filterChain.doFilter(request, response);
        } finally {
            try {
                Object userIdAttr = request.getAttribute(ATTR_USER_ID);
                if (userIdAttr instanceof String userId && !userId.isBlank()) {
                    MDC.put(MDC_USER_ID, userId);
                }

                String path = request.getRequestURI();
                if (!isHealthEndpoint(path)) {
                    String safePath = LogPathSanitizer.sanitize(path);
                    long durationMs = (System.nanoTime() - startNanos) / 1_000_000L;
                    int status = response.getStatus();
                    if (status >= 500) {
                        log.error("http_request method={} path={} status={} durationMs={}",
                                request.getMethod(), safePath, status, durationMs);
                    } else if (status >= 400) {
                        log.warn("http_request method={} path={} status={} durationMs={}",
                                request.getMethod(), safePath, status, durationMs);
                    } else {
                        log.info("http_request method={} path={} status={} durationMs={}",
                                request.getMethod(), safePath, status, durationMs);
                    }
                }
            } finally {
                MDC.remove(MDC_REQUEST_ID);
                MDC.remove(MDC_USER_ID);
            }
        }
    }

    private static String resolveRequestId(String incoming) {
        if (incoming != null && SAFE_REQUEST_ID.matcher(incoming.trim()).matches()) {
            return incoming.trim();
        }
        return UUID.randomUUID().toString();
    }

    private static boolean isHealthEndpoint(String path) {
        return "/actuator/health".equals(path) || (path != null && path.startsWith("/actuator/health/"));
    }
}
