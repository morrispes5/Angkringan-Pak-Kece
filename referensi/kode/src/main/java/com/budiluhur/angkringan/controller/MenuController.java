package com.budiluhur.angkringan.controller;

import com.budiluhur.angkringan.dto.MenuRequest;
import com.budiluhur.angkringan.model.Menu;
import com.budiluhur.angkringan.service.MenuService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/menu")
public class MenuController {

    private final MenuService service;

    public MenuController(MenuService service) {
        this.service = service;
    }

    @GetMapping
    public List<Menu> findAll() {
        return service.findAll();
    }

    @GetMapping("/kode-berikutnya")
    public Map<String, String> kodeBerikutnya() {
        return Map.of("kodeMenu", service.kodeBerikutnya());
    }

    @GetMapping("/{kode}")
    public Menu findOne(@PathVariable String kode) {
        return service.findByKode(kode);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Menu create(@Valid @RequestBody MenuRequest request) {
        return service.create(request);
    }

    @PutMapping("/{kode}")
    public Menu update(@PathVariable String kode, @Valid @RequestBody MenuRequest request) {
        return service.update(kode, request);
    }

    @DeleteMapping("/{kode}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String kode) {
        service.delete(kode);
    }
}
