package com.semestr.backend.auth.domain.port.out;

public interface ClientIdentifierHasher {

    String hashClientKey(String clientKey);
}
