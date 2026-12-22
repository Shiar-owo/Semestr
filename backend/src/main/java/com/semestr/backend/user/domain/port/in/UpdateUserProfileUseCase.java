package com.semestr.backend.user.domain.port.in;

import com.semestr.backend.user.domain.model.UpdateUserProfileCommand;
import com.semestr.backend.user.domain.model.UserProfile;

public interface UpdateUserProfileUseCase {

    UserProfile updateProfile(UpdateUserProfileCommand command);
}
