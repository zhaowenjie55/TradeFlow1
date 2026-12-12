package com.globalvibe.arbitrage.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.globalvibe.arbitrage.common.api.ApiResponse;
import com.globalvibe.arbitrage.domain.account.AccountService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@Configuration
public class AccountSecurityConfig {

    @Bean
    PasswordEncoder accountPasswordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    ApplicationRunner provisionAdmin(
            AccountService accounts,
            @Value("${TRADEFLOW_ADMIN_USERNAME:}") String username,
            @Value("${TRADEFLOW_ADMIN_PASSWORD:}") String password
    ) {
        return args -> {
            if (!username.isEmpty() || !password.isEmpty()) {
                accounts.provisionAdmin(username, password);
            }
        };
    }

    @Bean
    SecurityFilterChain applicationSecurity(HttpSecurity http, AccountService accounts, ObjectMapper mapper) throws Exception {
        return http
                .requestCache(cache -> cache.disable())
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.GET, "/api/auth/csrf", "/actuator/health").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login").permitAll()
                        .requestMatchers("/api/admin/**").access(activeAccount(accounts, true))
                        .anyRequest().access(activeAccount(accounts, false)))
                .formLogin(form -> form
                        .loginPage("/api/auth/login")
                        .loginProcessingUrl("/api/auth/login")
                        .successHandler((request, response, authentication) ->
                                json(mapper, response, 200, ApiResponse.success(true)))
                        .failureHandler((request, response, exception) ->
                                json(mapper, response, 401, ApiResponse.failure("INVALID_LOGIN", "用户名或密码错误。"))))
                .logout(logout -> logout
                        .logoutUrl("/api/auth/logout")
                        .deleteCookies("JSESSIONID")
                        .logoutSuccessHandler((request, response, authentication) ->
                                json(mapper, response, 200, ApiResponse.success(true))))
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint((request, response, exception) ->
                                json(mapper, response, 401, ApiResponse.failure("LOGIN_REQUIRED", "请先登录。")))
                        .accessDeniedHandler((request, response, exception) ->
                                json(mapper, response, 403, ApiResponse.failure("ACCESS_DENIED", "当前账号或请求无权执行操作。"))))
                .build();
    }

    private AuthorizationManager<RequestAuthorizationContext> activeAccount(AccountService accounts, boolean admin) {
        return (authentication, context) -> {
            var principal = authentication.get();
            if (principal == null || !principal.isAuthenticated() || principal instanceof AnonymousAuthenticationToken) {
                return new AuthorizationDecision(false);
            }
            return new AuthorizationDecision(accounts.find(Long.parseLong(principal.getName()))
                    .filter(account -> !admin || account.role().equals("ADMIN"))
                    .isPresent());
        };
    }

    private void json(ObjectMapper mapper, HttpServletResponse response, int status, ApiResponse<?> body) throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        mapper.writeValue(response.getOutputStream(), body);
    }
}
