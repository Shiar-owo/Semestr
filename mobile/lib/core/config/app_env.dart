/// Configuración de entorno en tiempo de compilación (`--dart-define`).
abstract final class AppEnv {
  static const String _rawApiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:8080/api/v1',
  );

  /// URL base de la API REST (`/api/v1`) sin slash final.
  static String get apiBaseUrl {
    final trimmed = _rawApiBaseUrl.trim();
    if (trimmed.isEmpty) {
      return 'http://10.0.2.2:8080/api/v1';
    }
    return trimmed.endsWith('/')
        ? trimmed.substring(0, trimmed.length - 1)
        : trimmed;
  }
}
