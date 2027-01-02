/// Enums de dominio con paridad 1:1 con `web/src/lib/api/types.ts` y `/api/v1`.
enum ActivityType {
  tarea('TAREA'),
  examen('EXAMEN'),
  proyecto('PROYECTO'),
  exposicion('EXPOSICION'),
  otro('OTRO');

  const ActivityType(this.apiValue);
  final String apiValue;

  static ActivityType? fromApi(String? value) {
    if (value == null) return null;
    for (final item in ActivityType.values) {
      if (item.apiValue == value) return item;
    }
    return null;
  }
}

enum ActivityPriority {
  baja('BAJA'),
  media('MEDIA'),
  alta('ALTA');

  const ActivityPriority(this.apiValue);
  final String apiValue;

  static ActivityPriority? fromApi(String? value) {
    if (value == null) return null;
    for (final item in ActivityPriority.values) {
      if (item.apiValue == value) return item;
    }
    return null;
  }
}

enum ActivityStatus {
  pendiente('PENDIENTE'),
  completada('COMPLETADA');

  const ActivityStatus(this.apiValue);
  final String apiValue;

  static ActivityStatus? fromApi(String? value) {
    if (value == null) return null;
    for (final item in ActivityStatus.values) {
      if (item.apiValue == value) return item;
    }
    return null;
  }
}

enum EducationLevel {
  universidad('UNIVERSIDAD'),
  instituto('INSTITUTO'),
  maestria('MAESTRIA'),
  doctorado('DOCTORADO'),
  otro('OTRO');

  const EducationLevel(this.apiValue);
  final String apiValue;

  static EducationLevel? fromApi(String? value) {
    if (value == null) return null;
    for (final item in EducationLevel.values) {
      if (item.apiValue == value) return item;
    }
    return null;
  }
}

enum CourseActivityDeletionAction {
  unlink('UNLINK'),
  delete('DELETE');

  const CourseActivityDeletionAction(this.apiValue);
  final String apiValue;
}
