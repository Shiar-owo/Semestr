package com.semestr.backend.auth.domain.port.out;

public interface RefreshTokenCodec {

    String generateOpaqueToken();

    String hashToken(String rawToken);
}
