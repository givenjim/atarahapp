import 'dart:io';

import 'package:dio/dio.dart';

import '../../core/api/generated/export.dart';
import '../../core/networking/failures.dart';
import '../portfolio/portfolio_repository.dart' show PickedMedia;

/// Everything Verified Creative and skill verification need from the API, with errors mapped to typed failures.
/// Widgets go through providers; tests replace this with an in-memory fake.
class VerificationRepository {
  VerificationRepository({required this._api, required this._plain});

  final AtarahApiClient _api;

  /// A Dio with no auth interceptor: the signed upload address carries its own authority and must not receive the
  /// member's bearer token.
  final Dio _plain;

  static const _processingTimeout = Duration(minutes: 3);
  static const _processingPoll = Duration(seconds: 1);

  Future<T> _guard<T>(Future<T> Function() call) async {
    try {
      return await call();
    } on Object catch (e) {
      throw mapError(e);
    }
  }

  Future<VerificationOverviewDto> overview() =>
      _guard(() async => (await _api.verification.verificationOverview()).data);

  Future<CaseViewDto> creative() =>
      _guard(() async => (await _api.verification.verificationCreative()).data);

  Future<CaseViewDto> startCreative() => _guard(
    () async => (await _api.verification.startCreativeVerification()).data,
  );

  Future<CaseViewDto> skill(String skillId) => _guard(
    () async =>
        (await _api.verification.verificationSkill(skillId: skillId)).data,
  );

  Future<CaseViewDto> startSkill(String skillId) => _guard(
    () async =>
        (await _api.verification.startSkillVerification(skillId: skillId)).data,
  );

  Future<CaseViewDto> addProject(String caseId, String projectId) => _guard(
    () async => (await _api.verification.addVerificationEvidence(
      id: caseId,
      body: AddEvidenceDto(
        type: AddEvidenceDtoType.portfolioProject,
        projectId: projectId,
      ),
    )).data,
  );

  Future<CaseViewDto> addLink(String caseId, String url, {String? label}) =>
      _guard(
        () async => (await _api.verification.addVerificationEvidence(
          id: caseId,
          body: AddEvidenceDto(
            type: AddEvidenceDtoType.link,
            url: url,
            label: label,
          ),
        )).data,
      );

  Future<CaseViewDto> removeEvidence(String caseId, String evidenceId) =>
      _guard(
        () async => (await _api.verification.removeVerificationEvidence(
          id: caseId,
          evidenceId: evidenceId,
        )).data,
      );

  Future<CaseViewDto> addReference(
    String caseId, {
    required String name,
    required String email,
    required String relationship,
  }) => _guard(
    () async => (await _api.verification.addVerificationReference(
      id: caseId,
      body: AddReferenceDto(
        name: name,
        email: email,
        relationship: relationship,
      ),
    )).data,
  );

  Future<CaseViewDto> resendReference(String caseId, String referenceId) =>
      _guard(
        () async => (await _api.verification.resendVerificationReference(
          id: caseId,
          referenceId: referenceId,
        )).data,
      );

  Future<CaseViewDto> submit(String caseId) => _guard(
    () async => (await _api.verification.submitVerification(id: caseId)).data,
  );

  /// Sends [file] to the private evidence bucket (signed PUT, confirm, wait for validation) and attaches it to the
  /// case as [type] (a government ID or a document such as a certificate). Returns the refreshed case.
  Future<CaseViewDto> uploadEvidence(
    String caseId,
    PickedMedia file, {
    required AddEvidenceDtoType type,
    String? label,
    void Function(double progress)? onProgress,
  }) => _guard(() async {
    final ticket = (await _api.verification.requestEvidenceUpload(
      id: caseId,
      body: UploadEvidenceFileDto(
        kind: file.isImage
            ? UploadEvidenceFileDtoKind.image
            : UploadEvidenceFileDtoKind.document,
        mimeType: file.mimeType,
        sizeBytes: file.sizeBytes,
      ),
    )).data;
    await _plain.put<void>(
      ticket.uploadUrl,
      data: File(file.path).openRead(),
      onSendProgress: (sent, total) {
        if (total > 0) onProgress?.call(sent / total);
      },
      options: Options(
        headers: {
          ...ticket.headers,
          Headers.contentLengthHeader: file.sizeBytes,
        },
        sendTimeout: const Duration(minutes: 5),
        validateStatus: (s) => s != null && s >= 200 && s < 300,
      ),
    );
    var asset = (await _api.media.complete(id: ticket.id)).data;
    final deadline = DateTime.now().add(_processingTimeout);
    while (asset.status != MediaAssetDtoStatus.ready) {
      if (asset.status == MediaAssetDtoStatus.rejected ||
          asset.status == MediaAssetDtoStatus.deleted) {
        throw ApiFailure(
          code: 'VALIDATION_ERROR',
          message:
              asset.rejectionReason ??
              'That file could not be used. Try another one.',
          statusCode: 400,
        );
      }
      if (DateTime.now().isAfter(deadline)) {
        throw const NetworkFailure(timedOut: true);
      }
      await Future<void>.delayed(_processingPoll);
      asset = (await _api.media.getApiV1MediaId(id: ticket.id)).data;
    }
    return (await _api.verification.addVerificationEvidence(
      id: caseId,
      body: AddEvidenceDto(type: type, mediaAssetId: ticket.id, label: label),
    )).data;
  });
}
