package com.semestr.backend.auth.infrastructure.adapter.out.security;

import com.semestr.backend.auth.domain.model.GeneratedAccessToken;
import com.semestr.backend.auth.domain.port.out.AccessTokenGenerator;
import java.time.Clock;
import java.time.Instant;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Component;

@Component
class NimbusJwtAccessTokenGenerator implements AccessTokenGenerator {

    private final JwtEncoder jwtEncoder;
    private final Clock clock;
    private final String issuer;
    private final long accessTokenTtlSeconds;

    NimbusJwtAccessTokenGenerator(
            JwtEncoder jwtEncoder,
            Clock clock,
            @Value("${app.security.jwt.issuer:semestr-api}") String issuer,
            @Value("${app.security.jwt.access-token-ttl-seconds:900}") long accessTokenTtlSeconds
    ) {
        this.jwtEncoder = jwtEncoder;
        this.clock = clock;
        this.issuer = issuer;
        this.accessTokenTtlSeconds = accessTokenTtlSeconds;
    }

    @Override
    public GeneratedAccessToken generate(UUID userId, String email) {
        Instant now = Instant.now(clock);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(issuer)
                .subject(userId.toString())
                .issuedAt(now)
                .expiresAt(now.plusSeconds(accessTokenTtlSeconds))
                .id(UUID.randomUUID().toString())
                .claim("email", email)
                .build();

        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String tokenValue = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new GeneratedAccessToken(tokenValue, accessTokenTtlSeconds);
    }
}
