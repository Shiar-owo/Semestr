import 'dart:async';

import 'package:dio/dio.dart';
import 'package:semestr_mobile/core/logging/app_logger.dart';
import 'package:semestr_mobile/core/storage/secure_token_storage.dart';
import 'package:uuid/uuid.dart';

const String retryHeaderName = 'X-Semestr-Retry';
const String requestIdHeaderName = 'X-Request-Id';

const List<String> _publicAuthPaths = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
];

bool _isPublicAuthPath(String path) {
  return _publicAuthPaths.any(path.contains);
}

/// Agrega `X-Request-Id` único en cada petición para correlación (`RNF-07`).
class RequestIdInterceptor extends Interceptor {
  RequestIdInterceptor({Uuid? uuid}) : _uuid = uuid ?? const Uuid();

  final Uuid _uuid;

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    options.headers.putIfAbsent(requestIdHeaderName, _uuid.v4);
    handler.next(options);
  }
}

/// Interceptor Bearer + rotación de refresh token serializada con `Completer`.
///
/// Si llegan múltiples `401` en paralelo, ejecuta una sola llamada de refresh
/// y reintenta cada petición una única vez con el nuevo access token.
class AuthInterceptor extends Interceptor {
  AuthInterceptor({
    required this._tokenStorage,
    required this._refreshDio,
    required this._retryDio,
    this._onSessionExpired,
  });

  final TokenStorage _tokenStorage;
  final Dio _refreshDio;
  final Dio _retryDio;
  final void Function()? _onSessionExpired;

  Completer<String?>? _inFlightRefresh;

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    if (!_isPublicAuthPath(options.path)) {
      final token = await _tokenStorage.readAccessToken();
      if (token != null && token.isNotEmpty) {
        options.headers['Authorization'] = 'Bearer $token';
      }
    }
    handler.next(options);
  }

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final requestOptions = err.requestOptions;
    final statusCode = err.response?.statusCode;
    final alreadyRetried = requestOptions.headers[retryHeaderName] == '1';

    if (statusCode != 401 ||
        _isPublicAuthPath(requestOptions.path) ||
        alreadyRetried) {
      handler.next(err);
      return;
    }

    final newAccessToken = await _runSharedRefresh();
    if (newAccessToken == null || newAccessToken.isEmpty) {
      handler.next(err);
      return;
    }

    try {
      final retryHeaders = Map<String, dynamic>.from(requestOptions.headers)
        ..['Authorization'] = 'Bearer $newAccessToken'
        ..[retryHeaderName] = '1';

      final retryResponse = await _retryDio.fetch<dynamic>(
        requestOptions.copyWith(headers: retryHeaders),
      );
      handler.resolve(retryResponse);
    } on DioException catch (retryError) {
      handler.next(retryError);
    }
  }

  Future<String?> _runSharedRefresh() async {
    final existing = _inFlightRefresh;
    if (existing != null) {
      return existing.future;
    }

    final completer = Completer<String?>();
    _inFlightRefresh = completer;

    try {
      final refreshToken = await _tokenStorage.readRefreshToken();
      if (refreshToken == null || refreshToken.isEmpty) {
        await _expireSession();
        completer.complete(null);
        return null;
      }

      final response = await _refreshDio.post<Map<String, dynamic>>(
        '/auth/refresh',
        data: {'refreshToken': refreshToken},
      );

      final body = response.data;
      final accessToken = body?['accessToken'] as String?;
      final rotatedRefreshToken = body?['refreshToken'] as String?;

      if (accessToken == null ||
          accessToken.isEmpty ||
          rotatedRefreshToken == null ||
          rotatedRefreshToken.isEmpty) {
        await _expireSession();
        completer.complete(null);
        return null;
      }

      await _tokenStorage.saveTokens(
        AuthTokens(
          accessToken: accessToken,
          refreshToken: rotatedRefreshToken,
        ),
      );
      AppLogger.info('auth_token_refreshed');
      completer.complete(accessToken);
      return accessToken;
    } catch (_) {
      AppLogger.warning('auth_token_refresh_failed');
      await _expireSession();
      completer.complete(null);
      return null;
    } finally {
      _inFlightRefresh = null;
    }
  }

  Future<void> _expireSession() async {
    await _tokenStorage.clearTokens();
    _onSessionExpired?.call();
  }
}
