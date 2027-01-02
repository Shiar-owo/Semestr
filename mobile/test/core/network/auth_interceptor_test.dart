import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:semestr_mobile/core/network/auth_interceptor.dart';
import 'package:semestr_mobile/core/storage/secure_token_storage.dart';

class _InMemoryTokenStorage implements TokenStorage {
  _InMemoryTokenStorage({this.accessToken, this.refreshToken});

  String? accessToken;
  String? refreshToken;
  bool cleared = false;

  @override
  Future<String?> readAccessToken() async => accessToken;

  @override
  Future<String?> readRefreshToken() async => refreshToken;

  @override
  Future<void> saveTokens(AuthTokens tokens) async {
    accessToken = tokens.accessToken;
    refreshToken = tokens.refreshToken;
  }

  @override
  Future<void> clearTokens() async {
    accessToken = null;
    refreshToken = null;
    cleared = true;
  }
}

class _StubHttpClientAdapter implements HttpClientAdapter {
  _StubHttpClientAdapter(this.handler);

  final Future<ResponseBody> Function(RequestOptions options) handler;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) {
    return handler(options);
  }

  @override
  void close({bool force = false}) {}
}

ResponseBody _jsonResponse(Object body, int statusCode) {
  return ResponseBody.fromString(
    jsonEncode(body),
    statusCode,
    headers: {
      Headers.contentTypeHeader: [Headers.jsonContentType],
    },
  );
}

void main() {
  group('AuthInterceptor', () {
    test('injects Bearer token on protected routes and skips public routes',
        () async {
      final storage = _InMemoryTokenStorage(
        accessToken: 'access-1',
        refreshToken: 'refresh-1',
      );
      final recordedAuthHeaders = <String, Object?>{};

      final dio = Dio(BaseOptions(baseUrl: 'https://api.test/api/v1'));
      final refreshDio = Dio(BaseOptions(baseUrl: 'https://api.test/api/v1'));
      dio.httpClientAdapter = _StubHttpClientAdapter((options) async {
        recordedAuthHeaders[options.path] = options.headers['Authorization'];
        return _jsonResponse({'ok': true}, 200);
      });
      dio.interceptors.add(
        AuthInterceptor(
          tokenStorage: storage,
          refreshDio: refreshDio,
          retryDio: dio,
        ),
      );

      await dio.get<dynamic>('/courses');
      await dio.post<dynamic>('/auth/login', data: {});

      expect(recordedAuthHeaders['/courses'], 'Bearer access-1');
      expect(recordedAuthHeaders['/auth/login'], isNull);
    });

    test('concurrent 401 responses trigger exactly one refresh request',
        () async {
      final storage = _InMemoryTokenStorage(
        accessToken: 'expired-access',
        refreshToken: 'valid-refresh',
      );
      var refreshCalls = 0;

      final refreshDio = Dio(BaseOptions(baseUrl: 'https://api.test/api/v1'));
      refreshDio.httpClientAdapter = _StubHttpClientAdapter((options) async {
        refreshCalls++;
        await Future<void>.delayed(const Duration(milliseconds: 30));
        return _jsonResponse({
          'accessToken': 'fresh-access',
          'refreshToken': 'fresh-refresh',
        }, 200);
      });

      final dio = Dio(BaseOptions(baseUrl: 'https://api.test/api/v1'));
      dio.httpClientAdapter = _StubHttpClientAdapter((options) async {
        if (options.headers['Authorization'] == 'Bearer fresh-access') {
          return _jsonResponse({'path': options.path}, 200);
        }
        return _jsonResponse({'error': 'UNAUTHORIZED'}, 401);
      });
      dio.interceptors.add(
        AuthInterceptor(
          tokenStorage: storage,
          refreshDio: refreshDio,
          retryDio: dio,
        ),
      );

      final responses = await Future.wait([
        dio.get<Map<String, dynamic>>('/courses'),
        dio.get<Map<String, dynamic>>('/activities'),
      ]);

      expect(refreshCalls, 1);
      expect(responses[0].statusCode, 200);
      expect(responses[1].statusCode, 200);
      expect(storage.accessToken, 'fresh-access');
      expect(storage.refreshToken, 'fresh-refresh');
    });

    test('clears tokens and calls onSessionExpired when refresh fails',
        () async {
      final storage = _InMemoryTokenStorage(
        accessToken: 'expired-access',
        refreshToken: 'revoked-refresh',
      );
      var sessionExpiredCalled = false;

      final refreshDio = Dio(BaseOptions(baseUrl: 'https://api.test/api/v1'));
      refreshDio.httpClientAdapter = _StubHttpClientAdapter((options) async {
        return _jsonResponse({'error': 'UNAUTHORIZED'}, 401);
      });

      final dio = Dio(BaseOptions(baseUrl: 'https://api.test/api/v1'));
      dio.httpClientAdapter = _StubHttpClientAdapter((options) async {
        return _jsonResponse({'error': 'UNAUTHORIZED'}, 401);
      });
      dio.interceptors.add(
        AuthInterceptor(
          tokenStorage: storage,
          refreshDio: refreshDio,
          retryDio: dio,
          onSessionExpired: () => sessionExpiredCalled = true,
        ),
      );

      await expectLater(
        () => dio.get<dynamic>('/courses'),
        throwsA(isA<DioException>()),
      );

      expect(storage.cleared, isTrue);
      expect(sessionExpiredCalled, isTrue);
    });
  });
}
