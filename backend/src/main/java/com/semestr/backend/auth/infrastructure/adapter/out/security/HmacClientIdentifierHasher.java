package com.semestr.backend.auth.infrastructure.adapter.out.security;

import com.semestr.backend.auth.domain.port.out.ClientIdentifierHasher;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Locale;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
class HmacClientIdentifierHasher implements ClientIdentifierHasher {

    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final String DOMAIN_SEPARATION_LABEL = "semestr-audit-client-ip-v1";
    private static final String UNKNOWN_CLIENT = "unknown";
    private static final int MIN_SECRET_LENGTH = 16;
    private static final int TRUNCATED_BYTES = 6;
    private static final HexFormat HEX_FORMAT = HexFormat.of();

    private final SecretKeySpec derivedKey;

    HmacClientIdentifierHasher(
            @Value("${app.security.audit-hash-secret:${app.security.jwt.secret}}") String secret
    ) {
        if (secret == null || secret.trim().length() < MIN_SECRET_LENGTH) {
            throw new IllegalArgumentException("Audit hash secret must be at least 16 characters");
        }
        SecretKeySpec rootKey = new SecretKeySpec(secret.trim().getBytes(StandardCharsets.UTF_8), HMAC_ALGORITHM);
        byte[] derivedKeyBytes = computeHmac(rootKey, DOMAIN_SEPARATION_LABEL);
        this.derivedKey = new SecretKeySpec(derivedKeyBytes, HMAC_ALGORITHM);
    }

    @Override
    public String hashClientKey(String clientKey) {
        if (clientKey == null || clientKey.isBlank()) {
            return UNKNOWN_CLIENT;
        }
        String normalized = clientKey.trim().toLowerCase(Locale.ROOT);
        if (UNKNOWN_CLIENT.equals(normalized)) {
            return UNKNOWN_CLIENT;
        }
        byte[] mac = computeHmac(derivedKey, normalized);
        return HEX_FORMAT.formatHex(mac, 0, TRUNCATED_BYTES);
    }

    private static byte[] computeHmac(SecretKeySpec key, String value) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(key);
            return mac.doFinal(value.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException | InvalidKeyException ex) {
            throw new IllegalStateException("Unable to compute HMAC-SHA256", ex);
        }
    }
}
