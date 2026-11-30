import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:image_picker/image_picker.dart';

import '../portfolio/portfolio_repository.dart' show PickedMedia;

/// Lets the member take a photo of their ID or choose a file (a certificate, a scan). A seam so tests do not need the
/// camera or the platform file picker.
abstract class EvidencePicker {
  /// Opens the camera. Null when the member cancelled.
  Future<PickedMedia?> capture();

  /// Opens the gallery or file picker (JPEG, PNG, WebP or PDF). Null when the member cancelled.
  Future<PickedMedia?> choose({bool allowPdf = true});
}

class DeviceEvidencePicker implements EvidencePicker {
  DeviceEvidencePicker({ImagePicker? picker})
    : _picker = picker ?? ImagePicker();

  final ImagePicker _picker;

  static const _mime = {
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'png': 'image/png',
    'webp': 'image/webp',
    'pdf': 'application/pdf',
  };

  String _mimeOf(String name) {
    final dot = name.lastIndexOf('.');
    return dot < 0
        ? 'application/octet-stream'
        : (_mime[name.substring(dot + 1).toLowerCase()] ??
              'application/octet-stream');
  }

  @override
  Future<PickedMedia?> capture() async {
    final f = await _picker.pickImage(
      source: ImageSource.camera,
      // Bounded so the 10 MB limit is not hit by a full-size camera photo.
      maxWidth: 2400,
      maxHeight: 2400,
      imageQuality: 88,
    );
    if (f == null) return null;
    return PickedMedia(
      path: f.path,
      name: f.name,
      mimeType: f.mimeType ?? _mimeOf(f.name),
      sizeBytes: await File(f.path).length(),
    );
  }

  @override
  Future<PickedMedia?> choose({bool allowPdf = true}) async {
    final picked = await FilePicker.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['jpg', 'jpeg', 'png', 'webp', if (allowPdf) 'pdf'],
    );
    final file = picked.firstOrNull;
    final path = file?.path;
    if (file == null || path == null) return null;
    return PickedMedia(
      path: path,
      name: file.name,
      mimeType: _mimeOf(file.name),
      sizeBytes: await File(path).length(),
    );
  }
}
