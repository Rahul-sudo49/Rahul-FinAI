package com.finai.controller;
import com.finai.dto.*;import com.finai.service.AssistantService;import jakarta.validation.Valid;import org.springframework.security.core.Authentication;import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/assistant") public class AssistantController {private final AssistantService service;public AssistantController(AssistantService s){service=s;}@PostMapping("/chat") public ChatResponse chat(@Valid @RequestBody ChatRequest r,Authentication a){return new ChatResponse(service.reply(r.message(),Long.valueOf(a.getName())));}}
