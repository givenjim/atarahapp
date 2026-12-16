import 'package:atarah/core/api/generated/export.dart';
import 'package:atarah/core/networking/failures.dart';
import 'package:atarah/features/ai/ai_repository.dart';

/// In-memory stand-in for [AiRepository]. It records what was generated and applied, so a test can prove that
/// generating alone never writes and that Apply writes exactly the text shown.
class FakeAiRepository implements AiRepository {
  FakeAiRepository({
    this.testMode = true,
    this.failure,
    this.applyFailure,
    this.current = 'I edit films.',
    this.used = 3,
    this.cap = 20,
  });

  bool testMode;

  /// Thrown by every generate call when set.
  AppFailure? failure;

  /// Thrown by every apply call when set.
  AppFailure? applyFailure;
  String? current;
  int used;
  int cap;

  final List<String> generated = [];
  final List<String> tones = [];
  final List<String> applied = [];
  final List<List<String>> prepared = [];

  void _gen(String what, [String? tone]) {
    generated.add(what);
    if (tone != null) tones.add(tone);
    final f = failure;
    if (f != null) throw f;
  }

  static const _interaction = '11111111-1111-4111-8111-111111111111';

  String _text(String tone) => switch (tone) {
    'warm' => 'Warm: Wanjiru edits films and loves to collaborate.',
    'short' => 'Short: Wanjiru edits films.',
    _ => 'Professional: Wanjiru is a film editor based in Nairobi.',
  };

  @override
  Future<AiStatusDto> status() async => AiStatusDto(
    capabilities: const [],
    quota: AiQuotaDto(plan: AiQuotaDtoPlan.free, used: used, cap: cap),
  );

  @override
  Future<BioSuggestionDto> improveBio(String tone) async {
    _gen('improveBio', tone);
    return _bio(tone);
  }

  @override
  Future<BioSuggestionDto> draftBio(String tone) async {
    _gen('draftBio', tone);
    return _bio(tone);
  }

  BioSuggestionDto _bio(String tone) => BioSuggestionDto(
    aiAssisted: true,
    applied: false,
    testMode: testMode,
    interactionId: _interaction,
    templateVersion: 'ai_bio@1',
    current: current,
    suggestion: _text(tone),
    tone: tone,
    maxLength: 160,
  );

  @override
  Future<AppliedBioDto> applyBio(String text) async {
    final f = applyFailure;
    if (f != null) throw f;
    applied.add(text);
    return AppliedBioDto(bio: text, aiAssisted: true);
  }

  @override
  Future<ProjectSuggestionDto> describeProject(String id, String tone) async {
    _gen('describeProject', tone);
    return ProjectSuggestionDto(
      aiAssisted: true,
      applied: false,
      testMode: testMode,
      interactionId: _interaction,
      templateVersion: 'ai_project_description@1',
      projectId: id,
      current: current,
      suggestion: 'Mvua video, where I worked as editor.',
      tone: tone,
    );
  }

  @override
  Future<AppliedProjectDescriptionDto> applyProject(
    String id,
    String text,
  ) async {
    final f = applyFailure;
    if (f != null) throw f;
    applied.add(text);
    return AppliedProjectDescriptionDto(
      projectId: id,
      description: text,
      aiAssisted: true,
    );
  }

  @override
  Future<OppExplanationDto> explain(String opportunityId) async {
    _gen('explain');
    return OppExplanationDto(
      aiAssisted: true,
      applied: false,
      testMode: testMode,
      interactionId: _interaction,
      templateVersion: 'opp_ai@1',
      opportunityId: opportunityId,
      summary: 'A fund for new short films by Kenyan filmmakers.',
      keyPoints: const ['Type: Grant'],
      prepare: const ['Gather three film samples'],
      timing: 'Apply by 2026-12-30.',
      points: const [
        OppPointDto(
          kind: 'qualify',
          tone: 'warn',
          title: 'Not quite yet',
          text: 'Your profile is missing 1 requirement.',
        ),
        OppPointDto(
          kind: 'prepare',
          tone: 'warn',
          title: 'Prepare',
          text: 'Three published projects',
        ),
        OppPointDto(
          kind: 'timing',
          tone: 'info',
          title: 'Timing',
          text: 'Closes 2026-12-30.',
        ),
      ],
      verdict: 'MISSING',
      met: const [],
      missing: const [
        OppGapItemDto(
          ruleId: '22222222-2222-4222-8222-222222222222',
          label: 'Three published projects',
          fixLabel: 'Add',
          fixPath: '/portfolio',
        ),
      ],
    );
  }

  @override
  Future<PrepareResultDto> prepare(
    String opportunityId,
    List<String> ideas,
  ) async {
    final f = applyFailure;
    if (f != null) throw f;
    prepared.add(ideas);
    return PrepareResultDto(
      opportunityId: opportunityId,
      checklist: [
        const ChecklistItemDto(
          id: 'gap-1',
          label: 'Three published projects',
          done: false,
          source: 'missing',
          fixLabel: 'Add',
          fixPath: '/portfolio',
        ),
        for (final i in ideas)
          ChecklistItemDto(id: 'ai-$i', label: i, done: false, source: 'ai'),
      ],
    );
  }

  @override
  Future<LearnNextDto> learnNext() async {
    _gen('learnNext');
    return LearnNextDto(
      aiAssisted: true,
      applied: false,
      testMode: testMode,
      interactionId: _interaction,
      templateVersion: 'learn_next@1',
      recommendations: const [
        LearnRecommendationDto(
          contentId: 'c-1',
          title: 'Colour grading basics',
          type: 'COURSE',
          level: 'BEGINNER',
          summary: 'Grade your first short.',
          reason: 'A good next step for your discipline.',
        ),
      ],
    );
  }
}
