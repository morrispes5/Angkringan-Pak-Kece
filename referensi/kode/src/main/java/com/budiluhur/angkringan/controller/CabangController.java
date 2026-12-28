package com.budiluhur.angkringan.controller;

import com.budiluhur.angkringan.dto.CabangRequest;
import com.budiluhur.angkringan.model.Cabang;
import com.budiluhur.angkringan.service.CabangService;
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
@RequestMapping("/api/cabang")
public class CabangController {

    private final CabangService service;

    public CabangController(CabangService service) {
        this.service = service;
    }

    @GetMapping
    public List<Cabang> findAll() {
        return service.findAll();
    }

    @GetMapping("/{kode}")
    public Cabang findOne(@PathVariable String kode) {
        return service.findByKode(kode);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Cabang create(@Valid @RequestBody CabangRequest request) {
        return service.create(request);
    }

    @PutMapping("/{kode}")
    public Cabang update(@PathVariable String kode, @Valid @RequestBody CabangRequest request) {
        return service.update(kode, request);
    }

    @DeleteMapping("/{kode}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String kode) {
        service.delete(kode);
    }
}
