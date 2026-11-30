import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../core/api/generated/export.dart';
import '../../core/providers.dart';
import 'evidence_picker.dart';
import 'verification_repository.dart';

part 'verification_providers.g.dart';

@Riverpod(keepAlive: true)
VerificationRepository verificationRepository(Ref ref) =>
    VerificationRepository(
      api: ref.watch(apiClientProvider),
      plain: ref.watch(plainDioProvider),
    );

/// The camera and file picker. Replaced in tests.
@Riverpod(keepAlive: true)
EvidencePicker evidencePicker(Ref ref) => DeviceEvidencePicker();

/// The member's Verified Creative case (a shell with the requirements when nothing was started).
@riverpod
class CreativeVerification extends _$CreativeVerification {
  @override
  Future<CaseViewDto> build() =>
      ref.watch(verificationRepositoryProvider).creative();

  void put(CaseViewDto next) => state = AsyncData(next);
}

/// The member's verification case for one skill.
@riverpod
class SkillVerification extends _$SkillVerification {
  @override
  Future<CaseViewDto> build(String skillId) =>
      ref.watch(verificationRepositoryProvider).skill(skillId);

  void put(CaseViewDto next) => state = AsyncData(next);
}
