package com.soil2spoon;

import java.nio.file.Files;
import java.nio.file.Path;

import io.github.cdimascio.dotenv.Dotenv;
import com.soil2spoon.config.CloudinaryProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties(CloudinaryProperties.class)
public class Soil2SpoonApplication {

    public static void main(String[] args) {
        loadDotEnvAsSystemProperties();
        SpringApplication.run(Soil2SpoonApplication.class, args);
    }

    private static void loadDotEnvAsSystemProperties() {
        Path cwd = Path.of("").toAbsolutePath();
        String dir = null;
        if (Files.isRegularFile(cwd.resolve(".env"))) {
            dir = cwd.toString();
        } else if (cwd.getParent() != null && Files.isRegularFile(cwd.getParent().resolve(".env"))) {
            dir = cwd.getParent().toString();
        }
        if (dir == null) {
            return;
        }
        Dotenv dotenv = Dotenv.configure()
                .directory(dir)
                .ignoreIfMalformed()
                .ignoreIfMissing()
                .load();
        dotenv.entries().forEach(e -> {
            String key = e.getKey();
            if (System.getenv(key) == null && System.getProperty(key) == null) {
                System.setProperty(key, e.getValue());
            }
        });
    }
}
