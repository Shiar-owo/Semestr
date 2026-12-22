package com.semestr.backend.auth.infrastructure.adapter.out.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class HmacClientIdentifierHasherTest {

    private static final String SECRET = "test-audit-secret-key-minimum-16";

    @Test
    void computesDeterministic12CharHexHashWithNormalizationAndSecretSeparation() {
        HmacClientIdentifierHasher hasher = new HmacClientIdentifierHasher(SECRET);
        HmacClientIdentifierHasher otherSecretHasher = new HmacClientIdentifierHasher("different-audit-secret-key-123");

        String hash1 = hasher.hashClientKey("203.0.113.10");
        String hash2 = hasher.hashClientKey("  203.0.113.10  ");
        String otherIpHash = hasher.hashClientKey("203.0.113.11");
        String otherSecretHash = otherSecretHasher.hashClientKey("203.0.113.10");

        assertThat(hash1)
                .matches("^[0-9a-f]{12}$")
                .isEqualTo(hash2)
                .isNotEqualTo(otherIpHash)
                .isNotEqualTo(otherSecretHash);

        assertThat(hasher.hashClientKey("2001:DB8::1"))
                .isEqualTo(hasher.hashClientKey("2001:db8::1"));
    }

    @Test
    void returnsUnknownForNullBlankOrUnknownClientKey() {
        HmacClientIdentifierHasher hasher = new HmacClientIdentifierHasher(SECRET);

        assertThat(hasher.hashClientKey(null)).isEqualTo("unknown");
        assertThat(hasher.hashClientKey("")).isEqualTo("unknown");
        assertThat(hasher.hashClientKey("   ")).isEqualTo("unknown");
        assertThat(hasher.hashClientKey("unknown")).isEqualTo("unknown");
        assertThat(hasher.hashClientKey(" UNKNOWN ")).isEqualTo("unknown");
    }

    @Test
    void rejectsNullBlankOrShortSecret() {
        assertThatThrownBy(() -> new HmacClientIdentifierHasher(null))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new HmacClientIdentifierHasher("               "))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new HmacClientIdentifierHasher("too-short"))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
