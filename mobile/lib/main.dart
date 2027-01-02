import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:semestr_mobile/app/app.dart';
import 'package:semestr_mobile/core/date/utc_date_utils.dart';
import 'package:semestr_mobile/core/storage/theme_preference_storage.dart';
import 'package:semestr_mobile/core/theme/theme_controller.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  ensureTimeZonesInitialized();
  await Future.wait([
    initializeDateFormatting('es_PE'),
    initializeDateFormatting('es'),
  ]);

  const themeStorage = SharedPreferencesThemeStorage();
  final initialThemeMode = await themeStorage.readThemeMode();

  runApp(
    ProviderScope(
      overrides: [
        initialThemeModeProvider.overrideWithValue(initialThemeMode),
      ],
      child: const SemestrApp(),
    ),
  );
}
