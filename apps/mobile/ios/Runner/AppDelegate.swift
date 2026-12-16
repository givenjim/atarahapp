import Flutter
import UIKit

@main
@objc class AppDelegate: FlutterAppDelegate, FlutterImplicitEngineDelegate {
  /// P3-M6: set from Dart while a payment or verification screen is showing. iOS has no FLAG_SECURE, so while this is
  /// on we cover the window as the app goes to the background (task-switcher snapshot) and when the screen is captured.
  private var secureScreen = false
  private var cover: UIView?

  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    NotificationCenter.default.addObserver(
      self, selector: #selector(showCover), name: UIApplication.willResignActiveNotification, object: nil)
    NotificationCenter.default.addObserver(
      self, selector: #selector(hideCover), name: UIApplication.didBecomeActiveNotification, object: nil)
    NotificationCenter.default.addObserver(
      self, selector: #selector(captureChanged), name: UIScreen.capturedDidChangeNotification, object: nil)
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  func didInitializeImplicitFlutterEngine(_ engineBridge: FlutterImplicitEngineBridge) {
    GeneratedPluginRegistrant.register(with: engineBridge.pluginRegistry)
    let channel = FlutterMethodChannel(
      name: "app.atarah.mobile/security",
      binaryMessenger: engineBridge.applicationRegistrar.messenger())
    channel.setMethodCallHandler { [weak self] call, result in
      switch call.method {
      case "setSecure":
        self?.secureScreen = (call.arguments as? Bool) ?? false
        if self?.secureScreen != true { self?.hideCover() }
        result(nil)
      case "deviceIntegrity":
        result(AppDelegate.looksJailbroken())
      default:
        result(FlutterMethodNotImplemented)
      }
    }
  }

  @objc private func showCover() {
    guard secureScreen, cover == nil else { return }
    guard let window = UIApplication.shared.connectedScenes
      .compactMap({ ($0 as? UIWindowScene)?.windows.first(where: { $0.isKeyWindow }) }).first
    else { return }
    let view = UIView(frame: window.bounds)
    view.backgroundColor = .systemBackground
    view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    window.addSubview(view)
    cover = view
  }

  @objc private func hideCover() {
    cover?.removeFromSuperview()
    cover = nil
  }

  @objc private func captureChanged() {
    if UIScreen.main.isCaptured { showCover() } else { hideCover() }
  }

  /// Advisory heuristics only (the app warns, never blocks): common jailbreak files and a writable system path.
  private static func looksJailbroken() -> Bool {
    #if targetEnvironment(simulator)
      return false
    #else
      let paths = [
        "/Applications/Cydia.app", "/Library/MobileSubstrate/MobileSubstrate.dylib", "/bin/bash",
        "/usr/sbin/sshd", "/etc/apt", "/private/var/lib/apt/",
      ]
      if paths.contains(where: { FileManager.default.fileExists(atPath: $0) }) { return true }
      let probe = "/private/atarah_jb_probe"
      do {
        try "x".write(toFile: probe, atomically: true, encoding: .utf8)
        try FileManager.default.removeItem(atPath: probe)
        return true
      } catch {
        return false
      }
    #endif
  }
}
