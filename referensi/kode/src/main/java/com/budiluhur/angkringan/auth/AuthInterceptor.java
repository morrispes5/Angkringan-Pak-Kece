package com.budiluhur.angkringan.auth;

import com.budiluhur.angkringan.service.AdminService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.nio.charset.StandardCharsets;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * Menjaga semua endpoint /api/** agar hanya bisa diakses admin yang sudah login.
 * Username admin yang login disimpan di session, lalu diteruskan ke controller lewat request attribute.
 */
@Component
public class AuthInterceptor implements HandlerInterceptor {

    public static final String SESSION_USERNAME = "username";
    public static final String REQUEST_USERNAME = "username";

    private final AdminService adminService;

    public AuthInterceptor(AdminService adminService) {
        this.adminService = adminService;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        HttpSession session = request.getSession(false);
        Object username = session == null ? null : session.getAttribute(SESSION_USERNAME);

        if (username instanceof String u && adminService.exists(u)) {
            request.setAttribute(REQUEST_USERNAME, u);
            return true;
        }

        if (session != null) {
            session.invalidate();
        }
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write("{\"pesan\":\"Sesi berakhir. Silakan login terlebih dahulu.\"}");
        return false;
    }
}
