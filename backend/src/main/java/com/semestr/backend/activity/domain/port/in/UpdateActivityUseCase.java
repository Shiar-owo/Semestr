package com.semestr.backend.activity.domain.port.in;

import com.semestr.backend.activity.domain.model.ActivityView;
import com.semestr.backend.activity.domain.model.UpdateActivityCommand;

public interface UpdateActivityUseCase {

    ActivityView updateActivity(UpdateActivityCommand command);
}
