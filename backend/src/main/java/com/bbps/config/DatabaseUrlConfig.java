package com.bbps.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

import javax.sql.DataSource;
import java.net.URI;
import java.net.URISyntaxException;

@Configuration
public class DatabaseUrlConfig {

    @Value("${spring.datasource.url:jdbc:postgresql://127.0.0.1:5432/bbps_db}")
    private String rawUrl;

    @Value("${spring.datasource.username:postgres}")
    private String defaultUsername;

    @Value("${spring.datasource.password:postgres}")
    private String defaultPassword;

    @Bean
    @Primary
    public DataSource dataSource() {
        return new HikariDataSource(createHikariConfig());
    }

    HikariConfig createHikariConfig() {
        HikariConfig config = new HikariConfig();

        if (rawUrl != null && (rawUrl.startsWith("postgres://") || rawUrl.startsWith("postgresql://"))) {
            configurePostgresUri(config);
        } else {
            config.setJdbcUrl(rawUrl);
            config.setUsername(defaultUsername);
            config.setPassword(defaultPassword);
        }

        config.setDriverClassName("org.postgresql.Driver");
        config.setMaximumPoolSize(10);
        config.setMinimumIdle(2);
        return config;
    }

    private void configurePostgresUri(HikariConfig config) {
        try {
            URI uri = new URI(rawUrl);
            String host = uri.getHost();
            if (host == null) {
                throw new IllegalArgumentException("PostgreSQL connection URI must include a host");
            }

            int port = uri.getPort() > 0 ? uri.getPort() : 5432;
            String jdbcUrl = "jdbc:postgresql://" + host + ":" + port + uri.getRawPath();
            if (uri.getRawQuery() != null) {
                jdbcUrl += "?" + uri.getRawQuery();
            }
            config.setJdbcUrl(jdbcUrl);

            String userInfo = uri.getUserInfo();
            if (userInfo != null) {
                int separator = userInfo.indexOf(':');
                config.setUsername(separator >= 0 ? userInfo.substring(0, separator) : userInfo);
                if (separator >= 0) {
                    config.setPassword(userInfo.substring(separator + 1));
                } else {
                    config.setPassword(defaultPassword);
                }
            } else {
                config.setUsername(defaultUsername);
                config.setPassword(defaultPassword);
            }
        } catch (URISyntaxException | IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid PostgreSQL connection URI configured", e);
        }
    }
}
