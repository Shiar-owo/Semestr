import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:semestr_mobile/app/app.dart';
import 'package:semestr_mobile/core/date/utc_date_utils.dart';
import 'package:semestr_mobile/core/storage/theme_preference_storage.dart';

class _NoopThemeStorage implements ThemePreferenceStorage {
  @override
  Future<ThemeMode> readThemeMode() async => ThemeMode.system;

  @override
  Future<void> writeThemeMode(ThemeMode mode) async {}
}

void main() {
  setUpAll(() async {
    ensureTimeZonesInitialized();
    await initializeDateFormatting('es_PE');
    await initializeDateFormatting('es');
  });

  testWidgets('renders Spanish AppShell with 4 tabs and navigates to Perfil',
      (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          themePreferenceStorageProvider
              .overrideWithValue(_NoopThemeStorage()),
        ],
        child: const SemestrApp(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Hoy'), findsWidgets);
    expect(find.text('Agenda'), findsOneWidget);
    expect(find.text('Calendario'), findsOneWidget);
    expect(find.text('Cursos'), findsOneWidget);

    await tester.tap(find.text('Agenda'));
    await tester.pumpAndSettle();
    expect(
      find.text('Organiza, filtra y busca todas tus actividades del semestre.'),
      findsOneWidget,
    );

    await tester.tap(find.byTooltip('Perfil'));
    await tester.pumpAndSettle();
    expect(
      find.text(
        'Configura zona horaria, formato de fecha, apariencia y enlace ICS.',
      ),
      findsOneWidget,
    );
  });
}
