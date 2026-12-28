package com.budiluhur.angkringan.controller;

import com.budiluhur.angkringan.auth.AuthInterceptor;
import com.budiluhur.angkringan.dto.AdminRequest;
import com.budiluhur.angkringan.model.Admin;
import com.budiluhur.angkringan.service.AdminService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService service;

    public AdminController(AdminService service) {
        this.service = service;
    }

    @GetMapping
    public List<Admin> findAll() {
        return service.findAll();
    }

    @GetMapping("/{username}")
    public Admin findOne(@PathVariable String username) {
        return service.findByUsername(username);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Admin create(@Valid @RequestBody AdminRequest request) {
        return service.create(request);
    }

    @PutMapping("/{username}")
    public Admin update(@PathVariable String username, @Valid @RequestBody AdminRequest request) {
        return service.update(username, request);
    }

    @DeleteMapping("/{username}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String username,
                       @RequestAttribute(AuthInterceptor.REQUEST_USERNAME) String usernameLogin) {
        service.delete(username, usernameLogin);
    }
}
