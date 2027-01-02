import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' show GlobalMaterialLocalizations;
import 'package:intl/intl.dart' as intl;

import 'app_localizations_es.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations)!;
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegates.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        ...GlobalMaterialLocalizations.delegates,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[Locale('es')];

  /// No description provided for @appName.
  ///
  /// In es, this message translates to:
  /// **'Semestr'**
  String get appName;

  /// No description provided for @appTagline.
  ///
  /// In es, this message translates to:
  /// **'Agenda académica para educación superior'**
  String get appTagline;

  /// No description provided for @timezoneLabel.
  ///
  /// In es, this message translates to:
  /// **'Zona horaria: {timezone}'**
  String timezoneLabel(String timezone);

  /// No description provided for @requiredFieldsHint.
  ///
  /// In es, this message translates to:
  /// **'Los campos marcados con * son obligatorios.'**
  String get requiredFieldsHint;

  /// No description provided for @navToday.
  ///
  /// In es, this message translates to:
  /// **'Hoy'**
  String get navToday;

  /// No description provided for @navAgenda.
  ///
  /// In es, this message translates to:
  /// **'Agenda'**
  String get navAgenda;

  /// No description provided for @navCalendar.
  ///
  /// In es, this message translates to:
  /// **'Calendario'**
  String get navCalendar;

  /// No description provided for @navCourses.
  ///
  /// In es, this message translates to:
  /// **'Cursos'**
  String get navCourses;

  /// No description provided for @navProfile.
  ///
  /// In es, this message translates to:
  /// **'Perfil'**
  String get navProfile;

  /// No description provided for @navNewActivity.
  ///
  /// In es, this message translates to:
  /// **'Nueva actividad'**
  String get navNewActivity;

  /// No description provided for @navLogin.
  ///
  /// In es, this message translates to:
  /// **'Iniciar sesión'**
  String get navLogin;

  /// No description provided for @navRegister.
  ///
  /// In es, this message translates to:
  /// **'Crear cuenta'**
  String get navRegister;

  /// No description provided for @themeLight.
  ///
  /// In es, this message translates to:
  /// **'Claro'**
  String get themeLight;

  /// No description provided for @themeDark.
  ///
  /// In es, this message translates to:
  /// **'Oscuro'**
  String get themeDark;

  /// No description provided for @themeSystem.
  ///
  /// In es, this message translates to:
  /// **'Sistema'**
  String get themeSystem;

  /// No description provided for @themeSwitchTooltip.
  ///
  /// In es, this message translates to:
  /// **'Cambiar tema ({mode})'**
  String themeSwitchTooltip(String mode);

  /// No description provided for @statusPending.
  ///
  /// In es, this message translates to:
  /// **'Pendiente'**
  String get statusPending;

  /// No description provided for @statusOverdue.
  ///
  /// In es, this message translates to:
  /// **'Atrasada'**
  String get statusOverdue;

  /// No description provided for @statusCompleted.
  ///
  /// In es, this message translates to:
  /// **'Completada'**
  String get statusCompleted;

  /// No description provided for @priorityHigh.
  ///
  /// In es, this message translates to:
  /// **'Alta'**
  String get priorityHigh;

  /// No description provided for @priorityMedium.
  ///
  /// In es, this message translates to:
  /// **'Media'**
  String get priorityMedium;

  /// No description provided for @priorityLow.
  ///
  /// In es, this message translates to:
  /// **'Baja'**
  String get priorityLow;

  /// No description provided for @activityTypeTask.
  ///
  /// In es, this message translates to:
  /// **'Tarea'**
  String get activityTypeTask;

  /// No description provided for @activityTypeExam.
  ///
  /// In es, this message translates to:
  /// **'Examen'**
  String get activityTypeExam;

  /// No description provided for @activityTypeProject.
  ///
  /// In es, this message translates to:
  /// **'Proyecto'**
  String get activityTypeProject;

  /// No description provided for @activityTypePresentation.
  ///
  /// In es, this message translates to:
  /// **'Exposición'**
  String get activityTypePresentation;

  /// No description provided for @activityTypeOther.
  ///
  /// In es, this message translates to:
  /// **'Otro'**
  String get activityTypeOther;

  /// No description provided for @educationUniversity.
  ///
  /// In es, this message translates to:
  /// **'Universidad'**
  String get educationUniversity;

  /// No description provided for @educationInstitute.
  ///
  /// In es, this message translates to:
  /// **'Instituto'**
  String get educationInstitute;

  /// No description provided for @educationMasters.
  ///
  /// In es, this message translates to:
  /// **'Maestría'**
  String get educationMasters;

  /// No description provided for @educationDoctorate.
  ///
  /// In es, this message translates to:
  /// **'Doctorado'**
  String get educationDoctorate;

  /// No description provided for @educationOther.
  ///
  /// In es, this message translates to:
  /// **'Otro'**
  String get educationOther;

  /// No description provided for @courseColorCobalt.
  ///
  /// In es, this message translates to:
  /// **'Azul cobalto'**
  String get courseColorCobalt;

  /// No description provided for @courseColorEmerald.
  ///
  /// In es, this message translates to:
  /// **'Verde esmeralda'**
  String get courseColorEmerald;

  /// No description provided for @courseColorViolet.
  ///
  /// In es, this message translates to:
  /// **'Violeta'**
  String get courseColorViolet;

  /// No description provided for @courseColorAmber.
  ///
  /// In es, this message translates to:
  /// **'Ámbar'**
  String get courseColorAmber;

  /// No description provided for @courseColorMagenta.
  ///
  /// In es, this message translates to:
  /// **'Magenta'**
  String get courseColorMagenta;

  /// No description provided for @courseColorCyan.
  ///
  /// In es, this message translates to:
  /// **'Cian'**
  String get courseColorCyan;

  /// No description provided for @courseColorOrange.
  ///
  /// In es, this message translates to:
  /// **'Naranja'**
  String get courseColorOrange;

  /// No description provided for @courseColorSlate.
  ///
  /// In es, this message translates to:
  /// **'Pizarra'**
  String get courseColorSlate;

  /// No description provided for @commonRetry.
  ///
  /// In es, this message translates to:
  /// **'Reintentar'**
  String get commonRetry;

  /// No description provided for @commonCancel.
  ///
  /// In es, this message translates to:
  /// **'Cancelar'**
  String get commonCancel;

  /// No description provided for @commonSave.
  ///
  /// In es, this message translates to:
  /// **'Guardar'**
  String get commonSave;

  /// No description provided for @commonLoading.
  ///
  /// In es, this message translates to:
  /// **'Cargando...'**
  String get commonLoading;

  /// No description provided for @commonOffline.
  ///
  /// In es, this message translates to:
  /// **'Sin conexión'**
  String get commonOffline;

  /// No description provided for @commonGenericError.
  ///
  /// In es, this message translates to:
  /// **'Ocurrió un error inesperado. Inténtalo nuevamente.'**
  String get commonGenericError;

  /// No description provided for @placeholderTodaySubtitle.
  ///
  /// In es, this message translates to:
  /// **'Entregas de hoy y actividades atrasadas en tu zona horaria.'**
  String get placeholderTodaySubtitle;

  /// No description provided for @placeholderAgendaSubtitle.
  ///
  /// In es, this message translates to:
  /// **'Organiza, filtra y busca todas tus actividades del semestre.'**
  String get placeholderAgendaSubtitle;

  /// No description provided for @placeholderCalendarSubtitle.
  ///
  /// In es, this message translates to:
  /// **'Visualiza tus entregas por mes, semana y día.'**
  String get placeholderCalendarSubtitle;

  /// No description provided for @placeholderCoursesSubtitle.
  ///
  /// In es, this message translates to:
  /// **'Gestiona tus cursos, colores y archivado.'**
  String get placeholderCoursesSubtitle;

  /// No description provided for @placeholderProfileSubtitle.
  ///
  /// In es, this message translates to:
  /// **'Configura zona horaria, formato de fecha, apariencia y enlace ICS.'**
  String get placeholderProfileSubtitle;

  /// No description provided for @placeholderLoginSubtitle.
  ///
  /// In es, this message translates to:
  /// **'Inicia sesión en tu cuenta Semestr.'**
  String get placeholderLoginSubtitle;

  /// No description provided for @placeholderRegisterSubtitle.
  ///
  /// In es, this message translates to:
  /// **'Crea tu cuenta aceptando términos y edad mínima.'**
  String get placeholderRegisterSubtitle;

  /// No description provided for @quickCaptureComingSoon.
  ///
  /// In es, this message translates to:
  /// **'La captura rápida de actividades se habilitará próximamente.'**
  String get quickCaptureComingSoon;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['es'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'es':
      return AppLocalizationsEs();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
