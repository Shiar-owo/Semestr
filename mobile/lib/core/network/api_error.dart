import 'package:dio/dio.dart';

/// Formato de error estándar de la API Semestr (`/api/v1`).
class ApiErrorResponse {
  const ApiErrorResponse({
    required this.timestamp,
    required this.status,
    required this.error,
    required this.message,
    required this.path,
  });

  final String timestamp;
  final int status;
  final String error;
  final String message;
  final String path;

  factory ApiErrorResponse.fromJson(Map<String, dynamic> json) {
    return ApiErrorResponse(
      timestamp: json['timestamp'] as String? ?? '',
      status: (json['status'] as num?)?.toInt() ?? 0,
      error: json['error'] as String? ?? 'UNKNOWN_ERROR',
      message: json['message'] as String? ??
          'Ocurrió un error inesperado. Inténtalo nuevamente.',
      path: json['path'] as String? ?? '',
    );
  }
}

class ApiException implements Exception {
  const ApiException({
    required this.statusCode,
    required this.errorCode,
    required this.message,
    this.path = '',
    this.isNetworkError = false,
  });

  final int statusCode;
  final String errorCode;
  final String message;
  final String path;
  final bool isNetworkError;

  @override
  String toString() => 'ApiException($statusCode, $errorCode): $message';
}

ApiException parseApiException(DioException exception) {
  final response = exception.response;
  final statusCode = response?.statusCode ?? 0;
  final data = response?.data;

  if (data is Map<String, dynamic>) {
    final parsed = ApiErrorResponse.fromJson(data);
    return ApiException(
      statusCode: parsed.status != 0 ? parsed.status : statusCode,
      errorCode: parsed.error,
      message: parsed.message,
      path: parsed.path,
    );
  }

  switch (exception.type) {
    case DioExceptionType.connectionTimeout:
    case DioExceptionType.sendTimeout:
    case DioExceptionType.receiveTimeout:
      return const ApiException(
        statusCode: 0,
        errorCode: 'TIMEOUT',
        message: 'La solicitud tardó demasiado. Verifica tu conexión.',
        isNetworkError: true,
      );
    case DioExceptionType.connectionError:
      return const ApiException(
        statusCode: 0,
        errorCode: 'NETWORK_ERROR',
        message: 'No se pudo conectar con el servidor.',
        isNetworkError: true,
      );
    default:
      return ApiException(
        statusCode: statusCode,
        errorCode: 'HTTP_ERROR',
        message: 'Ocurrió un error al comunicarse con el servidor.',
      );
  }
}
