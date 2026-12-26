package com.semestr.backend.activity.domain.port.in;

import com.semestr.backend.activity.domain.model.ActivityView;
import com.semestr.backend.activity.domain.model.CreateActivityCommand;

public interface CreateActivityUseCase {

    ActivityView createActivity(CreateActivityCommand command);
}
