package com.semestr.backend.activity.api;

import java.util.List;
import java.util.UUID;

public interface CalendarActivitiesPort {

    /**
     * Devuelve todas las actividades pendientes no eliminadas del usuario
     * (incluidas las atrasadas y las de cursos archivados) para el feed ICS (RN-12).
     */
    List<CalendarActivityView> findAllPendingForCalendar(UUID userId);
}
