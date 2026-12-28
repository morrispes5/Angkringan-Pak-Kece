package com.budiluhur.angkringan.controller;

import com.budiluhur.angkringan.dto.KategoriRequest;
import com.budiluhur.angkringan.model.KategoriMenu;
import com.budiluhur.angkringan.service.KategoriMenuService;
import jakarta.validation.Valid;
import java.util.List;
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
@RequestMapping("/api/kategori")
public class KategoriMenuController {

    private final KategoriMenuService service;

    public KategoriMenuController(KategoriMenuService service) {
        this.service = service;
    }

    @GetMapping
    public List<KategoriMenu> findAll() {
        return service.findAll();
    }

    @GetMapping("/{nama}")
    public KategoriMenu findByNama(@PathVariable String nama) {
        return service.findByNama(nama);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public KategoriMenu create(@Valid @RequestBody KategoriRequest request) {
        return service.create(request);
    }

    @PutMapping("/{nama}")
    public KategoriMenu update(@PathVariable String nama, @Valid @RequestBody KategoriRequest request) {
        return service.update(nama, request);
    }

    @DeleteMapping("/{nama}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String nama) {
        service.delete(nama);
    }
}
