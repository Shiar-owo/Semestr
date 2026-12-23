package com.semestr.backend.activity.domain.port.in;

import com.semestr.backend.activity.domain.model.Activity;
import com.semestr.backend.activity.domain.model.CreateActivityCommand;

public interface CreateActivityUseCase {

    Activity createActivity(CreateActivityCommand command);
}
