package com.bbps.config;

import com.zaxxer.hikari.HikariConfig;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;

class DatabaseUrlConfigTest {

    @Test
    void parsesSupabaseUriAndPreservesSslOptionsAndPasswordColons() {
        DatabaseUrlConfig databaseUrlConfig = new DatabaseUrlConfig();
        ReflectionTestUtils.setField(databaseUrlConfig, "rawUrl",
                "postgresql://postgres.project-ref:part%3Asecret@pooler.supabase.com:5432/postgres?sslmode=require");
        ReflectionTestUtils.setField(databaseUrlConfig, "defaultUsername", "fallback-user");
        ReflectionTestUtils.setField(databaseUrlConfig, "defaultPassword", "fallback-password");

        HikariConfig config = databaseUrlConfig.createHikariConfig();

        assertEquals("jdbc:postgresql://pooler.supabase.com:5432/postgres?sslmode=require",
                config.getJdbcUrl());
        assertEquals("postgres.project-ref", config.getUsername());
        assertEquals("part:secret", config.getPassword());
    }

    @Test
    void leavesJdbcUrlAndSeparateCredentialsUnchanged() {
        DatabaseUrlConfig databaseUrlConfig = new DatabaseUrlConfig();
        ReflectionTestUtils.setField(databaseUrlConfig, "rawUrl",
                "jdbc:postgresql://localhost:5432/bbps_db");
        ReflectionTestUtils.setField(databaseUrlConfig, "defaultUsername", "bbps-user");
        ReflectionTestUtils.setField(databaseUrlConfig, "defaultPassword", "bbps-password");

        HikariConfig config = databaseUrlConfig.createHikariConfig();

        assertEquals("jdbc:postgresql://localhost:5432/bbps_db", config.getJdbcUrl());
        assertEquals("bbps-user", config.getUsername());
        assertEquals("bbps-password", config.getPassword());
    }
}
