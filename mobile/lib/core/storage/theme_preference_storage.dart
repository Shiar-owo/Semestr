import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

const String themePreferenceKey = 'semestr.theme';

/// Contrato para persistir la preferencia de tema (`SMTR-171`).
abstract class ThemePreferenceStorage {
  Future<ThemeMode> readThemeMode();
  Future<void> writeThemeMode(ThemeMode mode);
}

class SharedPreferencesThemeStorage implements ThemePreferenceStorage {
  const SharedPreferencesThemeStorage();

  @override
  Future<ThemeMode> readThemeMode() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(themePreferenceKey);
    switch (raw) {
      case 'light':
        return ThemeMode.light;
      case 'dark':
        return ThemeMode.dark;
      case 'system':
      default:
        return ThemeMode.system;
    }
  }

  @override
  Future<void> writeThemeMode(ThemeMode mode) async {
    final prefs = await SharedPreferences.getInstance();
    final value = switch (mode) {
      ThemeMode.light => 'light',
      ThemeMode.dark => 'dark',
      ThemeMode.system => 'system',
    };
    await prefs.setString(themePreferenceKey, value);
  }
}

final themePreferenceStorageProvider = Provider<ThemePreferenceStorage>(
  (ref) => const SharedPreferencesThemeStorage(),
);
