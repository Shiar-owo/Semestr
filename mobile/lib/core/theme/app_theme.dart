import 'package:material_ui/material_ui.dart';
import 'package:semestr_mobile/core/theme/semestr_colors.dart';

/// Temas Material 3 claro y oscuro de Semestr (`SMTR-171`).
abstract final class AppTheme {
  static ThemeData light() => _build(
        brightness: Brightness.light,
        colors: SemestrColors.light,
      );

  static ThemeData dark() => _build(
        brightness: Brightness.dark,
        colors: SemestrColors.dark,
      );

  static ThemeData _build({
    required Brightness brightness,
    required SemestrColors colors,
  }) {
    final colorScheme = ColorScheme.fromSeed(
      seedColor: colors.brand500,
      brightness: brightness,
      primary: colors.brand600,
      onPrimary: Colors.white,
      surface: colors.surfaceCard,
      onSurface: colors.textPrimary,
      error: colors.statusOverdue,
    );

    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: colors.surfaceCanvas,
      appBarTheme: AppBarTheme(
        backgroundColor: colors.surfaceCard,
        foregroundColor: colors.textPrimary,
        elevation: 0,
        scrolledUnderElevation: 0.5,
        surfaceTintColor: Colors.transparent,
      ),
      cardTheme: CardThemeData(
        color: colors.surfaceCard,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: BorderSide(color: colors.borderSubtle),
        ),
      ),
      dividerTheme: DividerThemeData(
        color: colors.borderSubtle,
        thickness: 1,
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: colors.surfaceCard,
        indicatorColor: colors.brand50,
        elevation: 1,
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final isSelected = states.contains(WidgetState.selected);
          return TextStyle(
            fontSize: 12,
            fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500,
            color: isSelected ? colors.brandText : colors.textSecondary,
          );
        }),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          final isSelected = states.contains(WidgetState.selected);
          return IconThemeData(
            color: isSelected ? colors.brandText : colors.textSecondary,
          );
        }),
      ),
      floatingActionButtonTheme: FloatingActionButtonThemeData(
        backgroundColor: colors.brand600,
        foregroundColor: Colors.white,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: colors.surfaceSubtle,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: BorderSide(color: colors.borderSubtle),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: BorderSide(color: colors.borderSubtle),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: BorderSide(color: colors.brand500, width: 1.5),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: BorderSide(color: colors.statusOverdue),
        ),
      ),
      extensions: [colors],
    );
  }
}
