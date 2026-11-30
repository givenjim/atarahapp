import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/providers.dart';
import 'membership_repository.dart';

/// Tests replace this with an in-memory fake.
final membershipRepositoryProvider = Provider<MembershipRepository>(
  (ref) => MembershipRepository(
    api: ref.watch(apiClientProvider),
    plain: ref.watch(plainDioProvider),
  ),
);

/// Lets the member choose an evidence file. A seam so tests do not need the platform.
abstract class EvidencePicker {
  /// The chosen file, or null when the member cancelled.
  Future<EvidenceFile?> pick();
}

class DeviceEvidencePicker implements EvidencePicker {
  @override
  Future<EvidenceFile?> pick() async {
    final result = await FilePicker.pickFiles(
      type: FileType.custom,
      allowedExtensions: const ['pdf', 'jpg', 'jpeg', 'png', 'webp'],
    );
    final picked = result.firstOrNull;
    final path = picked?.path;
    if (picked == null || path == null) return null;
    final ext = picked.name.split('.').last.toLowerCase();
    return EvidenceFile(
      path: path,
      name: picked.name,
      mimeType: switch (ext) {
        'pdf' => 'application/pdf',
        'png' => 'image/png',
        'webp' => 'image/webp',
        _ => 'image/jpeg',
      },
      sizeBytes: await File(path).length(),
    );
  }
}

final evidencePickerProvider = Provider<EvidencePicker>(
  (ref) => DeviceEvidencePicker(),
);
