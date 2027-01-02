// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Spanish Castilian (`es`).
class AppLocalizationsEs extends AppLocalizations {
  AppLocalizationsEs([String locale = 'es']) : super(locale);

  @override
  String get appName => 'Semestr';

  @override
  String get appTagline => 'Agenda académica para educación superior';

  @override
  String timezoneLabel(String timezone) {
    return 'Zona horaria: $timezone';
  }

  @override
  String get requiredFieldsHint =>
      'Los campos marcados con * son obligatorios.';

  @override
  String get navToday => 'Hoy';

  @override
  String get navAgenda => 'Agenda';

  @override
  String get navCalendar => 'Calendario';

  @override
  String get navCourses => 'Cursos';

  @override
  String get navProfile => 'Perfil';

  @override
  String get navNewActivity => 'Nueva actividad';

  @override
  String get navLogin => 'Iniciar sesión';

  @override
  String get navRegister => 'Crear cuenta';

  @override
  String get themeLight => 'Claro';

  @override
  String get themeDark => 'Oscuro';

  @override
  String get themeSystem => 'Sistema';

  @override
  String themeSwitchTooltip(String mode) {
    return 'Cambiar tema ($mode)';
  }

  @override
  String get statusPending => 'Pendiente';

  @override
  String get statusOverdue => 'Atrasada';

  @override
  String get statusCompleted => 'Completada';

  @override
  String get priorityHigh => 'Alta';

  @override
  String get priorityMedium => 'Media';

  @override
  String get priorityLow => 'Baja';

  @override
  String get activityTypeTask => 'Tarea';

  @override
  String get activityTypeExam => 'Examen';

  @override
  String get activityTypeProject => 'Proyecto';

  @override
  String get activityTypePresentation => 'Exposición';

  @override
  String get activityTypeOther => 'Otro';

  @override
  String get educationUniversity => 'Universidad';

  @override
  String get educationInstitute => 'Instituto';

  @override
  String get educationMasters => 'Maestría';

  @override
  String get educationDoctorate => 'Doctorado';

  @override
  String get educationOther => 'Otro';

  @override
  String get courseColorCobalt => 'Azul cobalto';

  @override
  String get courseColorEmerald => 'Verde esmeralda';

  @override
  String get courseColorViolet => 'Violeta';

  @override
  String get courseColorAmber => 'Ámbar';

  @override
  String get courseColorMagenta => 'Magenta';

  @override
  String get courseColorCyan => 'Cian';

  @override
  String get courseColorOrange => 'Naranja';

  @override
  String get courseColorSlate => 'Pizarra';

  @override
  String get commonRetry => 'Reintentar';

  @override
  String get commonCancel => 'Cancelar';

  @override
  String get commonSave => 'Guardar';

  @override
  String get commonLoading => 'Cargando...';

  @override
  String get commonOffline => 'Sin conexión';

  @override
  String get commonGenericError =>
      'Ocurrió un error inesperado. Inténtalo nuevamente.';

  @override
  String get placeholderTodaySubtitle =>
      'Entregas de hoy y actividades atrasadas en tu zona horaria.';

  @override
  String get placeholderAgendaSubtitle =>
      'Organiza, filtra y busca todas tus actividades del semestre.';

  @override
  String get placeholderCalendarSubtitle =>
      'Visualiza tus entregas por mes, semana y día.';

  @override
  String get placeholderCoursesSubtitle =>
      'Gestiona tus cursos, colores y archivado.';

  @override
  String get placeholderProfileSubtitle =>
      'Configura zona horaria, formato de fecha, apariencia y enlace ICS.';

  @override
  String get placeholderLoginSubtitle => 'Inicia sesión en tu cuenta Semestr.';

  @override
  String get placeholderRegisterSubtitle =>
      'Crea tu cuenta aceptando términos y edad mínima.';

  @override
  String get quickCaptureComingSoon =>
      'La captura rápida de actividades se habilitará próximamente.';
}
