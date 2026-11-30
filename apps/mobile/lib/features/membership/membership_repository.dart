import 'dart:io';

import 'package:dio/dio.dart';

import '../../core/api/generated/export.dart';
import '../../core/networking/failures.dart';

/// A file the member chose as scholarship evidence (a photo or a PDF).
class EvidenceFile {
  const EvidenceFile({
    required this.path,
    required this.name,
    required this.mimeType,
    required this.sizeBytes,
  });

  final String path;
  final String name;
  final String mimeType;
  final int sizeBytes;

  bool get isPdf => mimeType == 'application/pdf';
}

/// Cancel, resume and the scholarship application. Reading the membership is `AccountRepository.membership`; paying is
/// the shared payment screen. Errors become typed failures; tests replace this with an in-memory fake.
class MembershipRepository {
  MembershipRepository({required this._api, required this._plain});

  final AtarahApiClient _api;

  /// A Dio with no auth interceptor: a signed upload URL carries its own authority and must not receive the bearer token.
  final Dio _plain;

  Future<T> _guard<T>(Future<T> Function() call) async {
    try {
      return await call();
    } on Object catch (e) {
      throw mapError(e);
    }
  }

  Future<MembershipViewDto> cancel() =>
      _guard(() async => (await _api.membership.cancel()).data);

  Future<MembershipViewDto> resume() =>
      _guard(() async => (await _api.membership.resume()).data);

  Future<ScholarshipApplicationDto> apply({
    required ApplyScholarshipDtoCategory category,
    required String institution,
    required String statement,
    String? evidenceMediaId,
  }) => _guard(
    () async => (await _api.membership.apply(
      body: ApplyScholarshipDto(
        category: category,
        institution: institution,
        statement: statement,
        evidenceMediaId: evidenceMediaId,
      ),
    )).data,
  );

  Future<ScholarshipApplicationDto> withdraw() =>
      _guard(() async => (await _api.membership.withdraw()).data);

  /// Uploads the file to the private evidence bucket and tells the server it arrived. Returns the media id to send with
  /// the application. The reviewers (and no one else) can open it.
  Future<String> uploadEvidence(EvidenceFile file) => _guard(() async {
    final ticket = (await _api.membership.evidence(
      body: ScholarshipEvidenceUploadDto(
        kind: file.isPdf
            ? ScholarshipEvidenceUploadDtoKind.document
            : ScholarshipEvidenceUploadDtoKind.image,
        mimeType: file.mimeType,
        sizeBytes: file.sizeBytes,
      ),
    )).data;
    await _plain.put<void>(
      ticket.uploadUrl,
      data: File(file.path).openRead(),
      options: Options(
        headers: {
          ...ticket.headers,
          Headers.contentLengthHeader: file.sizeBytes,
        },
        validateStatus: (s) => s != null && s >= 200 && s < 300,
      ),
    );
    await _api.media.complete(id: ticket.id);
    return ticket.id;
  });
}
