package com.semestr.backend.shared.infrastructure.security;

import com.semestr.backend.shared.infrastructure.web.RequestCorrelationLoggingFilter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.slf4j.MDC;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.filter.OncePerRequestFilter;

public class UserMdcEnrichmentFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof Jwt jwt && jwt.getSubject() != null) {
            String userId = jwt.getSubject();
            MDC.put(RequestCorrelationLoggingFilter.MDC_USER_ID, userId);
            request.setAttribute(RequestCorrelationLoggingFilter.ATTR_USER_ID, userId);
        }
        filterChain.doFilter(request, response);
    }
}
