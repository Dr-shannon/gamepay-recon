package com.gamepay.recon.platform;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.gamepay.recon.platform.PlatformDtos.GenerateSettlementRequest;
import com.gamepay.recon.platform.PlatformDtos.PaymentCallbackRequest;
import com.gamepay.recon.platform.PlatformDtos.StartPaymentRequest;
import com.gamepay.recon.platform.PlatformDtos.UpdateTicketRequest;

@RestController
@RequestMapping("/api")
public class PlatformController {

    private final PlatformService service;

    public PlatformController(PlatformService service) {
        this.service = service;
    }

    @GetMapping("/channels")
    public List<Map<String, Object>> channels() {
        return service.channels();
    }

    @GetMapping("/dashboard/summary")
    public Map<String, Object> dashboard() {
        return service.dashboardSummary();
    }

    @GetMapping("/recharge-orders")
    public List<Map<String, Object>> orders(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false, defaultValue = "ALL") String status
    ) {
        return service.orders(keyword, status);
    }

    @PostMapping("/payments")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> startPayment(@Valid @RequestBody StartPaymentRequest request) {
        return service.startPayment(request);
    }

    @PostMapping("/payments/callback/{channelCode}")
    public Map<String, Object> callback(
            @PathVariable String channelCode,
            @Valid @RequestBody PaymentCallbackRequest request
    ) {
        return service.handleCallback(channelCode, request);
    }

    @GetMapping("/ledger")
    public List<Map<String, Object>> ledger(@RequestParam(required = false) String orderNo) {
        return service.ledger(orderNo);
    }

    @PostMapping("/settlements/generate")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> generateSettlement(@Valid @RequestBody GenerateSettlementRequest request) {
        return service.generateSettlement(request);
    }

    @GetMapping("/settlements")
    public List<Map<String, Object>> settlements() {
        return service.settlements();
    }

    @PostMapping(value = "/reconciliations/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> importStatement(
            @RequestPart("file") MultipartFile file,
            @RequestParam String channelCode,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate billDate
    ) {
        return service.importStatement(file, channelCode, billDate);
    }

    @GetMapping("/reconciliations")
    public List<Map<String, Object>> reconciliationBatches() {
        return service.reconciliationBatches();
    }

    @GetMapping("/difference-tickets")
    public List<Map<String, Object>> tickets(@RequestParam(required = false, defaultValue = "ALL") String status) {
        return service.tickets(status);
    }

    @PatchMapping("/difference-tickets/{ticketNo}")
    public Map<String, Object> updateTicket(
            @PathVariable String ticketNo,
            @Valid @RequestBody UpdateTicketRequest request
    ) {
        return service.updateTicket(ticketNo, request);
    }
}
