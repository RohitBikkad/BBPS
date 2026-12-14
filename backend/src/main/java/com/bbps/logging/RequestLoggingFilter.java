package com.bbps.logging;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;

/**
 * Populates SLF4J MDC fields (requestId, clientIp, method, path, status, durationMs)
 * for every HTTP request and emits structured access logs for Grafana/Loki.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class RequestLoggingFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(RequestLoggingFilter.class);
    private static final String REQUEST_ID_HEADER = "X-Request-Id";

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        long startTime = System.currentTimeMillis();
        String requestId = resolveRequestId(request);
        String clientIp = resolveClientIp(request);
        String method = request.getMethod();
        String path = request.getRequestURI();

        MDC.put("requestId", requestId);
        MDC.put("clientIp", clientIp);
        MDC.put("method", method);
        MDC.put("path", path);
        response.setHeader(REQUEST_ID_HEADER, requestId);

        try {
            filterChain.doFilter(request, response);
        } finally {
            long durationMs = System.currentTimeMillis() - startTime;
            int status = response.getStatus();
            MDC.put("status", String.valueOf(status));
            MDC.put("durationMs", String.valueOf(durationMs));

            try {
                if (isHealthCheck(path) && status < 400) {
                    log.debug("HTTP {} {} -> {} ({} ms)", method, path, status, durationMs);
                } else if (status >= 500) {
                    log.error("HTTP {} {} -> {} ({} ms)", method, path, status, durationMs);
                } else if (status >= 400) {
                    log.warn("HTTP {} {} -> {} ({} ms)", method, path, status, durationMs);
                } else {
                    log.info("HTTP {} {} -> {} ({} ms)", method, path, status, durationMs);
                }
            } finally {
                MDC.clear();
            }
        }
    }

    private String resolveRequestId(HttpServletRequest request) {
        String incoming = request.getHeader(REQUEST_ID_HEADER);
        if (StringUtils.hasText(incoming) && incoming.length() <= 64 && incoming.matches("[A-Za-z0-9\\-_]+")) {
            return incoming;
        }
        return UUID.randomUUID().toString().replace("-", "").substring(0, 12);
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (StringUtils.hasText(forwarded)) {
            int commaIdx = forwarded.indexOf(',');
            return (commaIdx > 0 ? forwarded.substring(0, commaIdx) : forwarded).trim();
        }
        String realIp = request.getHeader("X-Real-IP");
        if (StringUtils.hasText(realIp)) {
            return realIp.trim();
        }
        return request.getRemoteAddr();
    }

    private boolean isHealthCheck(String path) {
        return "/".equals(path)
                || "/actuator/health".equals(path)
                || path.startsWith("/actuator/health/")
                || "/api/auth/ping".equals(path);
    }
}

