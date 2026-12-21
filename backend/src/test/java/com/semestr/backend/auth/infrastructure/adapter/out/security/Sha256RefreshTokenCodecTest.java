package com.semestr.backend.auth.infrastructure.adapter.out.security;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class Sha256RefreshTokenCodecTest {

    private final Sha256RefreshTokenCodec codec = new Sha256RefreshTokenCodec();

    @Test
    void generatesUniqueOpaqueTokensAndDeterministicSha256Hashes() {
        String token1 = codec.generateOpaqueToken();
        String token2 = codec.generateOpaqueToken();

        assertThat(token1).isNotBlank().hasSizeGreaterThanOrEqualTo(43);
        assertThat(token2).isNotBlank().isNotEqualTo(token1);

        String hash1a = codec.hashToken(token1);
        String hash1b = codec.hashToken(token1);
        String hash2 = codec.hashToken(token2);

        assertThat(hash1a).hasSize(64).isEqualTo(hash1b);
        assertThat(hash2).hasSize(64).isNotEqualTo(hash1a);
    }
}
