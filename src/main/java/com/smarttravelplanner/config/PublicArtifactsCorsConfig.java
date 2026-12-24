package com.smarttravelplanner.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Enables cross-origin read-only access (GET, HEAD, OPTIONS) solely for public
 * Open Agentic Web discovery artifacts. Authenticated `/api/**` routes remain
 * protected by same-origin session cookies and CSRF checks.
 */
@Configuration
public class PublicArtifactsCorsConfig implements WebMvcConfigurer {

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        String[] publicPaths = {
                "/agent-manifest.json",
                "/links.json",
                "/tripgenie.network.json",
                "/peer-demo/**"
        };

        for (String path : publicPaths) {
            registry.addMapping(path)
                    .allowedOrigins("*")
                    .allowedMethods("GET", "HEAD", "OPTIONS")
                    .allowedHeaders("Accept", "Content-Type")
                    .allowCredentials(false)
                    .maxAge(3600);
        }
    }
}
