import 'package:intl/intl.dart';
import 'package:timezone/data/latest.dart' as tz_data;
import 'package:timezone/timezone.dart' as tz;

const String defaultTimezone = 'America/Lima';

bool _tzInitialized = false;

/// Inicializa la base de datos IANA de zonas horarias una sola vez.
void ensureTimeZonesInitialized() {
  if (_tzInitialized) {
    return;
  }
  tz_data.initializeTimeZones();
  _tzInitialized = true;
}

/// Resuelve una zona horaria IANA; si es inválida o nula usa `America/Lima`.
tz.Location resolveLocation(String? timezoneName) {
  ensureTimeZonesInitialized();
  final trimmed = timezoneName?.trim();
  if (trimmed != null && trimmed.isNotEmpty) {
    final upper = trimmed.toUpperCase();
    if (upper == 'UTC' || upper == 'Z' || upper == 'ETC/UTC') {
      return tz.UTC;
    }
    try {
      return tz.getLocation(trimmed);
    } catch (_) {
      // Fallback a la zona horaria por defecto de Semestr.
    }
  }
  return tz.getLocation(defaultTimezone);
}

enum DateFormatPreference {
  weekdayLong('WEEKDAY_LONG'),
  weekdayShort('WEEKDAY_SHORT'),
  medium('MEDIUM'),
  short('SHORT'),
  iso('ISO');

  const DateFormatPreference(this.apiValue);
  final String apiValue;

  static DateFormatPreference fromApi(String? value) {
    if (value == null) return DateFormatPreference.weekdayLong;
    for (final item in DateFormatPreference.values) {
      if (item.apiValue == value) return item;
    }
    return DateFormatPreference.weekdayLong;
  }
}

enum NormalizedActivityStatus {
  pendiente,
  completada,
}

/// Trata cualquier estado futuro desconocido (ej. `EN_PROGRESO` en R6) como `pendiente` (§8).
NormalizedActivityStatus normalizeActivityStatus(String? status) {
  return status == 'COMPLETADA'
      ? NormalizedActivityStatus.completada
      : NormalizedActivityStatus.pendiente;
}

String _capitalizeFirst(String value) {
  if (value.isEmpty) return value;
  return value[0].toUpperCase() + value.substring(1);
}

String _twoDigits(int value) => value.toString().padLeft(2, '0');

/// Devuelve `YYYY-MM-DD` de un instante UTC en la zona horaria del usuario (`RNF-15`).
String getLocalDateKey(
  DateTime date, {
  String timezone = defaultTimezone,
}) {
  final location = resolveLocation(timezone);
  final local = tz.TZDateTime.from(date.toUtc(), location);
  return '${local.year}-${_twoDigits(local.month)}-${_twoDigits(local.day)}';
}

/// Evalúa `RN-04` dinámicamente (nunca se persiste `ATRASADA`):
/// - Completadas nunca están atrasadas.
/// - Fecha límite efectiva: `endDateUtc ?? dueDateUtc`.
/// - En todo el día (`allDay`), vence al terminar ese día en la zona horaria del usuario.
bool isActivityOverdue({
  required String status,
  required DateTime dueDateUtc,
  DateTime? endDateUtc,
  bool allDay = false,
  DateTime? nowUtc,
  String timezone = defaultTimezone,
}) {
  if (normalizeActivityStatus(status) == NormalizedActivityStatus.completada) {
    return false;
  }

  final now = (nowUtc ?? DateTime.now().toUtc()).toUtc();
  final effective = (endDateUtc ?? dueDateUtc).toUtc();

  if (allDay) {
    final nowDay = getLocalDateKey(now, timezone: timezone);
    final dueDay = getLocalDateKey(effective, timezone: timezone);
    return nowDay.compareTo(dueDay) > 0;
  }

  return effective.isBefore(now);
}

String formatDateOnlyInTimeZone(
  DateTime date, {
  String timezone = defaultTimezone,
  DateFormatPreference dateFormat = DateFormatPreference.weekdayLong,
  String locale = 'es_PE',
}) {
  final location = resolveLocation(timezone);
  final local = tz.TZDateTime.from(date.toUtc(), location);

  switch (dateFormat) {
    case DateFormatPreference.weekdayLong:
      return _capitalizeFirst(
        DateFormat('EEEE, d MMM y', locale).format(local),
      );
    case DateFormatPreference.weekdayShort:
      return _capitalizeFirst(
        DateFormat('EEE, d MMM y', locale).format(local),
      );
    case DateFormatPreference.medium:
      return DateFormat('d MMM y', locale).format(local);
    case DateFormatPreference.short:
      return DateFormat('dd/MM/y', locale).format(local);
    case DateFormatPreference.iso:
      return getLocalDateKey(date, timezone: timezone);
  }
}

String formatTimeOnlyInTimeZone(
  DateTime date, {
  String timezone = defaultTimezone,
}) {
  final location = resolveLocation(timezone);
  final local = tz.TZDateTime.from(date.toUtc(), location);
  return '${_twoDigits(local.hour)}:${_twoDigits(local.minute)}';
}

String formatUtcInTimeZone(
  DateTime date, {
  String timezone = defaultTimezone,
  DateFormatPreference dateFormat = DateFormatPreference.weekdayLong,
  String locale = 'es_PE',
}) {
  final datePart = formatDateOnlyInTimeZone(
    date,
    timezone: timezone,
    dateFormat: dateFormat,
    locale: locale,
  );
  final timePart = formatTimeOnlyInTimeZone(date, timezone: timezone);
  return '$datePart, $timePart';
}
