import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api/generated/export.dart';
import '../../core/providers.dart';
import 'ai_repository.dart';

final aiRepositoryProvider = Provider<AiRepository>(
  (ref) => AiRepository(api: ref.watch(apiClientProvider)),
);

/// What may be offered and how much of the monthly allowance is left. Refreshed after every generation.
final aiStatusProvider = FutureProvider.autoDispose<AiStatusDto>(
  (ref) => ref.watch(aiRepositoryProvider).status(),
);
