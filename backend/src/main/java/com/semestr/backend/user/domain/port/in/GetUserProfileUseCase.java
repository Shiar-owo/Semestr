package com.semestr.backend.user.domain.port.in;

import com.semestr.backend.user.domain.model.UserProfile;
import java.util.UUID;

public interface GetUserProfileUseCase {

    UserProfile getProfile(UUID userId);
}
