import 'package:material_ui/material_ui.dart';

/// Tokens visuales de Semestr alineados con `web/src/styles/tokens.css`
/// y `docs/design/design-system.md`.
@immutable
class SemestrColors extends ThemeExtension<SemestrColors> {
  const SemestrColors({
    required this.brand50,
    required this.brand500,
    required this.brand600,
    required this.brand700,
    required this.brandText,
    required this.surfaceCanvas,
    required this.surfaceCard,
    required this.surfaceSubtle,
    required this.borderSubtle,
    required this.textPrimary,
    required this.textSecondary,
    required this.textMuted,
    required this.statusPending,
    required this.statusPendingBg,
    required this.statusPendingBorder,
    required this.statusOverdue,
    required this.statusOverdueBg,
    required this.statusOverdueBorder,
    required this.statusDone,
    required this.statusDoneBg,
    required this.statusDoneBorder,
    required this.priorityHigh,
    required this.priorityHighBg,
    required this.priorityMedium,
    required this.priorityMediumBg,
    required this.priorityLow,
    required this.priorityLowBg,
  });

  final Color brand50;
  final Color brand500;
  final Color brand600;
  final Color brand700;
  final Color brandText;

  final Color surfaceCanvas;
  final Color surfaceCard;
  final Color surfaceSubtle;
  final Color borderSubtle;
  final Color textPrimary;
  final Color textSecondary;
  final Color textMuted;

  final Color statusPending;
  final Color statusPendingBg;
  final Color statusPendingBorder;

  final Color statusOverdue;
  final Color statusOverdueBg;
  final Color statusOverdueBorder;

  final Color statusDone;
  final Color statusDoneBg;
  final Color statusDoneBorder;

  final Color priorityHigh;
  final Color priorityHighBg;
  final Color priorityMedium;
  final Color priorityMediumBg;
  final Color priorityLow;
  final Color priorityLowBg;

  /// Paleta fija de 8 colores de cursos (`CUR-01`, `VIS-03`).
  static const List<Color> coursePalette = [
    Color(0xFF2563EB), // Azul cobalto
    Color(0xFF059669), // Verde esmeralda
    Color(0xFF7C3AED), // Violeta
    Color(0xFFD97706), // Ámbar
    Color(0xFFDB2777), // Magenta
    Color(0xFF0891B2), // Cian
    Color(0xFFEA580C), // Naranja
    Color(0xFF475569), // Pizarra
  ];

  static const SemestrColors light = SemestrColors(
    brand50: Color(0xFFEEF2FF),
    brand500: Color(0xFF4F46E5),
    brand600: Color(0xFF4338CA),
    brand700: Color(0xFF3730A3),
    brandText: Color(0xFF4338CA),
    surfaceCanvas: Color(0xFFF8FAFC),
    surfaceCard: Color(0xFFFFFFFF),
    surfaceSubtle: Color(0xFFF1F5F9),
    borderSubtle: Color(0xFFE2E8F0),
    textPrimary: Color(0xFF0F172A),
    textSecondary: Color(0xFF475569),
    textMuted: Color(0xFF64748B),
    statusPending: Color(0xFF2563EB),
    statusPendingBg: Color(0xFFEFF6FF),
    statusPendingBorder: Color(0xFFBFDBFE),
    statusOverdue: Color(0xFFDC2626),
    statusOverdueBg: Color(0xFFFEF2F2),
    statusOverdueBorder: Color(0xFFFECACA),
    statusDone: Color(0xFF059669),
    statusDoneBg: Color(0xFFECFDF5),
    statusDoneBorder: Color(0xFFA7F3D0),
    priorityHigh: Color(0xFFEA580C),
    priorityHighBg: Color(0xFFFFF7ED),
    priorityMedium: Color(0xFFCA8A04),
    priorityMediumBg: Color(0xFFFEFCE8),
    priorityLow: Color(0xFF64748B),
    priorityLowBg: Color(0xFFF1F5F9),
  );

  static const SemestrColors dark = SemestrColors(
    brand50: Color(0xFF1E1B4B),
    brand500: Color(0xFF6366F1),
    brand600: Color(0xFF4F46E5),
    brand700: Color(0xFF4338CA),
    brandText: Color(0xFFA5B4FC),
    surfaceCanvas: Color(0xFF0B1120),
    surfaceCard: Color(0xFF111827),
    surfaceSubtle: Color(0xFF1E293B),
    borderSubtle: Color(0xFF334155),
    textPrimary: Color(0xFFF8FAFC),
    textSecondary: Color(0xFFCBD5E1),
    textMuted: Color(0xFF94A3B8),
    statusPending: Color(0xFF60A5FA),
    statusPendingBg: Color(0xFF172554),
    statusPendingBorder: Color(0xFF1E40AF),
    statusOverdue: Color(0xFFF87171),
    statusOverdueBg: Color(0xFF450A0A),
    statusOverdueBorder: Color(0xFF991B1B),
    statusDone: Color(0xFF34D399),
    statusDoneBg: Color(0xFF022C22),
    statusDoneBorder: Color(0xFF065F46),
    priorityHigh: Color(0xFFFB923C),
    priorityHighBg: Color(0xFF431407),
    priorityMedium: Color(0xFFFACC15),
    priorityMediumBg: Color(0xFF422006),
    priorityLow: Color(0xFF94A3B8),
    priorityLowBg: Color(0xFF1E293B),
  );

  static SemestrColors of(BuildContext context) {
    return Theme.of(context).extension<SemestrColors>() ?? light;
  }

  @override
  SemestrColors copyWith({
    Color? brand50,
    Color? brand500,
    Color? brand600,
    Color? brand700,
    Color? brandText,
    Color? surfaceCanvas,
    Color? surfaceCard,
    Color? surfaceSubtle,
    Color? borderSubtle,
    Color? textPrimary,
    Color? textSecondary,
    Color? textMuted,
    Color? statusPending,
    Color? statusPendingBg,
    Color? statusPendingBorder,
    Color? statusOverdue,
    Color? statusOverdueBg,
    Color? statusOverdueBorder,
    Color? statusDone,
    Color? statusDoneBg,
    Color? statusDoneBorder,
    Color? priorityHigh,
    Color? priorityHighBg,
    Color? priorityMedium,
    Color? priorityMediumBg,
    Color? priorityLow,
    Color? priorityLowBg,
  }) {
    return SemestrColors(
      brand50: brand50 ?? this.brand50,
      brand500: brand500 ?? this.brand500,
      brand600: brand600 ?? this.brand600,
      brand700: brand700 ?? this.brand700,
      brandText: brandText ?? this.brandText,
      surfaceCanvas: surfaceCanvas ?? this.surfaceCanvas,
      surfaceCard: surfaceCard ?? this.surfaceCard,
      surfaceSubtle: surfaceSubtle ?? this.surfaceSubtle,
      borderSubtle: borderSubtle ?? this.borderSubtle,
      textPrimary: textPrimary ?? this.textPrimary,
      textSecondary: textSecondary ?? this.textSecondary,
      textMuted: textMuted ?? this.textMuted,
      statusPending: statusPending ?? this.statusPending,
      statusPendingBg: statusPendingBg ?? this.statusPendingBg,
      statusPendingBorder: statusPendingBorder ?? this.statusPendingBorder,
      statusOverdue: statusOverdue ?? this.statusOverdue,
      statusOverdueBg: statusOverdueBg ?? this.statusOverdueBg,
      statusOverdueBorder: statusOverdueBorder ?? this.statusOverdueBorder,
      statusDone: statusDone ?? this.statusDone,
      statusDoneBg: statusDoneBg ?? this.statusDoneBg,
      statusDoneBorder: statusDoneBorder ?? this.statusDoneBorder,
      priorityHigh: priorityHigh ?? this.priorityHigh,
      priorityHighBg: priorityHighBg ?? this.priorityHighBg,
      priorityMedium: priorityMedium ?? this.priorityMedium,
      priorityMediumBg: priorityMediumBg ?? this.priorityMediumBg,
      priorityLow: priorityLow ?? this.priorityLow,
      priorityLowBg: priorityLowBg ?? this.priorityLowBg,
    );
  }

  @override
  SemestrColors lerp(ThemeExtension<SemestrColors>? other, double t) {
    if (other is! SemestrColors) return this;
    return SemestrColors(
      brand50: Color.lerp(brand50, other.brand50, t)!,
      brand500: Color.lerp(brand500, other.brand500, t)!,
      brand600: Color.lerp(brand600, other.brand600, t)!,
      brand700: Color.lerp(brand700, other.brand700, t)!,
      brandText: Color.lerp(brandText, other.brandText, t)!,
      surfaceCanvas: Color.lerp(surfaceCanvas, other.surfaceCanvas, t)!,
      surfaceCard: Color.lerp(surfaceCard, other.surfaceCard, t)!,
      surfaceSubtle: Color.lerp(surfaceSubtle, other.surfaceSubtle, t)!,
      borderSubtle: Color.lerp(borderSubtle, other.borderSubtle, t)!,
      textPrimary: Color.lerp(textPrimary, other.textPrimary, t)!,
      textSecondary: Color.lerp(textSecondary, other.textSecondary, t)!,
      textMuted: Color.lerp(textMuted, other.textMuted, t)!,
      statusPending: Color.lerp(statusPending, other.statusPending, t)!,
      statusPendingBg: Color.lerp(statusPendingBg, other.statusPendingBg, t)!,
      statusPendingBorder:
          Color.lerp(statusPendingBorder, other.statusPendingBorder, t)!,
      statusOverdue: Color.lerp(statusOverdue, other.statusOverdue, t)!,
      statusOverdueBg: Color.lerp(statusOverdueBg, other.statusOverdueBg, t)!,
      statusOverdueBorder:
          Color.lerp(statusOverdueBorder, other.statusOverdueBorder, t)!,
      statusDone: Color.lerp(statusDone, other.statusDone, t)!,
      statusDoneBg: Color.lerp(statusDoneBg, other.statusDoneBg, t)!,
      statusDoneBorder:
          Color.lerp(statusDoneBorder, other.statusDoneBorder, t)!,
      priorityHigh: Color.lerp(priorityHigh, other.priorityHigh, t)!,
      priorityHighBg: Color.lerp(priorityHighBg, other.priorityHighBg, t)!,
      priorityMedium: Color.lerp(priorityMedium, other.priorityMedium, t)!,
      priorityMediumBg:
          Color.lerp(priorityMediumBg, other.priorityMediumBg, t)!,
      priorityLow: Color.lerp(priorityLow, other.priorityLow, t)!,
      priorityLowBg: Color.lerp(priorityLowBg, other.priorityLowBg, t)!,
    );
  }
}
