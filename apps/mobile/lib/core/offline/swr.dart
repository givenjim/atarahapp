/// Stale-while-revalidate for a screen's first payload: yields the copy saved on the device straight away (when
/// there is one), then the server's answer. If the server cannot be reached and there was a saved copy, the
/// saved copy stays on screen and no error is raised; with nothing saved the failure is rethrown so the screen can
/// say so. Nothing is ever written back from the saved copy.
Stream<T> staleWhileRevalidate<T>({
  required Future<T?> Function() cached,
  required Future<T> Function() fetch,
}) async* {
  T? stale;
  try {
    stale = await cached();
  } on Object {
    stale = null;
  }
  if (stale != null) yield stale;
  try {
    yield await fetch();
  } on Object {
    if (stale == null) rethrow;
  }
}
