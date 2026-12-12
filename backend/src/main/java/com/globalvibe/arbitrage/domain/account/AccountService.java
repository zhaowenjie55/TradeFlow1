package com.globalvibe.arbitrage.domain.account;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

@Service
public class AccountService implements UserDetailsService {

    public record Account(long id, String username, String displayName, String role) {}

    private static final Pattern USERNAME = Pattern.compile("[a-z0-9_]{3,32}");
    private static final RowMapper<Account> ACCOUNT = (rs, row) ->
            new Account(rs.getLong("id"), rs.getString("username"), rs.getString("display_name"), rs.getString("role"));
    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwords;

    public AccountService(JdbcTemplate jdbc, PasswordEncoder passwords) {
        this.jdbc = jdbc;
        this.passwords = passwords;
    }

    @Override
    public UserDetails loadUserByUsername(String username) {
        return jdbc.query("SELECT id, password_hash, role FROM gv_account WHERE username = ?",
                        (rs, row) -> User.withUsername(Long.toString(rs.getLong("id")))
                                .password(rs.getString("password_hash"))
                                .roles(rs.getString("role")).build(), username)
                .stream().findFirst()
                .orElseThrow(() -> new UsernameNotFoundException("Account not found"));
    }

    public Optional<Account> find(long id) {
        return jdbc.query("SELECT id, username, display_name, role FROM gv_account WHERE id = ?", ACCOUNT, id)
                .stream().findFirst();
    }

    public List<Account> list() {
        return jdbc.query("SELECT id, username, display_name, role FROM gv_account ORDER BY id DESC", ACCOUNT);
    }

    public Account createUser(String username, String displayName, String password) {
        return jdbc.queryForObject("""
                INSERT INTO gv_account (username, display_name, password_hash, role)
                VALUES (?, ?, ?, 'USER') RETURNING id, username, display_name, role
                """, ACCOUNT, username, displayName.strip(), hash(password));
    }

    public Optional<Account> renameUser(long id, String displayName) {
        return jdbc.query("""
                UPDATE gv_account SET display_name = ? WHERE id = ? AND role = 'USER'
                RETURNING id, username, display_name, role
                """, ACCOUNT, displayName.strip(), id).stream().findFirst();
    }

    public boolean deleteUser(long id) {
        return jdbc.update("DELETE FROM gv_account WHERE id = ? AND role = 'USER'", id) == 1;
    }

    public void provisionAdmin(String username, String password) {
        if (!USERNAME.matcher(username).matches()) {
            throw new IllegalArgumentException("管理员用户名须为 3–32 位小写字母、数字或下划线。");
        }
        jdbc.update("""
                INSERT INTO gv_account (username, display_name, password_hash, role)
                VALUES (?, '系统管理员', ?, 'ADMIN') ON CONFLICT (username) DO NOTHING
                """, username, hash(password));
        if (!loadUserByUsername(username).getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"))) {
            throw new IllegalStateException("管理员用户名已被普通账号使用。");
        }
    }

    private String hash(String password) {
        if (password.isBlank() || password.length() < 8 || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("密码至少 8 个字符，UTF-8 编码后最多 72 字节。");
        }
        return passwords.encode(password);
    }
}
