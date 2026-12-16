# R8 rules for release builds (P3-M6). Flutter and its plugins ship their own consumer rules; these cover the gaps.
# Play Core is referenced by the Flutter engine for deferred components, which Atarah does not use.
-dontwarn com.google.android.play.core.**
# Keep the security channel's handler names readable in crash stack traces from the native layer.
-keepnames class app.atarah.mobile.MainActivity
