package com.budiluhur.angkringan.controller;

import com.budiluhur.angkringan.auth.AuthInterceptor;
import com.budiluhur.angkringan.dto.LoginRequest;
import com.budiluhur.angkringan.model.Admin;
import com.budiluhur.angkringan.service.AdminService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AdminService adminService;

    public AuthController(AdminService adminService) {
        this.adminService = adminService;
    }

    @PostMapping("/login")
    public Admin login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest) {
        Admin admin = adminService.authenticate(request);
        HttpSession session = httpRequest.getSession(true);
        // Ganti id session setelah login agar session lama tidak bisa dipakai ulang (session fixation).
        httpRequest.changeSessionId();
        session.setAttribute(AuthInterceptor.SESSION_USERNAME, admin.username());
        return admin;
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest httpRequest) {
        HttpSession session = httpRequest.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }

    @GetMapping("/me")
    public Admin me(@RequestAttribute(AuthInterceptor.REQUEST_USERNAME) String username) {
        return adminService.findByUsername(username);
    }
}
