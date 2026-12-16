package app.atarah.mobile

import android.os.Build
import android.view.WindowManager
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.io.File

/**
 * Native security helpers for the Dart side (P3-M6):
 * - `setSecure(true|false)` toggles FLAG_SECURE, which blocks screenshots, screen recording and the task-switcher
 *   thumbnail. Dart turns it on only while a payment or verification screen is showing.
 * - `deviceIntegrity()` is an ADVISORY check for a rooted or tampered device. The app warns; it never blocks.
 */
class MainActivity : FlutterActivity() {
    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "app.atarah.mobile/security")
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "setSecure" -> {
                        val on = call.arguments as? Boolean ?: false
                        if (on) {
                            window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
                        } else {
                            window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
                        }
                        result.success(null)
                    }
                    "deviceIntegrity" -> result.success(looksRooted())
                    else -> result.notImplemented()
                }
            }
    }

    /** Heuristics only: test-keys build, a su binary in common places. Easy to defeat, so advisory by design. */
    private fun looksRooted(): Boolean {
        if (Build.TAGS?.contains("test-keys") == true) return true
        val paths = listOf(
            "/system/bin/su", "/system/xbin/su", "/sbin/su", "/system/sd/xbin/su",
            "/system/app/Superuser.apk", "/data/local/xbin/su", "/data/local/bin/su",
            "/su/bin/su",
        )
        return paths.any { File(it).exists() }
    }
}
