import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:semestr_mobile/core/filters/agenda_filters.dart';
import 'package:semestr_mobile/core/models/domain_enums.dart';

void main() {
  group('AgendaFilters', () {
    test('omits all query parameters when empty (§8)', () {
      const filters = AgendaFilters();
      expect(filters.toQueryParameters(), isEmpty);
      expect(filters.activeFilterCount, 0);
    });

    test('serializes R1 and R2-R6 evolution parameters', () {
      const filters = AgendaFilters(
        courseId: 'course-1',
        type: ActivityType.examen,
        status: ActivityStatus.pendiente,
        overdue: false,
        priority: ActivityPriority.alta,
        from: '2026-10-01T00:00:00Z',
        to: '2026-10-31T23:59:59Z',
        q: 'parcial',
        page: 1,
        size: 20,
        sort: 'dueDate,asc',
        periodId: 'period-2026-2',
        programId: 'prog-1',
        projectId: 'proj-1',
        context: 'ACADEMIC',
      );

      expect(filters.toQueryParameters(), {
        'course_id': 'course-1',
        'type': 'EXAMEN',
        'status': 'PENDIENTE',
        'overdue': false,
        'priority': 'ALTA',
        'from': '2026-10-01T00:00:00Z',
        'to': '2026-10-31T23:59:59Z',
        'q': 'parcial',
        'page': 1,
        'size': 20,
        'sort': 'dueDate,asc',
        'period_id': 'period-2026-2',
        'program_id': 'prog-1',
        'project_id': 'proj-1',
        'context': 'ACADEMIC',
      });
      // Excludes page, size, sort
      expect(filters.activeFilterCount, 12);
    });

    test('AgendaFiltersNotifier updates and resets state', () {
      final container = ProviderContainer();
      addTearDown(container.dispose);

      final notifier = container.read(agendaFiltersProvider.notifier);
      notifier.setCourseId('c-123');
      notifier.setPriority(ActivityPriority.alta);
      notifier.setSearchQuery('  laboratorio  ');

      final current = container.read(agendaFiltersProvider);
      expect(current.courseId, 'c-123');
      expect(current.priority, ActivityPriority.alta);
      expect(current.toQueryParameters()['q'], 'laboratorio');
      expect(current.activeFilterCount, 3);

      notifier.setCourseId('');
      expect(container.read(agendaFiltersProvider).courseId, isNull);

      notifier.reset();
      expect(container.read(agendaFiltersProvider).toQueryParameters(), isEmpty);
    });
  });
}
