package com.guest0070.cardnight

import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.View
import android.view.WindowManager
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

/** Android-only glue: system bars, the back button and the screen timeout. */
class MainActivity : TauriActivity() {
  private val handler = Handler(Looper.getMainLooper())
  private val checkScreen = Runnable { keepScreenOn() }
  private var lastTouch = 0L
  private var webView: WebView? = null
  private var gameOpen = false
  private var inRoom = false
  private var askingPage = false

  private val backCallback = object : OnBackPressedCallback(true) {
    override fun handleOnBackPressed() {
      val page = webView
      // A second press while the page has not answered means it is stuck.
      if (page == null || askingPage) return leave()
      askingPage = true
      page.evaluateJavascript("!!window.__cardNightBack?.()") { handled ->
        askingPage = false
        if (handled != "true") leave()
      }
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    val bars = SystemBarStyle.dark(TEAL)
    enableEdgeToEdge(bars, bars)
    super.onCreate(savedInstanceState)

    // Android 15 draws apps behind the system bars. Pad the page clear of the
    // bars and the notch; the padding shows the same teal as the page.
    val content = findViewById<View>(android.R.id.content)
    content.setBackgroundColor(TEAL)
    ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
      val safe = insets.getInsets(
        WindowInsetsCompat.Type.systemBars() or
          WindowInsetsCompat.Type.displayCutout() or
          WindowInsetsCompat.Type.ime()
      )
      view.setPadding(safe.left, safe.top, safe.right, safe.bottom)
      WindowInsetsCompat.CONSUMED
    }
  }

  override fun onWebViewCreate(webView: WebView) {
    this.webView = webView
    takeBackButton()
  }

  // Also called when the page changes its #hash, which names the open game.
  override fun onWebViewHistoryChanged(webView: WebView) {
    super.onWebViewHistoryChanged(webView)
    takeBackButton()
    gameOpen = !Uri.parse(webView.url ?: "").fragment.isNullOrEmpty()
    lastTouch = SystemClock.elapsedRealtime()
    keepScreenOn()
  }

  override fun onUserInteraction() {
    super.onUserInteraction()
    lastTouch = SystemClock.elapsedRealtime()
    keepScreenOn()
  }

  override fun onResume() {
    super.onResume()
    lastTouch = SystemClock.elapsedRealtime()
    keepScreenOn()
  }

  override fun onPause() {
    handler.removeCallbacks(checkScreen)
    super.onPause()
  }

  /** The newest callback wins, and Tauri adds its own (history back). */
  private fun takeBackButton() {
    backCallback.remove()
    onBackPressedDispatcher.addCallback(this, backCallback)
  }

  /**
   * Awake while a game is open, until ten minutes pass without a touch, and all
   * the time in a room with others: if the host's screen goes off, Android may
   * freeze the app and the table with it.
   */
  private fun keepScreenOn() {
    handler.removeCallbacks(checkScreen)
    handler.postDelayed(checkScreen, 10_000L)
    val idle = SystemClock.elapsedRealtime() - lastTouch
    val playing = gameOpen && idle < 10 * 60 * 1000L
    setScreenOn(playing || inRoom)
    webView?.evaluateJavascript("!!(window.MP && window.MP.on)") { answer ->
      inRoom = answer == "true"
      setScreenOn(playing || inRoom)
    }
  }

  private fun setScreenOn(on: Boolean) {
    val flag = WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
    if (on) window.addFlags(flag) else window.clearFlags(flag)
  }

  /** Go to the background rather than finish, so the game is still there. */
  private fun leave() {
    moveTaskToBack(true)
  }

  private companion object {
    val TEAL = Color.rgb(0x07, 0x3c, 0x46)
  }
}
