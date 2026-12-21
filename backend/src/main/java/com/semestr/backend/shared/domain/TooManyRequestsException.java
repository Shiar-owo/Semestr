package com.semestr.backend.shared.domain;

public class TooManyRequestsException extends DomainException {

    public TooManyRequestsException(String message) {
        super("TOO_MANY_REQUESTS", message);
    }
}
