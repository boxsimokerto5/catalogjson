/**
 * Gabut Mini SDK v1.0.0
 * Bridge ringan untuk game HTML5 di dalam Android WebView (dengan fallback browser).
 */
(function (global) {
  'use strict';

  var BRIDGE_NAME = 'GabutAndroid';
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

  global.GabutSDK = {
    version: '1.0.0',

    init: function (options) {
      var opts = options || {};
      state.gameId = String(opts.gameId || 'unknown');
      state.initialized = true;
      state.isAndroid = !!getBridge();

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

    __dispatch: function (eventName, payload) {
      emit(eventName, payload || {});
    },
  };
})(window);
