import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:semestr_mobile/core/models/domain_enums.dart';

/// Capa encapsulada de filtros de Agenda (§8) con soporte para evolución R2–R6
/// (`period_id`, `program_id`, `project_id`, `context`).
@immutable
class AgendaFilters {
  const AgendaFilters({
    this.courseId,
    this.type,
    this.status,
    this.overdue,
    this.priority,
    this.from,
    this.to,
    this.q,
    this.page,
    this.size,
    this.sort,
    // Hooks de evolución R2–R6 (§8)
    this.periodId,
    this.programId,
    this.projectId,
    this.context,
  });

  final String? courseId;
  final ActivityType? type;
  final ActivityStatus? status;
  final bool? overdue;
  final ActivityPriority? priority;
  final String? from;
  final String? to;
  final String? q;
  final int? page;
  final int? size;
  final String? sort;

  // Hooks de evolución R2–R6 (§8)
  final String? periodId;
  final String? programId;
  final String? projectId;
  final String? context;

  /// Serializa omitiendo parámetros nulos o vacíos (`sin parámetro = sin filtro`).
  Map<String, dynamic> toQueryParameters() {
    final params = <String, dynamic>{};

    void putString(String key, String? value) {
      if (value != null && value.trim().isNotEmpty) {
        params[key] = value.trim();
      }
    }

    putString('course_id', courseId);
    if (type != null) params['type'] = type!.apiValue;
    if (status != null) params['status'] = status!.apiValue;
    if (overdue != null) params['overdue'] = overdue;
    if (priority != null) params['priority'] = priority!.apiValue;
    putString('from', from);
    putString('to', to);
    putString('q', q);
    if (page != null) params['page'] = page;
    if (size != null) params['size'] = size;
    putString('sort', sort);
    putString('period_id', periodId);
    putString('program_id', programId);
    putString('project_id', projectId);
    putString('context', context);

    return params;
  }

  /// Número de filtros activos excluyendo paginación y ordenamiento.
  int get activeFilterCount {
    var count = 0;
    if (courseId != null && courseId!.trim().isNotEmpty) count++;
    if (type != null) count++;
    if (status != null) count++;
    if (overdue != null) count++;
    if (priority != null) count++;
    if (from != null && from!.trim().isNotEmpty) count++;
    if (to != null && to!.trim().isNotEmpty) count++;
    if (q != null && q!.trim().isNotEmpty) count++;
    if (periodId != null && periodId!.trim().isNotEmpty) count++;
    if (programId != null && programId!.trim().isNotEmpty) count++;
    if (projectId != null && projectId!.trim().isNotEmpty) count++;
    if (context != null && context!.trim().isNotEmpty) count++;
    return count;
  }

  AgendaFilters copyWith({
    String? courseId,
    bool clearCourseId = false,
    ActivityType? type,
    bool clearType = false,
    ActivityStatus? status,
    bool clearStatus = false,
    bool? overdue,
    bool clearOverdue = false,
    ActivityPriority? priority,
    bool clearPriority = false,
    String? from,
    bool clearFrom = false,
    String? to,
    bool clearTo = false,
    String? q,
    bool clearQ = false,
    int? page,
    bool clearPage = false,
    int? size,
    bool clearSize = false,
    String? sort,
    bool clearSort = false,
    String? periodId,
    bool clearPeriodId = false,
    String? programId,
    bool clearProgramId = false,
    String? projectId,
    bool clearProjectId = false,
    String? context,
    bool clearContext = false,
  }) {
    return AgendaFilters(
      courseId: clearCourseId ? null : (courseId ?? this.courseId),
      type: clearType ? null : (type ?? this.type),
      status: clearStatus ? null : (status ?? this.status),
      overdue: clearOverdue ? null : (overdue ?? this.overdue),
      priority: clearPriority ? null : (priority ?? this.priority),
      from: clearFrom ? null : (from ?? this.from),
      to: clearTo ? null : (to ?? this.to),
      q: clearQ ? null : (q ?? this.q),
      page: clearPage ? null : (page ?? this.page),
      size: clearSize ? null : (size ?? this.size),
      sort: clearSort ? null : (sort ?? this.sort),
      periodId: clearPeriodId ? null : (periodId ?? this.periodId),
      programId: clearProgramId ? null : (programId ?? this.programId),
      projectId: clearProjectId ? null : (projectId ?? this.projectId),
      context: clearContext ? null : (context ?? this.context),
    );
  }
}

class AgendaFiltersNotifier extends Notifier<AgendaFilters> {
  @override
  AgendaFilters build() => const AgendaFilters();

  void update(AgendaFilters next) {
    state = next;
  }

  void setCourseId(String? courseId) {
    state = courseId == null || courseId.trim().isEmpty
        ? state.copyWith(clearCourseId: true, clearPage: true)
        : state.copyWith(courseId: courseId, clearPage: true);
  }

  void setType(ActivityType? type) {
    state = type == null
        ? state.copyWith(clearType: true, clearPage: true)
        : state.copyWith(type: type, clearPage: true);
  }

  void setStatus(ActivityStatus? status) {
    state = status == null
        ? state.copyWith(clearStatus: true, clearPage: true)
        : state.copyWith(status: status, clearPage: true);
  }

  void setPriority(ActivityPriority? priority) {
    state = priority == null
        ? state.copyWith(clearPriority: true, clearPage: true)
        : state.copyWith(priority: priority, clearPage: true);
  }

  void setOverdueOnly(bool? overdue) {
    state = overdue == null
        ? state.copyWith(clearOverdue: true, clearPage: true)
        : state.copyWith(overdue: overdue, clearPage: true);
  }

  void setSearchQuery(String? query) {
    state = query == null || query.trim().isEmpty
        ? state.copyWith(clearQ: true, clearPage: true)
        : state.copyWith(q: query, clearPage: true);
  }

  void setDateRange({String? from, String? to}) {
    state = state.copyWith(
      from: from,
      clearFrom: from == null || from.trim().isEmpty,
      to: to,
      clearTo: to == null || to.trim().isEmpty,
      clearPage: true,
    );
  }

  void reset() {
    state = const AgendaFilters();
  }
}

final agendaFiltersProvider =
    NotifierProvider<AgendaFiltersNotifier, AgendaFilters>(
  AgendaFiltersNotifier.new,
);
