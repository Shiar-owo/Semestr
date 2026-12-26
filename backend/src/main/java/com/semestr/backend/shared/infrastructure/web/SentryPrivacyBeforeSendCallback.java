package com.semestr.backend.shared.infrastructure.web;

import com.semestr.backend.shared.domain.DomainException;
import io.sentry.Breadcrumb;
import io.sentry.Hint;
import io.sentry.SentryEvent;
import io.sentry.SentryOptions;
import io.sentry.protocol.Request;
import jakarta.validation.ConstraintViolationException;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.slf4j.MDC;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Component;
import org.springframework.web.ErrorResponseException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@Component
public class SentryPrivacyBeforeSendCallback implements SentryOptions.BeforeSendCallback {

    private static final Set<String> SENSITIVE_HEADERS = Set.of(
            "authorization",
            "cookie",
            "set-cookie",
            "x-api-key"
    );

    @Override
    public SentryEvent execute(SentryEvent event, Hint hint) {
        if (shouldDropExpectedClientError(event)) {
            return null;
        }

        // Nunca enviar PII de usuario (AGENTS.md #8, RNF-21).
        event.setUser(null);

        String requestId = MDC.get(RequestCorrelationLoggingFilter.MDC_REQUEST_ID);
        if (requestId != null && !requestId.isBlank()) {
            event.setTag(RequestCorrelationLoggingFilter.MDC_REQUEST_ID, requestId);
        }
        String userId = MDC.get(RequestCorrelationLoggingFilter.MDC_USER_ID);
        if (userId != null && !userId.isBlank()) {
            event.setTag(RequestCorrelationLoggingFilter.MDC_USER_ID, userId);
        }

        scrubRequest(event.getRequest());

        if (event.getTransaction() != null) {
            event.setTransaction(LogPathSanitizer.sanitizeUrl(event.getTransaction()));
        }

        scrubBreadcrumbs(event.getBreadcrumbs());
        return event;
    }

    private static boolean shouldDropExpectedClientError(SentryEvent event) {
        Throwable throwable = event.getThrowable();
        while (throwable != null) {
            if (isExpectedClientThrowable(throwable)) {
                return true;
            }
            Throwable cause = throwable.getCause();
            if (cause == throwable) {
                break;
            }
            throwable = cause;
        }
        return false;
    }

    private static boolean isExpectedClientThrowable(Throwable throwable) {
        if (throwable instanceof DomainException
                || throwable instanceof MethodArgumentNotValidException
                || throwable instanceof ConstraintViolationException
                || throwable instanceof AuthenticationException
                || throwable instanceof AccessDeniedException
                || throwable instanceof HttpMessageNotReadableException
                || throwable instanceof MethodArgumentTypeMismatchException) {
            return true;
        }
        if (throwable instanceof ErrorResponseException errorResponse) {
            return errorResponse.getStatusCode().is4xxClientError();
        }
        return false;
    }

    private static void scrubRequest(Request request) {
        if (request == null) {
            return;
        }
        request.setUrl(LogPathSanitizer.sanitizeUrl(request.getUrl()));
        request.setQueryString(null);
        request.setData(null);
        request.setCookies(null);

        Map<String, String> headers = request.getHeaders();
        if (headers != null && !headers.isEmpty()) {
            Map<String, String> sanitizedHeaders = new HashMap<>(headers);
            Iterator<Map.Entry<String, String>> iterator = sanitizedHeaders.entrySet().iterator();
            while (iterator.hasNext()) {
                String headerName = iterator.next().getKey();
                if (headerName != null && SENSITIVE_HEADERS.contains(headerName.toLowerCase(Locale.ROOT))) {
                    iterator.remove();
                }
            }
            request.setHeaders(sanitizedHeaders);
        }
    }

    private static void scrubBreadcrumbs(List<Breadcrumb> breadcrumbs) {
        if (breadcrumbs == null || breadcrumbs.isEmpty()) {
            return;
        }
        for (Breadcrumb breadcrumb : breadcrumbs) {
            if (breadcrumb == null) {
                continue;
            }
            if (breadcrumb.getMessage() != null) {
                breadcrumb.setMessage(LogPathSanitizer.sanitizeUrl(breadcrumb.getMessage()));
            }
            Map<String, Object> data = breadcrumb.getData();
            if (data != null && !data.isEmpty()) {
                for (Map.Entry<String, Object> entry : data.entrySet()) {
                    if (entry.getValue() instanceof String strValue) {
                        String sanitized = LogPathSanitizer.sanitizeUrl(strValue);
                        if (!strValue.equals(sanitized)) {
                            breadcrumb.setData(entry.getKey(), sanitized);
                        }
                    }
                }
            }
        }
    }
}
