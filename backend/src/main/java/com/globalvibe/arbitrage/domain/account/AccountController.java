package com.globalvibe.arbitrage.domain.account;

import com.globalvibe.arbitrage.common.api.ApiResponse;
import com.globalvibe.arbitrage.domain.account.AccountService.Account;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.util.List;

@RestController
public class AccountController {

    public record CreateAccount(
            @NotBlank @Pattern(regexp = "[a-z0-9_]{3,32}", message = "用户名须为 3–32 位小写字母、数字或下划线。") String username,
            @NotBlank @Size(max = 60) String displayName,
            @NotBlank @Size(min = 8, max = 72) String password
    ) {}

    public record RenameAccount(@NotBlank @Size(max = 60) String displayName) {}
    public record CsrfView(String headerName, String token) {}

    private final AccountService accounts;

    public AccountController(AccountService accounts) {
        this.accounts = accounts;
    }

    @GetMapping("/api/auth/csrf")
    public ApiResponse<CsrfView> csrf(CsrfToken token) {
        return ApiResponse.success(new CsrfView(token.getHeaderName(), token.getToken()));
    }

    @GetMapping("/api/auth/me")
    public ApiResponse<Account> me(Principal principal) {
        return ApiResponse.success(accounts.find(Long.parseLong(principal.getName()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN)));
    }

    @PostMapping({"/api/auth/register", "/api/admin/accounts"})
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Account> create(@Valid @RequestBody CreateAccount input) {
        return ApiResponse.success(accounts.createUser(input.username(), input.displayName(), input.password()));
    }

    @GetMapping("/api/admin/accounts")
    public ApiResponse<List<Account>> list() {
        return ApiResponse.success(accounts.list());
    }

    @PutMapping("/api/admin/accounts/{id}")
    public ResponseEntity<ApiResponse<Account>> rename(@PathVariable long id, @Valid @RequestBody RenameAccount input) {
        return accounts.renameUser(id, input.displayName())
                .map(account -> ResponseEntity.ok(ApiResponse.success(account)))
                .orElseGet(() -> ResponseEntity.status(404)
                        .body(ApiResponse.failure("ACCOUNT_NOT_FOUND", "找不到可修改的普通账号。")));
    }

    @DeleteMapping("/api/admin/accounts/{id}")
    public ResponseEntity<ApiResponse<Boolean>> delete(@PathVariable long id) {
        return accounts.deleteUser(id)
                ? ResponseEntity.ok(ApiResponse.success(true))
                : ResponseEntity.status(404).body(ApiResponse.failure("ACCOUNT_NOT_FOUND", "找不到可删除的普通账号。"));
    }

    @ExceptionHandler(DuplicateKeyException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public ApiResponse<Void> duplicate() {
        return ApiResponse.failure("USERNAME_EXISTS", "该用户名已存在。");
    }
}
