package com.budiluhur.angkringan.controller;

import com.budiluhur.angkringan.auth.AuthInterceptor;
import com.budiluhur.angkringan.dto.CatatanHarian;
import com.budiluhur.angkringan.dto.CatatanHarianRequest;
import com.budiluhur.angkringan.service.CabangService;
import com.budiluhur.angkringan.service.HarianService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Catat Harian. Cabang yang aktif dikirim lewat header X-Cabang. */
@RestController
@RequestMapping("/api/harian")
public class HarianController {

    public static final String HEADER_CABANG = "X-Cabang";

    private final HarianService service;
    private final CabangService cabangService;

    public HarianController(HarianService service, CabangService cabangService) {
        this.service = service;
        this.cabangService = cabangService;
    }

    @GetMapping
    public CatatanHarian ambil(@RequestHeader(value = HEADER_CABANG, required = false) String cabang,
                               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate tanggal) {
        return service.ambil(cabangService.aktif(cabang), tanggal == null ? LocalDate.now() : tanggal);
    }

    /** Simpan catatan satu hari. Kalau tanggal itu sudah dicatat, isinya diganti. */
    @PutMapping
    public CatatanHarian simpan(@RequestHeader(value = HEADER_CABANG, required = false) String cabang,
                                @Valid @RequestBody CatatanHarianRequest request,
                                @RequestAttribute(AuthInterceptor.REQUEST_USERNAME) String username) {
        return service.simpan(cabangService.aktif(cabang), request, username);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void hapus(@RequestHeader(value = HEADER_CABANG, required = false) String cabang,
                      @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate tanggal) {
        service.hapus(cabangService.aktif(cabang), tanggal);
    }
}
