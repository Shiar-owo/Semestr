import 'package:material_ui/material_ui.dart';
import 'package:semestr_mobile/core/theme/semestr_colors.dart';
import 'package:semestr_mobile/l10n/app_localizations.dart';

/// Pantalla base temporal durante el scaffold de Etapa 3 (`SMTR-41`).
class _PlaceholderView extends StatelessWidget {
  const _PlaceholderView({
    required this.icon,
    required this.title,
    required this.subtitle,
  });

  final IconData icon;
  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    final colors = SemestrColors.of(context);
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: colors.brand50,
                borderRadius: BorderRadius.circular(16),
              ),
              child: Icon(icon, size: 32, color: colors.brandText),
            ),
            const SizedBox(height: 16),
            Text(
              title,
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: colors.textPrimary,
                  ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              subtitle,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: colors.textSecondary,
                  ),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }
}

class TodayPlaceholderScreen extends StatelessWidget {
  const TodayPlaceholderScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return _PlaceholderView(
      icon: Icons.today_rounded,
      title: l10n.navToday,
      subtitle: l10n.placeholderTodaySubtitle,
    );
  }
}

class AgendaPlaceholderScreen extends StatelessWidget {
  const AgendaPlaceholderScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return _PlaceholderView(
      icon: Icons.view_agenda_rounded,
      title: l10n.navAgenda,
      subtitle: l10n.placeholderAgendaSubtitle,
    );
  }
}

class CalendarPlaceholderScreen extends StatelessWidget {
  const CalendarPlaceholderScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return _PlaceholderView(
      icon: Icons.calendar_month_rounded,
      title: l10n.navCalendar,
      subtitle: l10n.placeholderCalendarSubtitle,
    );
  }
}

class CoursesPlaceholderScreen extends StatelessWidget {
  const CoursesPlaceholderScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return _PlaceholderView(
      icon: Icons.menu_book_rounded,
      title: l10n.navCourses,
      subtitle: l10n.placeholderCoursesSubtitle,
    );
  }
}

class ProfilePlaceholderScreen extends StatelessWidget {
  const ProfilePlaceholderScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(l10n.navProfile)),
      body: _PlaceholderView(
        icon: Icons.person_outline_rounded,
        title: l10n.navProfile,
        subtitle: l10n.placeholderProfileSubtitle,
      ),
    );
  }
}

class LoginPlaceholderScreen extends StatelessWidget {
  const LoginPlaceholderScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(l10n.navLogin)),
      body: _PlaceholderView(
        icon: Icons.lock_outline_rounded,
        title: l10n.navLogin,
        subtitle: l10n.placeholderLoginSubtitle,
      ),
    );
  }
}

class RegisterPlaceholderScreen extends StatelessWidget {
  const RegisterPlaceholderScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(l10n.navRegister)),
      body: _PlaceholderView(
        icon: Icons.person_add_alt_1_outlined,
        title: l10n.navRegister,
        subtitle: l10n.placeholderRegisterSubtitle,
      ),
    );
  }
}
