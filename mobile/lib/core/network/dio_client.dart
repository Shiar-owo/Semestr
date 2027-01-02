import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:semestr_mobile/core/config/app_env.dart';
import 'package:semestr_mobile/core/network/auth_interceptor.dart';
import 'package:semestr_mobile/core/storage/secure_token_storage.dart';

BaseOptions _createBaseOptions(String baseUrl) {
  return BaseOptions(
    baseUrl: baseUrl,
    connectTimeout: const Duration(seconds: 15),
    receiveTimeout: const Duration(seconds: 15),
    sendTimeout: const Duration(seconds: 15),
    headers: const {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    },
  );
}

/// Callback opcional invocado cuando el refresh token falla o expira.
final sessionExpiredCallbackProvider = Provider<void Function()?>(
  (ref) => null,
);

/// Cliente Dio base sin interceptor de auth (usado internamente para `/auth/refresh`).
final rawDioProvider = Provider<Dio>((ref) {
  final dio = Dio(_createBaseOptions(AppEnv.apiBaseUrl));
  dio.interceptors.add(RequestIdInterceptor());
  ref.onDispose(dio.close);
  return dio;
});

/// Cliente Dio principal con correlación `X-Request-Id` y refresh concurrente.
final dioProvider = Provider<Dio>((ref) {
  final tokenStorage = ref.watch(tokenStorageProvider);
  final refreshDio = ref.watch(rawDioProvider);
  final onSessionExpired = ref.watch(sessionExpiredCallbackProvider);

  final dio = Dio(_createBaseOptions(AppEnv.apiBaseUrl));
  dio.interceptors.addAll([
    RequestIdInterceptor(),
    AuthInterceptor(
      tokenStorage: tokenStorage,
      refreshDio: refreshDio,
      retryDio: dio,
      onSessionExpired: onSessionExpired,
    ),
  ]);
  ref.onDispose(dio.close);
  return dio;
});
