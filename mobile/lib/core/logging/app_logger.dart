import 'dart:developer' as developer;

/// Logger estructurado (`snake_case` + `key=value`) sin exponer secretos ni PII (`RNF-07`).
abstract final class AppLogger {
  static final RegExp _sensitiveKeyPattern = RegExp(
    r'(token|password|authorization|email|secret|cookie)',
    caseSensitive: false,
  );

  static void info(String event, [Map<String, Object?> fields = const {}]) {
    _log(event, fields, level: 800);
  }

  static void warning(String event, [Map<String, Object?> fields = const {}]) {
    _log(event, fields, level: 900);
  }

  static void error(
    String event, [
    Map<String, Object?> fields = const {},
    Object? error,
    StackTrace? stackTrace,
  ]) {
    _log(event, fields, level: 1000, error: error, stackTrace: stackTrace);
  }

  static void _log(
    String event,
    Map<String, Object?> fields, {
    required int level,
    Object? error,
    StackTrace? stackTrace,
  }) {
    final buffer = StringBuffer(event);
    for (final entry in fields.entries) {
      if (_sensitiveKeyPattern.hasMatch(entry.key)) {
        continue;
      }
      final value = entry.value;
      if (value != null) {
        buffer.write(' ${entry.key}=$value');
      }
    }
    developer.log(
      buffer.toString(),
      name: 'semestr',
      level: level,
      error: error,
      stackTrace: stackTrace,
    );
  }
}
