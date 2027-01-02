import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:semestr_mobile/core/date/utc_date_utils.dart';

void main() {
  setUpAll(() async {
    ensureTimeZonesInitialized();
    await initializeDateFormatting('es_PE');
    await initializeDateFormatting('es');
  });

  group('normalizeActivityStatus', () {
    test('treats COMPLETADA as completada', () {
      expect(
        normalizeActivityStatus('COMPLETADA'),
        NormalizedActivityStatus.completada,
      );
    });

    test('treats PENDIENTE and unknown future statuses as pendiente', () {
      expect(
        normalizeActivityStatus('PENDIENTE'),
        NormalizedActivityStatus.pendiente,
      );
      expect(
        normalizeActivityStatus('EN_PROGRESO'),
        NormalizedActivityStatus.pendiente,
      );
      expect(
        normalizeActivityStatus(null),
        NormalizedActivityStatus.pendiente,
      );
    });
  });

  group('isActivityOverdue', () {
    test('completed activities are never overdue', () {
      expect(
        isActivityOverdue(
          status: 'COMPLETADA',
          dueDateUtc: DateTime.utc(2026, 1, 1, 10),
          nowUtc: DateTime.utc(2026, 1, 5, 10),
        ),
        isFalse,
      );
    });

    test('uses endDate when provided instead of dueDate', () {
      expect(
        isActivityOverdue(
          status: 'PENDIENTE',
          dueDateUtc: DateTime.utc(2026, 5, 1, 14),
          endDateUtc: DateTime.utc(2026, 5, 1, 17),
          nowUtc: DateTime.utc(2026, 5, 1, 16),
        ),
        isFalse,
      );
      expect(
        isActivityOverdue(
          status: 'PENDIENTE',
          dueDateUtc: DateTime.utc(2026, 5, 1, 14),
          endDateUtc: DateTime.utc(2026, 5, 1, 17),
          nowUtc: DateTime.utc(2026, 5, 1, 18),
        ),
        isTrue,
      );
    });

    test('evaluates allDay deadlines using user timezone boundaries', () {
      // 2026-05-02T03:00Z is 2026-05-01 22:00 in America/Lima (UTC-5).
      final dueUtc = DateTime.utc(2026, 5, 1, 15);
      final sameDayLima = DateTime.utc(2026, 5, 2, 3);
      final nextDayLima = DateTime.utc(2026, 5, 2, 6);

      expect(
        isActivityOverdue(
          status: 'PENDIENTE',
          dueDateUtc: dueUtc,
          allDay: true,
          nowUtc: sameDayLima,
          timezone: 'America/Lima',
        ),
        isFalse,
      );
      expect(
        isActivityOverdue(
          status: 'PENDIENTE',
          dueDateUtc: dueUtc,
          allDay: true,
          nowUtc: sameDayLima,
          timezone: 'UTC',
        ),
        isTrue,
      );
      expect(
        isActivityOverdue(
          status: 'PENDIENTE',
          dueDateUtc: dueUtc,
          allDay: true,
          nowUtc: nextDayLima,
          timezone: 'America/Lima',
        ),
        isTrue,
      );
    });
  });

  group('formatting', () {
    final sampleUtc = DateTime.utc(2026, 10, 25, 14, 30);

    test('getLocalDateKey converts UTC to timezone date key', () {
      expect(
        getLocalDateKey(DateTime.utc(2026, 10, 26, 2), timezone: 'America/Lima'),
        '2026-10-25',
      );
      expect(
        getLocalDateKey(DateTime.utc(2026, 10, 26, 2), timezone: 'UTC'),
        '2026-10-26',
      );
    });

    test('formats all DateFormatPreference values', () {
      expect(
        formatDateOnlyInTimeZone(
          sampleUtc,
          timezone: 'America/Lima',
          dateFormat: DateFormatPreference.iso,
        ),
        '2026-10-25',
      );
      expect(
        formatDateOnlyInTimeZone(
          sampleUtc,
          timezone: 'America/Lima',
          dateFormat: DateFormatPreference.short,
        ),
        '25/10/2026',
      );
      expect(
        formatDateOnlyInTimeZone(
          sampleUtc,
          timezone: 'America/Lima',
          dateFormat: DateFormatPreference.medium,
        ),
        isNotEmpty,
      );
      expect(
        formatDateOnlyInTimeZone(
          sampleUtc,
          timezone: 'America/Lima',
          dateFormat: DateFormatPreference.weekdayShort,
        ),
        isNotEmpty,
      );
      expect(
        formatUtcInTimeZone(
          sampleUtc,
          timezone: 'America/Lima',
          dateFormat: DateFormatPreference.iso,
        ),
        '2026-10-25, 09:30',
      );
    });
  });
}
