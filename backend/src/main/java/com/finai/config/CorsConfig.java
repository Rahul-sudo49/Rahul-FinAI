package com.finai.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class CorsConfig implements WebMvcConfigurer {

    @Value("${app.cors.allowed-origin:http://localhost:5173}")
    private String frontendOrigin;

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOriginPatterns(
                    frontendOrigin,
                    "http://localhost:*",
                    "http://127.0.0.1:*"
                )
                .allowedMethods(
                    "GET", "POST", "PUT", "PATCH",
                    "DELETE", "OPTIONS"
                )
                .allowedHeaders("*")
                .allowCredentials(false);
    }
}