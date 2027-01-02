import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:semestr_mobile/core/theme/theme_controller.dart';
import 'package:semestr_mobile/l10n/app_localizations.dart';

/// Shell principal de Semestr móvil con navegación inferior de 4 destinos
/// (`Hoy`, `Agenda`, `Calendario`, `Cursos`), acceso a `Perfil` y FAB.
class AppShell extends ConsumerWidget {
  const AppShell({
    super.key,
    required this.navigationShell,
  });

  final StatefulNavigationShell navigationShell;

  void _onDestinationSelected(int index) {
    navigationShell.goBranch(
      index,
      initialLocation: index == navigationShell.currentIndex,
    );
  }

  String _titleForIndex(AppLocalizations l10n, int index) {
    return switch (index) {
      0 => l10n.navToday,
      1 => l10n.navAgenda,
      2 => l10n.navCalendar,
      3 => l10n.navCourses,
      _ => l10n.appName,
    };
  }

  IconData _themeIcon(ThemeMode mode) {
    return switch (mode) {
      ThemeMode.light => Icons.light_mode_outlined,
      ThemeMode.dark => Icons.dark_mode_outlined,
      ThemeMode.system => Icons.brightness_auto_outlined,
    };
  }

  String _themeLabel(AppLocalizations l10n, ThemeMode mode) {
    return switch (mode) {
      ThemeMode.light => l10n.themeLight,
      ThemeMode.dark => l10n.themeDark,
      ThemeMode.system => l10n.themeSystem,
    };
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final themeMode = ref.watch(themeModeProvider);
    final currentIndex = navigationShell.currentIndex;

    return Scaffold(
      appBar: AppBar(
        title: Text(_titleForIndex(l10n, currentIndex)),
        actions: [
          IconButton(
            tooltip: l10n.themeSwitchTooltip(_themeLabel(l10n, themeMode)),
            onPressed: () {
              unawaited(ref.read(themeModeProvider.notifier).cycleThemeMode());
            },
            icon: Icon(_themeIcon(themeMode)),
          ),
          IconButton(
            tooltip: l10n.navProfile,
            onPressed: () => context.push('/profile'),
            icon: const Icon(Icons.person_outline_rounded),
          ),
        ],
      ),
      body: navigationShell,
      floatingActionButton: FloatingActionButton(
        tooltip: l10n.navNewActivity,
        onPressed: () {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text(l10n.quickCaptureComingSoon)),
          );
        },
        child: const Icon(Icons.add_rounded),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: currentIndex,
        onDestinationSelected: _onDestinationSelected,
        destinations: [
          NavigationDestination(
            icon: const Icon(Icons.today_outlined),
            selectedIcon: const Icon(Icons.today_rounded),
            label: l10n.navToday,
          ),
          NavigationDestination(
            icon: const Icon(Icons.view_agenda_outlined),
            selectedIcon: const Icon(Icons.view_agenda_rounded),
            label: l10n.navAgenda,
          ),
          NavigationDestination(
            icon: const Icon(Icons.calendar_month_outlined),
            selectedIcon: const Icon(Icons.calendar_month_rounded),
            label: l10n.navCalendar,
          ),
          NavigationDestination(
            icon: const Icon(Icons.menu_book_outlined),
            selectedIcon: const Icon(Icons.menu_book_rounded),
            label: l10n.navCourses,
          ),
        ],
      ),
    );
  }
}
