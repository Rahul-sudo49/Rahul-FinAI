package com.finai.controller;
import com.finai.service.DashboardService;import org.springframework.security.core.Authentication;import org.springframework.web.bind.annotation.*;import java.util.Map;
@RestController @RequestMapping("/api/dashboard") public class DashboardController {private final DashboardService service;public DashboardController(DashboardService s){service=s;}@GetMapping("/summary") public Map<String,Object> summary(Authentication a){return service.summary(Long.valueOf(a.getName()));}}
