// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'verification_providers.dart';

// **************************************************************************
// RiverpodGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, type=warning

@ProviderFor(verificationRepository)
final verificationRepositoryProvider = VerificationRepositoryProvider._();

final class VerificationRepositoryProvider
    extends
        $FunctionalProvider<
          VerificationRepository,
          VerificationRepository,
          VerificationRepository
        >
    with $Provider<VerificationRepository> {
  VerificationRepositoryProvider._()
    : super(
        from: null,
        argument: null,
        retry: null,
        name: r'verificationRepositoryProvider',
        isAutoDispose: false,
        dependencies: null,
        $allTransitiveDependencies: null,
      );

  @override
  String debugGetCreateSourceHash() => _$verificationRepositoryHash();

  @$internal
  @override
  $ProviderElement<VerificationRepository> $createElement(
    $ProviderPointer pointer,
  ) => $ProviderElement(pointer);

  @override
  VerificationRepository create(Ref ref) {
    return verificationRepository(ref);
  }

  /// {@macro riverpod.override_with_value}
  Override overrideWithValue(VerificationRepository value) {
    return $ProviderOverride(
      origin: this,
      providerOverride: $SyncValueProvider<VerificationRepository>(value),
    );
  }
}

String _$verificationRepositoryHash() =>
    r'a8d57e147403b32cd8c1791d2cac7a34ce342750';

/// The camera and file picker. Replaced in tests.

@ProviderFor(evidencePicker)
final evidencePickerProvider = EvidencePickerProvider._();

/// The camera and file picker. Replaced in tests.

final class EvidencePickerProvider
    extends $FunctionalProvider<EvidencePicker, EvidencePicker, EvidencePicker>
    with $Provider<EvidencePicker> {
  /// The camera and file picker. Replaced in tests.
  EvidencePickerProvider._()
    : super(
        from: null,
        argument: null,
        retry: null,
        name: r'evidencePickerProvider',
        isAutoDispose: false,
        dependencies: null,
        $allTransitiveDependencies: null,
      );

  @override
  String debugGetCreateSourceHash() => _$evidencePickerHash();

  @$internal
  @override
  $ProviderElement<EvidencePicker> $createElement($ProviderPointer pointer) =>
      $ProviderElement(pointer);

  @override
  EvidencePicker create(Ref ref) {
    return evidencePicker(ref);
  }

  /// {@macro riverpod.override_with_value}
  Override overrideWithValue(EvidencePicker value) {
    return $ProviderOverride(
      origin: this,
      providerOverride: $SyncValueProvider<EvidencePicker>(value),
    );
  }
}

String _$evidencePickerHash() => r'e52127ef3976046485c7f5eb88229ce2701d08c6';

/// The member's Verified Creative case (a shell with the requirements when nothing was started).

@ProviderFor(CreativeVerification)
final creativeVerificationProvider = CreativeVerificationProvider._();

/// The member's Verified Creative case (a shell with the requirements when nothing was started).
final class CreativeVerificationProvider
    extends $AsyncNotifierProvider<CreativeVerification, CaseViewDto> {
  /// The member's Verified Creative case (a shell with the requirements when nothing was started).
  CreativeVerificationProvider._()
    : super(
        from: null,
        argument: null,
        retry: null,
        name: r'creativeVerificationProvider',
        isAutoDispose: true,
        dependencies: null,
        $allTransitiveDependencies: null,
      );

  @override
  String debugGetCreateSourceHash() => _$creativeVerificationHash();

  @$internal
  @override
  CreativeVerification create() => CreativeVerification();
}

String _$creativeVerificationHash() =>
    r'3456e79fd979eff721344e581f4c916fe0f4dc13';

/// The member's Verified Creative case (a shell with the requirements when nothing was started).

abstract class _$CreativeVerification extends $AsyncNotifier<CaseViewDto> {
  FutureOr<CaseViewDto> build();
  @$mustCallSuper
  @override
  WhenComplete runBuild() {
    final ref = this.ref as $Ref<AsyncValue<CaseViewDto>, CaseViewDto>;
    final element =
        ref.element
            as $ClassProviderElement<
              AnyNotifier<AsyncValue<CaseViewDto>, CaseViewDto>,
              AsyncValue<CaseViewDto>,
              Object?,
              Object?
            >;
    return element.handleCreate(ref, build);
  }
}

/// The member's verification case for one skill.

@ProviderFor(SkillVerification)
final skillVerificationProvider = SkillVerificationFamily._();

/// The member's verification case for one skill.
final class SkillVerificationProvider
    extends $AsyncNotifierProvider<SkillVerification, CaseViewDto> {
  /// The member's verification case for one skill.
  SkillVerificationProvider._({
    required SkillVerificationFamily super.from,
    required String super.argument,
  }) : super(
         retry: null,
         name: r'skillVerificationProvider',
         isAutoDispose: true,
         dependencies: null,
         $allTransitiveDependencies: null,
       );

  @override
  String debugGetCreateSourceHash() => _$skillVerificationHash();

  @override
  String toString() {
    return r'skillVerificationProvider'
        ''
        '($argument)';
  }

  @$internal
  @override
  SkillVerification create() => SkillVerification();

  @override
  bool operator ==(Object other) {
    return other is SkillVerificationProvider && other.argument == argument;
  }

  @override
  int get hashCode {
    return argument.hashCode;
  }
}

String _$skillVerificationHash() => r'b8a6c90d0c276abd68dc917ba062d3f39efed06c';

/// The member's verification case for one skill.

final class SkillVerificationFamily extends $Family
    with
        $ClassFamilyOverride<
          SkillVerification,
          AsyncValue<CaseViewDto>,
          CaseViewDto,
          FutureOr<CaseViewDto>,
          String
        > {
  SkillVerificationFamily._()
    : super(
        retry: null,
        name: r'skillVerificationProvider',
        dependencies: null,
        $allTransitiveDependencies: null,
        isAutoDispose: true,
      );

  /// The member's verification case for one skill.

  SkillVerificationProvider call(String skillId) =>
      SkillVerificationProvider._(argument: skillId, from: this);

  @override
  String toString() => r'skillVerificationProvider';
}

/// The member's verification case for one skill.

abstract class _$SkillVerification extends $AsyncNotifier<CaseViewDto> {
  late final _$args = ref.$arg as String;
  String get skillId => _$args;

  FutureOr<CaseViewDto> build(String skillId);
  @$mustCallSuper
  @override
  WhenComplete runBuild() {
    final ref = this.ref as $Ref<AsyncValue<CaseViewDto>, CaseViewDto>;
    final element =
        ref.element
            as $ClassProviderElement<
              AnyNotifier<AsyncValue<CaseViewDto>, CaseViewDto>,
              AsyncValue<CaseViewDto>,
              Object?,
              Object?
            >;
    return element.handleCreate(ref, () => build(_$args));
  }
}
