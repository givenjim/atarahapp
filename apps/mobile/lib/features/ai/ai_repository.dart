import '../../core/api/generated/export.dart';
import '../../core/networking/failures.dart';
import 'ai_strings.dart';

/// The contextual AI endpoints (P3-M2) with errors mapped to typed failures. Widgets go through providers; tests
/// replace this with an in-memory fake. Nothing here writes member data except the three `apply*` calls.
class AiRepository {
  AiRepository({required this._api});

  final AtarahApiClient _api;

  Future<T> _guard<T>(Future<T> Function() call) async {
    try {
      return await call();
    } on Object catch (e) {
      throw mapError(e);
    }
  }

  Future<AiStatusDto> status() =>
      _guard(() async => (await _api.ai.status()).data);

  Future<BioSuggestionDto> improveBio(String tone) => _guard(
    () async =>
        (await _api.aiFeatures.improveBio(body: AiToneDto(tone: _tone(tone))))
            .data,
  );

  Future<BioSuggestionDto> draftBio(String tone) => _guard(
    () async =>
        (await _api.aiFeatures.draftBio(body: AiToneDto(tone: _tone(tone))))
            .data,
  );

  Future<AppliedBioDto> applyBio(String text) => _guard(
    () async =>
        (await _api.aiFeatures.applyBio(body: ApplyBioDto(text: text))).data,
  );

  Future<ProjectSuggestionDto> describeProject(String id, String tone) =>
      _guard(
        () async => (await _api.aiFeatures.describeProject(
          id: id,
          body: AiToneDto(tone: _tone(tone)),
        )).data,
      );

  Future<AppliedProjectDescriptionDto> applyProject(String id, String text) =>
      _guard(
        () async => (await _api.aiFeatures.applyProject(
          id: id,
          body: ApplyProjectDescriptionDto(text: text),
        )).data,
      );

  Future<OppExplanationDto> explain(String opportunityId) => _guard(
    () async => (await _api.aiFeatures.explain(id: opportunityId)).data,
  );

  Future<PrepareResultDto> prepare(String opportunityId, List<String> ideas) =>
      _guard(
        () async => (await _api.aiFeatures.prepare(
          id: opportunityId,
          body: PrepareDto(prepare: ideas),
        )).data,
      );

  Future<LearnNextDto> learnNext() =>
      _guard(() async => (await _api.aiFeatures.learnNext()).data);

  static AiToneDtoTone _tone(String t) => switch (t) {
    'warm' => AiToneDtoTone.warm,
    'short' => AiToneDtoTone.short,
    _ => AiToneDtoTone.professional,
  };
}

/// What to tell the member when an AI call fails. A limit or a moderation message is shown as the server wrote it;
/// everything else is the graceful "not available" line, because the member's work was never touched.
String aiFailureMessage(Object error) {
  if (error is ApiFailure) {
    if (error.statusCode == 429 || error.reason == 'MODERATED_INPUT') {
      return error.message;
    }
  }
  return AiStrings.unavailable;
}
