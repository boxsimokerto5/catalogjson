import type { AndroidGenConfig } from '../types/catalog';

export function generateMiniSdkJs(bridgeName = 'GabutAndroid'): string {
  const safeBridge = bridgeName.replace(/[^a-zA-Z0-9_]/g, '') || 'GabutAndroid';
  return `/**
 * Gabut Mini SDK v1.0.0
 * Bridge ringan untuk game HTML5 di dalam Android WebView (dengan fallback browser).
 * Pasang di HTML game: <script src="https://game.gabutgame.my.id/sdk/gabut-sdk.js"></script>
 */
(function (global) {
  'use strict';

  var BRIDGE_NAME = '${safeBridge}';
  var STORAGE_PREFIX = 'gabut_sdk_';
  var listeners = {};
  var state = {
    gameId: 'unknown',
    initialized: false,
    isAndroid: false,
  };

  function getBridge() {
    return global[BRIDGE_NAME] && typeof global[BRIDGE_NAME] === 'object'
      ? global[BRIDGE_NAME]
      : null;
  }

  function emit(eventName, detail) {
    var list = listeners[eventName] || [];
    for (var i = 0; i < list.length; i++) {
      try {
        list[i](detail);
      } catch (err) {
        console.warn('[GabutSDK] Listener error:', err);
      }
    }
  }

  function postToParent(method, payload) {
    try {
      if (global.parent && global.parent !== global) {
        global.parent.postMessage(
          { source: 'gabut-sdk', method: method, payload: payload || {} },
          '*'
        );
      }
    } catch (_) {
      // Ignore cross-origin frame restrictions
    }
  }

  function callNative(method, args, fallbackFn) {
    var bridge = getBridge();
    postToParent(method, { gameId: state.gameId, args: args });
    if (bridge && typeof bridge[method] === 'function') {
      try {
        return bridge[method].apply(bridge, args);
      } catch (err) {
        console.warn('[GabutSDK] Bridge call failed:', method, err);
      }
    }
    if (typeof fallbackFn === 'function') {
      return fallbackFn();
    }
    return undefined;
  }

  var GabutSDK = {
    version: '1.0.0',

    init: function (options) {
      var opts = options || {};
      state.gameId = String(opts.gameId || 'unknown');
      state.initialized = true;
      state.isAndroid = !!getBridge();

      // Sinkronisasi event yang dikirim dari Kotlin WebView ke game
      global.addEventListener('message', function (event) {
        var data = event && event.data;
        if (data && data.source === 'gabut-android' && data.event) {
          emit(data.event, data.payload || {});
        }
      });

      callNative('onInit', [state.gameId]);
      return state;
    },

    ready: function () {
      callNative('ready', [state.gameId]);
    },

    saveScore: function (score) {
      var numericScore = Math.max(0, Math.floor(Number(score) || 0));
      var key = STORAGE_PREFIX + state.gameId + '_highscore';
      return callNative('saveScore', [state.gameId, numericScore], function () {
        try {
          var prev = Number(global.localStorage.getItem(key) || '0');
          if (numericScore > prev) {
            global.localStorage.setItem(key, String(numericScore));
          }
          return Math.max(prev, numericScore);
        } catch (_) {
          return numericScore;
        }
      });
    },

    getHighScore: function () {
      var key = STORAGE_PREFIX + state.gameId + '_highscore';
      return Number(
        callNative('getHighScore', [state.gameId], function () {
          try {
            return Number(global.localStorage.getItem(key) || '0');
          } catch (_) {
            return 0;
          }
        }) || 0
      );
    },

    showAd: function (type) {
      var adType = type === 'rewarded' ? 'rewarded' : 'interstitial';
      callNative('showAd', [adType, state.gameId], function () {
        if (adType === 'rewarded') {
          setTimeout(function () {
            emit('adRewarded', { gameId: state.gameId, type: adType });
          }, 400);
        } else {
          setTimeout(function () {
            emit('adClosed', { gameId: state.gameId, type: adType });
          }, 300);
        }
      });
    },

    vibrate: function (ms) {
      var duration = Math.min(500, Math.max(10, Math.floor(Number(ms) || 40)));
      callNative('vibrate', [duration], function () {
        if (global.navigator && typeof global.navigator.vibrate === 'function') {
          global.navigator.vibrate(duration);
        }
      });
    },

    storage: {
      set: function (key, value) {
        var fullKey = STORAGE_PREFIX + state.gameId + '_' + key;
        var strVal = typeof value === 'string' ? value : JSON.stringify(value);
        try {
          global.localStorage.setItem(fullKey, strVal);
        } catch (_) {
          // Storage full or disabled
        }
        callNative('setStorage', [state.gameId, key, strVal]);
      },
      get: function (key, fallback) {
        var fullKey = STORAGE_PREFIX + state.gameId + '_' + key;
        var raw = callNative('getStorage', [state.gameId, key], function () {
          try {
            return global.localStorage.getItem(fullKey);
          } catch (_) {
            return null;
          }
        });
        if (raw === null || raw === undefined || raw === '') return fallback;
        try {
          return JSON.parse(raw);
        } catch (_) {
          return raw;
        }
      },
    },

    on: function (eventName, callback) {
      if (typeof callback !== 'function') return function () {};
      if (!listeners[eventName]) listeners[eventName] = [];
      listeners[eventName].push(callback);
      return function unsubscribe() {
        listeners[eventName] = (listeners[eventName] || []).filter(function (fn) {
          return fn !== callback;
        });
      };
    },

    close: function () {
      callNative('close', [state.gameId], function () {
        emit('close', { gameId: state.gameId });
      });
    },

    // Dipanggil oleh Android Kotlin via evaluateJavascript("window.GabutSDK.__dispatch('event', payload)")
    __dispatch: function (eventName, payload) {
      emit(eventName, payload || {});
    },
  };

  global.GabutSDK = GabutSDK;
})(window);
`;
}

export function generateHtmlIntegrationSnippet(gameId: string, sdkUrl: string): string {
  const cleanUrl = sdkUrl.trim() || 'https://game.gabutgame.my.id/sdk/gabut-sdk.js';
  return `<!-- Tambahkan sebelum tag </body> di ${gameId}.html -->
<script src="${cleanUrl}"></script>
<script>
  GabutSDK.init({ gameId: '${gameId}' });

  // Beri tahu Android bahwa game sudah siap (sembunyikan loading)
  window.addEventListener('load', function () {
    GabutSDK.ready();
  });

  // Dengarkan event native dari Android
  GabutSDK.on('pause', function () { /* pause audio & game loop */ });
  GabutSDK.on('resume', function () { /* resume game loop */ });
  GabutSDK.on('adRewarded', function () { /* beri bonus nyawa/koin */ });

  // Contoh pemanggilan saat game over
  function onGameOver(score) {
    GabutSDK.vibrate(60);
    GabutSDK.saveScore(score);
    GabutSDK.showAd('interstitial');
  }
</script>`;
}

export function generateCloudflareWorkerSnippet(catalogJsonText: string): string {
  return `// Cloudflare Worker (Statis) — Hosting catalog.json gratis dengan CORS
// Catatan: setiap tambah/edit game, salin ulang JSON lalu deploy ulang Worker ini.
const CATALOG_DATA = ${catalogJsonText.trim()};

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Cache-Control': 'public, max-age=30, must-revalidate',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (url.pathname === '/catalog.json' || url.pathname === '/') {
      return new Response(JSON.stringify(CATALOG_DATA, null, 2), {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json; charset=utf-8',
        },
      });
    }

    return new Response('Not Found', { status: 404, headers: corsHeaders });
  },
};`;
}

export function generateAutoSyncWorkerSnippet(params: {
  projectId: string;
  databaseId: string;
  catalogId: string;
}): string {
  const { projectId, databaseId, catalogId } = params;
  return `// Cloudflare Worker (Auto-Sync) — Baca langsung dari Cloud Firestore ke catalog.json
// Cukup deploy 1x! Setiap tambah/edit/hapus game di Gabut Studio (saat Login Google
// & "Publikasikan untuk Android" aktif) akan OTOMATIS tampil di Android tanpa redeploy Worker.
const PROJECT_ID = '${projectId}';
const DATABASE_ID = '${databaseId}';
const CATALOG_ID = '${catalogId}';

const BASE = \`https://firestore.googleapis.com/v1/projects/\${PROJECT_ID}/databases/\${DATABASE_ID}/documents\`;

function unwrap(field, fallback) {
  if (!field) return fallback;
  if ('stringValue' in field) return field.stringValue;
  if ('integerValue' in field) return Number(field.integerValue);
  if ('doubleValue' in field) return Number(field.doubleValue);
  if ('booleanValue' in field) return field.booleanValue;
  if ('arrayValue' in field) {
    return (field.arrayValue.values || []).map((v) => unwrap(v, ''));
  }
  return fallback;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Cache-Control': 'public, max-age=15, must-revalidate',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // Sajikan file gambar thumbnail statis (public/thumbs/<id>.jpg) lewat Cloudflare Static Assets
    if (url.pathname.startsWith('/thumbs/') && env && env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    if (url.pathname !== '/catalog.json' && url.pathname !== '/') {
      if (env && env.ASSETS) return env.ASSETS.fetch(request);
      return new Response('Not Found', { status: 404, headers: corsHeaders });
    }

    try {
      const [catRes, gamesRes] = await Promise.all([
        fetch(\`\${BASE}/catalogs/\${encodeURIComponent(CATALOG_ID)}\`),
        fetch(\`\${BASE}/catalogs/\${encodeURIComponent(CATALOG_ID)}/games?pageSize=100\`),
      ]);

      if (!catRes.ok) {
        return new Response(
          JSON.stringify({ error: 'Katalog tidak ditemukan atau belum dipublikasikan (isPublic=true).' }),
          { status: catRes.status, headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' } }
        );
      }

      const catDoc = await catRes.json();
      const catFields = catDoc.fields || {};
      const gamesData = gamesRes.ok ? await gamesRes.json() : { documents: [] };

      const games = (gamesData.documents || [])
        .map((doc) => {
          const f = doc.fields || {};
          const gameId = unwrap(f.id, '');
          const rawThumb = String(unwrap(f.thumbnail, '') || '').trim();
          const publicThumb = rawThumb.startsWith('https://')
            ? rawThumb
            : \`\${url.origin}/thumbs/\${gameId}.jpg\`;
          return {
            id: gameId,
            title: unwrap(f.title, ''),
            description: unwrap(f.description, ''),
            url: unwrap(f.url, ''),
            thumbnail: publicThumb,
            category: unwrap(f.category, 'casual'),
            orientation: unwrap(f.orientation, 'portrait'),
            version: unwrap(f.version, '1.0.0'),
            minAppVersion: unwrap(f.minAppVersion, 1),
            enabled: unwrap(f.enabled, true),
            featured: unwrap(f.featured, false),
            sortOrder: unwrap(f.sortOrder, 0),
          };
        })
        .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));

      const payload = {
        schemaVersion: unwrap(catFields.schemaVersion, 1),
        updatedAt: new Date().toISOString().slice(0, 10),
        name: unwrap(catFields.name, 'Gabut Games Catalog'),
        baseUrl: unwrap(catFields.baseUrl, url.origin),
        sdkUrl: unwrap(catFields.sdkUrl, ''),
        minAppVersion: unwrap(catFields.minAppVersion, 1),
        allowedDomains: unwrap(catFields.allowedDomains, []),
        games,
      };

      return new Response(JSON.stringify(payload, null, 2), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
      });
    } catch (err) {
      return new Response(
        JSON.stringify({ error: String(err) }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' } }
      );
    }
  },
};`;
}

export interface AndroidSnippetFile {
  filename: string;
  description: string;
  code: string;
}

export function generateAndroidSnippets(
  config: AndroidGenConfig,
  allowedDomains: string[],
): AndroidSnippetFile[] {
  const pkg = config.packageName.trim() || 'com.gabut.launcher';
  const bridge = config.bridgeName.replace(/[^a-zA-Z0-9_]/g, '') || 'GabutAndroid';
  const catalogUrl = config.catalogUrl.trim() || 'https://game.gabutgame.my.id/catalog.json';
  const safeDomains = allowedDomains.length > 0 ? allowedDomains : ['game.gabutgame.my.id'];
  const domainSetLines = safeDomains.map((d) => `    "${d}",`).join('\n');

  const modelsKt = `package ${pkg}.catalog

import org.json.JSONObject

data class GameCatalog(
    val schemaVersion: Int,
    val updatedAt: String,
    val name: String,
    val baseUrl: String,
    val sdkUrl: String,
    val minAppVersion: Int,
    val allowedDomains: List<String>,
    val games: List<GameItem>,
)

data class GameItem(
    val id: String,
    val title: String,
    val description: String,
    val url: String,
    val thumbnail: String,
    val category: String,
    val orientation: String,
    val version: String,
    val minAppVersion: Int,
    val enabled: Boolean,
    val featured: Boolean,
    val sortOrder: Int,
) {
    companion object {
        fun fromJson(obj: JSONObject): GameItem = GameItem(
            id = obj.getString("id"),
            title = obj.getString("title"),
            description = obj.optString("description", ""),
            url = obj.getString("url"),
            thumbnail = obj.optString("thumbnail", ""),
            category = obj.optString("category", "casual"),
            orientation = obj.optString("orientation", "portrait"),
            version = obj.optString("version", "1.0.0"),
            minAppVersion = obj.optInt("minAppVersion", 1),
            enabled = obj.optBoolean("enabled", true),
            featured = obj.optBoolean("featured", false),
            sortOrder = obj.optInt("sortOrder", 0),
        )
    }
}

object CatalogParser {
    fun parse(rawJson: String): GameCatalog {
        val root = JSONObject(rawJson)
        val domainsArr = root.optJSONArray("allowedDomains")
        val domains = buildList {
            if (domainsArr != null) {
                for (i in 0 until domainsArr.length()) {
                    add(domainsArr.getString(i))
                }
            }
        }
        val gamesArr = root.getJSONArray("games")
        val games = buildList {
            for (i in 0 until gamesArr.length()) {
                add(GameItem.fromJson(gamesArr.getJSONObject(i)))
            }
        }.sortedBy { it.sortOrder }

        return GameCatalog(
            schemaVersion = root.optInt("schemaVersion", 1),
            updatedAt = root.optString("updatedAt", ""),
            name = root.optString("name", "Gabut Catalog"),
            baseUrl = root.optString("baseUrl", ""),
            sdkUrl = root.optString("sdkUrl", ""),
            minAppVersion = root.optInt("minAppVersion", 1),
            allowedDomains = domains,
            games = games,
        )
    }
}`;

  const repoKt = `package ${pkg}.catalog

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL

class CatalogRepository(
    private val context: Context,
    private val catalogUrl: String = "${catalogUrl}",
) {
    private val prefs = context.getSharedPreferences("gabut_catalog_cache", Context.MODE_PRIVATE)
    private val cacheKey = "catalog_json_raw"

    val defaultAllowedDomains: Set<String> = setOf(
${domainSetLines}
    )

    suspend fun fetchCatalog(appVersionCode: Int = 1): Result<GameCatalog> = withContext(Dispatchers.IO) {
        try {
            val separator = if (catalogUrl.contains("?")) "&" else "?"
            val freshUrl = "$catalogUrl\${separator}t=\${System.currentTimeMillis()}"
            val conn = (URL(freshUrl).openConnection() as HttpURLConnection).apply {
                connectTimeout = 8_000
                readTimeout = 8_000
                useCaches = false
                setRequestProperty("Accept", "application/json")
                setRequestProperty("Cache-Control", "no-cache")
            }
            val code = conn.responseCode
            if (code in 200..299) {
                val body = conn.inputStream.bufferedReader().use { it.readText() }
                conn.disconnect()
                prefs.edit().putString(cacheKey, body).apply()
                val parsed = CatalogParser.parse(body)
                Result.success(filterPlayable(parsed, appVersionCode))
            } else {
                conn.disconnect()
                loadFromCache(appVersionCode)
            }
        } catch (e: Exception) {
            loadFromCache(appVersionCode, fallbackError = e)
        }
    }

    private fun loadFromCache(
        appVersionCode: Int,
        fallbackError: Exception? = null,
    ): Result<GameCatalog> {
        val cached = prefs.getString(cacheKey, null)
            ?: return Result.failure(fallbackError ?: IllegalStateException("Katalog offline & cache kosong"))
        return runCatching { filterPlayable(CatalogParser.parse(cached), appVersionCode) }
    }

    private fun filterPlayable(catalog: GameCatalog, appVersionCode: Int): GameCatalog {
        return catalog.copy(
            games = catalog.games.filter { it.enabled && it.minAppVersion <= appVersionCode }
        )
    }
}`;

  const bridgeKt = `package ${pkg}.sdk

import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.webkit.JavascriptInterface

interface GabutBridgeListener {
    fun onGameReady(gameId: String)
    fun onSaveScore(gameId: String, score: Int)
    fun onShowAd(type: String, gameId: String)
    fun onCloseGame(gameId: String)
}

class GabutBridge(
    private val context: Context,
    private val listener: GabutBridgeListener,
) {
    private val mainHandler = Handler(Looper.getMainLooper())
    private val prefs = context.getSharedPreferences("gabut_sdk_storage", Context.MODE_PRIVATE)

    @JavascriptInterface
    fun onInit(gameId: String) {
        // Hook analitik atau log sesi game dimulai
    }

    @JavascriptInterface
    fun ready(gameId: String) {
        mainHandler.post { listener.onGameReady(gameId) }
    }

    @JavascriptInterface
    fun saveScore(gameId: String, score: Int): Int {
        val key = "hs_\${gameId}"
        val prev = prefs.getInt(key, 0)
        val best = maxOf(prev, score)
        prefs.edit().putInt(key, best).apply()
        mainHandler.post { listener.onSaveScore(gameId, score) }
        return best
    }

    @JavascriptInterface
    fun getHighScore(gameId: String): Int {
        return prefs.getInt("hs_\${gameId}", 0)
    }

    @JavascriptInterface
    fun showAd(type: String, gameId: String) {
        mainHandler.post { listener.onShowAd(type, gameId) }
    }

    @JavascriptInterface
    fun vibrate(durationMs: Int) {
        val ms = durationMs.coerceIn(10, 500).toLong()
        val vibrator = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrator.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))
        } else {
            @Suppress("DEPRECATION")
            vibrator.vibrate(ms)
        }
    }

    @JavascriptInterface
    fun setStorage(gameId: String, key: String, value: String) {
        prefs.edit().putString("kv_\${gameId}_\${key}", value).apply()
    }

    @JavascriptInterface
    fun getStorage(gameId: String, key: String): String? {
        return prefs.getString("kv_\${gameId}_\${key}", null)
    }

    @JavascriptInterface
    fun close(gameId: String) {
        mainHandler.post { listener.onCloseGame(gameId) }
    }

    companion object {
        const val JS_INTERFACE_NAME = "${bridge}"
    }
}`;

  const screenKt = `package ${pkg}.ui

import android.annotation.SuppressLint
import android.app.Activity
import android.content.pm.ActivityInfo
import android.net.Uri
import android.view.ViewGroup
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView
import ${pkg}.catalog.GameItem
import ${pkg}.sdk.GabutBridge
import ${pkg}.sdk.GabutBridgeListener

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun GameWebViewScreen(
    game: GameItem,
    allowedDomains: Set<String>,
    onShowAd: (type: String, gameId: String, onFinished: () -> Unit) -> Unit,
    onSaveScore: (gameId: String, score: Int) -> Unit,
    onClose: () -> Unit,
) {
    val context = LocalContext.current
    var isLoading by remember { mutableStateOf(true) }
    var webViewRef by remember { mutableStateOf<WebView?>(null) }

    // Kunci orientasi layar sesuai metadata catalog.json
    DisposableEffect(game.orientation) {
        val activity = context as? Activity
        val previousOrientation = activity?.requestedOrientation
        activity?.requestedOrientation = when (game.orientation) {
            "landscape" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
            "portrait" -> ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
            else -> ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
        }
        onDispose {
            if (previousOrientation != null) {
                activity.requestedOrientation = previousOrientation
            }
        }
    }

    BackHandler {
        val wv = webViewRef
        if (wv != null && wv.canGoBack()) {
            wv.goBack()
        } else {
            onClose()
        }
    }

    val bridgeListener = remember(game.id) {
        object : GabutBridgeListener {
            override fun onGameReady(gameId: String) {
                isLoading = false
            }

            override fun onSaveScore(gameId: String, score: Int) {
                onSaveScore(gameId, score)
            }

            override fun onShowAd(type: String, gameId: String) {
                onShowAd(type, gameId) {
                    val event = if (type == "rewarded") "adRewarded" else "adClosed"
                    webViewRef?.evaluateJavascript(
                        "window.GabutSDK && window.GabutSDK.__dispatch('$event', { gameId: '$gameId' });",
                        null
                    )
                }
            }

            override fun onCloseGame(gameId: String) = onClose()
        }
    }

    Box(modifier = Modifier.fillMaxSize().background(Color(0xFF0F172A))) {
        AndroidView(
            modifier = Modifier.fillMaxSize(),
            factory = { ctx ->
                WebView(ctx).apply {
                    layoutParams = ViewGroup.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT,
                    )
                    settings.apply {
                        javaScriptEnabled = true
                        domStorageEnabled = true
                        mediaPlaybackRequiresUserGesture = false
                        cacheMode = WebSettings.LOAD_DEFAULT
                    }
                    addJavascriptInterface(
                        GabutBridge(ctx, bridgeListener),
                        GabutBridge.JS_INTERFACE_NAME,
                    )
                    webViewClient = object : WebViewClient() {
                        override fun shouldOverrideUrlLoading(
                            view: WebView?,
                            request: WebResourceRequest?,
                        ): Boolean {
                            val target: Uri = request?.url ?: return true
                            val host = target.host?.lowercase() ?: return true
                            // Hanya izinkan navigasi ke domain whitelist katalog
                            val allowed = allowedDomains.any {
                                host == it || host.endsWith(".$it")
                            }
                            return !allowed
                        }

                        override fun onPageFinished(view: WebView?, url: String?) {
                            isLoading = false
                        }
                    }
                    webViewRef = this
                    loadUrl(game.url)
                }
            },
            onRelease = { wv ->
                wv.removeJavascriptInterface(GabutBridge.JS_INTERFACE_NAME)
                wv.stopLoading()
                wv.destroy()
            },
        )

        if (isLoading) {
            CircularProgressIndicator(
                modifier = Modifier.align(Alignment.Center),
                color = Color.White,
            )
        }
    }
}`;

  return [
    {
      filename: 'CatalogModels.kt',
      description: 'Data class & parser JSON sesuai skema catalog.json.',
      code: modelsKt,
    },
    {
      filename: 'CatalogRepository.kt',
      description: 'Fetch katalog remote dengan fallback cache SharedPreferences dan filter versi.',
      code: repoKt,
    },
    {
      filename: 'GabutBridge.kt',
      description: 'JavascriptInterface native untuk skor, iklan, getar, storage, dan navigasi.',
      code: bridgeKt,
    },
    {
      filename: 'GameWebViewScreen.kt',
      description: 'Layar Jetpack Compose WebView lengkap dengan whitelist domain & kunci orientasi.',
      code: screenKt,
    },
  ];
}
