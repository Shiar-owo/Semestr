import 'package:material_ui/material_ui.dart';
import 'package:semestr_mobile/core/theme/semestr_colors.dart';
import 'package:semestr_mobile/l10n/app_localizations.dart';

/// Etiqueta de campo obligatorio con asterisco rojo (`SMTR-170`).
class RequiredFieldLabel extends StatelessWidget {
  const RequiredFieldLabel({
    super.key,
    required this.text,
    this.isRequired = true,
    this.style,
  });

  final String text;
  final bool isRequired;
  final TextStyle? style;

  @override
  Widget build(BuildContext context) {
    final colors = SemestrColors.of(context);
    final baseStyle = style ??
        Theme.of(context).textTheme.bodyMedium?.copyWith(
              fontWeight: FontWeight.w600,
              color: colors.textPrimary,
            );

    return Text.rich(
      TextSpan(
        text: text,
        style: baseStyle,
        children: isRequired
            ? [
                TextSpan(
                  text: ' *',
                  style: baseStyle?.copyWith(color: colors.statusOverdue),
                ),
              ]
            : null,
      ),
    );
  }
}

/// Leyenda estándar para formularios con campos obligatorios (`SMTR-170`).
class RequiredFieldsNote extends StatelessWidget {
  const RequiredFieldsNote({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final colors = SemestrColors.of(context);
    return Text(
      l10n.requiredFieldsHint,
      style: Theme.of(context).textTheme.bodySmall?.copyWith(
            color: colors.textMuted,
          ),
    );
  }
}
