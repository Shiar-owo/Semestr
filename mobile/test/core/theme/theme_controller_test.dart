import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:semestr_mobile/core/storage/theme_preference_storage.dart';
import 'package:semestr_mobile/core/theme/semestr_colors.dart';
import 'package:semestr_mobile/core/theme/theme_controller.dart';

class _InMemoryThemeStorage implements ThemePreferenceStorage {
  ThemeMode stored = ThemeMode.system;

  @override
  Future<ThemeMode> readThemeMode() async => stored;

  @override
  Future<void> writeThemeMode(ThemeMode mode) async {
    stored = mode;
  }
}

void main() {
  group('ThemeController', () {
    test('defaults to system and cycles through light/dark/system', () async {
      final storage = _InMemoryThemeStorage();
      final container = ProviderContainer(
        overrides: [
          themePreferenceStorageProvider.overrideWithValue(storage),
        ],
      );
      addTearDown(container.dispose);

      expect(container.read(themeModeProvider), ThemeMode.system);

      await container.read(themeModeProvider.notifier).cycleThemeMode();
      expect(container.read(themeModeProvider), ThemeMode.light);
      expect(storage.stored, ThemeMode.light);

      await container.read(themeModeProvider.notifier).cycleThemeMode();
      expect(container.read(themeModeProvider), ThemeMode.dark);
      expect(storage.stored, ThemeMode.dark);

      await container.read(themeModeProvider.notifier).cycleThemeMode();
      expect(container.read(themeModeProvider), ThemeMode.system);
      expect(storage.stored, ThemeMode.system);
    });

    test('exposes matching SemestrColors tokens and 8 course palette colors',
        () {
      expect(SemestrColors.coursePalette, hasLength(8));
      expect(SemestrColors.light.brand600, const Color(0xFF4338CA));
      expect(SemestrColors.dark.surfaceCanvas, const Color(0xFF0B1120));
    });
  });
}
