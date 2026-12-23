package com.semestr.backend.activity.domain.port.in;

import com.semestr.backend.activity.domain.model.Activity;
import com.semestr.backend.activity.domain.model.UpdateActivityCommand;

public interface UpdateActivityUseCase {

    Activity updateActivity(UpdateActivityCommand command);
}
