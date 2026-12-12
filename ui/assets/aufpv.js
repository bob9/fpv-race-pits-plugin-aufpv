var FrpAufpvPages = (function(exports) {
  "use strict";var __defProp = Object.defineProperty;
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
var __privateMethod = (obj, member, method) => (__accessCheck(obj, member, "access private method"), method);
var __privateWrapper = (obj, member, setter, getter) => ({
  set _(value) {
    __privateSet(obj, member, value, setter);
  },
  get _() {
    return __privateGet(obj, member, getter);
  }
});

  var _provider, _providerCalled, _a, _focused, _cleanup, _setup, _b, _online, _cleanup2, _setup2, _c, _gcTimeout, _d, _queryType, _initialState, _revertState, _cache, _client, _retryer, _defaultOptions, _abortSignalConsumed, _Query_instances, dispatch_fn, _e, _client2, _currentQuery, _currentQueryInitialState, _currentResult, _currentResultState, _currentResultOptions, _selectError, _selectFn, _selectResult, _lastQueryWithDefinedData, _staleTimeoutId, _refetchIntervalId, _currentRefetchInterval, _trackedProps, _QueryObserver_instances, executeFetch_fn, shouldScheduleTimer_fn, updateStaleTimeout_fn, computeRefetchInterval_fn, updateRefetchInterval_fn, updateTimers_fn, clearStaleTimeout_fn, clearRefetchInterval_fn, updateQuery_fn, _f, _client3, _observers, _mutationCache, _retryer2, _Mutation_instances, dispatch_fn2, _g, _mutations, _scopes, _mutationId, _h, _client4, _currentResult2, _currentMutation, _mutateOptions, _MutationObserver_instances, updateResult_fn, notify_fn, _i, _queries, _j, _queryCache, _mutationCache2, _defaultOptions2, _queryDefaults, _mutationDefaults, _mountCount, _unsubscribeFocus, _unsubscribeOnline, _k;
  function getDefaultExportFromCjs(x) {
    return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, "default") ? x["default"] : x;
  }
  var jsxRuntime = { exports: {} };
  var reactJsxRuntime_production_min = {};
  var react = { exports: {} };
  var react_production_min = {};
  /**
   * @license React
   * react.production.min.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   */
  var hasRequiredReact_production_min;
  function requireReact_production_min() {
    if (hasRequiredReact_production_min) return react_production_min;
    hasRequiredReact_production_min = 1;
    var l = Symbol.for("react.element"), n = Symbol.for("react.portal"), p = Symbol.for("react.fragment"), q = Symbol.for("react.strict_mode"), r2 = Symbol.for("react.profiler"), t2 = Symbol.for("react.provider"), u = Symbol.for("react.context"), v = Symbol.for("react.forward_ref"), w = Symbol.for("react.suspense"), x = Symbol.for("react.memo"), y = Symbol.for("react.lazy"), z = Symbol.iterator;
    function A(a) {
      if (null === a || "object" !== typeof a) return null;
      a = z && a[z] || a["@@iterator"];
      return "function" === typeof a ? a : null;
    }
    var B = { isMounted: function() {
      return false;
    }, enqueueForceUpdate: function() {
    }, enqueueReplaceState: function() {
    }, enqueueSetState: function() {
    } }, C = Object.assign, D = {};
    function E(a, b, e) {
      this.props = a;
      this.context = b;
      this.refs = D;
      this.updater = e || B;
    }
    E.prototype.isReactComponent = {};
    E.prototype.setState = function(a, b) {
      if ("object" !== typeof a && "function" !== typeof a && null != a) throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");
      this.updater.enqueueSetState(this, a, b, "setState");
    };
    E.prototype.forceUpdate = function(a) {
      this.updater.enqueueForceUpdate(this, a, "forceUpdate");
    };
    function F() {
    }
    F.prototype = E.prototype;
    function G(a, b, e) {
      this.props = a;
      this.context = b;
      this.refs = D;
      this.updater = e || B;
    }
    var H = G.prototype = new F();
    H.constructor = G;
    C(H, E.prototype);
    H.isPureReactComponent = true;
    var I = Array.isArray, J = Object.prototype.hasOwnProperty, K = { current: null }, L = { key: true, ref: true, __self: true, __source: true };
    function M(a, b, e) {
      var d, c = {}, k = null, h = null;
      if (null != b) for (d in void 0 !== b.ref && (h = b.ref), void 0 !== b.key && (k = "" + b.key), b) J.call(b, d) && !L.hasOwnProperty(d) && (c[d] = b[d]);
      var g = arguments.length - 2;
      if (1 === g) c.children = e;
      else if (1 < g) {
        for (var f = Array(g), m = 0; m < g; m++) f[m] = arguments[m + 2];
        c.children = f;
      }
      if (a && a.defaultProps) for (d in g = a.defaultProps, g) void 0 === c[d] && (c[d] = g[d]);
      return { $$typeof: l, type: a, key: k, ref: h, props: c, _owner: K.current };
    }
    function N(a, b) {
      return { $$typeof: l, type: a.type, key: b, ref: a.ref, props: a.props, _owner: a._owner };
    }
    function O(a) {
      return "object" === typeof a && null !== a && a.$$typeof === l;
    }
    function escape(a) {
      var b = { "=": "=0", ":": "=2" };
      return "$" + a.replace(/[=:]/g, function(a2) {
        return b[a2];
      });
    }
    var P = /\/+/g;
    function Q(a, b) {
      return "object" === typeof a && null !== a && null != a.key ? escape("" + a.key) : b.toString(36);
    }
    function R(a, b, e, d, c) {
      var k = typeof a;
      if ("undefined" === k || "boolean" === k) a = null;
      var h = false;
      if (null === a) h = true;
      else switch (k) {
        case "string":
        case "number":
          h = true;
          break;
        case "object":
          switch (a.$$typeof) {
            case l:
            case n:
              h = true;
          }
      }
      if (h) return h = a, c = c(h), a = "" === d ? "." + Q(h, 0) : d, I(c) ? (e = "", null != a && (e = a.replace(P, "$&/") + "/"), R(c, b, e, "", function(a2) {
        return a2;
      })) : null != c && (O(c) && (c = N(c, e + (!c.key || h && h.key === c.key ? "" : ("" + c.key).replace(P, "$&/") + "/") + a)), b.push(c)), 1;
      h = 0;
      d = "" === d ? "." : d + ":";
      if (I(a)) for (var g = 0; g < a.length; g++) {
        k = a[g];
        var f = d + Q(k, g);
        h += R(k, b, e, f, c);
      }
      else if (f = A(a), "function" === typeof f) for (a = f.call(a), g = 0; !(k = a.next()).done; ) k = k.value, f = d + Q(k, g++), h += R(k, b, e, f, c);
      else if ("object" === k) throw b = String(a), Error("Objects are not valid as a React child (found: " + ("[object Object]" === b ? "object with keys {" + Object.keys(a).join(", ") + "}" : b) + "). If you meant to render a collection of children, use an array instead.");
      return h;
    }
    function S(a, b, e) {
      if (null == a) return a;
      var d = [], c = 0;
      R(a, d, "", "", function(a2) {
        return b.call(e, a2, c++);
      });
      return d;
    }
    function T(a) {
      if (-1 === a._status) {
        var b = a._result;
        b = b();
        b.then(function(b2) {
          if (0 === a._status || -1 === a._status) a._status = 1, a._result = b2;
        }, function(b2) {
          if (0 === a._status || -1 === a._status) a._status = 2, a._result = b2;
        });
        -1 === a._status && (a._status = 0, a._result = b);
      }
      if (1 === a._status) return a._result.default;
      throw a._result;
    }
    var U = { current: null }, V = { transition: null }, W = { ReactCurrentDispatcher: U, ReactCurrentBatchConfig: V, ReactCurrentOwner: K };
    function X() {
      throw Error("act(...) is not supported in production builds of React.");
    }
    react_production_min.Children = { map: S, forEach: function(a, b, e) {
      S(a, function() {
        b.apply(this, arguments);
      }, e);
    }, count: function(a) {
      var b = 0;
      S(a, function() {
        b++;
      });
      return b;
    }, toArray: function(a) {
      return S(a, function(a2) {
        return a2;
      }) || [];
    }, only: function(a) {
      if (!O(a)) throw Error("React.Children.only expected to receive a single React element child.");
      return a;
    } };
    react_production_min.Component = E;
    react_production_min.Fragment = p;
    react_production_min.Profiler = r2;
    react_production_min.PureComponent = G;
    react_production_min.StrictMode = q;
    react_production_min.Suspense = w;
    react_production_min.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = W;
    react_production_min.act = X;
    react_production_min.cloneElement = function(a, b, e) {
      if (null === a || void 0 === a) throw Error("React.cloneElement(...): The argument must be a React element, but you passed " + a + ".");
      var d = C({}, a.props), c = a.key, k = a.ref, h = a._owner;
      if (null != b) {
        void 0 !== b.ref && (k = b.ref, h = K.current);
        void 0 !== b.key && (c = "" + b.key);
        if (a.type && a.type.defaultProps) var g = a.type.defaultProps;
        for (f in b) J.call(b, f) && !L.hasOwnProperty(f) && (d[f] = void 0 === b[f] && void 0 !== g ? g[f] : b[f]);
      }
      var f = arguments.length - 2;
      if (1 === f) d.children = e;
      else if (1 < f) {
        g = Array(f);
        for (var m = 0; m < f; m++) g[m] = arguments[m + 2];
        d.children = g;
      }
      return { $$typeof: l, type: a.type, key: c, ref: k, props: d, _owner: h };
    };
    react_production_min.createContext = function(a) {
      a = { $$typeof: u, _currentValue: a, _currentValue2: a, _threadCount: 0, Provider: null, Consumer: null, _defaultValue: null, _globalName: null };
      a.Provider = { $$typeof: t2, _context: a };
      return a.Consumer = a;
    };
    react_production_min.createElement = M;
    react_production_min.createFactory = function(a) {
      var b = M.bind(null, a);
      b.type = a;
      return b;
    };
    react_production_min.createRef = function() {
      return { current: null };
    };
    react_production_min.forwardRef = function(a) {
      return { $$typeof: v, render: a };
    };
    react_production_min.isValidElement = O;
    react_production_min.lazy = function(a) {
      return { $$typeof: y, _payload: { _status: -1, _result: a }, _init: T };
    };
    react_production_min.memo = function(a, b) {
      return { $$typeof: x, type: a, compare: void 0 === b ? null : b };
    };
    react_production_min.startTransition = function(a) {
      var b = V.transition;
      V.transition = {};
      try {
        a();
      } finally {
        V.transition = b;
      }
    };
    react_production_min.unstable_act = X;
    react_production_min.useCallback = function(a, b) {
      return U.current.useCallback(a, b);
    };
    react_production_min.useContext = function(a) {
      return U.current.useContext(a);
    };
    react_production_min.useDebugValue = function() {
    };
    react_production_min.useDeferredValue = function(a) {
      return U.current.useDeferredValue(a);
    };
    react_production_min.useEffect = function(a, b) {
      return U.current.useEffect(a, b);
    };
    react_production_min.useId = function() {
      return U.current.useId();
    };
    react_production_min.useImperativeHandle = function(a, b, e) {
      return U.current.useImperativeHandle(a, b, e);
    };
    react_production_min.useInsertionEffect = function(a, b) {
      return U.current.useInsertionEffect(a, b);
    };
    react_production_min.useLayoutEffect = function(a, b) {
      return U.current.useLayoutEffect(a, b);
    };
    react_production_min.useMemo = function(a, b) {
      return U.current.useMemo(a, b);
    };
    react_production_min.useReducer = function(a, b, e) {
      return U.current.useReducer(a, b, e);
    };
    react_production_min.useRef = function(a) {
      return U.current.useRef(a);
    };
    react_production_min.useState = function(a) {
      return U.current.useState(a);
    };
    react_production_min.useSyncExternalStore = function(a, b, e) {
      return U.current.useSyncExternalStore(a, b, e);
    };
    react_production_min.useTransition = function() {
      return U.current.useTransition();
    };
    react_production_min.version = "18.3.1";
    return react_production_min;
  }
  var hasRequiredReact;
  function requireReact() {
    if (hasRequiredReact) return react.exports;
    hasRequiredReact = 1;
    {
      react.exports = requireReact_production_min();
    }
    return react.exports;
  }
  /**
   * @license React
   * react-jsx-runtime.production.min.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   */
  var hasRequiredReactJsxRuntime_production_min;
  function requireReactJsxRuntime_production_min() {
    if (hasRequiredReactJsxRuntime_production_min) return reactJsxRuntime_production_min;
    hasRequiredReactJsxRuntime_production_min = 1;
    var f = requireReact(), k = Symbol.for("react.element"), l = Symbol.for("react.fragment"), m = Object.prototype.hasOwnProperty, n = f.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner, p = { key: true, ref: true, __self: true, __source: true };
    function q(c, a, g) {
      var b, d = {}, e = null, h = null;
      void 0 !== g && (e = "" + g);
      void 0 !== a.key && (e = "" + a.key);
      void 0 !== a.ref && (h = a.ref);
      for (b in a) m.call(a, b) && !p.hasOwnProperty(b) && (d[b] = a[b]);
      if (c && c.defaultProps) for (b in a = c.defaultProps, a) void 0 === d[b] && (d[b] = a[b]);
      return { $$typeof: k, type: c, key: e, ref: h, props: d, _owner: n.current };
    }
    reactJsxRuntime_production_min.Fragment = l;
    reactJsxRuntime_production_min.jsx = q;
    reactJsxRuntime_production_min.jsxs = q;
    return reactJsxRuntime_production_min;
  }
  var hasRequiredJsxRuntime;
  function requireJsxRuntime() {
    if (hasRequiredJsxRuntime) return jsxRuntime.exports;
    hasRequiredJsxRuntime = 1;
    {
      jsxRuntime.exports = requireReactJsxRuntime_production_min();
    }
    return jsxRuntime.exports;
  }
  var jsxRuntimeExports = requireJsxRuntime();
  var reactExports = requireReact();
  var client = {};
  var reactDom = { exports: {} };
  var reactDom_production_min = {};
  var scheduler = { exports: {} };
  var scheduler_production_min = {};
  /**
   * @license React
   * scheduler.production.min.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   */
  var hasRequiredScheduler_production_min;
  function requireScheduler_production_min() {
    if (hasRequiredScheduler_production_min) return scheduler_production_min;
    hasRequiredScheduler_production_min = 1;
    (function(exports2) {
      function f(a, b) {
        var c = a.length;
        a.push(b);
        a: for (; 0 < c; ) {
          var d = c - 1 >>> 1, e = a[d];
          if (0 < g(e, b)) a[d] = b, a[c] = e, c = d;
          else break a;
        }
      }
      function h(a) {
        return 0 === a.length ? null : a[0];
      }
      function k(a) {
        if (0 === a.length) return null;
        var b = a[0], c = a.pop();
        if (c !== b) {
          a[0] = c;
          a: for (var d = 0, e = a.length, w = e >>> 1; d < w; ) {
            var m = 2 * (d + 1) - 1, C = a[m], n = m + 1, x = a[n];
            if (0 > g(C, c)) n < e && 0 > g(x, C) ? (a[d] = x, a[n] = c, d = n) : (a[d] = C, a[m] = c, d = m);
            else if (n < e && 0 > g(x, c)) a[d] = x, a[n] = c, d = n;
            else break a;
          }
        }
        return b;
      }
      function g(a, b) {
        var c = a.sortIndex - b.sortIndex;
        return 0 !== c ? c : a.id - b.id;
      }
      if ("object" === typeof performance && "function" === typeof performance.now) {
        var l = performance;
        exports2.unstable_now = function() {
          return l.now();
        };
      } else {
        var p = Date, q = p.now();
        exports2.unstable_now = function() {
          return p.now() - q;
        };
      }
      var r2 = [], t2 = [], u = 1, v = null, y = 3, z = false, A = false, B = false, D = "function" === typeof setTimeout ? setTimeout : null, E = "function" === typeof clearTimeout ? clearTimeout : null, F = "undefined" !== typeof setImmediate ? setImmediate : null;
      "undefined" !== typeof navigator && void 0 !== navigator.scheduling && void 0 !== navigator.scheduling.isInputPending && navigator.scheduling.isInputPending.bind(navigator.scheduling);
      function G(a) {
        for (var b = h(t2); null !== b; ) {
          if (null === b.callback) k(t2);
          else if (b.startTime <= a) k(t2), b.sortIndex = b.expirationTime, f(r2, b);
          else break;
          b = h(t2);
        }
      }
      function H(a) {
        B = false;
        G(a);
        if (!A) if (null !== h(r2)) A = true, I(J);
        else {
          var b = h(t2);
          null !== b && K(H, b.startTime - a);
        }
      }
      function J(a, b) {
        A = false;
        B && (B = false, E(L), L = -1);
        z = true;
        var c = y;
        try {
          G(b);
          for (v = h(r2); null !== v && (!(v.expirationTime > b) || a && !M()); ) {
            var d = v.callback;
            if ("function" === typeof d) {
              v.callback = null;
              y = v.priorityLevel;
              var e = d(v.expirationTime <= b);
              b = exports2.unstable_now();
              "function" === typeof e ? v.callback = e : v === h(r2) && k(r2);
              G(b);
            } else k(r2);
            v = h(r2);
          }
          if (null !== v) var w = true;
          else {
            var m = h(t2);
            null !== m && K(H, m.startTime - b);
            w = false;
          }
          return w;
        } finally {
          v = null, y = c, z = false;
        }
      }
      var N = false, O = null, L = -1, P = 5, Q = -1;
      function M() {
        return exports2.unstable_now() - Q < P ? false : true;
      }
      function R() {
        if (null !== O) {
          var a = exports2.unstable_now();
          Q = a;
          var b = true;
          try {
            b = O(true, a);
          } finally {
            b ? S() : (N = false, O = null);
          }
        } else N = false;
      }
      var S;
      if ("function" === typeof F) S = function() {
        F(R);
      };
      else if ("undefined" !== typeof MessageChannel) {
        var T = new MessageChannel(), U = T.port2;
        T.port1.onmessage = R;
        S = function() {
          U.postMessage(null);
        };
      } else S = function() {
        D(R, 0);
      };
      function I(a) {
        O = a;
        N || (N = true, S());
      }
      function K(a, b) {
        L = D(function() {
          a(exports2.unstable_now());
        }, b);
      }
      exports2.unstable_IdlePriority = 5;
      exports2.unstable_ImmediatePriority = 1;
      exports2.unstable_LowPriority = 4;
      exports2.unstable_NormalPriority = 3;
      exports2.unstable_Profiling = null;
      exports2.unstable_UserBlockingPriority = 2;
      exports2.unstable_cancelCallback = function(a) {
        a.callback = null;
      };
      exports2.unstable_continueExecution = function() {
        A || z || (A = true, I(J));
      };
      exports2.unstable_forceFrameRate = function(a) {
        0 > a || 125 < a ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : P = 0 < a ? Math.floor(1e3 / a) : 5;
      };
      exports2.unstable_getCurrentPriorityLevel = function() {
        return y;
      };
      exports2.unstable_getFirstCallbackNode = function() {
        return h(r2);
      };
      exports2.unstable_next = function(a) {
        switch (y) {
          case 1:
          case 2:
          case 3:
            var b = 3;
            break;
          default:
            b = y;
        }
        var c = y;
        y = b;
        try {
          return a();
        } finally {
          y = c;
        }
      };
      exports2.unstable_pauseExecution = function() {
      };
      exports2.unstable_requestPaint = function() {
      };
      exports2.unstable_runWithPriority = function(a, b) {
        switch (a) {
          case 1:
          case 2:
          case 3:
          case 4:
          case 5:
            break;
          default:
            a = 3;
        }
        var c = y;
        y = a;
        try {
          return b();
        } finally {
          y = c;
        }
      };
      exports2.unstable_scheduleCallback = function(a, b, c) {
        var d = exports2.unstable_now();
        "object" === typeof c && null !== c ? (c = c.delay, c = "number" === typeof c && 0 < c ? d + c : d) : c = d;
        switch (a) {
          case 1:
            var e = -1;
            break;
          case 2:
            e = 250;
            break;
          case 5:
            e = 1073741823;
            break;
          case 4:
            e = 1e4;
            break;
          default:
            e = 5e3;
        }
        e = c + e;
        a = { id: u++, callback: b, priorityLevel: a, startTime: c, expirationTime: e, sortIndex: -1 };
        c > d ? (a.sortIndex = c, f(t2, a), null === h(r2) && a === h(t2) && (B ? (E(L), L = -1) : B = true, K(H, c - d))) : (a.sortIndex = e, f(r2, a), A || z || (A = true, I(J)));
        return a;
      };
      exports2.unstable_shouldYield = M;
      exports2.unstable_wrapCallback = function(a) {
        var b = y;
        return function() {
          var c = y;
          y = b;
          try {
            return a.apply(this, arguments);
          } finally {
            y = c;
          }
        };
      };
    })(scheduler_production_min);
    return scheduler_production_min;
  }
  var hasRequiredScheduler;
  function requireScheduler() {
    if (hasRequiredScheduler) return scheduler.exports;
    hasRequiredScheduler = 1;
    {
      scheduler.exports = requireScheduler_production_min();
    }
    return scheduler.exports;
  }
  /**
   * @license React
   * react-dom.production.min.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   */
  var hasRequiredReactDom_production_min;
  function requireReactDom_production_min() {
    if (hasRequiredReactDom_production_min) return reactDom_production_min;
    hasRequiredReactDom_production_min = 1;
    var aa = requireReact(), ca = requireScheduler();
    function p(a) {
      for (var b = "https://reactjs.org/docs/error-decoder.html?invariant=" + a, c = 1; c < arguments.length; c++) b += "&args[]=" + encodeURIComponent(arguments[c]);
      return "Minified React error #" + a + "; visit " + b + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
    }
    var da = /* @__PURE__ */ new Set(), ea = {};
    function fa(a, b) {
      ha(a, b);
      ha(a + "Capture", b);
    }
    function ha(a, b) {
      ea[a] = b;
      for (a = 0; a < b.length; a++) da.add(b[a]);
    }
    var ia = !("undefined" === typeof window || "undefined" === typeof window.document || "undefined" === typeof window.document.createElement), ja = Object.prototype.hasOwnProperty, ka = /^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/, la = {}, ma = {};
    function oa(a) {
      if (ja.call(ma, a)) return true;
      if (ja.call(la, a)) return false;
      if (ka.test(a)) return ma[a] = true;
      la[a] = true;
      return false;
    }
    function pa(a, b, c, d) {
      if (null !== c && 0 === c.type) return false;
      switch (typeof b) {
        case "function":
        case "symbol":
          return true;
        case "boolean":
          if (d) return false;
          if (null !== c) return !c.acceptsBooleans;
          a = a.toLowerCase().slice(0, 5);
          return "data-" !== a && "aria-" !== a;
        default:
          return false;
      }
    }
    function qa(a, b, c, d) {
      if (null === b || "undefined" === typeof b || pa(a, b, c, d)) return true;
      if (d) return false;
      if (null !== c) switch (c.type) {
        case 3:
          return !b;
        case 4:
          return false === b;
        case 5:
          return isNaN(b);
        case 6:
          return isNaN(b) || 1 > b;
      }
      return false;
    }
    function v(a, b, c, d, e, f, g) {
      this.acceptsBooleans = 2 === b || 3 === b || 4 === b;
      this.attributeName = d;
      this.attributeNamespace = e;
      this.mustUseProperty = c;
      this.propertyName = a;
      this.type = b;
      this.sanitizeURL = f;
      this.removeEmptyString = g;
    }
    var z = {};
    "children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(a) {
      z[a] = new v(a, 0, false, a, null, false, false);
    });
    [["acceptCharset", "accept-charset"], ["className", "class"], ["htmlFor", "for"], ["httpEquiv", "http-equiv"]].forEach(function(a) {
      var b = a[0];
      z[b] = new v(b, 1, false, a[1], null, false, false);
    });
    ["contentEditable", "draggable", "spellCheck", "value"].forEach(function(a) {
      z[a] = new v(a, 2, false, a.toLowerCase(), null, false, false);
    });
    ["autoReverse", "externalResourcesRequired", "focusable", "preserveAlpha"].forEach(function(a) {
      z[a] = new v(a, 2, false, a, null, false, false);
    });
    "allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(a) {
      z[a] = new v(a, 3, false, a.toLowerCase(), null, false, false);
    });
    ["checked", "multiple", "muted", "selected"].forEach(function(a) {
      z[a] = new v(a, 3, true, a, null, false, false);
    });
    ["capture", "download"].forEach(function(a) {
      z[a] = new v(a, 4, false, a, null, false, false);
    });
    ["cols", "rows", "size", "span"].forEach(function(a) {
      z[a] = new v(a, 6, false, a, null, false, false);
    });
    ["rowSpan", "start"].forEach(function(a) {
      z[a] = new v(a, 5, false, a.toLowerCase(), null, false, false);
    });
    var ra = /[\-:]([a-z])/g;
    function sa(a) {
      return a[1].toUpperCase();
    }
    "accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(a) {
      var b = a.replace(
        ra,
        sa
      );
      z[b] = new v(b, 1, false, a, null, false, false);
    });
    "xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(a) {
      var b = a.replace(ra, sa);
      z[b] = new v(b, 1, false, a, "http://www.w3.org/1999/xlink", false, false);
    });
    ["xml:base", "xml:lang", "xml:space"].forEach(function(a) {
      var b = a.replace(ra, sa);
      z[b] = new v(b, 1, false, a, "http://www.w3.org/XML/1998/namespace", false, false);
    });
    ["tabIndex", "crossOrigin"].forEach(function(a) {
      z[a] = new v(a, 1, false, a.toLowerCase(), null, false, false);
    });
    z.xlinkHref = new v("xlinkHref", 1, false, "xlink:href", "http://www.w3.org/1999/xlink", true, false);
    ["src", "href", "action", "formAction"].forEach(function(a) {
      z[a] = new v(a, 1, false, a.toLowerCase(), null, true, true);
    });
    function ta(a, b, c, d) {
      var e = z.hasOwnProperty(b) ? z[b] : null;
      if (null !== e ? 0 !== e.type : d || !(2 < b.length) || "o" !== b[0] && "O" !== b[0] || "n" !== b[1] && "N" !== b[1]) qa(b, c, e, d) && (c = null), d || null === e ? oa(b) && (null === c ? a.removeAttribute(b) : a.setAttribute(b, "" + c)) : e.mustUseProperty ? a[e.propertyName] = null === c ? 3 === e.type ? false : "" : c : (b = e.attributeName, d = e.attributeNamespace, null === c ? a.removeAttribute(b) : (e = e.type, c = 3 === e || 4 === e && true === c ? "" : "" + c, d ? a.setAttributeNS(d, b, c) : a.setAttribute(b, c)));
    }
    var ua = aa.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED, va = Symbol.for("react.element"), wa = Symbol.for("react.portal"), ya = Symbol.for("react.fragment"), za = Symbol.for("react.strict_mode"), Aa = Symbol.for("react.profiler"), Ba = Symbol.for("react.provider"), Ca = Symbol.for("react.context"), Da = Symbol.for("react.forward_ref"), Ea = Symbol.for("react.suspense"), Fa = Symbol.for("react.suspense_list"), Ga = Symbol.for("react.memo"), Ha = Symbol.for("react.lazy");
    var Ia = Symbol.for("react.offscreen");
    var Ja = Symbol.iterator;
    function Ka(a) {
      if (null === a || "object" !== typeof a) return null;
      a = Ja && a[Ja] || a["@@iterator"];
      return "function" === typeof a ? a : null;
    }
    var A = Object.assign, La;
    function Ma(a) {
      if (void 0 === La) try {
        throw Error();
      } catch (c) {
        var b = c.stack.trim().match(/\n( *(at )?)/);
        La = b && b[1] || "";
      }
      return "\n" + La + a;
    }
    var Na = false;
    function Oa(a, b) {
      if (!a || Na) return "";
      Na = true;
      var c = Error.prepareStackTrace;
      Error.prepareStackTrace = void 0;
      try {
        if (b) if (b = function() {
          throw Error();
        }, Object.defineProperty(b.prototype, "props", { set: function() {
          throw Error();
        } }), "object" === typeof Reflect && Reflect.construct) {
          try {
            Reflect.construct(b, []);
          } catch (l) {
            var d = l;
          }
          Reflect.construct(a, [], b);
        } else {
          try {
            b.call();
          } catch (l) {
            d = l;
          }
          a.call(b.prototype);
        }
        else {
          try {
            throw Error();
          } catch (l) {
            d = l;
          }
          a();
        }
      } catch (l) {
        if (l && d && "string" === typeof l.stack) {
          for (var e = l.stack.split("\n"), f = d.stack.split("\n"), g = e.length - 1, h = f.length - 1; 1 <= g && 0 <= h && e[g] !== f[h]; ) h--;
          for (; 1 <= g && 0 <= h; g--, h--) if (e[g] !== f[h]) {
            if (1 !== g || 1 !== h) {
              do
                if (g--, h--, 0 > h || e[g] !== f[h]) {
                  var k = "\n" + e[g].replace(" at new ", " at ");
                  a.displayName && k.includes("<anonymous>") && (k = k.replace("<anonymous>", a.displayName));
                  return k;
                }
              while (1 <= g && 0 <= h);
            }
            break;
          }
        }
      } finally {
        Na = false, Error.prepareStackTrace = c;
      }
      return (a = a ? a.displayName || a.name : "") ? Ma(a) : "";
    }
    function Pa(a) {
      switch (a.tag) {
        case 5:
          return Ma(a.type);
        case 16:
          return Ma("Lazy");
        case 13:
          return Ma("Suspense");
        case 19:
          return Ma("SuspenseList");
        case 0:
        case 2:
        case 15:
          return a = Oa(a.type, false), a;
        case 11:
          return a = Oa(a.type.render, false), a;
        case 1:
          return a = Oa(a.type, true), a;
        default:
          return "";
      }
    }
    function Qa(a) {
      if (null == a) return null;
      if ("function" === typeof a) return a.displayName || a.name || null;
      if ("string" === typeof a) return a;
      switch (a) {
        case ya:
          return "Fragment";
        case wa:
          return "Portal";
        case Aa:
          return "Profiler";
        case za:
          return "StrictMode";
        case Ea:
          return "Suspense";
        case Fa:
          return "SuspenseList";
      }
      if ("object" === typeof a) switch (a.$$typeof) {
        case Ca:
          return (a.displayName || "Context") + ".Consumer";
        case Ba:
          return (a._context.displayName || "Context") + ".Provider";
        case Da:
          var b = a.render;
          a = a.displayName;
          a || (a = b.displayName || b.name || "", a = "" !== a ? "ForwardRef(" + a + ")" : "ForwardRef");
          return a;
        case Ga:
          return b = a.displayName || null, null !== b ? b : Qa(a.type) || "Memo";
        case Ha:
          b = a._payload;
          a = a._init;
          try {
            return Qa(a(b));
          } catch (c) {
          }
      }
      return null;
    }
    function Ra(a) {
      var b = a.type;
      switch (a.tag) {
        case 24:
          return "Cache";
        case 9:
          return (b.displayName || "Context") + ".Consumer";
        case 10:
          return (b._context.displayName || "Context") + ".Provider";
        case 18:
          return "DehydratedFragment";
        case 11:
          return a = b.render, a = a.displayName || a.name || "", b.displayName || ("" !== a ? "ForwardRef(" + a + ")" : "ForwardRef");
        case 7:
          return "Fragment";
        case 5:
          return b;
        case 4:
          return "Portal";
        case 3:
          return "Root";
        case 6:
          return "Text";
        case 16:
          return Qa(b);
        case 8:
          return b === za ? "StrictMode" : "Mode";
        case 22:
          return "Offscreen";
        case 12:
          return "Profiler";
        case 21:
          return "Scope";
        case 13:
          return "Suspense";
        case 19:
          return "SuspenseList";
        case 25:
          return "TracingMarker";
        case 1:
        case 0:
        case 17:
        case 2:
        case 14:
        case 15:
          if ("function" === typeof b) return b.displayName || b.name || null;
          if ("string" === typeof b) return b;
      }
      return null;
    }
    function Sa(a) {
      switch (typeof a) {
        case "boolean":
        case "number":
        case "string":
        case "undefined":
          return a;
        case "object":
          return a;
        default:
          return "";
      }
    }
    function Ta(a) {
      var b = a.type;
      return (a = a.nodeName) && "input" === a.toLowerCase() && ("checkbox" === b || "radio" === b);
    }
    function Ua(a) {
      var b = Ta(a) ? "checked" : "value", c = Object.getOwnPropertyDescriptor(a.constructor.prototype, b), d = "" + a[b];
      if (!a.hasOwnProperty(b) && "undefined" !== typeof c && "function" === typeof c.get && "function" === typeof c.set) {
        var e = c.get, f = c.set;
        Object.defineProperty(a, b, { configurable: true, get: function() {
          return e.call(this);
        }, set: function(a2) {
          d = "" + a2;
          f.call(this, a2);
        } });
        Object.defineProperty(a, b, { enumerable: c.enumerable });
        return { getValue: function() {
          return d;
        }, setValue: function(a2) {
          d = "" + a2;
        }, stopTracking: function() {
          a._valueTracker = null;
          delete a[b];
        } };
      }
    }
    function Va(a) {
      a._valueTracker || (a._valueTracker = Ua(a));
    }
    function Wa(a) {
      if (!a) return false;
      var b = a._valueTracker;
      if (!b) return true;
      var c = b.getValue();
      var d = "";
      a && (d = Ta(a) ? a.checked ? "true" : "false" : a.value);
      a = d;
      return a !== c ? (b.setValue(a), true) : false;
    }
    function Xa(a) {
      a = a || ("undefined" !== typeof document ? document : void 0);
      if ("undefined" === typeof a) return null;
      try {
        return a.activeElement || a.body;
      } catch (b) {
        return a.body;
      }
    }
    function Ya(a, b) {
      var c = b.checked;
      return A({}, b, { defaultChecked: void 0, defaultValue: void 0, value: void 0, checked: null != c ? c : a._wrapperState.initialChecked });
    }
    function Za(a, b) {
      var c = null == b.defaultValue ? "" : b.defaultValue, d = null != b.checked ? b.checked : b.defaultChecked;
      c = Sa(null != b.value ? b.value : c);
      a._wrapperState = { initialChecked: d, initialValue: c, controlled: "checkbox" === b.type || "radio" === b.type ? null != b.checked : null != b.value };
    }
    function ab(a, b) {
      b = b.checked;
      null != b && ta(a, "checked", b, false);
    }
    function bb(a, b) {
      ab(a, b);
      var c = Sa(b.value), d = b.type;
      if (null != c) if ("number" === d) {
        if (0 === c && "" === a.value || a.value != c) a.value = "" + c;
      } else a.value !== "" + c && (a.value = "" + c);
      else if ("submit" === d || "reset" === d) {
        a.removeAttribute("value");
        return;
      }
      b.hasOwnProperty("value") ? cb(a, b.type, c) : b.hasOwnProperty("defaultValue") && cb(a, b.type, Sa(b.defaultValue));
      null == b.checked && null != b.defaultChecked && (a.defaultChecked = !!b.defaultChecked);
    }
    function db(a, b, c) {
      if (b.hasOwnProperty("value") || b.hasOwnProperty("defaultValue")) {
        var d = b.type;
        if (!("submit" !== d && "reset" !== d || void 0 !== b.value && null !== b.value)) return;
        b = "" + a._wrapperState.initialValue;
        c || b === a.value || (a.value = b);
        a.defaultValue = b;
      }
      c = a.name;
      "" !== c && (a.name = "");
      a.defaultChecked = !!a._wrapperState.initialChecked;
      "" !== c && (a.name = c);
    }
    function cb(a, b, c) {
      if ("number" !== b || Xa(a.ownerDocument) !== a) null == c ? a.defaultValue = "" + a._wrapperState.initialValue : a.defaultValue !== "" + c && (a.defaultValue = "" + c);
    }
    var eb = Array.isArray;
    function fb(a, b, c, d) {
      a = a.options;
      if (b) {
        b = {};
        for (var e = 0; e < c.length; e++) b["$" + c[e]] = true;
        for (c = 0; c < a.length; c++) e = b.hasOwnProperty("$" + a[c].value), a[c].selected !== e && (a[c].selected = e), e && d && (a[c].defaultSelected = true);
      } else {
        c = "" + Sa(c);
        b = null;
        for (e = 0; e < a.length; e++) {
          if (a[e].value === c) {
            a[e].selected = true;
            d && (a[e].defaultSelected = true);
            return;
          }
          null !== b || a[e].disabled || (b = a[e]);
        }
        null !== b && (b.selected = true);
      }
    }
    function gb(a, b) {
      if (null != b.dangerouslySetInnerHTML) throw Error(p(91));
      return A({}, b, { value: void 0, defaultValue: void 0, children: "" + a._wrapperState.initialValue });
    }
    function hb(a, b) {
      var c = b.value;
      if (null == c) {
        c = b.children;
        b = b.defaultValue;
        if (null != c) {
          if (null != b) throw Error(p(92));
          if (eb(c)) {
            if (1 < c.length) throw Error(p(93));
            c = c[0];
          }
          b = c;
        }
        null == b && (b = "");
        c = b;
      }
      a._wrapperState = { initialValue: Sa(c) };
    }
    function ib(a, b) {
      var c = Sa(b.value), d = Sa(b.defaultValue);
      null != c && (c = "" + c, c !== a.value && (a.value = c), null == b.defaultValue && a.defaultValue !== c && (a.defaultValue = c));
      null != d && (a.defaultValue = "" + d);
    }
    function jb(a) {
      var b = a.textContent;
      b === a._wrapperState.initialValue && "" !== b && null !== b && (a.value = b);
    }
    function kb(a) {
      switch (a) {
        case "svg":
          return "http://www.w3.org/2000/svg";
        case "math":
          return "http://www.w3.org/1998/Math/MathML";
        default:
          return "http://www.w3.org/1999/xhtml";
      }
    }
    function lb(a, b) {
      return null == a || "http://www.w3.org/1999/xhtml" === a ? kb(b) : "http://www.w3.org/2000/svg" === a && "foreignObject" === b ? "http://www.w3.org/1999/xhtml" : a;
    }
    var mb, nb = (function(a) {
      return "undefined" !== typeof MSApp && MSApp.execUnsafeLocalFunction ? function(b, c, d, e) {
        MSApp.execUnsafeLocalFunction(function() {
          return a(b, c, d, e);
        });
      } : a;
    })(function(a, b) {
      if ("http://www.w3.org/2000/svg" !== a.namespaceURI || "innerHTML" in a) a.innerHTML = b;
      else {
        mb = mb || document.createElement("div");
        mb.innerHTML = "<svg>" + b.valueOf().toString() + "</svg>";
        for (b = mb.firstChild; a.firstChild; ) a.removeChild(a.firstChild);
        for (; b.firstChild; ) a.appendChild(b.firstChild);
      }
    });
    function ob(a, b) {
      if (b) {
        var c = a.firstChild;
        if (c && c === a.lastChild && 3 === c.nodeType) {
          c.nodeValue = b;
          return;
        }
      }
      a.textContent = b;
    }
    var pb = {
      animationIterationCount: true,
      aspectRatio: true,
      borderImageOutset: true,
      borderImageSlice: true,
      borderImageWidth: true,
      boxFlex: true,
      boxFlexGroup: true,
      boxOrdinalGroup: true,
      columnCount: true,
      columns: true,
      flex: true,
      flexGrow: true,
      flexPositive: true,
      flexShrink: true,
      flexNegative: true,
      flexOrder: true,
      gridArea: true,
      gridRow: true,
      gridRowEnd: true,
      gridRowSpan: true,
      gridRowStart: true,
      gridColumn: true,
      gridColumnEnd: true,
      gridColumnSpan: true,
      gridColumnStart: true,
      fontWeight: true,
      lineClamp: true,
      lineHeight: true,
      opacity: true,
      order: true,
      orphans: true,
      tabSize: true,
      widows: true,
      zIndex: true,
      zoom: true,
      fillOpacity: true,
      floodOpacity: true,
      stopOpacity: true,
      strokeDasharray: true,
      strokeDashoffset: true,
      strokeMiterlimit: true,
      strokeOpacity: true,
      strokeWidth: true
    }, qb = ["Webkit", "ms", "Moz", "O"];
    Object.keys(pb).forEach(function(a) {
      qb.forEach(function(b) {
        b = b + a.charAt(0).toUpperCase() + a.substring(1);
        pb[b] = pb[a];
      });
    });
    function rb(a, b, c) {
      return null == b || "boolean" === typeof b || "" === b ? "" : c || "number" !== typeof b || 0 === b || pb.hasOwnProperty(a) && pb[a] ? ("" + b).trim() : b + "px";
    }
    function sb(a, b) {
      a = a.style;
      for (var c in b) if (b.hasOwnProperty(c)) {
        var d = 0 === c.indexOf("--"), e = rb(c, b[c], d);
        "float" === c && (c = "cssFloat");
        d ? a.setProperty(c, e) : a[c] = e;
      }
    }
    var tb = A({ menuitem: true }, { area: true, base: true, br: true, col: true, embed: true, hr: true, img: true, input: true, keygen: true, link: true, meta: true, param: true, source: true, track: true, wbr: true });
    function ub(a, b) {
      if (b) {
        if (tb[a] && (null != b.children || null != b.dangerouslySetInnerHTML)) throw Error(p(137, a));
        if (null != b.dangerouslySetInnerHTML) {
          if (null != b.children) throw Error(p(60));
          if ("object" !== typeof b.dangerouslySetInnerHTML || !("__html" in b.dangerouslySetInnerHTML)) throw Error(p(61));
        }
        if (null != b.style && "object" !== typeof b.style) throw Error(p(62));
      }
    }
    function vb(a, b) {
      if (-1 === a.indexOf("-")) return "string" === typeof b.is;
      switch (a) {
        case "annotation-xml":
        case "color-profile":
        case "font-face":
        case "font-face-src":
        case "font-face-uri":
        case "font-face-format":
        case "font-face-name":
        case "missing-glyph":
          return false;
        default:
          return true;
      }
    }
    var wb = null;
    function xb(a) {
      a = a.target || a.srcElement || window;
      a.correspondingUseElement && (a = a.correspondingUseElement);
      return 3 === a.nodeType ? a.parentNode : a;
    }
    var yb = null, zb = null, Ab = null;
    function Bb(a) {
      if (a = Cb(a)) {
        if ("function" !== typeof yb) throw Error(p(280));
        var b = a.stateNode;
        b && (b = Db(b), yb(a.stateNode, a.type, b));
      }
    }
    function Eb(a) {
      zb ? Ab ? Ab.push(a) : Ab = [a] : zb = a;
    }
    function Fb() {
      if (zb) {
        var a = zb, b = Ab;
        Ab = zb = null;
        Bb(a);
        if (b) for (a = 0; a < b.length; a++) Bb(b[a]);
      }
    }
    function Gb(a, b) {
      return a(b);
    }
    function Hb() {
    }
    var Ib = false;
    function Jb(a, b, c) {
      if (Ib) return a(b, c);
      Ib = true;
      try {
        return Gb(a, b, c);
      } finally {
        if (Ib = false, null !== zb || null !== Ab) Hb(), Fb();
      }
    }
    function Kb(a, b) {
      var c = a.stateNode;
      if (null === c) return null;
      var d = Db(c);
      if (null === d) return null;
      c = d[b];
      a: switch (b) {
        case "onClick":
        case "onClickCapture":
        case "onDoubleClick":
        case "onDoubleClickCapture":
        case "onMouseDown":
        case "onMouseDownCapture":
        case "onMouseMove":
        case "onMouseMoveCapture":
        case "onMouseUp":
        case "onMouseUpCapture":
        case "onMouseEnter":
          (d = !d.disabled) || (a = a.type, d = !("button" === a || "input" === a || "select" === a || "textarea" === a));
          a = !d;
          break a;
        default:
          a = false;
      }
      if (a) return null;
      if (c && "function" !== typeof c) throw Error(p(231, b, typeof c));
      return c;
    }
    var Lb = false;
    if (ia) try {
      var Mb = {};
      Object.defineProperty(Mb, "passive", { get: function() {
        Lb = true;
      } });
      window.addEventListener("test", Mb, Mb);
      window.removeEventListener("test", Mb, Mb);
    } catch (a) {
      Lb = false;
    }
    function Nb(a, b, c, d, e, f, g, h, k) {
      var l = Array.prototype.slice.call(arguments, 3);
      try {
        b.apply(c, l);
      } catch (m) {
        this.onError(m);
      }
    }
    var Ob = false, Pb = null, Qb = false, Rb = null, Sb = { onError: function(a) {
      Ob = true;
      Pb = a;
    } };
    function Tb(a, b, c, d, e, f, g, h, k) {
      Ob = false;
      Pb = null;
      Nb.apply(Sb, arguments);
    }
    function Ub(a, b, c, d, e, f, g, h, k) {
      Tb.apply(this, arguments);
      if (Ob) {
        if (Ob) {
          var l = Pb;
          Ob = false;
          Pb = null;
        } else throw Error(p(198));
        Qb || (Qb = true, Rb = l);
      }
    }
    function Vb(a) {
      var b = a, c = a;
      if (a.alternate) for (; b.return; ) b = b.return;
      else {
        a = b;
        do
          b = a, 0 !== (b.flags & 4098) && (c = b.return), a = b.return;
        while (a);
      }
      return 3 === b.tag ? c : null;
    }
    function Wb(a) {
      if (13 === a.tag) {
        var b = a.memoizedState;
        null === b && (a = a.alternate, null !== a && (b = a.memoizedState));
        if (null !== b) return b.dehydrated;
      }
      return null;
    }
    function Xb(a) {
      if (Vb(a) !== a) throw Error(p(188));
    }
    function Yb(a) {
      var b = a.alternate;
      if (!b) {
        b = Vb(a);
        if (null === b) throw Error(p(188));
        return b !== a ? null : a;
      }
      for (var c = a, d = b; ; ) {
        var e = c.return;
        if (null === e) break;
        var f = e.alternate;
        if (null === f) {
          d = e.return;
          if (null !== d) {
            c = d;
            continue;
          }
          break;
        }
        if (e.child === f.child) {
          for (f = e.child; f; ) {
            if (f === c) return Xb(e), a;
            if (f === d) return Xb(e), b;
            f = f.sibling;
          }
          throw Error(p(188));
        }
        if (c.return !== d.return) c = e, d = f;
        else {
          for (var g = false, h = e.child; h; ) {
            if (h === c) {
              g = true;
              c = e;
              d = f;
              break;
            }
            if (h === d) {
              g = true;
              d = e;
              c = f;
              break;
            }
            h = h.sibling;
          }
          if (!g) {
            for (h = f.child; h; ) {
              if (h === c) {
                g = true;
                c = f;
                d = e;
                break;
              }
              if (h === d) {
                g = true;
                d = f;
                c = e;
                break;
              }
              h = h.sibling;
            }
            if (!g) throw Error(p(189));
          }
        }
        if (c.alternate !== d) throw Error(p(190));
      }
      if (3 !== c.tag) throw Error(p(188));
      return c.stateNode.current === c ? a : b;
    }
    function Zb(a) {
      a = Yb(a);
      return null !== a ? $b(a) : null;
    }
    function $b(a) {
      if (5 === a.tag || 6 === a.tag) return a;
      for (a = a.child; null !== a; ) {
        var b = $b(a);
        if (null !== b) return b;
        a = a.sibling;
      }
      return null;
    }
    var ac = ca.unstable_scheduleCallback, bc = ca.unstable_cancelCallback, cc = ca.unstable_shouldYield, dc = ca.unstable_requestPaint, B = ca.unstable_now, ec = ca.unstable_getCurrentPriorityLevel, fc = ca.unstable_ImmediatePriority, gc = ca.unstable_UserBlockingPriority, hc = ca.unstable_NormalPriority, ic = ca.unstable_LowPriority, jc = ca.unstable_IdlePriority, kc = null, lc = null;
    function mc(a) {
      if (lc && "function" === typeof lc.onCommitFiberRoot) try {
        lc.onCommitFiberRoot(kc, a, void 0, 128 === (a.current.flags & 128));
      } catch (b) {
      }
    }
    var oc = Math.clz32 ? Math.clz32 : nc, pc = Math.log, qc = Math.LN2;
    function nc(a) {
      a >>>= 0;
      return 0 === a ? 32 : 31 - (pc(a) / qc | 0) | 0;
    }
    var rc = 64, sc = 4194304;
    function tc(a) {
      switch (a & -a) {
        case 1:
          return 1;
        case 2:
          return 2;
        case 4:
          return 4;
        case 8:
          return 8;
        case 16:
          return 16;
        case 32:
          return 32;
        case 64:
        case 128:
        case 256:
        case 512:
        case 1024:
        case 2048:
        case 4096:
        case 8192:
        case 16384:
        case 32768:
        case 65536:
        case 131072:
        case 262144:
        case 524288:
        case 1048576:
        case 2097152:
          return a & 4194240;
        case 4194304:
        case 8388608:
        case 16777216:
        case 33554432:
        case 67108864:
          return a & 130023424;
        case 134217728:
          return 134217728;
        case 268435456:
          return 268435456;
        case 536870912:
          return 536870912;
        case 1073741824:
          return 1073741824;
        default:
          return a;
      }
    }
    function uc(a, b) {
      var c = a.pendingLanes;
      if (0 === c) return 0;
      var d = 0, e = a.suspendedLanes, f = a.pingedLanes, g = c & 268435455;
      if (0 !== g) {
        var h = g & ~e;
        0 !== h ? d = tc(h) : (f &= g, 0 !== f && (d = tc(f)));
      } else g = c & ~e, 0 !== g ? d = tc(g) : 0 !== f && (d = tc(f));
      if (0 === d) return 0;
      if (0 !== b && b !== d && 0 === (b & e) && (e = d & -d, f = b & -b, e >= f || 16 === e && 0 !== (f & 4194240))) return b;
      0 !== (d & 4) && (d |= c & 16);
      b = a.entangledLanes;
      if (0 !== b) for (a = a.entanglements, b &= d; 0 < b; ) c = 31 - oc(b), e = 1 << c, d |= a[c], b &= ~e;
      return d;
    }
    function vc(a, b) {
      switch (a) {
        case 1:
        case 2:
        case 4:
          return b + 250;
        case 8:
        case 16:
        case 32:
        case 64:
        case 128:
        case 256:
        case 512:
        case 1024:
        case 2048:
        case 4096:
        case 8192:
        case 16384:
        case 32768:
        case 65536:
        case 131072:
        case 262144:
        case 524288:
        case 1048576:
        case 2097152:
          return b + 5e3;
        case 4194304:
        case 8388608:
        case 16777216:
        case 33554432:
        case 67108864:
          return -1;
        case 134217728:
        case 268435456:
        case 536870912:
        case 1073741824:
          return -1;
        default:
          return -1;
      }
    }
    function wc(a, b) {
      for (var c = a.suspendedLanes, d = a.pingedLanes, e = a.expirationTimes, f = a.pendingLanes; 0 < f; ) {
        var g = 31 - oc(f), h = 1 << g, k = e[g];
        if (-1 === k) {
          if (0 === (h & c) || 0 !== (h & d)) e[g] = vc(h, b);
        } else k <= b && (a.expiredLanes |= h);
        f &= ~h;
      }
    }
    function xc(a) {
      a = a.pendingLanes & -1073741825;
      return 0 !== a ? a : a & 1073741824 ? 1073741824 : 0;
    }
    function yc() {
      var a = rc;
      rc <<= 1;
      0 === (rc & 4194240) && (rc = 64);
      return a;
    }
    function zc(a) {
      for (var b = [], c = 0; 31 > c; c++) b.push(a);
      return b;
    }
    function Ac(a, b, c) {
      a.pendingLanes |= b;
      536870912 !== b && (a.suspendedLanes = 0, a.pingedLanes = 0);
      a = a.eventTimes;
      b = 31 - oc(b);
      a[b] = c;
    }
    function Bc(a, b) {
      var c = a.pendingLanes & ~b;
      a.pendingLanes = b;
      a.suspendedLanes = 0;
      a.pingedLanes = 0;
      a.expiredLanes &= b;
      a.mutableReadLanes &= b;
      a.entangledLanes &= b;
      b = a.entanglements;
      var d = a.eventTimes;
      for (a = a.expirationTimes; 0 < c; ) {
        var e = 31 - oc(c), f = 1 << e;
        b[e] = 0;
        d[e] = -1;
        a[e] = -1;
        c &= ~f;
      }
    }
    function Cc(a, b) {
      var c = a.entangledLanes |= b;
      for (a = a.entanglements; c; ) {
        var d = 31 - oc(c), e = 1 << d;
        e & b | a[d] & b && (a[d] |= b);
        c &= ~e;
      }
    }
    var C = 0;
    function Dc(a) {
      a &= -a;
      return 1 < a ? 4 < a ? 0 !== (a & 268435455) ? 16 : 536870912 : 4 : 1;
    }
    var Ec, Fc, Gc, Hc, Ic, Jc = false, Kc = [], Lc = null, Mc = null, Nc = null, Oc = /* @__PURE__ */ new Map(), Pc = /* @__PURE__ */ new Map(), Qc = [], Rc = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit".split(" ");
    function Sc(a, b) {
      switch (a) {
        case "focusin":
        case "focusout":
          Lc = null;
          break;
        case "dragenter":
        case "dragleave":
          Mc = null;
          break;
        case "mouseover":
        case "mouseout":
          Nc = null;
          break;
        case "pointerover":
        case "pointerout":
          Oc.delete(b.pointerId);
          break;
        case "gotpointercapture":
        case "lostpointercapture":
          Pc.delete(b.pointerId);
      }
    }
    function Tc(a, b, c, d, e, f) {
      if (null === a || a.nativeEvent !== f) return a = { blockedOn: b, domEventName: c, eventSystemFlags: d, nativeEvent: f, targetContainers: [e] }, null !== b && (b = Cb(b), null !== b && Fc(b)), a;
      a.eventSystemFlags |= d;
      b = a.targetContainers;
      null !== e && -1 === b.indexOf(e) && b.push(e);
      return a;
    }
    function Uc(a, b, c, d, e) {
      switch (b) {
        case "focusin":
          return Lc = Tc(Lc, a, b, c, d, e), true;
        case "dragenter":
          return Mc = Tc(Mc, a, b, c, d, e), true;
        case "mouseover":
          return Nc = Tc(Nc, a, b, c, d, e), true;
        case "pointerover":
          var f = e.pointerId;
          Oc.set(f, Tc(Oc.get(f) || null, a, b, c, d, e));
          return true;
        case "gotpointercapture":
          return f = e.pointerId, Pc.set(f, Tc(Pc.get(f) || null, a, b, c, d, e)), true;
      }
      return false;
    }
    function Vc(a) {
      var b = Wc(a.target);
      if (null !== b) {
        var c = Vb(b);
        if (null !== c) {
          if (b = c.tag, 13 === b) {
            if (b = Wb(c), null !== b) {
              a.blockedOn = b;
              Ic(a.priority, function() {
                Gc(c);
              });
              return;
            }
          } else if (3 === b && c.stateNode.current.memoizedState.isDehydrated) {
            a.blockedOn = 3 === c.tag ? c.stateNode.containerInfo : null;
            return;
          }
        }
      }
      a.blockedOn = null;
    }
    function Xc(a) {
      if (null !== a.blockedOn) return false;
      for (var b = a.targetContainers; 0 < b.length; ) {
        var c = Yc(a.domEventName, a.eventSystemFlags, b[0], a.nativeEvent);
        if (null === c) {
          c = a.nativeEvent;
          var d = new c.constructor(c.type, c);
          wb = d;
          c.target.dispatchEvent(d);
          wb = null;
        } else return b = Cb(c), null !== b && Fc(b), a.blockedOn = c, false;
        b.shift();
      }
      return true;
    }
    function Zc(a, b, c) {
      Xc(a) && c.delete(b);
    }
    function $c() {
      Jc = false;
      null !== Lc && Xc(Lc) && (Lc = null);
      null !== Mc && Xc(Mc) && (Mc = null);
      null !== Nc && Xc(Nc) && (Nc = null);
      Oc.forEach(Zc);
      Pc.forEach(Zc);
    }
    function ad(a, b) {
      a.blockedOn === b && (a.blockedOn = null, Jc || (Jc = true, ca.unstable_scheduleCallback(ca.unstable_NormalPriority, $c)));
    }
    function bd(a) {
      function b(b2) {
        return ad(b2, a);
      }
      if (0 < Kc.length) {
        ad(Kc[0], a);
        for (var c = 1; c < Kc.length; c++) {
          var d = Kc[c];
          d.blockedOn === a && (d.blockedOn = null);
        }
      }
      null !== Lc && ad(Lc, a);
      null !== Mc && ad(Mc, a);
      null !== Nc && ad(Nc, a);
      Oc.forEach(b);
      Pc.forEach(b);
      for (c = 0; c < Qc.length; c++) d = Qc[c], d.blockedOn === a && (d.blockedOn = null);
      for (; 0 < Qc.length && (c = Qc[0], null === c.blockedOn); ) Vc(c), null === c.blockedOn && Qc.shift();
    }
    var cd = ua.ReactCurrentBatchConfig, dd = true;
    function ed(a, b, c, d) {
      var e = C, f = cd.transition;
      cd.transition = null;
      try {
        C = 1, fd(a, b, c, d);
      } finally {
        C = e, cd.transition = f;
      }
    }
    function gd(a, b, c, d) {
      var e = C, f = cd.transition;
      cd.transition = null;
      try {
        C = 4, fd(a, b, c, d);
      } finally {
        C = e, cd.transition = f;
      }
    }
    function fd(a, b, c, d) {
      if (dd) {
        var e = Yc(a, b, c, d);
        if (null === e) hd(a, b, d, id, c), Sc(a, d);
        else if (Uc(e, a, b, c, d)) d.stopPropagation();
        else if (Sc(a, d), b & 4 && -1 < Rc.indexOf(a)) {
          for (; null !== e; ) {
            var f = Cb(e);
            null !== f && Ec(f);
            f = Yc(a, b, c, d);
            null === f && hd(a, b, d, id, c);
            if (f === e) break;
            e = f;
          }
          null !== e && d.stopPropagation();
        } else hd(a, b, d, null, c);
      }
    }
    var id = null;
    function Yc(a, b, c, d) {
      id = null;
      a = xb(d);
      a = Wc(a);
      if (null !== a) if (b = Vb(a), null === b) a = null;
      else if (c = b.tag, 13 === c) {
        a = Wb(b);
        if (null !== a) return a;
        a = null;
      } else if (3 === c) {
        if (b.stateNode.current.memoizedState.isDehydrated) return 3 === b.tag ? b.stateNode.containerInfo : null;
        a = null;
      } else b !== a && (a = null);
      id = a;
      return null;
    }
    function jd(a) {
      switch (a) {
        case "cancel":
        case "click":
        case "close":
        case "contextmenu":
        case "copy":
        case "cut":
        case "auxclick":
        case "dblclick":
        case "dragend":
        case "dragstart":
        case "drop":
        case "focusin":
        case "focusout":
        case "input":
        case "invalid":
        case "keydown":
        case "keypress":
        case "keyup":
        case "mousedown":
        case "mouseup":
        case "paste":
        case "pause":
        case "play":
        case "pointercancel":
        case "pointerdown":
        case "pointerup":
        case "ratechange":
        case "reset":
        case "resize":
        case "seeked":
        case "submit":
        case "touchcancel":
        case "touchend":
        case "touchstart":
        case "volumechange":
        case "change":
        case "selectionchange":
        case "textInput":
        case "compositionstart":
        case "compositionend":
        case "compositionupdate":
        case "beforeblur":
        case "afterblur":
        case "beforeinput":
        case "blur":
        case "fullscreenchange":
        case "focus":
        case "hashchange":
        case "popstate":
        case "select":
        case "selectstart":
          return 1;
        case "drag":
        case "dragenter":
        case "dragexit":
        case "dragleave":
        case "dragover":
        case "mousemove":
        case "mouseout":
        case "mouseover":
        case "pointermove":
        case "pointerout":
        case "pointerover":
        case "scroll":
        case "toggle":
        case "touchmove":
        case "wheel":
        case "mouseenter":
        case "mouseleave":
        case "pointerenter":
        case "pointerleave":
          return 4;
        case "message":
          switch (ec()) {
            case fc:
              return 1;
            case gc:
              return 4;
            case hc:
            case ic:
              return 16;
            case jc:
              return 536870912;
            default:
              return 16;
          }
        default:
          return 16;
      }
    }
    var kd = null, ld = null, md = null;
    function nd() {
      if (md) return md;
      var a, b = ld, c = b.length, d, e = "value" in kd ? kd.value : kd.textContent, f = e.length;
      for (a = 0; a < c && b[a] === e[a]; a++) ;
      var g = c - a;
      for (d = 1; d <= g && b[c - d] === e[f - d]; d++) ;
      return md = e.slice(a, 1 < d ? 1 - d : void 0);
    }
    function od(a) {
      var b = a.keyCode;
      "charCode" in a ? (a = a.charCode, 0 === a && 13 === b && (a = 13)) : a = b;
      10 === a && (a = 13);
      return 32 <= a || 13 === a ? a : 0;
    }
    function pd() {
      return true;
    }
    function qd() {
      return false;
    }
    function rd(a) {
      function b(b2, d, e, f, g) {
        this._reactName = b2;
        this._targetInst = e;
        this.type = d;
        this.nativeEvent = f;
        this.target = g;
        this.currentTarget = null;
        for (var c in a) a.hasOwnProperty(c) && (b2 = a[c], this[c] = b2 ? b2(f) : f[c]);
        this.isDefaultPrevented = (null != f.defaultPrevented ? f.defaultPrevented : false === f.returnValue) ? pd : qd;
        this.isPropagationStopped = qd;
        return this;
      }
      A(b.prototype, { preventDefault: function() {
        this.defaultPrevented = true;
        var a2 = this.nativeEvent;
        a2 && (a2.preventDefault ? a2.preventDefault() : "unknown" !== typeof a2.returnValue && (a2.returnValue = false), this.isDefaultPrevented = pd);
      }, stopPropagation: function() {
        var a2 = this.nativeEvent;
        a2 && (a2.stopPropagation ? a2.stopPropagation() : "unknown" !== typeof a2.cancelBubble && (a2.cancelBubble = true), this.isPropagationStopped = pd);
      }, persist: function() {
      }, isPersistent: pd });
      return b;
    }
    var sd = { eventPhase: 0, bubbles: 0, cancelable: 0, timeStamp: function(a) {
      return a.timeStamp || Date.now();
    }, defaultPrevented: 0, isTrusted: 0 }, td = rd(sd), ud = A({}, sd, { view: 0, detail: 0 }), vd = rd(ud), wd, xd, yd, Ad = A({}, ud, { screenX: 0, screenY: 0, clientX: 0, clientY: 0, pageX: 0, pageY: 0, ctrlKey: 0, shiftKey: 0, altKey: 0, metaKey: 0, getModifierState: zd, button: 0, buttons: 0, relatedTarget: function(a) {
      return void 0 === a.relatedTarget ? a.fromElement === a.srcElement ? a.toElement : a.fromElement : a.relatedTarget;
    }, movementX: function(a) {
      if ("movementX" in a) return a.movementX;
      a !== yd && (yd && "mousemove" === a.type ? (wd = a.screenX - yd.screenX, xd = a.screenY - yd.screenY) : xd = wd = 0, yd = a);
      return wd;
    }, movementY: function(a) {
      return "movementY" in a ? a.movementY : xd;
    } }), Bd = rd(Ad), Cd = A({}, Ad, { dataTransfer: 0 }), Dd = rd(Cd), Ed = A({}, ud, { relatedTarget: 0 }), Fd = rd(Ed), Gd = A({}, sd, { animationName: 0, elapsedTime: 0, pseudoElement: 0 }), Hd = rd(Gd), Id = A({}, sd, { clipboardData: function(a) {
      return "clipboardData" in a ? a.clipboardData : window.clipboardData;
    } }), Jd = rd(Id), Kd = A({}, sd, { data: 0 }), Ld = rd(Kd), Md = {
      Esc: "Escape",
      Spacebar: " ",
      Left: "ArrowLeft",
      Up: "ArrowUp",
      Right: "ArrowRight",
      Down: "ArrowDown",
      Del: "Delete",
      Win: "OS",
      Menu: "ContextMenu",
      Apps: "ContextMenu",
      Scroll: "ScrollLock",
      MozPrintableKey: "Unidentified"
    }, Nd = {
      8: "Backspace",
      9: "Tab",
      12: "Clear",
      13: "Enter",
      16: "Shift",
      17: "Control",
      18: "Alt",
      19: "Pause",
      20: "CapsLock",
      27: "Escape",
      32: " ",
      33: "PageUp",
      34: "PageDown",
      35: "End",
      36: "Home",
      37: "ArrowLeft",
      38: "ArrowUp",
      39: "ArrowRight",
      40: "ArrowDown",
      45: "Insert",
      46: "Delete",
      112: "F1",
      113: "F2",
      114: "F3",
      115: "F4",
      116: "F5",
      117: "F6",
      118: "F7",
      119: "F8",
      120: "F9",
      121: "F10",
      122: "F11",
      123: "F12",
      144: "NumLock",
      145: "ScrollLock",
      224: "Meta"
    }, Od = { Alt: "altKey", Control: "ctrlKey", Meta: "metaKey", Shift: "shiftKey" };
    function Pd(a) {
      var b = this.nativeEvent;
      return b.getModifierState ? b.getModifierState(a) : (a = Od[a]) ? !!b[a] : false;
    }
    function zd() {
      return Pd;
    }
    var Qd = A({}, ud, { key: function(a) {
      if (a.key) {
        var b = Md[a.key] || a.key;
        if ("Unidentified" !== b) return b;
      }
      return "keypress" === a.type ? (a = od(a), 13 === a ? "Enter" : String.fromCharCode(a)) : "keydown" === a.type || "keyup" === a.type ? Nd[a.keyCode] || "Unidentified" : "";
    }, code: 0, location: 0, ctrlKey: 0, shiftKey: 0, altKey: 0, metaKey: 0, repeat: 0, locale: 0, getModifierState: zd, charCode: function(a) {
      return "keypress" === a.type ? od(a) : 0;
    }, keyCode: function(a) {
      return "keydown" === a.type || "keyup" === a.type ? a.keyCode : 0;
    }, which: function(a) {
      return "keypress" === a.type ? od(a) : "keydown" === a.type || "keyup" === a.type ? a.keyCode : 0;
    } }), Rd = rd(Qd), Sd = A({}, Ad, { pointerId: 0, width: 0, height: 0, pressure: 0, tangentialPressure: 0, tiltX: 0, tiltY: 0, twist: 0, pointerType: 0, isPrimary: 0 }), Td = rd(Sd), Ud = A({}, ud, { touches: 0, targetTouches: 0, changedTouches: 0, altKey: 0, metaKey: 0, ctrlKey: 0, shiftKey: 0, getModifierState: zd }), Vd = rd(Ud), Wd = A({}, sd, { propertyName: 0, elapsedTime: 0, pseudoElement: 0 }), Xd = rd(Wd), Yd = A({}, Ad, {
      deltaX: function(a) {
        return "deltaX" in a ? a.deltaX : "wheelDeltaX" in a ? -a.wheelDeltaX : 0;
      },
      deltaY: function(a) {
        return "deltaY" in a ? a.deltaY : "wheelDeltaY" in a ? -a.wheelDeltaY : "wheelDelta" in a ? -a.wheelDelta : 0;
      },
      deltaZ: 0,
      deltaMode: 0
    }), Zd = rd(Yd), $d = [9, 13, 27, 32], ae = ia && "CompositionEvent" in window, be = null;
    ia && "documentMode" in document && (be = document.documentMode);
    var ce = ia && "TextEvent" in window && !be, de = ia && (!ae || be && 8 < be && 11 >= be), ee = String.fromCharCode(32), fe = false;
    function ge(a, b) {
      switch (a) {
        case "keyup":
          return -1 !== $d.indexOf(b.keyCode);
        case "keydown":
          return 229 !== b.keyCode;
        case "keypress":
        case "mousedown":
        case "focusout":
          return true;
        default:
          return false;
      }
    }
    function he(a) {
      a = a.detail;
      return "object" === typeof a && "data" in a ? a.data : null;
    }
    var ie = false;
    function je(a, b) {
      switch (a) {
        case "compositionend":
          return he(b);
        case "keypress":
          if (32 !== b.which) return null;
          fe = true;
          return ee;
        case "textInput":
          return a = b.data, a === ee && fe ? null : a;
        default:
          return null;
      }
    }
    function ke(a, b) {
      if (ie) return "compositionend" === a || !ae && ge(a, b) ? (a = nd(), md = ld = kd = null, ie = false, a) : null;
      switch (a) {
        case "paste":
          return null;
        case "keypress":
          if (!(b.ctrlKey || b.altKey || b.metaKey) || b.ctrlKey && b.altKey) {
            if (b.char && 1 < b.char.length) return b.char;
            if (b.which) return String.fromCharCode(b.which);
          }
          return null;
        case "compositionend":
          return de && "ko" !== b.locale ? null : b.data;
        default:
          return null;
      }
    }
    var le = { color: true, date: true, datetime: true, "datetime-local": true, email: true, month: true, number: true, password: true, range: true, search: true, tel: true, text: true, time: true, url: true, week: true };
    function me(a) {
      var b = a && a.nodeName && a.nodeName.toLowerCase();
      return "input" === b ? !!le[a.type] : "textarea" === b ? true : false;
    }
    function ne(a, b, c, d) {
      Eb(d);
      b = oe(b, "onChange");
      0 < b.length && (c = new td("onChange", "change", null, c, d), a.push({ event: c, listeners: b }));
    }
    var pe = null, qe = null;
    function re(a) {
      se(a, 0);
    }
    function te(a) {
      var b = ue(a);
      if (Wa(b)) return a;
    }
    function ve(a, b) {
      if ("change" === a) return b;
    }
    var we = false;
    if (ia) {
      var xe;
      if (ia) {
        var ye = "oninput" in document;
        if (!ye) {
          var ze = document.createElement("div");
          ze.setAttribute("oninput", "return;");
          ye = "function" === typeof ze.oninput;
        }
        xe = ye;
      } else xe = false;
      we = xe && (!document.documentMode || 9 < document.documentMode);
    }
    function Ae() {
      pe && (pe.detachEvent("onpropertychange", Be), qe = pe = null);
    }
    function Be(a) {
      if ("value" === a.propertyName && te(qe)) {
        var b = [];
        ne(b, qe, a, xb(a));
        Jb(re, b);
      }
    }
    function Ce(a, b, c) {
      "focusin" === a ? (Ae(), pe = b, qe = c, pe.attachEvent("onpropertychange", Be)) : "focusout" === a && Ae();
    }
    function De(a) {
      if ("selectionchange" === a || "keyup" === a || "keydown" === a) return te(qe);
    }
    function Ee(a, b) {
      if ("click" === a) return te(b);
    }
    function Fe(a, b) {
      if ("input" === a || "change" === a) return te(b);
    }
    function Ge(a, b) {
      return a === b && (0 !== a || 1 / a === 1 / b) || a !== a && b !== b;
    }
    var He = "function" === typeof Object.is ? Object.is : Ge;
    function Ie(a, b) {
      if (He(a, b)) return true;
      if ("object" !== typeof a || null === a || "object" !== typeof b || null === b) return false;
      var c = Object.keys(a), d = Object.keys(b);
      if (c.length !== d.length) return false;
      for (d = 0; d < c.length; d++) {
        var e = c[d];
        if (!ja.call(b, e) || !He(a[e], b[e])) return false;
      }
      return true;
    }
    function Je(a) {
      for (; a && a.firstChild; ) a = a.firstChild;
      return a;
    }
    function Ke(a, b) {
      var c = Je(a);
      a = 0;
      for (var d; c; ) {
        if (3 === c.nodeType) {
          d = a + c.textContent.length;
          if (a <= b && d >= b) return { node: c, offset: b - a };
          a = d;
        }
        a: {
          for (; c; ) {
            if (c.nextSibling) {
              c = c.nextSibling;
              break a;
            }
            c = c.parentNode;
          }
          c = void 0;
        }
        c = Je(c);
      }
    }
    function Le(a, b) {
      return a && b ? a === b ? true : a && 3 === a.nodeType ? false : b && 3 === b.nodeType ? Le(a, b.parentNode) : "contains" in a ? a.contains(b) : a.compareDocumentPosition ? !!(a.compareDocumentPosition(b) & 16) : false : false;
    }
    function Me() {
      for (var a = window, b = Xa(); b instanceof a.HTMLIFrameElement; ) {
        try {
          var c = "string" === typeof b.contentWindow.location.href;
        } catch (d) {
          c = false;
        }
        if (c) a = b.contentWindow;
        else break;
        b = Xa(a.document);
      }
      return b;
    }
    function Ne(a) {
      var b = a && a.nodeName && a.nodeName.toLowerCase();
      return b && ("input" === b && ("text" === a.type || "search" === a.type || "tel" === a.type || "url" === a.type || "password" === a.type) || "textarea" === b || "true" === a.contentEditable);
    }
    function Oe(a) {
      var b = Me(), c = a.focusedElem, d = a.selectionRange;
      if (b !== c && c && c.ownerDocument && Le(c.ownerDocument.documentElement, c)) {
        if (null !== d && Ne(c)) {
          if (b = d.start, a = d.end, void 0 === a && (a = b), "selectionStart" in c) c.selectionStart = b, c.selectionEnd = Math.min(a, c.value.length);
          else if (a = (b = c.ownerDocument || document) && b.defaultView || window, a.getSelection) {
            a = a.getSelection();
            var e = c.textContent.length, f = Math.min(d.start, e);
            d = void 0 === d.end ? f : Math.min(d.end, e);
            !a.extend && f > d && (e = d, d = f, f = e);
            e = Ke(c, f);
            var g = Ke(
              c,
              d
            );
            e && g && (1 !== a.rangeCount || a.anchorNode !== e.node || a.anchorOffset !== e.offset || a.focusNode !== g.node || a.focusOffset !== g.offset) && (b = b.createRange(), b.setStart(e.node, e.offset), a.removeAllRanges(), f > d ? (a.addRange(b), a.extend(g.node, g.offset)) : (b.setEnd(g.node, g.offset), a.addRange(b)));
          }
        }
        b = [];
        for (a = c; a = a.parentNode; ) 1 === a.nodeType && b.push({ element: a, left: a.scrollLeft, top: a.scrollTop });
        "function" === typeof c.focus && c.focus();
        for (c = 0; c < b.length; c++) a = b[c], a.element.scrollLeft = a.left, a.element.scrollTop = a.top;
      }
    }
    var Pe = ia && "documentMode" in document && 11 >= document.documentMode, Qe = null, Re = null, Se = null, Te = false;
    function Ue(a, b, c) {
      var d = c.window === c ? c.document : 9 === c.nodeType ? c : c.ownerDocument;
      Te || null == Qe || Qe !== Xa(d) || (d = Qe, "selectionStart" in d && Ne(d) ? d = { start: d.selectionStart, end: d.selectionEnd } : (d = (d.ownerDocument && d.ownerDocument.defaultView || window).getSelection(), d = { anchorNode: d.anchorNode, anchorOffset: d.anchorOffset, focusNode: d.focusNode, focusOffset: d.focusOffset }), Se && Ie(Se, d) || (Se = d, d = oe(Re, "onSelect"), 0 < d.length && (b = new td("onSelect", "select", null, b, c), a.push({ event: b, listeners: d }), b.target = Qe)));
    }
    function Ve(a, b) {
      var c = {};
      c[a.toLowerCase()] = b.toLowerCase();
      c["Webkit" + a] = "webkit" + b;
      c["Moz" + a] = "moz" + b;
      return c;
    }
    var We = { animationend: Ve("Animation", "AnimationEnd"), animationiteration: Ve("Animation", "AnimationIteration"), animationstart: Ve("Animation", "AnimationStart"), transitionend: Ve("Transition", "TransitionEnd") }, Xe = {}, Ye = {};
    ia && (Ye = document.createElement("div").style, "AnimationEvent" in window || (delete We.animationend.animation, delete We.animationiteration.animation, delete We.animationstart.animation), "TransitionEvent" in window || delete We.transitionend.transition);
    function Ze(a) {
      if (Xe[a]) return Xe[a];
      if (!We[a]) return a;
      var b = We[a], c;
      for (c in b) if (b.hasOwnProperty(c) && c in Ye) return Xe[a] = b[c];
      return a;
    }
    var $e = Ze("animationend"), af = Ze("animationiteration"), bf = Ze("animationstart"), cf = Ze("transitionend"), df = /* @__PURE__ */ new Map(), ef = "abort auxClick cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
    function ff(a, b) {
      df.set(a, b);
      fa(b, [a]);
    }
    for (var gf = 0; gf < ef.length; gf++) {
      var hf = ef[gf], jf = hf.toLowerCase(), kf = hf[0].toUpperCase() + hf.slice(1);
      ff(jf, "on" + kf);
    }
    ff($e, "onAnimationEnd");
    ff(af, "onAnimationIteration");
    ff(bf, "onAnimationStart");
    ff("dblclick", "onDoubleClick");
    ff("focusin", "onFocus");
    ff("focusout", "onBlur");
    ff(cf, "onTransitionEnd");
    ha("onMouseEnter", ["mouseout", "mouseover"]);
    ha("onMouseLeave", ["mouseout", "mouseover"]);
    ha("onPointerEnter", ["pointerout", "pointerover"]);
    ha("onPointerLeave", ["pointerout", "pointerover"]);
    fa("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" "));
    fa("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));
    fa("onBeforeInput", ["compositionend", "keypress", "textInput", "paste"]);
    fa("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" "));
    fa("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" "));
    fa("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
    var lf = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "), mf = new Set("cancel close invalid load scroll toggle".split(" ").concat(lf));
    function nf(a, b, c) {
      var d = a.type || "unknown-event";
      a.currentTarget = c;
      Ub(d, b, void 0, a);
      a.currentTarget = null;
    }
    function se(a, b) {
      b = 0 !== (b & 4);
      for (var c = 0; c < a.length; c++) {
        var d = a[c], e = d.event;
        d = d.listeners;
        a: {
          var f = void 0;
          if (b) for (var g = d.length - 1; 0 <= g; g--) {
            var h = d[g], k = h.instance, l = h.currentTarget;
            h = h.listener;
            if (k !== f && e.isPropagationStopped()) break a;
            nf(e, h, l);
            f = k;
          }
          else for (g = 0; g < d.length; g++) {
            h = d[g];
            k = h.instance;
            l = h.currentTarget;
            h = h.listener;
            if (k !== f && e.isPropagationStopped()) break a;
            nf(e, h, l);
            f = k;
          }
        }
      }
      if (Qb) throw a = Rb, Qb = false, Rb = null, a;
    }
    function D(a, b) {
      var c = b[of];
      void 0 === c && (c = b[of] = /* @__PURE__ */ new Set());
      var d = a + "__bubble";
      c.has(d) || (pf(b, a, 2, false), c.add(d));
    }
    function qf(a, b, c) {
      var d = 0;
      b && (d |= 4);
      pf(c, a, d, b);
    }
    var rf = "_reactListening" + Math.random().toString(36).slice(2);
    function sf(a) {
      if (!a[rf]) {
        a[rf] = true;
        da.forEach(function(b2) {
          "selectionchange" !== b2 && (mf.has(b2) || qf(b2, false, a), qf(b2, true, a));
        });
        var b = 9 === a.nodeType ? a : a.ownerDocument;
        null === b || b[rf] || (b[rf] = true, qf("selectionchange", false, b));
      }
    }
    function pf(a, b, c, d) {
      switch (jd(b)) {
        case 1:
          var e = ed;
          break;
        case 4:
          e = gd;
          break;
        default:
          e = fd;
      }
      c = e.bind(null, b, c, a);
      e = void 0;
      !Lb || "touchstart" !== b && "touchmove" !== b && "wheel" !== b || (e = true);
      d ? void 0 !== e ? a.addEventListener(b, c, { capture: true, passive: e }) : a.addEventListener(b, c, true) : void 0 !== e ? a.addEventListener(b, c, { passive: e }) : a.addEventListener(b, c, false);
    }
    function hd(a, b, c, d, e) {
      var f = d;
      if (0 === (b & 1) && 0 === (b & 2) && null !== d) a: for (; ; ) {
        if (null === d) return;
        var g = d.tag;
        if (3 === g || 4 === g) {
          var h = d.stateNode.containerInfo;
          if (h === e || 8 === h.nodeType && h.parentNode === e) break;
          if (4 === g) for (g = d.return; null !== g; ) {
            var k = g.tag;
            if (3 === k || 4 === k) {
              if (k = g.stateNode.containerInfo, k === e || 8 === k.nodeType && k.parentNode === e) return;
            }
            g = g.return;
          }
          for (; null !== h; ) {
            g = Wc(h);
            if (null === g) return;
            k = g.tag;
            if (5 === k || 6 === k) {
              d = f = g;
              continue a;
            }
            h = h.parentNode;
          }
        }
        d = d.return;
      }
      Jb(function() {
        var d2 = f, e2 = xb(c), g2 = [];
        a: {
          var h2 = df.get(a);
          if (void 0 !== h2) {
            var k2 = td, n = a;
            switch (a) {
              case "keypress":
                if (0 === od(c)) break a;
              case "keydown":
              case "keyup":
                k2 = Rd;
                break;
              case "focusin":
                n = "focus";
                k2 = Fd;
                break;
              case "focusout":
                n = "blur";
                k2 = Fd;
                break;
              case "beforeblur":
              case "afterblur":
                k2 = Fd;
                break;
              case "click":
                if (2 === c.button) break a;
              case "auxclick":
              case "dblclick":
              case "mousedown":
              case "mousemove":
              case "mouseup":
              case "mouseout":
              case "mouseover":
              case "contextmenu":
                k2 = Bd;
                break;
              case "drag":
              case "dragend":
              case "dragenter":
              case "dragexit":
              case "dragleave":
              case "dragover":
              case "dragstart":
              case "drop":
                k2 = Dd;
                break;
              case "touchcancel":
              case "touchend":
              case "touchmove":
              case "touchstart":
                k2 = Vd;
                break;
              case $e:
              case af:
              case bf:
                k2 = Hd;
                break;
              case cf:
                k2 = Xd;
                break;
              case "scroll":
                k2 = vd;
                break;
              case "wheel":
                k2 = Zd;
                break;
              case "copy":
              case "cut":
              case "paste":
                k2 = Jd;
                break;
              case "gotpointercapture":
              case "lostpointercapture":
              case "pointercancel":
              case "pointerdown":
              case "pointermove":
              case "pointerout":
              case "pointerover":
              case "pointerup":
                k2 = Td;
            }
            var t2 = 0 !== (b & 4), J = !t2 && "scroll" === a, x = t2 ? null !== h2 ? h2 + "Capture" : null : h2;
            t2 = [];
            for (var w = d2, u; null !== w; ) {
              u = w;
              var F = u.stateNode;
              5 === u.tag && null !== F && (u = F, null !== x && (F = Kb(w, x), null != F && t2.push(tf(w, F, u))));
              if (J) break;
              w = w.return;
            }
            0 < t2.length && (h2 = new k2(h2, n, null, c, e2), g2.push({ event: h2, listeners: t2 }));
          }
        }
        if (0 === (b & 7)) {
          a: {
            h2 = "mouseover" === a || "pointerover" === a;
            k2 = "mouseout" === a || "pointerout" === a;
            if (h2 && c !== wb && (n = c.relatedTarget || c.fromElement) && (Wc(n) || n[uf])) break a;
            if (k2 || h2) {
              h2 = e2.window === e2 ? e2 : (h2 = e2.ownerDocument) ? h2.defaultView || h2.parentWindow : window;
              if (k2) {
                if (n = c.relatedTarget || c.toElement, k2 = d2, n = n ? Wc(n) : null, null !== n && (J = Vb(n), n !== J || 5 !== n.tag && 6 !== n.tag)) n = null;
              } else k2 = null, n = d2;
              if (k2 !== n) {
                t2 = Bd;
                F = "onMouseLeave";
                x = "onMouseEnter";
                w = "mouse";
                if ("pointerout" === a || "pointerover" === a) t2 = Td, F = "onPointerLeave", x = "onPointerEnter", w = "pointer";
                J = null == k2 ? h2 : ue(k2);
                u = null == n ? h2 : ue(n);
                h2 = new t2(F, w + "leave", k2, c, e2);
                h2.target = J;
                h2.relatedTarget = u;
                F = null;
                Wc(e2) === d2 && (t2 = new t2(x, w + "enter", n, c, e2), t2.target = u, t2.relatedTarget = J, F = t2);
                J = F;
                if (k2 && n) b: {
                  t2 = k2;
                  x = n;
                  w = 0;
                  for (u = t2; u; u = vf(u)) w++;
                  u = 0;
                  for (F = x; F; F = vf(F)) u++;
                  for (; 0 < w - u; ) t2 = vf(t2), w--;
                  for (; 0 < u - w; ) x = vf(x), u--;
                  for (; w--; ) {
                    if (t2 === x || null !== x && t2 === x.alternate) break b;
                    t2 = vf(t2);
                    x = vf(x);
                  }
                  t2 = null;
                }
                else t2 = null;
                null !== k2 && wf(g2, h2, k2, t2, false);
                null !== n && null !== J && wf(g2, J, n, t2, true);
              }
            }
          }
          a: {
            h2 = d2 ? ue(d2) : window;
            k2 = h2.nodeName && h2.nodeName.toLowerCase();
            if ("select" === k2 || "input" === k2 && "file" === h2.type) var na = ve;
            else if (me(h2)) if (we) na = Fe;
            else {
              na = De;
              var xa = Ce;
            }
            else (k2 = h2.nodeName) && "input" === k2.toLowerCase() && ("checkbox" === h2.type || "radio" === h2.type) && (na = Ee);
            if (na && (na = na(a, d2))) {
              ne(g2, na, c, e2);
              break a;
            }
            xa && xa(a, h2, d2);
            "focusout" === a && (xa = h2._wrapperState) && xa.controlled && "number" === h2.type && cb(h2, "number", h2.value);
          }
          xa = d2 ? ue(d2) : window;
          switch (a) {
            case "focusin":
              if (me(xa) || "true" === xa.contentEditable) Qe = xa, Re = d2, Se = null;
              break;
            case "focusout":
              Se = Re = Qe = null;
              break;
            case "mousedown":
              Te = true;
              break;
            case "contextmenu":
            case "mouseup":
            case "dragend":
              Te = false;
              Ue(g2, c, e2);
              break;
            case "selectionchange":
              if (Pe) break;
            case "keydown":
            case "keyup":
              Ue(g2, c, e2);
          }
          var $a;
          if (ae) b: {
            switch (a) {
              case "compositionstart":
                var ba = "onCompositionStart";
                break b;
              case "compositionend":
                ba = "onCompositionEnd";
                break b;
              case "compositionupdate":
                ba = "onCompositionUpdate";
                break b;
            }
            ba = void 0;
          }
          else ie ? ge(a, c) && (ba = "onCompositionEnd") : "keydown" === a && 229 === c.keyCode && (ba = "onCompositionStart");
          ba && (de && "ko" !== c.locale && (ie || "onCompositionStart" !== ba ? "onCompositionEnd" === ba && ie && ($a = nd()) : (kd = e2, ld = "value" in kd ? kd.value : kd.textContent, ie = true)), xa = oe(d2, ba), 0 < xa.length && (ba = new Ld(ba, a, null, c, e2), g2.push({ event: ba, listeners: xa }), $a ? ba.data = $a : ($a = he(c), null !== $a && (ba.data = $a))));
          if ($a = ce ? je(a, c) : ke(a, c)) d2 = oe(d2, "onBeforeInput"), 0 < d2.length && (e2 = new Ld("onBeforeInput", "beforeinput", null, c, e2), g2.push({ event: e2, listeners: d2 }), e2.data = $a);
        }
        se(g2, b);
      });
    }
    function tf(a, b, c) {
      return { instance: a, listener: b, currentTarget: c };
    }
    function oe(a, b) {
      for (var c = b + "Capture", d = []; null !== a; ) {
        var e = a, f = e.stateNode;
        5 === e.tag && null !== f && (e = f, f = Kb(a, c), null != f && d.unshift(tf(a, f, e)), f = Kb(a, b), null != f && d.push(tf(a, f, e)));
        a = a.return;
      }
      return d;
    }
    function vf(a) {
      if (null === a) return null;
      do
        a = a.return;
      while (a && 5 !== a.tag);
      return a ? a : null;
    }
    function wf(a, b, c, d, e) {
      for (var f = b._reactName, g = []; null !== c && c !== d; ) {
        var h = c, k = h.alternate, l = h.stateNode;
        if (null !== k && k === d) break;
        5 === h.tag && null !== l && (h = l, e ? (k = Kb(c, f), null != k && g.unshift(tf(c, k, h))) : e || (k = Kb(c, f), null != k && g.push(tf(c, k, h))));
        c = c.return;
      }
      0 !== g.length && a.push({ event: b, listeners: g });
    }
    var xf = /\r\n?/g, yf = /\u0000|\uFFFD/g;
    function zf(a) {
      return ("string" === typeof a ? a : "" + a).replace(xf, "\n").replace(yf, "");
    }
    function Af(a, b, c) {
      b = zf(b);
      if (zf(a) !== b && c) throw Error(p(425));
    }
    function Bf() {
    }
    var Cf = null, Df = null;
    function Ef(a, b) {
      return "textarea" === a || "noscript" === a || "string" === typeof b.children || "number" === typeof b.children || "object" === typeof b.dangerouslySetInnerHTML && null !== b.dangerouslySetInnerHTML && null != b.dangerouslySetInnerHTML.__html;
    }
    var Ff = "function" === typeof setTimeout ? setTimeout : void 0, Gf = "function" === typeof clearTimeout ? clearTimeout : void 0, Hf = "function" === typeof Promise ? Promise : void 0, Jf = "function" === typeof queueMicrotask ? queueMicrotask : "undefined" !== typeof Hf ? function(a) {
      return Hf.resolve(null).then(a).catch(If);
    } : Ff;
    function If(a) {
      setTimeout(function() {
        throw a;
      });
    }
    function Kf(a, b) {
      var c = b, d = 0;
      do {
        var e = c.nextSibling;
        a.removeChild(c);
        if (e && 8 === e.nodeType) if (c = e.data, "/$" === c) {
          if (0 === d) {
            a.removeChild(e);
            bd(b);
            return;
          }
          d--;
        } else "$" !== c && "$?" !== c && "$!" !== c || d++;
        c = e;
      } while (c);
      bd(b);
    }
    function Lf(a) {
      for (; null != a; a = a.nextSibling) {
        var b = a.nodeType;
        if (1 === b || 3 === b) break;
        if (8 === b) {
          b = a.data;
          if ("$" === b || "$!" === b || "$?" === b) break;
          if ("/$" === b) return null;
        }
      }
      return a;
    }
    function Mf(a) {
      a = a.previousSibling;
      for (var b = 0; a; ) {
        if (8 === a.nodeType) {
          var c = a.data;
          if ("$" === c || "$!" === c || "$?" === c) {
            if (0 === b) return a;
            b--;
          } else "/$" === c && b++;
        }
        a = a.previousSibling;
      }
      return null;
    }
    var Nf = Math.random().toString(36).slice(2), Of = "__reactFiber$" + Nf, Pf = "__reactProps$" + Nf, uf = "__reactContainer$" + Nf, of = "__reactEvents$" + Nf, Qf = "__reactListeners$" + Nf, Rf = "__reactHandles$" + Nf;
    function Wc(a) {
      var b = a[Of];
      if (b) return b;
      for (var c = a.parentNode; c; ) {
        if (b = c[uf] || c[Of]) {
          c = b.alternate;
          if (null !== b.child || null !== c && null !== c.child) for (a = Mf(a); null !== a; ) {
            if (c = a[Of]) return c;
            a = Mf(a);
          }
          return b;
        }
        a = c;
        c = a.parentNode;
      }
      return null;
    }
    function Cb(a) {
      a = a[Of] || a[uf];
      return !a || 5 !== a.tag && 6 !== a.tag && 13 !== a.tag && 3 !== a.tag ? null : a;
    }
    function ue(a) {
      if (5 === a.tag || 6 === a.tag) return a.stateNode;
      throw Error(p(33));
    }
    function Db(a) {
      return a[Pf] || null;
    }
    var Sf = [], Tf = -1;
    function Uf(a) {
      return { current: a };
    }
    function E(a) {
      0 > Tf || (a.current = Sf[Tf], Sf[Tf] = null, Tf--);
    }
    function G(a, b) {
      Tf++;
      Sf[Tf] = a.current;
      a.current = b;
    }
    var Vf = {}, H = Uf(Vf), Wf = Uf(false), Xf = Vf;
    function Yf(a, b) {
      var c = a.type.contextTypes;
      if (!c) return Vf;
      var d = a.stateNode;
      if (d && d.__reactInternalMemoizedUnmaskedChildContext === b) return d.__reactInternalMemoizedMaskedChildContext;
      var e = {}, f;
      for (f in c) e[f] = b[f];
      d && (a = a.stateNode, a.__reactInternalMemoizedUnmaskedChildContext = b, a.__reactInternalMemoizedMaskedChildContext = e);
      return e;
    }
    function Zf(a) {
      a = a.childContextTypes;
      return null !== a && void 0 !== a;
    }
    function $f() {
      E(Wf);
      E(H);
    }
    function ag(a, b, c) {
      if (H.current !== Vf) throw Error(p(168));
      G(H, b);
      G(Wf, c);
    }
    function bg(a, b, c) {
      var d = a.stateNode;
      b = b.childContextTypes;
      if ("function" !== typeof d.getChildContext) return c;
      d = d.getChildContext();
      for (var e in d) if (!(e in b)) throw Error(p(108, Ra(a) || "Unknown", e));
      return A({}, c, d);
    }
    function cg(a) {
      a = (a = a.stateNode) && a.__reactInternalMemoizedMergedChildContext || Vf;
      Xf = H.current;
      G(H, a);
      G(Wf, Wf.current);
      return true;
    }
    function dg(a, b, c) {
      var d = a.stateNode;
      if (!d) throw Error(p(169));
      c ? (a = bg(a, b, Xf), d.__reactInternalMemoizedMergedChildContext = a, E(Wf), E(H), G(H, a)) : E(Wf);
      G(Wf, c);
    }
    var eg = null, fg = false, gg = false;
    function hg(a) {
      null === eg ? eg = [a] : eg.push(a);
    }
    function ig(a) {
      fg = true;
      hg(a);
    }
    function jg() {
      if (!gg && null !== eg) {
        gg = true;
        var a = 0, b = C;
        try {
          var c = eg;
          for (C = 1; a < c.length; a++) {
            var d = c[a];
            do
              d = d(true);
            while (null !== d);
          }
          eg = null;
          fg = false;
        } catch (e) {
          throw null !== eg && (eg = eg.slice(a + 1)), ac(fc, jg), e;
        } finally {
          C = b, gg = false;
        }
      }
      return null;
    }
    var kg = [], lg = 0, mg = null, ng = 0, og = [], pg = 0, qg = null, rg = 1, sg = "";
    function tg(a, b) {
      kg[lg++] = ng;
      kg[lg++] = mg;
      mg = a;
      ng = b;
    }
    function ug(a, b, c) {
      og[pg++] = rg;
      og[pg++] = sg;
      og[pg++] = qg;
      qg = a;
      var d = rg;
      a = sg;
      var e = 32 - oc(d) - 1;
      d &= ~(1 << e);
      c += 1;
      var f = 32 - oc(b) + e;
      if (30 < f) {
        var g = e - e % 5;
        f = (d & (1 << g) - 1).toString(32);
        d >>= g;
        e -= g;
        rg = 1 << 32 - oc(b) + e | c << e | d;
        sg = f + a;
      } else rg = 1 << f | c << e | d, sg = a;
    }
    function vg(a) {
      null !== a.return && (tg(a, 1), ug(a, 1, 0));
    }
    function wg(a) {
      for (; a === mg; ) mg = kg[--lg], kg[lg] = null, ng = kg[--lg], kg[lg] = null;
      for (; a === qg; ) qg = og[--pg], og[pg] = null, sg = og[--pg], og[pg] = null, rg = og[--pg], og[pg] = null;
    }
    var xg = null, yg = null, I = false, zg = null;
    function Ag(a, b) {
      var c = Bg(5, null, null, 0);
      c.elementType = "DELETED";
      c.stateNode = b;
      c.return = a;
      b = a.deletions;
      null === b ? (a.deletions = [c], a.flags |= 16) : b.push(c);
    }
    function Cg(a, b) {
      switch (a.tag) {
        case 5:
          var c = a.type;
          b = 1 !== b.nodeType || c.toLowerCase() !== b.nodeName.toLowerCase() ? null : b;
          return null !== b ? (a.stateNode = b, xg = a, yg = Lf(b.firstChild), true) : false;
        case 6:
          return b = "" === a.pendingProps || 3 !== b.nodeType ? null : b, null !== b ? (a.stateNode = b, xg = a, yg = null, true) : false;
        case 13:
          return b = 8 !== b.nodeType ? null : b, null !== b ? (c = null !== qg ? { id: rg, overflow: sg } : null, a.memoizedState = { dehydrated: b, treeContext: c, retryLane: 1073741824 }, c = Bg(18, null, null, 0), c.stateNode = b, c.return = a, a.child = c, xg = a, yg = null, true) : false;
        default:
          return false;
      }
    }
    function Dg(a) {
      return 0 !== (a.mode & 1) && 0 === (a.flags & 128);
    }
    function Eg(a) {
      if (I) {
        var b = yg;
        if (b) {
          var c = b;
          if (!Cg(a, b)) {
            if (Dg(a)) throw Error(p(418));
            b = Lf(c.nextSibling);
            var d = xg;
            b && Cg(a, b) ? Ag(d, c) : (a.flags = a.flags & -4097 | 2, I = false, xg = a);
          }
        } else {
          if (Dg(a)) throw Error(p(418));
          a.flags = a.flags & -4097 | 2;
          I = false;
          xg = a;
        }
      }
    }
    function Fg(a) {
      for (a = a.return; null !== a && 5 !== a.tag && 3 !== a.tag && 13 !== a.tag; ) a = a.return;
      xg = a;
    }
    function Gg(a) {
      if (a !== xg) return false;
      if (!I) return Fg(a), I = true, false;
      var b;
      (b = 3 !== a.tag) && !(b = 5 !== a.tag) && (b = a.type, b = "head" !== b && "body" !== b && !Ef(a.type, a.memoizedProps));
      if (b && (b = yg)) {
        if (Dg(a)) throw Hg(), Error(p(418));
        for (; b; ) Ag(a, b), b = Lf(b.nextSibling);
      }
      Fg(a);
      if (13 === a.tag) {
        a = a.memoizedState;
        a = null !== a ? a.dehydrated : null;
        if (!a) throw Error(p(317));
        a: {
          a = a.nextSibling;
          for (b = 0; a; ) {
            if (8 === a.nodeType) {
              var c = a.data;
              if ("/$" === c) {
                if (0 === b) {
                  yg = Lf(a.nextSibling);
                  break a;
                }
                b--;
              } else "$" !== c && "$!" !== c && "$?" !== c || b++;
            }
            a = a.nextSibling;
          }
          yg = null;
        }
      } else yg = xg ? Lf(a.stateNode.nextSibling) : null;
      return true;
    }
    function Hg() {
      for (var a = yg; a; ) a = Lf(a.nextSibling);
    }
    function Ig() {
      yg = xg = null;
      I = false;
    }
    function Jg(a) {
      null === zg ? zg = [a] : zg.push(a);
    }
    var Kg = ua.ReactCurrentBatchConfig;
    function Lg(a, b, c) {
      a = c.ref;
      if (null !== a && "function" !== typeof a && "object" !== typeof a) {
        if (c._owner) {
          c = c._owner;
          if (c) {
            if (1 !== c.tag) throw Error(p(309));
            var d = c.stateNode;
          }
          if (!d) throw Error(p(147, a));
          var e = d, f = "" + a;
          if (null !== b && null !== b.ref && "function" === typeof b.ref && b.ref._stringRef === f) return b.ref;
          b = function(a2) {
            var b2 = e.refs;
            null === a2 ? delete b2[f] : b2[f] = a2;
          };
          b._stringRef = f;
          return b;
        }
        if ("string" !== typeof a) throw Error(p(284));
        if (!c._owner) throw Error(p(290, a));
      }
      return a;
    }
    function Mg(a, b) {
      a = Object.prototype.toString.call(b);
      throw Error(p(31, "[object Object]" === a ? "object with keys {" + Object.keys(b).join(", ") + "}" : a));
    }
    function Ng(a) {
      var b = a._init;
      return b(a._payload);
    }
    function Og(a) {
      function b(b2, c2) {
        if (a) {
          var d2 = b2.deletions;
          null === d2 ? (b2.deletions = [c2], b2.flags |= 16) : d2.push(c2);
        }
      }
      function c(c2, d2) {
        if (!a) return null;
        for (; null !== d2; ) b(c2, d2), d2 = d2.sibling;
        return null;
      }
      function d(a2, b2) {
        for (a2 = /* @__PURE__ */ new Map(); null !== b2; ) null !== b2.key ? a2.set(b2.key, b2) : a2.set(b2.index, b2), b2 = b2.sibling;
        return a2;
      }
      function e(a2, b2) {
        a2 = Pg(a2, b2);
        a2.index = 0;
        a2.sibling = null;
        return a2;
      }
      function f(b2, c2, d2) {
        b2.index = d2;
        if (!a) return b2.flags |= 1048576, c2;
        d2 = b2.alternate;
        if (null !== d2) return d2 = d2.index, d2 < c2 ? (b2.flags |= 2, c2) : d2;
        b2.flags |= 2;
        return c2;
      }
      function g(b2) {
        a && null === b2.alternate && (b2.flags |= 2);
        return b2;
      }
      function h(a2, b2, c2, d2) {
        if (null === b2 || 6 !== b2.tag) return b2 = Qg(c2, a2.mode, d2), b2.return = a2, b2;
        b2 = e(b2, c2);
        b2.return = a2;
        return b2;
      }
      function k(a2, b2, c2, d2) {
        var f2 = c2.type;
        if (f2 === ya) return m(a2, b2, c2.props.children, d2, c2.key);
        if (null !== b2 && (b2.elementType === f2 || "object" === typeof f2 && null !== f2 && f2.$$typeof === Ha && Ng(f2) === b2.type)) return d2 = e(b2, c2.props), d2.ref = Lg(a2, b2, c2), d2.return = a2, d2;
        d2 = Rg(c2.type, c2.key, c2.props, null, a2.mode, d2);
        d2.ref = Lg(a2, b2, c2);
        d2.return = a2;
        return d2;
      }
      function l(a2, b2, c2, d2) {
        if (null === b2 || 4 !== b2.tag || b2.stateNode.containerInfo !== c2.containerInfo || b2.stateNode.implementation !== c2.implementation) return b2 = Sg(c2, a2.mode, d2), b2.return = a2, b2;
        b2 = e(b2, c2.children || []);
        b2.return = a2;
        return b2;
      }
      function m(a2, b2, c2, d2, f2) {
        if (null === b2 || 7 !== b2.tag) return b2 = Tg(c2, a2.mode, d2, f2), b2.return = a2, b2;
        b2 = e(b2, c2);
        b2.return = a2;
        return b2;
      }
      function q(a2, b2, c2) {
        if ("string" === typeof b2 && "" !== b2 || "number" === typeof b2) return b2 = Qg("" + b2, a2.mode, c2), b2.return = a2, b2;
        if ("object" === typeof b2 && null !== b2) {
          switch (b2.$$typeof) {
            case va:
              return c2 = Rg(b2.type, b2.key, b2.props, null, a2.mode, c2), c2.ref = Lg(a2, null, b2), c2.return = a2, c2;
            case wa:
              return b2 = Sg(b2, a2.mode, c2), b2.return = a2, b2;
            case Ha:
              var d2 = b2._init;
              return q(a2, d2(b2._payload), c2);
          }
          if (eb(b2) || Ka(b2)) return b2 = Tg(b2, a2.mode, c2, null), b2.return = a2, b2;
          Mg(a2, b2);
        }
        return null;
      }
      function r2(a2, b2, c2, d2) {
        var e2 = null !== b2 ? b2.key : null;
        if ("string" === typeof c2 && "" !== c2 || "number" === typeof c2) return null !== e2 ? null : h(a2, b2, "" + c2, d2);
        if ("object" === typeof c2 && null !== c2) {
          switch (c2.$$typeof) {
            case va:
              return c2.key === e2 ? k(a2, b2, c2, d2) : null;
            case wa:
              return c2.key === e2 ? l(a2, b2, c2, d2) : null;
            case Ha:
              return e2 = c2._init, r2(
                a2,
                b2,
                e2(c2._payload),
                d2
              );
          }
          if (eb(c2) || Ka(c2)) return null !== e2 ? null : m(a2, b2, c2, d2, null);
          Mg(a2, c2);
        }
        return null;
      }
      function y(a2, b2, c2, d2, e2) {
        if ("string" === typeof d2 && "" !== d2 || "number" === typeof d2) return a2 = a2.get(c2) || null, h(b2, a2, "" + d2, e2);
        if ("object" === typeof d2 && null !== d2) {
          switch (d2.$$typeof) {
            case va:
              return a2 = a2.get(null === d2.key ? c2 : d2.key) || null, k(b2, a2, d2, e2);
            case wa:
              return a2 = a2.get(null === d2.key ? c2 : d2.key) || null, l(b2, a2, d2, e2);
            case Ha:
              var f2 = d2._init;
              return y(a2, b2, c2, f2(d2._payload), e2);
          }
          if (eb(d2) || Ka(d2)) return a2 = a2.get(c2) || null, m(b2, a2, d2, e2, null);
          Mg(b2, d2);
        }
        return null;
      }
      function n(e2, g2, h2, k2) {
        for (var l2 = null, m2 = null, u = g2, w = g2 = 0, x = null; null !== u && w < h2.length; w++) {
          u.index > w ? (x = u, u = null) : x = u.sibling;
          var n2 = r2(e2, u, h2[w], k2);
          if (null === n2) {
            null === u && (u = x);
            break;
          }
          a && u && null === n2.alternate && b(e2, u);
          g2 = f(n2, g2, w);
          null === m2 ? l2 = n2 : m2.sibling = n2;
          m2 = n2;
          u = x;
        }
        if (w === h2.length) return c(e2, u), I && tg(e2, w), l2;
        if (null === u) {
          for (; w < h2.length; w++) u = q(e2, h2[w], k2), null !== u && (g2 = f(u, g2, w), null === m2 ? l2 = u : m2.sibling = u, m2 = u);
          I && tg(e2, w);
          return l2;
        }
        for (u = d(e2, u); w < h2.length; w++) x = y(u, e2, w, h2[w], k2), null !== x && (a && null !== x.alternate && u.delete(null === x.key ? w : x.key), g2 = f(x, g2, w), null === m2 ? l2 = x : m2.sibling = x, m2 = x);
        a && u.forEach(function(a2) {
          return b(e2, a2);
        });
        I && tg(e2, w);
        return l2;
      }
      function t2(e2, g2, h2, k2) {
        var l2 = Ka(h2);
        if ("function" !== typeof l2) throw Error(p(150));
        h2 = l2.call(h2);
        if (null == h2) throw Error(p(151));
        for (var u = l2 = null, m2 = g2, w = g2 = 0, x = null, n2 = h2.next(); null !== m2 && !n2.done; w++, n2 = h2.next()) {
          m2.index > w ? (x = m2, m2 = null) : x = m2.sibling;
          var t3 = r2(e2, m2, n2.value, k2);
          if (null === t3) {
            null === m2 && (m2 = x);
            break;
          }
          a && m2 && null === t3.alternate && b(e2, m2);
          g2 = f(t3, g2, w);
          null === u ? l2 = t3 : u.sibling = t3;
          u = t3;
          m2 = x;
        }
        if (n2.done) return c(
          e2,
          m2
        ), I && tg(e2, w), l2;
        if (null === m2) {
          for (; !n2.done; w++, n2 = h2.next()) n2 = q(e2, n2.value, k2), null !== n2 && (g2 = f(n2, g2, w), null === u ? l2 = n2 : u.sibling = n2, u = n2);
          I && tg(e2, w);
          return l2;
        }
        for (m2 = d(e2, m2); !n2.done; w++, n2 = h2.next()) n2 = y(m2, e2, w, n2.value, k2), null !== n2 && (a && null !== n2.alternate && m2.delete(null === n2.key ? w : n2.key), g2 = f(n2, g2, w), null === u ? l2 = n2 : u.sibling = n2, u = n2);
        a && m2.forEach(function(a2) {
          return b(e2, a2);
        });
        I && tg(e2, w);
        return l2;
      }
      function J(a2, d2, f2, h2) {
        "object" === typeof f2 && null !== f2 && f2.type === ya && null === f2.key && (f2 = f2.props.children);
        if ("object" === typeof f2 && null !== f2) {
          switch (f2.$$typeof) {
            case va:
              a: {
                for (var k2 = f2.key, l2 = d2; null !== l2; ) {
                  if (l2.key === k2) {
                    k2 = f2.type;
                    if (k2 === ya) {
                      if (7 === l2.tag) {
                        c(a2, l2.sibling);
                        d2 = e(l2, f2.props.children);
                        d2.return = a2;
                        a2 = d2;
                        break a;
                      }
                    } else if (l2.elementType === k2 || "object" === typeof k2 && null !== k2 && k2.$$typeof === Ha && Ng(k2) === l2.type) {
                      c(a2, l2.sibling);
                      d2 = e(l2, f2.props);
                      d2.ref = Lg(a2, l2, f2);
                      d2.return = a2;
                      a2 = d2;
                      break a;
                    }
                    c(a2, l2);
                    break;
                  } else b(a2, l2);
                  l2 = l2.sibling;
                }
                f2.type === ya ? (d2 = Tg(f2.props.children, a2.mode, h2, f2.key), d2.return = a2, a2 = d2) : (h2 = Rg(f2.type, f2.key, f2.props, null, a2.mode, h2), h2.ref = Lg(a2, d2, f2), h2.return = a2, a2 = h2);
              }
              return g(a2);
            case wa:
              a: {
                for (l2 = f2.key; null !== d2; ) {
                  if (d2.key === l2) if (4 === d2.tag && d2.stateNode.containerInfo === f2.containerInfo && d2.stateNode.implementation === f2.implementation) {
                    c(a2, d2.sibling);
                    d2 = e(d2, f2.children || []);
                    d2.return = a2;
                    a2 = d2;
                    break a;
                  } else {
                    c(a2, d2);
                    break;
                  }
                  else b(a2, d2);
                  d2 = d2.sibling;
                }
                d2 = Sg(f2, a2.mode, h2);
                d2.return = a2;
                a2 = d2;
              }
              return g(a2);
            case Ha:
              return l2 = f2._init, J(a2, d2, l2(f2._payload), h2);
          }
          if (eb(f2)) return n(a2, d2, f2, h2);
          if (Ka(f2)) return t2(a2, d2, f2, h2);
          Mg(a2, f2);
        }
        return "string" === typeof f2 && "" !== f2 || "number" === typeof f2 ? (f2 = "" + f2, null !== d2 && 6 === d2.tag ? (c(a2, d2.sibling), d2 = e(d2, f2), d2.return = a2, a2 = d2) : (c(a2, d2), d2 = Qg(f2, a2.mode, h2), d2.return = a2, a2 = d2), g(a2)) : c(a2, d2);
      }
      return J;
    }
    var Ug = Og(true), Vg = Og(false), Wg = Uf(null), Xg = null, Yg = null, Zg = null;
    function $g() {
      Zg = Yg = Xg = null;
    }
    function ah(a) {
      var b = Wg.current;
      E(Wg);
      a._currentValue = b;
    }
    function bh(a, b, c) {
      for (; null !== a; ) {
        var d = a.alternate;
        (a.childLanes & b) !== b ? (a.childLanes |= b, null !== d && (d.childLanes |= b)) : null !== d && (d.childLanes & b) !== b && (d.childLanes |= b);
        if (a === c) break;
        a = a.return;
      }
    }
    function ch(a, b) {
      Xg = a;
      Zg = Yg = null;
      a = a.dependencies;
      null !== a && null !== a.firstContext && (0 !== (a.lanes & b) && (dh = true), a.firstContext = null);
    }
    function eh(a) {
      var b = a._currentValue;
      if (Zg !== a) if (a = { context: a, memoizedValue: b, next: null }, null === Yg) {
        if (null === Xg) throw Error(p(308));
        Yg = a;
        Xg.dependencies = { lanes: 0, firstContext: a };
      } else Yg = Yg.next = a;
      return b;
    }
    var fh = null;
    function gh(a) {
      null === fh ? fh = [a] : fh.push(a);
    }
    function hh(a, b, c, d) {
      var e = b.interleaved;
      null === e ? (c.next = c, gh(b)) : (c.next = e.next, e.next = c);
      b.interleaved = c;
      return ih(a, d);
    }
    function ih(a, b) {
      a.lanes |= b;
      var c = a.alternate;
      null !== c && (c.lanes |= b);
      c = a;
      for (a = a.return; null !== a; ) a.childLanes |= b, c = a.alternate, null !== c && (c.childLanes |= b), c = a, a = a.return;
      return 3 === c.tag ? c.stateNode : null;
    }
    var jh = false;
    function kh(a) {
      a.updateQueue = { baseState: a.memoizedState, firstBaseUpdate: null, lastBaseUpdate: null, shared: { pending: null, interleaved: null, lanes: 0 }, effects: null };
    }
    function lh(a, b) {
      a = a.updateQueue;
      b.updateQueue === a && (b.updateQueue = { baseState: a.baseState, firstBaseUpdate: a.firstBaseUpdate, lastBaseUpdate: a.lastBaseUpdate, shared: a.shared, effects: a.effects });
    }
    function mh(a, b) {
      return { eventTime: a, lane: b, tag: 0, payload: null, callback: null, next: null };
    }
    function nh(a, b, c) {
      var d = a.updateQueue;
      if (null === d) return null;
      d = d.shared;
      if (0 !== (K & 2)) {
        var e = d.pending;
        null === e ? b.next = b : (b.next = e.next, e.next = b);
        d.pending = b;
        return ih(a, c);
      }
      e = d.interleaved;
      null === e ? (b.next = b, gh(d)) : (b.next = e.next, e.next = b);
      d.interleaved = b;
      return ih(a, c);
    }
    function oh(a, b, c) {
      b = b.updateQueue;
      if (null !== b && (b = b.shared, 0 !== (c & 4194240))) {
        var d = b.lanes;
        d &= a.pendingLanes;
        c |= d;
        b.lanes = c;
        Cc(a, c);
      }
    }
    function ph(a, b) {
      var c = a.updateQueue, d = a.alternate;
      if (null !== d && (d = d.updateQueue, c === d)) {
        var e = null, f = null;
        c = c.firstBaseUpdate;
        if (null !== c) {
          do {
            var g = { eventTime: c.eventTime, lane: c.lane, tag: c.tag, payload: c.payload, callback: c.callback, next: null };
            null === f ? e = f = g : f = f.next = g;
            c = c.next;
          } while (null !== c);
          null === f ? e = f = b : f = f.next = b;
        } else e = f = b;
        c = { baseState: d.baseState, firstBaseUpdate: e, lastBaseUpdate: f, shared: d.shared, effects: d.effects };
        a.updateQueue = c;
        return;
      }
      a = c.lastBaseUpdate;
      null === a ? c.firstBaseUpdate = b : a.next = b;
      c.lastBaseUpdate = b;
    }
    function qh(a, b, c, d) {
      var e = a.updateQueue;
      jh = false;
      var f = e.firstBaseUpdate, g = e.lastBaseUpdate, h = e.shared.pending;
      if (null !== h) {
        e.shared.pending = null;
        var k = h, l = k.next;
        k.next = null;
        null === g ? f = l : g.next = l;
        g = k;
        var m = a.alternate;
        null !== m && (m = m.updateQueue, h = m.lastBaseUpdate, h !== g && (null === h ? m.firstBaseUpdate = l : h.next = l, m.lastBaseUpdate = k));
      }
      if (null !== f) {
        var q = e.baseState;
        g = 0;
        m = l = k = null;
        h = f;
        do {
          var r2 = h.lane, y = h.eventTime;
          if ((d & r2) === r2) {
            null !== m && (m = m.next = {
              eventTime: y,
              lane: 0,
              tag: h.tag,
              payload: h.payload,
              callback: h.callback,
              next: null
            });
            a: {
              var n = a, t2 = h;
              r2 = b;
              y = c;
              switch (t2.tag) {
                case 1:
                  n = t2.payload;
                  if ("function" === typeof n) {
                    q = n.call(y, q, r2);
                    break a;
                  }
                  q = n;
                  break a;
                case 3:
                  n.flags = n.flags & -65537 | 128;
                case 0:
                  n = t2.payload;
                  r2 = "function" === typeof n ? n.call(y, q, r2) : n;
                  if (null === r2 || void 0 === r2) break a;
                  q = A({}, q, r2);
                  break a;
                case 2:
                  jh = true;
              }
            }
            null !== h.callback && 0 !== h.lane && (a.flags |= 64, r2 = e.effects, null === r2 ? e.effects = [h] : r2.push(h));
          } else y = { eventTime: y, lane: r2, tag: h.tag, payload: h.payload, callback: h.callback, next: null }, null === m ? (l = m = y, k = q) : m = m.next = y, g |= r2;
          h = h.next;
          if (null === h) if (h = e.shared.pending, null === h) break;
          else r2 = h, h = r2.next, r2.next = null, e.lastBaseUpdate = r2, e.shared.pending = null;
        } while (1);
        null === m && (k = q);
        e.baseState = k;
        e.firstBaseUpdate = l;
        e.lastBaseUpdate = m;
        b = e.shared.interleaved;
        if (null !== b) {
          e = b;
          do
            g |= e.lane, e = e.next;
          while (e !== b);
        } else null === f && (e.shared.lanes = 0);
        rh |= g;
        a.lanes = g;
        a.memoizedState = q;
      }
    }
    function sh(a, b, c) {
      a = b.effects;
      b.effects = null;
      if (null !== a) for (b = 0; b < a.length; b++) {
        var d = a[b], e = d.callback;
        if (null !== e) {
          d.callback = null;
          d = c;
          if ("function" !== typeof e) throw Error(p(191, e));
          e.call(d);
        }
      }
    }
    var th = {}, uh = Uf(th), vh = Uf(th), wh = Uf(th);
    function xh(a) {
      if (a === th) throw Error(p(174));
      return a;
    }
    function yh(a, b) {
      G(wh, b);
      G(vh, a);
      G(uh, th);
      a = b.nodeType;
      switch (a) {
        case 9:
        case 11:
          b = (b = b.documentElement) ? b.namespaceURI : lb(null, "");
          break;
        default:
          a = 8 === a ? b.parentNode : b, b = a.namespaceURI || null, a = a.tagName, b = lb(b, a);
      }
      E(uh);
      G(uh, b);
    }
    function zh() {
      E(uh);
      E(vh);
      E(wh);
    }
    function Ah(a) {
      xh(wh.current);
      var b = xh(uh.current);
      var c = lb(b, a.type);
      b !== c && (G(vh, a), G(uh, c));
    }
    function Bh(a) {
      vh.current === a && (E(uh), E(vh));
    }
    var L = Uf(0);
    function Ch(a) {
      for (var b = a; null !== b; ) {
        if (13 === b.tag) {
          var c = b.memoizedState;
          if (null !== c && (c = c.dehydrated, null === c || "$?" === c.data || "$!" === c.data)) return b;
        } else if (19 === b.tag && void 0 !== b.memoizedProps.revealOrder) {
          if (0 !== (b.flags & 128)) return b;
        } else if (null !== b.child) {
          b.child.return = b;
          b = b.child;
          continue;
        }
        if (b === a) break;
        for (; null === b.sibling; ) {
          if (null === b.return || b.return === a) return null;
          b = b.return;
        }
        b.sibling.return = b.return;
        b = b.sibling;
      }
      return null;
    }
    var Dh = [];
    function Eh() {
      for (var a = 0; a < Dh.length; a++) Dh[a]._workInProgressVersionPrimary = null;
      Dh.length = 0;
    }
    var Fh = ua.ReactCurrentDispatcher, Gh = ua.ReactCurrentBatchConfig, Hh = 0, M = null, N = null, O = null, Ih = false, Jh = false, Kh = 0, Lh = 0;
    function P() {
      throw Error(p(321));
    }
    function Mh(a, b) {
      if (null === b) return false;
      for (var c = 0; c < b.length && c < a.length; c++) if (!He(a[c], b[c])) return false;
      return true;
    }
    function Nh(a, b, c, d, e, f) {
      Hh = f;
      M = b;
      b.memoizedState = null;
      b.updateQueue = null;
      b.lanes = 0;
      Fh.current = null === a || null === a.memoizedState ? Oh : Ph;
      a = c(d, e);
      if (Jh) {
        f = 0;
        do {
          Jh = false;
          Kh = 0;
          if (25 <= f) throw Error(p(301));
          f += 1;
          O = N = null;
          b.updateQueue = null;
          Fh.current = Qh;
          a = c(d, e);
        } while (Jh);
      }
      Fh.current = Rh;
      b = null !== N && null !== N.next;
      Hh = 0;
      O = N = M = null;
      Ih = false;
      if (b) throw Error(p(300));
      return a;
    }
    function Sh() {
      var a = 0 !== Kh;
      Kh = 0;
      return a;
    }
    function Th() {
      var a = { memoizedState: null, baseState: null, baseQueue: null, queue: null, next: null };
      null === O ? M.memoizedState = O = a : O = O.next = a;
      return O;
    }
    function Uh() {
      if (null === N) {
        var a = M.alternate;
        a = null !== a ? a.memoizedState : null;
      } else a = N.next;
      var b = null === O ? M.memoizedState : O.next;
      if (null !== b) O = b, N = a;
      else {
        if (null === a) throw Error(p(310));
        N = a;
        a = { memoizedState: N.memoizedState, baseState: N.baseState, baseQueue: N.baseQueue, queue: N.queue, next: null };
        null === O ? M.memoizedState = O = a : O = O.next = a;
      }
      return O;
    }
    function Vh(a, b) {
      return "function" === typeof b ? b(a) : b;
    }
    function Wh(a) {
      var b = Uh(), c = b.queue;
      if (null === c) throw Error(p(311));
      c.lastRenderedReducer = a;
      var d = N, e = d.baseQueue, f = c.pending;
      if (null !== f) {
        if (null !== e) {
          var g = e.next;
          e.next = f.next;
          f.next = g;
        }
        d.baseQueue = e = f;
        c.pending = null;
      }
      if (null !== e) {
        f = e.next;
        d = d.baseState;
        var h = g = null, k = null, l = f;
        do {
          var m = l.lane;
          if ((Hh & m) === m) null !== k && (k = k.next = { lane: 0, action: l.action, hasEagerState: l.hasEagerState, eagerState: l.eagerState, next: null }), d = l.hasEagerState ? l.eagerState : a(d, l.action);
          else {
            var q = {
              lane: m,
              action: l.action,
              hasEagerState: l.hasEagerState,
              eagerState: l.eagerState,
              next: null
            };
            null === k ? (h = k = q, g = d) : k = k.next = q;
            M.lanes |= m;
            rh |= m;
          }
          l = l.next;
        } while (null !== l && l !== f);
        null === k ? g = d : k.next = h;
        He(d, b.memoizedState) || (dh = true);
        b.memoizedState = d;
        b.baseState = g;
        b.baseQueue = k;
        c.lastRenderedState = d;
      }
      a = c.interleaved;
      if (null !== a) {
        e = a;
        do
          f = e.lane, M.lanes |= f, rh |= f, e = e.next;
        while (e !== a);
      } else null === e && (c.lanes = 0);
      return [b.memoizedState, c.dispatch];
    }
    function Xh(a) {
      var b = Uh(), c = b.queue;
      if (null === c) throw Error(p(311));
      c.lastRenderedReducer = a;
      var d = c.dispatch, e = c.pending, f = b.memoizedState;
      if (null !== e) {
        c.pending = null;
        var g = e = e.next;
        do
          f = a(f, g.action), g = g.next;
        while (g !== e);
        He(f, b.memoizedState) || (dh = true);
        b.memoizedState = f;
        null === b.baseQueue && (b.baseState = f);
        c.lastRenderedState = f;
      }
      return [f, d];
    }
    function Yh() {
    }
    function Zh(a, b) {
      var c = M, d = Uh(), e = b(), f = !He(d.memoizedState, e);
      f && (d.memoizedState = e, dh = true);
      d = d.queue;
      $h(ai.bind(null, c, d, a), [a]);
      if (d.getSnapshot !== b || f || null !== O && O.memoizedState.tag & 1) {
        c.flags |= 2048;
        bi(9, ci.bind(null, c, d, e, b), void 0, null);
        if (null === Q) throw Error(p(349));
        0 !== (Hh & 30) || di(c, b, e);
      }
      return e;
    }
    function di(a, b, c) {
      a.flags |= 16384;
      a = { getSnapshot: b, value: c };
      b = M.updateQueue;
      null === b ? (b = { lastEffect: null, stores: null }, M.updateQueue = b, b.stores = [a]) : (c = b.stores, null === c ? b.stores = [a] : c.push(a));
    }
    function ci(a, b, c, d) {
      b.value = c;
      b.getSnapshot = d;
      ei(b) && fi(a);
    }
    function ai(a, b, c) {
      return c(function() {
        ei(b) && fi(a);
      });
    }
    function ei(a) {
      var b = a.getSnapshot;
      a = a.value;
      try {
        var c = b();
        return !He(a, c);
      } catch (d) {
        return true;
      }
    }
    function fi(a) {
      var b = ih(a, 1);
      null !== b && gi(b, a, 1, -1);
    }
    function hi(a) {
      var b = Th();
      "function" === typeof a && (a = a());
      b.memoizedState = b.baseState = a;
      a = { pending: null, interleaved: null, lanes: 0, dispatch: null, lastRenderedReducer: Vh, lastRenderedState: a };
      b.queue = a;
      a = a.dispatch = ii.bind(null, M, a);
      return [b.memoizedState, a];
    }
    function bi(a, b, c, d) {
      a = { tag: a, create: b, destroy: c, deps: d, next: null };
      b = M.updateQueue;
      null === b ? (b = { lastEffect: null, stores: null }, M.updateQueue = b, b.lastEffect = a.next = a) : (c = b.lastEffect, null === c ? b.lastEffect = a.next = a : (d = c.next, c.next = a, a.next = d, b.lastEffect = a));
      return a;
    }
    function ji() {
      return Uh().memoizedState;
    }
    function ki(a, b, c, d) {
      var e = Th();
      M.flags |= a;
      e.memoizedState = bi(1 | b, c, void 0, void 0 === d ? null : d);
    }
    function li(a, b, c, d) {
      var e = Uh();
      d = void 0 === d ? null : d;
      var f = void 0;
      if (null !== N) {
        var g = N.memoizedState;
        f = g.destroy;
        if (null !== d && Mh(d, g.deps)) {
          e.memoizedState = bi(b, c, f, d);
          return;
        }
      }
      M.flags |= a;
      e.memoizedState = bi(1 | b, c, f, d);
    }
    function mi(a, b) {
      return ki(8390656, 8, a, b);
    }
    function $h(a, b) {
      return li(2048, 8, a, b);
    }
    function ni(a, b) {
      return li(4, 2, a, b);
    }
    function oi(a, b) {
      return li(4, 4, a, b);
    }
    function pi(a, b) {
      if ("function" === typeof b) return a = a(), b(a), function() {
        b(null);
      };
      if (null !== b && void 0 !== b) return a = a(), b.current = a, function() {
        b.current = null;
      };
    }
    function qi(a, b, c) {
      c = null !== c && void 0 !== c ? c.concat([a]) : null;
      return li(4, 4, pi.bind(null, b, a), c);
    }
    function ri() {
    }
    function si(a, b) {
      var c = Uh();
      b = void 0 === b ? null : b;
      var d = c.memoizedState;
      if (null !== d && null !== b && Mh(b, d[1])) return d[0];
      c.memoizedState = [a, b];
      return a;
    }
    function ti(a, b) {
      var c = Uh();
      b = void 0 === b ? null : b;
      var d = c.memoizedState;
      if (null !== d && null !== b && Mh(b, d[1])) return d[0];
      a = a();
      c.memoizedState = [a, b];
      return a;
    }
    function ui(a, b, c) {
      if (0 === (Hh & 21)) return a.baseState && (a.baseState = false, dh = true), a.memoizedState = c;
      He(c, b) || (c = yc(), M.lanes |= c, rh |= c, a.baseState = true);
      return b;
    }
    function vi(a, b) {
      var c = C;
      C = 0 !== c && 4 > c ? c : 4;
      a(true);
      var d = Gh.transition;
      Gh.transition = {};
      try {
        a(false), b();
      } finally {
        C = c, Gh.transition = d;
      }
    }
    function wi() {
      return Uh().memoizedState;
    }
    function xi(a, b, c) {
      var d = yi(a);
      c = { lane: d, action: c, hasEagerState: false, eagerState: null, next: null };
      if (zi(a)) Ai(b, c);
      else if (c = hh(a, b, c, d), null !== c) {
        var e = R();
        gi(c, a, d, e);
        Bi(c, b, d);
      }
    }
    function ii(a, b, c) {
      var d = yi(a), e = { lane: d, action: c, hasEagerState: false, eagerState: null, next: null };
      if (zi(a)) Ai(b, e);
      else {
        var f = a.alternate;
        if (0 === a.lanes && (null === f || 0 === f.lanes) && (f = b.lastRenderedReducer, null !== f)) try {
          var g = b.lastRenderedState, h = f(g, c);
          e.hasEagerState = true;
          e.eagerState = h;
          if (He(h, g)) {
            var k = b.interleaved;
            null === k ? (e.next = e, gh(b)) : (e.next = k.next, k.next = e);
            b.interleaved = e;
            return;
          }
        } catch (l) {
        } finally {
        }
        c = hh(a, b, e, d);
        null !== c && (e = R(), gi(c, a, d, e), Bi(c, b, d));
      }
    }
    function zi(a) {
      var b = a.alternate;
      return a === M || null !== b && b === M;
    }
    function Ai(a, b) {
      Jh = Ih = true;
      var c = a.pending;
      null === c ? b.next = b : (b.next = c.next, c.next = b);
      a.pending = b;
    }
    function Bi(a, b, c) {
      if (0 !== (c & 4194240)) {
        var d = b.lanes;
        d &= a.pendingLanes;
        c |= d;
        b.lanes = c;
        Cc(a, c);
      }
    }
    var Rh = { readContext: eh, useCallback: P, useContext: P, useEffect: P, useImperativeHandle: P, useInsertionEffect: P, useLayoutEffect: P, useMemo: P, useReducer: P, useRef: P, useState: P, useDebugValue: P, useDeferredValue: P, useTransition: P, useMutableSource: P, useSyncExternalStore: P, useId: P, unstable_isNewReconciler: false }, Oh = { readContext: eh, useCallback: function(a, b) {
      Th().memoizedState = [a, void 0 === b ? null : b];
      return a;
    }, useContext: eh, useEffect: mi, useImperativeHandle: function(a, b, c) {
      c = null !== c && void 0 !== c ? c.concat([a]) : null;
      return ki(
        4194308,
        4,
        pi.bind(null, b, a),
        c
      );
    }, useLayoutEffect: function(a, b) {
      return ki(4194308, 4, a, b);
    }, useInsertionEffect: function(a, b) {
      return ki(4, 2, a, b);
    }, useMemo: function(a, b) {
      var c = Th();
      b = void 0 === b ? null : b;
      a = a();
      c.memoizedState = [a, b];
      return a;
    }, useReducer: function(a, b, c) {
      var d = Th();
      b = void 0 !== c ? c(b) : b;
      d.memoizedState = d.baseState = b;
      a = { pending: null, interleaved: null, lanes: 0, dispatch: null, lastRenderedReducer: a, lastRenderedState: b };
      d.queue = a;
      a = a.dispatch = xi.bind(null, M, a);
      return [d.memoizedState, a];
    }, useRef: function(a) {
      var b = Th();
      a = { current: a };
      return b.memoizedState = a;
    }, useState: hi, useDebugValue: ri, useDeferredValue: function(a) {
      return Th().memoizedState = a;
    }, useTransition: function() {
      var a = hi(false), b = a[0];
      a = vi.bind(null, a[1]);
      Th().memoizedState = a;
      return [b, a];
    }, useMutableSource: function() {
    }, useSyncExternalStore: function(a, b, c) {
      var d = M, e = Th();
      if (I) {
        if (void 0 === c) throw Error(p(407));
        c = c();
      } else {
        c = b();
        if (null === Q) throw Error(p(349));
        0 !== (Hh & 30) || di(d, b, c);
      }
      e.memoizedState = c;
      var f = { value: c, getSnapshot: b };
      e.queue = f;
      mi(ai.bind(
        null,
        d,
        f,
        a
      ), [a]);
      d.flags |= 2048;
      bi(9, ci.bind(null, d, f, c, b), void 0, null);
      return c;
    }, useId: function() {
      var a = Th(), b = Q.identifierPrefix;
      if (I) {
        var c = sg;
        var d = rg;
        c = (d & ~(1 << 32 - oc(d) - 1)).toString(32) + c;
        b = ":" + b + "R" + c;
        c = Kh++;
        0 < c && (b += "H" + c.toString(32));
        b += ":";
      } else c = Lh++, b = ":" + b + "r" + c.toString(32) + ":";
      return a.memoizedState = b;
    }, unstable_isNewReconciler: false }, Ph = {
      readContext: eh,
      useCallback: si,
      useContext: eh,
      useEffect: $h,
      useImperativeHandle: qi,
      useInsertionEffect: ni,
      useLayoutEffect: oi,
      useMemo: ti,
      useReducer: Wh,
      useRef: ji,
      useState: function() {
        return Wh(Vh);
      },
      useDebugValue: ri,
      useDeferredValue: function(a) {
        var b = Uh();
        return ui(b, N.memoizedState, a);
      },
      useTransition: function() {
        var a = Wh(Vh)[0], b = Uh().memoizedState;
        return [a, b];
      },
      useMutableSource: Yh,
      useSyncExternalStore: Zh,
      useId: wi,
      unstable_isNewReconciler: false
    }, Qh = { readContext: eh, useCallback: si, useContext: eh, useEffect: $h, useImperativeHandle: qi, useInsertionEffect: ni, useLayoutEffect: oi, useMemo: ti, useReducer: Xh, useRef: ji, useState: function() {
      return Xh(Vh);
    }, useDebugValue: ri, useDeferredValue: function(a) {
      var b = Uh();
      return null === N ? b.memoizedState = a : ui(b, N.memoizedState, a);
    }, useTransition: function() {
      var a = Xh(Vh)[0], b = Uh().memoizedState;
      return [a, b];
    }, useMutableSource: Yh, useSyncExternalStore: Zh, useId: wi, unstable_isNewReconciler: false };
    function Ci(a, b) {
      if (a && a.defaultProps) {
        b = A({}, b);
        a = a.defaultProps;
        for (var c in a) void 0 === b[c] && (b[c] = a[c]);
        return b;
      }
      return b;
    }
    function Di(a, b, c, d) {
      b = a.memoizedState;
      c = c(d, b);
      c = null === c || void 0 === c ? b : A({}, b, c);
      a.memoizedState = c;
      0 === a.lanes && (a.updateQueue.baseState = c);
    }
    var Ei = { isMounted: function(a) {
      return (a = a._reactInternals) ? Vb(a) === a : false;
    }, enqueueSetState: function(a, b, c) {
      a = a._reactInternals;
      var d = R(), e = yi(a), f = mh(d, e);
      f.payload = b;
      void 0 !== c && null !== c && (f.callback = c);
      b = nh(a, f, e);
      null !== b && (gi(b, a, e, d), oh(b, a, e));
    }, enqueueReplaceState: function(a, b, c) {
      a = a._reactInternals;
      var d = R(), e = yi(a), f = mh(d, e);
      f.tag = 1;
      f.payload = b;
      void 0 !== c && null !== c && (f.callback = c);
      b = nh(a, f, e);
      null !== b && (gi(b, a, e, d), oh(b, a, e));
    }, enqueueForceUpdate: function(a, b) {
      a = a._reactInternals;
      var c = R(), d = yi(a), e = mh(c, d);
      e.tag = 2;
      void 0 !== b && null !== b && (e.callback = b);
      b = nh(a, e, d);
      null !== b && (gi(b, a, d, c), oh(b, a, d));
    } };
    function Fi(a, b, c, d, e, f, g) {
      a = a.stateNode;
      return "function" === typeof a.shouldComponentUpdate ? a.shouldComponentUpdate(d, f, g) : b.prototype && b.prototype.isPureReactComponent ? !Ie(c, d) || !Ie(e, f) : true;
    }
    function Gi(a, b, c) {
      var d = false, e = Vf;
      var f = b.contextType;
      "object" === typeof f && null !== f ? f = eh(f) : (e = Zf(b) ? Xf : H.current, d = b.contextTypes, f = (d = null !== d && void 0 !== d) ? Yf(a, e) : Vf);
      b = new b(c, f);
      a.memoizedState = null !== b.state && void 0 !== b.state ? b.state : null;
      b.updater = Ei;
      a.stateNode = b;
      b._reactInternals = a;
      d && (a = a.stateNode, a.__reactInternalMemoizedUnmaskedChildContext = e, a.__reactInternalMemoizedMaskedChildContext = f);
      return b;
    }
    function Hi(a, b, c, d) {
      a = b.state;
      "function" === typeof b.componentWillReceiveProps && b.componentWillReceiveProps(c, d);
      "function" === typeof b.UNSAFE_componentWillReceiveProps && b.UNSAFE_componentWillReceiveProps(c, d);
      b.state !== a && Ei.enqueueReplaceState(b, b.state, null);
    }
    function Ii(a, b, c, d) {
      var e = a.stateNode;
      e.props = c;
      e.state = a.memoizedState;
      e.refs = {};
      kh(a);
      var f = b.contextType;
      "object" === typeof f && null !== f ? e.context = eh(f) : (f = Zf(b) ? Xf : H.current, e.context = Yf(a, f));
      e.state = a.memoizedState;
      f = b.getDerivedStateFromProps;
      "function" === typeof f && (Di(a, b, f, c), e.state = a.memoizedState);
      "function" === typeof b.getDerivedStateFromProps || "function" === typeof e.getSnapshotBeforeUpdate || "function" !== typeof e.UNSAFE_componentWillMount && "function" !== typeof e.componentWillMount || (b = e.state, "function" === typeof e.componentWillMount && e.componentWillMount(), "function" === typeof e.UNSAFE_componentWillMount && e.UNSAFE_componentWillMount(), b !== e.state && Ei.enqueueReplaceState(e, e.state, null), qh(a, c, e, d), e.state = a.memoizedState);
      "function" === typeof e.componentDidMount && (a.flags |= 4194308);
    }
    function Ji(a, b) {
      try {
        var c = "", d = b;
        do
          c += Pa(d), d = d.return;
        while (d);
        var e = c;
      } catch (f) {
        e = "\nError generating stack: " + f.message + "\n" + f.stack;
      }
      return { value: a, source: b, stack: e, digest: null };
    }
    function Ki(a, b, c) {
      return { value: a, source: null, stack: null != c ? c : null, digest: null != b ? b : null };
    }
    function Li(a, b) {
      try {
        console.error(b.value);
      } catch (c) {
        setTimeout(function() {
          throw c;
        });
      }
    }
    var Mi = "function" === typeof WeakMap ? WeakMap : Map;
    function Ni(a, b, c) {
      c = mh(-1, c);
      c.tag = 3;
      c.payload = { element: null };
      var d = b.value;
      c.callback = function() {
        Oi || (Oi = true, Pi = d);
        Li(a, b);
      };
      return c;
    }
    function Qi(a, b, c) {
      c = mh(-1, c);
      c.tag = 3;
      var d = a.type.getDerivedStateFromError;
      if ("function" === typeof d) {
        var e = b.value;
        c.payload = function() {
          return d(e);
        };
        c.callback = function() {
          Li(a, b);
        };
      }
      var f = a.stateNode;
      null !== f && "function" === typeof f.componentDidCatch && (c.callback = function() {
        Li(a, b);
        "function" !== typeof d && (null === Ri ? Ri = /* @__PURE__ */ new Set([this]) : Ri.add(this));
        var c2 = b.stack;
        this.componentDidCatch(b.value, { componentStack: null !== c2 ? c2 : "" });
      });
      return c;
    }
    function Si(a, b, c) {
      var d = a.pingCache;
      if (null === d) {
        d = a.pingCache = new Mi();
        var e = /* @__PURE__ */ new Set();
        d.set(b, e);
      } else e = d.get(b), void 0 === e && (e = /* @__PURE__ */ new Set(), d.set(b, e));
      e.has(c) || (e.add(c), a = Ti.bind(null, a, b, c), b.then(a, a));
    }
    function Ui(a) {
      do {
        var b;
        if (b = 13 === a.tag) b = a.memoizedState, b = null !== b ? null !== b.dehydrated ? true : false : true;
        if (b) return a;
        a = a.return;
      } while (null !== a);
      return null;
    }
    function Vi(a, b, c, d, e) {
      if (0 === (a.mode & 1)) return a === b ? a.flags |= 65536 : (a.flags |= 128, c.flags |= 131072, c.flags &= -52805, 1 === c.tag && (null === c.alternate ? c.tag = 17 : (b = mh(-1, 1), b.tag = 2, nh(c, b, 1))), c.lanes |= 1), a;
      a.flags |= 65536;
      a.lanes = e;
      return a;
    }
    var Wi = ua.ReactCurrentOwner, dh = false;
    function Xi(a, b, c, d) {
      b.child = null === a ? Vg(b, null, c, d) : Ug(b, a.child, c, d);
    }
    function Yi(a, b, c, d, e) {
      c = c.render;
      var f = b.ref;
      ch(b, e);
      d = Nh(a, b, c, d, f, e);
      c = Sh();
      if (null !== a && !dh) return b.updateQueue = a.updateQueue, b.flags &= -2053, a.lanes &= ~e, Zi(a, b, e);
      I && c && vg(b);
      b.flags |= 1;
      Xi(a, b, d, e);
      return b.child;
    }
    function $i(a, b, c, d, e) {
      if (null === a) {
        var f = c.type;
        if ("function" === typeof f && !aj(f) && void 0 === f.defaultProps && null === c.compare && void 0 === c.defaultProps) return b.tag = 15, b.type = f, bj(a, b, f, d, e);
        a = Rg(c.type, null, d, b, b.mode, e);
        a.ref = b.ref;
        a.return = b;
        return b.child = a;
      }
      f = a.child;
      if (0 === (a.lanes & e)) {
        var g = f.memoizedProps;
        c = c.compare;
        c = null !== c ? c : Ie;
        if (c(g, d) && a.ref === b.ref) return Zi(a, b, e);
      }
      b.flags |= 1;
      a = Pg(f, d);
      a.ref = b.ref;
      a.return = b;
      return b.child = a;
    }
    function bj(a, b, c, d, e) {
      if (null !== a) {
        var f = a.memoizedProps;
        if (Ie(f, d) && a.ref === b.ref) if (dh = false, b.pendingProps = d = f, 0 !== (a.lanes & e)) 0 !== (a.flags & 131072) && (dh = true);
        else return b.lanes = a.lanes, Zi(a, b, e);
      }
      return cj(a, b, c, d, e);
    }
    function dj(a, b, c) {
      var d = b.pendingProps, e = d.children, f = null !== a ? a.memoizedState : null;
      if ("hidden" === d.mode) if (0 === (b.mode & 1)) b.memoizedState = { baseLanes: 0, cachePool: null, transitions: null }, G(ej, fj), fj |= c;
      else {
        if (0 === (c & 1073741824)) return a = null !== f ? f.baseLanes | c : c, b.lanes = b.childLanes = 1073741824, b.memoizedState = { baseLanes: a, cachePool: null, transitions: null }, b.updateQueue = null, G(ej, fj), fj |= a, null;
        b.memoizedState = { baseLanes: 0, cachePool: null, transitions: null };
        d = null !== f ? f.baseLanes : c;
        G(ej, fj);
        fj |= d;
      }
      else null !== f ? (d = f.baseLanes | c, b.memoizedState = null) : d = c, G(ej, fj), fj |= d;
      Xi(a, b, e, c);
      return b.child;
    }
    function gj(a, b) {
      var c = b.ref;
      if (null === a && null !== c || null !== a && a.ref !== c) b.flags |= 512, b.flags |= 2097152;
    }
    function cj(a, b, c, d, e) {
      var f = Zf(c) ? Xf : H.current;
      f = Yf(b, f);
      ch(b, e);
      c = Nh(a, b, c, d, f, e);
      d = Sh();
      if (null !== a && !dh) return b.updateQueue = a.updateQueue, b.flags &= -2053, a.lanes &= ~e, Zi(a, b, e);
      I && d && vg(b);
      b.flags |= 1;
      Xi(a, b, c, e);
      return b.child;
    }
    function hj(a, b, c, d, e) {
      if (Zf(c)) {
        var f = true;
        cg(b);
      } else f = false;
      ch(b, e);
      if (null === b.stateNode) ij(a, b), Gi(b, c, d), Ii(b, c, d, e), d = true;
      else if (null === a) {
        var g = b.stateNode, h = b.memoizedProps;
        g.props = h;
        var k = g.context, l = c.contextType;
        "object" === typeof l && null !== l ? l = eh(l) : (l = Zf(c) ? Xf : H.current, l = Yf(b, l));
        var m = c.getDerivedStateFromProps, q = "function" === typeof m || "function" === typeof g.getSnapshotBeforeUpdate;
        q || "function" !== typeof g.UNSAFE_componentWillReceiveProps && "function" !== typeof g.componentWillReceiveProps || (h !== d || k !== l) && Hi(b, g, d, l);
        jh = false;
        var r2 = b.memoizedState;
        g.state = r2;
        qh(b, d, g, e);
        k = b.memoizedState;
        h !== d || r2 !== k || Wf.current || jh ? ("function" === typeof m && (Di(b, c, m, d), k = b.memoizedState), (h = jh || Fi(b, c, h, d, r2, k, l)) ? (q || "function" !== typeof g.UNSAFE_componentWillMount && "function" !== typeof g.componentWillMount || ("function" === typeof g.componentWillMount && g.componentWillMount(), "function" === typeof g.UNSAFE_componentWillMount && g.UNSAFE_componentWillMount()), "function" === typeof g.componentDidMount && (b.flags |= 4194308)) : ("function" === typeof g.componentDidMount && (b.flags |= 4194308), b.memoizedProps = d, b.memoizedState = k), g.props = d, g.state = k, g.context = l, d = h) : ("function" === typeof g.componentDidMount && (b.flags |= 4194308), d = false);
      } else {
        g = b.stateNode;
        lh(a, b);
        h = b.memoizedProps;
        l = b.type === b.elementType ? h : Ci(b.type, h);
        g.props = l;
        q = b.pendingProps;
        r2 = g.context;
        k = c.contextType;
        "object" === typeof k && null !== k ? k = eh(k) : (k = Zf(c) ? Xf : H.current, k = Yf(b, k));
        var y = c.getDerivedStateFromProps;
        (m = "function" === typeof y || "function" === typeof g.getSnapshotBeforeUpdate) || "function" !== typeof g.UNSAFE_componentWillReceiveProps && "function" !== typeof g.componentWillReceiveProps || (h !== q || r2 !== k) && Hi(b, g, d, k);
        jh = false;
        r2 = b.memoizedState;
        g.state = r2;
        qh(b, d, g, e);
        var n = b.memoizedState;
        h !== q || r2 !== n || Wf.current || jh ? ("function" === typeof y && (Di(b, c, y, d), n = b.memoizedState), (l = jh || Fi(b, c, l, d, r2, n, k) || false) ? (m || "function" !== typeof g.UNSAFE_componentWillUpdate && "function" !== typeof g.componentWillUpdate || ("function" === typeof g.componentWillUpdate && g.componentWillUpdate(d, n, k), "function" === typeof g.UNSAFE_componentWillUpdate && g.UNSAFE_componentWillUpdate(d, n, k)), "function" === typeof g.componentDidUpdate && (b.flags |= 4), "function" === typeof g.getSnapshotBeforeUpdate && (b.flags |= 1024)) : ("function" !== typeof g.componentDidUpdate || h === a.memoizedProps && r2 === a.memoizedState || (b.flags |= 4), "function" !== typeof g.getSnapshotBeforeUpdate || h === a.memoizedProps && r2 === a.memoizedState || (b.flags |= 1024), b.memoizedProps = d, b.memoizedState = n), g.props = d, g.state = n, g.context = k, d = l) : ("function" !== typeof g.componentDidUpdate || h === a.memoizedProps && r2 === a.memoizedState || (b.flags |= 4), "function" !== typeof g.getSnapshotBeforeUpdate || h === a.memoizedProps && r2 === a.memoizedState || (b.flags |= 1024), d = false);
      }
      return jj(a, b, c, d, f, e);
    }
    function jj(a, b, c, d, e, f) {
      gj(a, b);
      var g = 0 !== (b.flags & 128);
      if (!d && !g) return e && dg(b, c, false), Zi(a, b, f);
      d = b.stateNode;
      Wi.current = b;
      var h = g && "function" !== typeof c.getDerivedStateFromError ? null : d.render();
      b.flags |= 1;
      null !== a && g ? (b.child = Ug(b, a.child, null, f), b.child = Ug(b, null, h, f)) : Xi(a, b, h, f);
      b.memoizedState = d.state;
      e && dg(b, c, true);
      return b.child;
    }
    function kj(a) {
      var b = a.stateNode;
      b.pendingContext ? ag(a, b.pendingContext, b.pendingContext !== b.context) : b.context && ag(a, b.context, false);
      yh(a, b.containerInfo);
    }
    function lj(a, b, c, d, e) {
      Ig();
      Jg(e);
      b.flags |= 256;
      Xi(a, b, c, d);
      return b.child;
    }
    var mj = { dehydrated: null, treeContext: null, retryLane: 0 };
    function nj(a) {
      return { baseLanes: a, cachePool: null, transitions: null };
    }
    function oj(a, b, c) {
      var d = b.pendingProps, e = L.current, f = false, g = 0 !== (b.flags & 128), h;
      (h = g) || (h = null !== a && null === a.memoizedState ? false : 0 !== (e & 2));
      if (h) f = true, b.flags &= -129;
      else if (null === a || null !== a.memoizedState) e |= 1;
      G(L, e & 1);
      if (null === a) {
        Eg(b);
        a = b.memoizedState;
        if (null !== a && (a = a.dehydrated, null !== a)) return 0 === (b.mode & 1) ? b.lanes = 1 : "$!" === a.data ? b.lanes = 8 : b.lanes = 1073741824, null;
        g = d.children;
        a = d.fallback;
        return f ? (d = b.mode, f = b.child, g = { mode: "hidden", children: g }, 0 === (d & 1) && null !== f ? (f.childLanes = 0, f.pendingProps = g) : f = pj(g, d, 0, null), a = Tg(a, d, c, null), f.return = b, a.return = b, f.sibling = a, b.child = f, b.child.memoizedState = nj(c), b.memoizedState = mj, a) : qj(b, g);
      }
      e = a.memoizedState;
      if (null !== e && (h = e.dehydrated, null !== h)) return rj(a, b, g, d, h, e, c);
      if (f) {
        f = d.fallback;
        g = b.mode;
        e = a.child;
        h = e.sibling;
        var k = { mode: "hidden", children: d.children };
        0 === (g & 1) && b.child !== e ? (d = b.child, d.childLanes = 0, d.pendingProps = k, b.deletions = null) : (d = Pg(e, k), d.subtreeFlags = e.subtreeFlags & 14680064);
        null !== h ? f = Pg(h, f) : (f = Tg(f, g, c, null), f.flags |= 2);
        f.return = b;
        d.return = b;
        d.sibling = f;
        b.child = d;
        d = f;
        f = b.child;
        g = a.child.memoizedState;
        g = null === g ? nj(c) : { baseLanes: g.baseLanes | c, cachePool: null, transitions: g.transitions };
        f.memoizedState = g;
        f.childLanes = a.childLanes & ~c;
        b.memoizedState = mj;
        return d;
      }
      f = a.child;
      a = f.sibling;
      d = Pg(f, { mode: "visible", children: d.children });
      0 === (b.mode & 1) && (d.lanes = c);
      d.return = b;
      d.sibling = null;
      null !== a && (c = b.deletions, null === c ? (b.deletions = [a], b.flags |= 16) : c.push(a));
      b.child = d;
      b.memoizedState = null;
      return d;
    }
    function qj(a, b) {
      b = pj({ mode: "visible", children: b }, a.mode, 0, null);
      b.return = a;
      return a.child = b;
    }
    function sj(a, b, c, d) {
      null !== d && Jg(d);
      Ug(b, a.child, null, c);
      a = qj(b, b.pendingProps.children);
      a.flags |= 2;
      b.memoizedState = null;
      return a;
    }
    function rj(a, b, c, d, e, f, g) {
      if (c) {
        if (b.flags & 256) return b.flags &= -257, d = Ki(Error(p(422))), sj(a, b, g, d);
        if (null !== b.memoizedState) return b.child = a.child, b.flags |= 128, null;
        f = d.fallback;
        e = b.mode;
        d = pj({ mode: "visible", children: d.children }, e, 0, null);
        f = Tg(f, e, g, null);
        f.flags |= 2;
        d.return = b;
        f.return = b;
        d.sibling = f;
        b.child = d;
        0 !== (b.mode & 1) && Ug(b, a.child, null, g);
        b.child.memoizedState = nj(g);
        b.memoizedState = mj;
        return f;
      }
      if (0 === (b.mode & 1)) return sj(a, b, g, null);
      if ("$!" === e.data) {
        d = e.nextSibling && e.nextSibling.dataset;
        if (d) var h = d.dgst;
        d = h;
        f = Error(p(419));
        d = Ki(f, d, void 0);
        return sj(a, b, g, d);
      }
      h = 0 !== (g & a.childLanes);
      if (dh || h) {
        d = Q;
        if (null !== d) {
          switch (g & -g) {
            case 4:
              e = 2;
              break;
            case 16:
              e = 8;
              break;
            case 64:
            case 128:
            case 256:
            case 512:
            case 1024:
            case 2048:
            case 4096:
            case 8192:
            case 16384:
            case 32768:
            case 65536:
            case 131072:
            case 262144:
            case 524288:
            case 1048576:
            case 2097152:
            case 4194304:
            case 8388608:
            case 16777216:
            case 33554432:
            case 67108864:
              e = 32;
              break;
            case 536870912:
              e = 268435456;
              break;
            default:
              e = 0;
          }
          e = 0 !== (e & (d.suspendedLanes | g)) ? 0 : e;
          0 !== e && e !== f.retryLane && (f.retryLane = e, ih(a, e), gi(d, a, e, -1));
        }
        tj();
        d = Ki(Error(p(421)));
        return sj(a, b, g, d);
      }
      if ("$?" === e.data) return b.flags |= 128, b.child = a.child, b = uj.bind(null, a), e._reactRetry = b, null;
      a = f.treeContext;
      yg = Lf(e.nextSibling);
      xg = b;
      I = true;
      zg = null;
      null !== a && (og[pg++] = rg, og[pg++] = sg, og[pg++] = qg, rg = a.id, sg = a.overflow, qg = b);
      b = qj(b, d.children);
      b.flags |= 4096;
      return b;
    }
    function vj(a, b, c) {
      a.lanes |= b;
      var d = a.alternate;
      null !== d && (d.lanes |= b);
      bh(a.return, b, c);
    }
    function wj(a, b, c, d, e) {
      var f = a.memoizedState;
      null === f ? a.memoizedState = { isBackwards: b, rendering: null, renderingStartTime: 0, last: d, tail: c, tailMode: e } : (f.isBackwards = b, f.rendering = null, f.renderingStartTime = 0, f.last = d, f.tail = c, f.tailMode = e);
    }
    function xj(a, b, c) {
      var d = b.pendingProps, e = d.revealOrder, f = d.tail;
      Xi(a, b, d.children, c);
      d = L.current;
      if (0 !== (d & 2)) d = d & 1 | 2, b.flags |= 128;
      else {
        if (null !== a && 0 !== (a.flags & 128)) a: for (a = b.child; null !== a; ) {
          if (13 === a.tag) null !== a.memoizedState && vj(a, c, b);
          else if (19 === a.tag) vj(a, c, b);
          else if (null !== a.child) {
            a.child.return = a;
            a = a.child;
            continue;
          }
          if (a === b) break a;
          for (; null === a.sibling; ) {
            if (null === a.return || a.return === b) break a;
            a = a.return;
          }
          a.sibling.return = a.return;
          a = a.sibling;
        }
        d &= 1;
      }
      G(L, d);
      if (0 === (b.mode & 1)) b.memoizedState = null;
      else switch (e) {
        case "forwards":
          c = b.child;
          for (e = null; null !== c; ) a = c.alternate, null !== a && null === Ch(a) && (e = c), c = c.sibling;
          c = e;
          null === c ? (e = b.child, b.child = null) : (e = c.sibling, c.sibling = null);
          wj(b, false, e, c, f);
          break;
        case "backwards":
          c = null;
          e = b.child;
          for (b.child = null; null !== e; ) {
            a = e.alternate;
            if (null !== a && null === Ch(a)) {
              b.child = e;
              break;
            }
            a = e.sibling;
            e.sibling = c;
            c = e;
            e = a;
          }
          wj(b, true, c, null, f);
          break;
        case "together":
          wj(b, false, null, null, void 0);
          break;
        default:
          b.memoizedState = null;
      }
      return b.child;
    }
    function ij(a, b) {
      0 === (b.mode & 1) && null !== a && (a.alternate = null, b.alternate = null, b.flags |= 2);
    }
    function Zi(a, b, c) {
      null !== a && (b.dependencies = a.dependencies);
      rh |= b.lanes;
      if (0 === (c & b.childLanes)) return null;
      if (null !== a && b.child !== a.child) throw Error(p(153));
      if (null !== b.child) {
        a = b.child;
        c = Pg(a, a.pendingProps);
        b.child = c;
        for (c.return = b; null !== a.sibling; ) a = a.sibling, c = c.sibling = Pg(a, a.pendingProps), c.return = b;
        c.sibling = null;
      }
      return b.child;
    }
    function yj(a, b, c) {
      switch (b.tag) {
        case 3:
          kj(b);
          Ig();
          break;
        case 5:
          Ah(b);
          break;
        case 1:
          Zf(b.type) && cg(b);
          break;
        case 4:
          yh(b, b.stateNode.containerInfo);
          break;
        case 10:
          var d = b.type._context, e = b.memoizedProps.value;
          G(Wg, d._currentValue);
          d._currentValue = e;
          break;
        case 13:
          d = b.memoizedState;
          if (null !== d) {
            if (null !== d.dehydrated) return G(L, L.current & 1), b.flags |= 128, null;
            if (0 !== (c & b.child.childLanes)) return oj(a, b, c);
            G(L, L.current & 1);
            a = Zi(a, b, c);
            return null !== a ? a.sibling : null;
          }
          G(L, L.current & 1);
          break;
        case 19:
          d = 0 !== (c & b.childLanes);
          if (0 !== (a.flags & 128)) {
            if (d) return xj(a, b, c);
            b.flags |= 128;
          }
          e = b.memoizedState;
          null !== e && (e.rendering = null, e.tail = null, e.lastEffect = null);
          G(L, L.current);
          if (d) break;
          else return null;
        case 22:
        case 23:
          return b.lanes = 0, dj(a, b, c);
      }
      return Zi(a, b, c);
    }
    var zj, Aj, Bj, Cj;
    zj = function(a, b) {
      for (var c = b.child; null !== c; ) {
        if (5 === c.tag || 6 === c.tag) a.appendChild(c.stateNode);
        else if (4 !== c.tag && null !== c.child) {
          c.child.return = c;
          c = c.child;
          continue;
        }
        if (c === b) break;
        for (; null === c.sibling; ) {
          if (null === c.return || c.return === b) return;
          c = c.return;
        }
        c.sibling.return = c.return;
        c = c.sibling;
      }
    };
    Aj = function() {
    };
    Bj = function(a, b, c, d) {
      var e = a.memoizedProps;
      if (e !== d) {
        a = b.stateNode;
        xh(uh.current);
        var f = null;
        switch (c) {
          case "input":
            e = Ya(a, e);
            d = Ya(a, d);
            f = [];
            break;
          case "select":
            e = A({}, e, { value: void 0 });
            d = A({}, d, { value: void 0 });
            f = [];
            break;
          case "textarea":
            e = gb(a, e);
            d = gb(a, d);
            f = [];
            break;
          default:
            "function" !== typeof e.onClick && "function" === typeof d.onClick && (a.onclick = Bf);
        }
        ub(c, d);
        var g;
        c = null;
        for (l in e) if (!d.hasOwnProperty(l) && e.hasOwnProperty(l) && null != e[l]) if ("style" === l) {
          var h = e[l];
          for (g in h) h.hasOwnProperty(g) && (c || (c = {}), c[g] = "");
        } else "dangerouslySetInnerHTML" !== l && "children" !== l && "suppressContentEditableWarning" !== l && "suppressHydrationWarning" !== l && "autoFocus" !== l && (ea.hasOwnProperty(l) ? f || (f = []) : (f = f || []).push(l, null));
        for (l in d) {
          var k = d[l];
          h = null != e ? e[l] : void 0;
          if (d.hasOwnProperty(l) && k !== h && (null != k || null != h)) if ("style" === l) if (h) {
            for (g in h) !h.hasOwnProperty(g) || k && k.hasOwnProperty(g) || (c || (c = {}), c[g] = "");
            for (g in k) k.hasOwnProperty(g) && h[g] !== k[g] && (c || (c = {}), c[g] = k[g]);
          } else c || (f || (f = []), f.push(
            l,
            c
          )), c = k;
          else "dangerouslySetInnerHTML" === l ? (k = k ? k.__html : void 0, h = h ? h.__html : void 0, null != k && h !== k && (f = f || []).push(l, k)) : "children" === l ? "string" !== typeof k && "number" !== typeof k || (f = f || []).push(l, "" + k) : "suppressContentEditableWarning" !== l && "suppressHydrationWarning" !== l && (ea.hasOwnProperty(l) ? (null != k && "onScroll" === l && D("scroll", a), f || h === k || (f = [])) : (f = f || []).push(l, k));
        }
        c && (f = f || []).push("style", c);
        var l = f;
        if (b.updateQueue = l) b.flags |= 4;
      }
    };
    Cj = function(a, b, c, d) {
      c !== d && (b.flags |= 4);
    };
    function Dj(a, b) {
      if (!I) switch (a.tailMode) {
        case "hidden":
          b = a.tail;
          for (var c = null; null !== b; ) null !== b.alternate && (c = b), b = b.sibling;
          null === c ? a.tail = null : c.sibling = null;
          break;
        case "collapsed":
          c = a.tail;
          for (var d = null; null !== c; ) null !== c.alternate && (d = c), c = c.sibling;
          null === d ? b || null === a.tail ? a.tail = null : a.tail.sibling = null : d.sibling = null;
      }
    }
    function S(a) {
      var b = null !== a.alternate && a.alternate.child === a.child, c = 0, d = 0;
      if (b) for (var e = a.child; null !== e; ) c |= e.lanes | e.childLanes, d |= e.subtreeFlags & 14680064, d |= e.flags & 14680064, e.return = a, e = e.sibling;
      else for (e = a.child; null !== e; ) c |= e.lanes | e.childLanes, d |= e.subtreeFlags, d |= e.flags, e.return = a, e = e.sibling;
      a.subtreeFlags |= d;
      a.childLanes = c;
      return b;
    }
    function Ej(a, b, c) {
      var d = b.pendingProps;
      wg(b);
      switch (b.tag) {
        case 2:
        case 16:
        case 15:
        case 0:
        case 11:
        case 7:
        case 8:
        case 12:
        case 9:
        case 14:
          return S(b), null;
        case 1:
          return Zf(b.type) && $f(), S(b), null;
        case 3:
          d = b.stateNode;
          zh();
          E(Wf);
          E(H);
          Eh();
          d.pendingContext && (d.context = d.pendingContext, d.pendingContext = null);
          if (null === a || null === a.child) Gg(b) ? b.flags |= 4 : null === a || a.memoizedState.isDehydrated && 0 === (b.flags & 256) || (b.flags |= 1024, null !== zg && (Fj(zg), zg = null));
          Aj(a, b);
          S(b);
          return null;
        case 5:
          Bh(b);
          var e = xh(wh.current);
          c = b.type;
          if (null !== a && null != b.stateNode) Bj(a, b, c, d, e), a.ref !== b.ref && (b.flags |= 512, b.flags |= 2097152);
          else {
            if (!d) {
              if (null === b.stateNode) throw Error(p(166));
              S(b);
              return null;
            }
            a = xh(uh.current);
            if (Gg(b)) {
              d = b.stateNode;
              c = b.type;
              var f = b.memoizedProps;
              d[Of] = b;
              d[Pf] = f;
              a = 0 !== (b.mode & 1);
              switch (c) {
                case "dialog":
                  D("cancel", d);
                  D("close", d);
                  break;
                case "iframe":
                case "object":
                case "embed":
                  D("load", d);
                  break;
                case "video":
                case "audio":
                  for (e = 0; e < lf.length; e++) D(lf[e], d);
                  break;
                case "source":
                  D("error", d);
                  break;
                case "img":
                case "image":
                case "link":
                  D(
                    "error",
                    d
                  );
                  D("load", d);
                  break;
                case "details":
                  D("toggle", d);
                  break;
                case "input":
                  Za(d, f);
                  D("invalid", d);
                  break;
                case "select":
                  d._wrapperState = { wasMultiple: !!f.multiple };
                  D("invalid", d);
                  break;
                case "textarea":
                  hb(d, f), D("invalid", d);
              }
              ub(c, f);
              e = null;
              for (var g in f) if (f.hasOwnProperty(g)) {
                var h = f[g];
                "children" === g ? "string" === typeof h ? d.textContent !== h && (true !== f.suppressHydrationWarning && Af(d.textContent, h, a), e = ["children", h]) : "number" === typeof h && d.textContent !== "" + h && (true !== f.suppressHydrationWarning && Af(
                  d.textContent,
                  h,
                  a
                ), e = ["children", "" + h]) : ea.hasOwnProperty(g) && null != h && "onScroll" === g && D("scroll", d);
              }
              switch (c) {
                case "input":
                  Va(d);
                  db(d, f, true);
                  break;
                case "textarea":
                  Va(d);
                  jb(d);
                  break;
                case "select":
                case "option":
                  break;
                default:
                  "function" === typeof f.onClick && (d.onclick = Bf);
              }
              d = e;
              b.updateQueue = d;
              null !== d && (b.flags |= 4);
            } else {
              g = 9 === e.nodeType ? e : e.ownerDocument;
              "http://www.w3.org/1999/xhtml" === a && (a = kb(c));
              "http://www.w3.org/1999/xhtml" === a ? "script" === c ? (a = g.createElement("div"), a.innerHTML = "<script><\/script>", a = a.removeChild(a.firstChild)) : "string" === typeof d.is ? a = g.createElement(c, { is: d.is }) : (a = g.createElement(c), "select" === c && (g = a, d.multiple ? g.multiple = true : d.size && (g.size = d.size))) : a = g.createElementNS(a, c);
              a[Of] = b;
              a[Pf] = d;
              zj(a, b, false, false);
              b.stateNode = a;
              a: {
                g = vb(c, d);
                switch (c) {
                  case "dialog":
                    D("cancel", a);
                    D("close", a);
                    e = d;
                    break;
                  case "iframe":
                  case "object":
                  case "embed":
                    D("load", a);
                    e = d;
                    break;
                  case "video":
                  case "audio":
                    for (e = 0; e < lf.length; e++) D(lf[e], a);
                    e = d;
                    break;
                  case "source":
                    D("error", a);
                    e = d;
                    break;
                  case "img":
                  case "image":
                  case "link":
                    D(
                      "error",
                      a
                    );
                    D("load", a);
                    e = d;
                    break;
                  case "details":
                    D("toggle", a);
                    e = d;
                    break;
                  case "input":
                    Za(a, d);
                    e = Ya(a, d);
                    D("invalid", a);
                    break;
                  case "option":
                    e = d;
                    break;
                  case "select":
                    a._wrapperState = { wasMultiple: !!d.multiple };
                    e = A({}, d, { value: void 0 });
                    D("invalid", a);
                    break;
                  case "textarea":
                    hb(a, d);
                    e = gb(a, d);
                    D("invalid", a);
                    break;
                  default:
                    e = d;
                }
                ub(c, e);
                h = e;
                for (f in h) if (h.hasOwnProperty(f)) {
                  var k = h[f];
                  "style" === f ? sb(a, k) : "dangerouslySetInnerHTML" === f ? (k = k ? k.__html : void 0, null != k && nb(a, k)) : "children" === f ? "string" === typeof k ? ("textarea" !== c || "" !== k) && ob(a, k) : "number" === typeof k && ob(a, "" + k) : "suppressContentEditableWarning" !== f && "suppressHydrationWarning" !== f && "autoFocus" !== f && (ea.hasOwnProperty(f) ? null != k && "onScroll" === f && D("scroll", a) : null != k && ta(a, f, k, g));
                }
                switch (c) {
                  case "input":
                    Va(a);
                    db(a, d, false);
                    break;
                  case "textarea":
                    Va(a);
                    jb(a);
                    break;
                  case "option":
                    null != d.value && a.setAttribute("value", "" + Sa(d.value));
                    break;
                  case "select":
                    a.multiple = !!d.multiple;
                    f = d.value;
                    null != f ? fb(a, !!d.multiple, f, false) : null != d.defaultValue && fb(
                      a,
                      !!d.multiple,
                      d.defaultValue,
                      true
                    );
                    break;
                  default:
                    "function" === typeof e.onClick && (a.onclick = Bf);
                }
                switch (c) {
                  case "button":
                  case "input":
                  case "select":
                  case "textarea":
                    d = !!d.autoFocus;
                    break a;
                  case "img":
                    d = true;
                    break a;
                  default:
                    d = false;
                }
              }
              d && (b.flags |= 4);
            }
            null !== b.ref && (b.flags |= 512, b.flags |= 2097152);
          }
          S(b);
          return null;
        case 6:
          if (a && null != b.stateNode) Cj(a, b, a.memoizedProps, d);
          else {
            if ("string" !== typeof d && null === b.stateNode) throw Error(p(166));
            c = xh(wh.current);
            xh(uh.current);
            if (Gg(b)) {
              d = b.stateNode;
              c = b.memoizedProps;
              d[Of] = b;
              if (f = d.nodeValue !== c) {
                if (a = xg, null !== a) switch (a.tag) {
                  case 3:
                    Af(d.nodeValue, c, 0 !== (a.mode & 1));
                    break;
                  case 5:
                    true !== a.memoizedProps.suppressHydrationWarning && Af(d.nodeValue, c, 0 !== (a.mode & 1));
                }
              }
              f && (b.flags |= 4);
            } else d = (9 === c.nodeType ? c : c.ownerDocument).createTextNode(d), d[Of] = b, b.stateNode = d;
          }
          S(b);
          return null;
        case 13:
          E(L);
          d = b.memoizedState;
          if (null === a || null !== a.memoizedState && null !== a.memoizedState.dehydrated) {
            if (I && null !== yg && 0 !== (b.mode & 1) && 0 === (b.flags & 128)) Hg(), Ig(), b.flags |= 98560, f = false;
            else if (f = Gg(b), null !== d && null !== d.dehydrated) {
              if (null === a) {
                if (!f) throw Error(p(318));
                f = b.memoizedState;
                f = null !== f ? f.dehydrated : null;
                if (!f) throw Error(p(317));
                f[Of] = b;
              } else Ig(), 0 === (b.flags & 128) && (b.memoizedState = null), b.flags |= 4;
              S(b);
              f = false;
            } else null !== zg && (Fj(zg), zg = null), f = true;
            if (!f) return b.flags & 65536 ? b : null;
          }
          if (0 !== (b.flags & 128)) return b.lanes = c, b;
          d = null !== d;
          d !== (null !== a && null !== a.memoizedState) && d && (b.child.flags |= 8192, 0 !== (b.mode & 1) && (null === a || 0 !== (L.current & 1) ? 0 === T && (T = 3) : tj()));
          null !== b.updateQueue && (b.flags |= 4);
          S(b);
          return null;
        case 4:
          return zh(), Aj(a, b), null === a && sf(b.stateNode.containerInfo), S(b), null;
        case 10:
          return ah(b.type._context), S(b), null;
        case 17:
          return Zf(b.type) && $f(), S(b), null;
        case 19:
          E(L);
          f = b.memoizedState;
          if (null === f) return S(b), null;
          d = 0 !== (b.flags & 128);
          g = f.rendering;
          if (null === g) if (d) Dj(f, false);
          else {
            if (0 !== T || null !== a && 0 !== (a.flags & 128)) for (a = b.child; null !== a; ) {
              g = Ch(a);
              if (null !== g) {
                b.flags |= 128;
                Dj(f, false);
                d = g.updateQueue;
                null !== d && (b.updateQueue = d, b.flags |= 4);
                b.subtreeFlags = 0;
                d = c;
                for (c = b.child; null !== c; ) f = c, a = d, f.flags &= 14680066, g = f.alternate, null === g ? (f.childLanes = 0, f.lanes = a, f.child = null, f.subtreeFlags = 0, f.memoizedProps = null, f.memoizedState = null, f.updateQueue = null, f.dependencies = null, f.stateNode = null) : (f.childLanes = g.childLanes, f.lanes = g.lanes, f.child = g.child, f.subtreeFlags = 0, f.deletions = null, f.memoizedProps = g.memoizedProps, f.memoizedState = g.memoizedState, f.updateQueue = g.updateQueue, f.type = g.type, a = g.dependencies, f.dependencies = null === a ? null : { lanes: a.lanes, firstContext: a.firstContext }), c = c.sibling;
                G(L, L.current & 1 | 2);
                return b.child;
              }
              a = a.sibling;
            }
            null !== f.tail && B() > Gj && (b.flags |= 128, d = true, Dj(f, false), b.lanes = 4194304);
          }
          else {
            if (!d) if (a = Ch(g), null !== a) {
              if (b.flags |= 128, d = true, c = a.updateQueue, null !== c && (b.updateQueue = c, b.flags |= 4), Dj(f, true), null === f.tail && "hidden" === f.tailMode && !g.alternate && !I) return S(b), null;
            } else 2 * B() - f.renderingStartTime > Gj && 1073741824 !== c && (b.flags |= 128, d = true, Dj(f, false), b.lanes = 4194304);
            f.isBackwards ? (g.sibling = b.child, b.child = g) : (c = f.last, null !== c ? c.sibling = g : b.child = g, f.last = g);
          }
          if (null !== f.tail) return b = f.tail, f.rendering = b, f.tail = b.sibling, f.renderingStartTime = B(), b.sibling = null, c = L.current, G(L, d ? c & 1 | 2 : c & 1), b;
          S(b);
          return null;
        case 22:
        case 23:
          return Hj(), d = null !== b.memoizedState, null !== a && null !== a.memoizedState !== d && (b.flags |= 8192), d && 0 !== (b.mode & 1) ? 0 !== (fj & 1073741824) && (S(b), b.subtreeFlags & 6 && (b.flags |= 8192)) : S(b), null;
        case 24:
          return null;
        case 25:
          return null;
      }
      throw Error(p(156, b.tag));
    }
    function Ij(a, b) {
      wg(b);
      switch (b.tag) {
        case 1:
          return Zf(b.type) && $f(), a = b.flags, a & 65536 ? (b.flags = a & -65537 | 128, b) : null;
        case 3:
          return zh(), E(Wf), E(H), Eh(), a = b.flags, 0 !== (a & 65536) && 0 === (a & 128) ? (b.flags = a & -65537 | 128, b) : null;
        case 5:
          return Bh(b), null;
        case 13:
          E(L);
          a = b.memoizedState;
          if (null !== a && null !== a.dehydrated) {
            if (null === b.alternate) throw Error(p(340));
            Ig();
          }
          a = b.flags;
          return a & 65536 ? (b.flags = a & -65537 | 128, b) : null;
        case 19:
          return E(L), null;
        case 4:
          return zh(), null;
        case 10:
          return ah(b.type._context), null;
        case 22:
        case 23:
          return Hj(), null;
        case 24:
          return null;
        default:
          return null;
      }
    }
    var Jj = false, U = false, Kj = "function" === typeof WeakSet ? WeakSet : Set, V = null;
    function Lj(a, b) {
      var c = a.ref;
      if (null !== c) if ("function" === typeof c) try {
        c(null);
      } catch (d) {
        W(a, b, d);
      }
      else c.current = null;
    }
    function Mj(a, b, c) {
      try {
        c();
      } catch (d) {
        W(a, b, d);
      }
    }
    var Nj = false;
    function Oj(a, b) {
      Cf = dd;
      a = Me();
      if (Ne(a)) {
        if ("selectionStart" in a) var c = { start: a.selectionStart, end: a.selectionEnd };
        else a: {
          c = (c = a.ownerDocument) && c.defaultView || window;
          var d = c.getSelection && c.getSelection();
          if (d && 0 !== d.rangeCount) {
            c = d.anchorNode;
            var e = d.anchorOffset, f = d.focusNode;
            d = d.focusOffset;
            try {
              c.nodeType, f.nodeType;
            } catch (F) {
              c = null;
              break a;
            }
            var g = 0, h = -1, k = -1, l = 0, m = 0, q = a, r2 = null;
            b: for (; ; ) {
              for (var y; ; ) {
                q !== c || 0 !== e && 3 !== q.nodeType || (h = g + e);
                q !== f || 0 !== d && 3 !== q.nodeType || (k = g + d);
                3 === q.nodeType && (g += q.nodeValue.length);
                if (null === (y = q.firstChild)) break;
                r2 = q;
                q = y;
              }
              for (; ; ) {
                if (q === a) break b;
                r2 === c && ++l === e && (h = g);
                r2 === f && ++m === d && (k = g);
                if (null !== (y = q.nextSibling)) break;
                q = r2;
                r2 = q.parentNode;
              }
              q = y;
            }
            c = -1 === h || -1 === k ? null : { start: h, end: k };
          } else c = null;
        }
        c = c || { start: 0, end: 0 };
      } else c = null;
      Df = { focusedElem: a, selectionRange: c };
      dd = false;
      for (V = b; null !== V; ) if (b = V, a = b.child, 0 !== (b.subtreeFlags & 1028) && null !== a) a.return = b, V = a;
      else for (; null !== V; ) {
        b = V;
        try {
          var n = b.alternate;
          if (0 !== (b.flags & 1024)) switch (b.tag) {
            case 0:
            case 11:
            case 15:
              break;
            case 1:
              if (null !== n) {
                var t2 = n.memoizedProps, J = n.memoizedState, x = b.stateNode, w = x.getSnapshotBeforeUpdate(b.elementType === b.type ? t2 : Ci(b.type, t2), J);
                x.__reactInternalSnapshotBeforeUpdate = w;
              }
              break;
            case 3:
              var u = b.stateNode.containerInfo;
              1 === u.nodeType ? u.textContent = "" : 9 === u.nodeType && u.documentElement && u.removeChild(u.documentElement);
              break;
            case 5:
            case 6:
            case 4:
            case 17:
              break;
            default:
              throw Error(p(163));
          }
        } catch (F) {
          W(b, b.return, F);
        }
        a = b.sibling;
        if (null !== a) {
          a.return = b.return;
          V = a;
          break;
        }
        V = b.return;
      }
      n = Nj;
      Nj = false;
      return n;
    }
    function Pj(a, b, c) {
      var d = b.updateQueue;
      d = null !== d ? d.lastEffect : null;
      if (null !== d) {
        var e = d = d.next;
        do {
          if ((e.tag & a) === a) {
            var f = e.destroy;
            e.destroy = void 0;
            void 0 !== f && Mj(b, c, f);
          }
          e = e.next;
        } while (e !== d);
      }
    }
    function Qj(a, b) {
      b = b.updateQueue;
      b = null !== b ? b.lastEffect : null;
      if (null !== b) {
        var c = b = b.next;
        do {
          if ((c.tag & a) === a) {
            var d = c.create;
            c.destroy = d();
          }
          c = c.next;
        } while (c !== b);
      }
    }
    function Rj(a) {
      var b = a.ref;
      if (null !== b) {
        var c = a.stateNode;
        switch (a.tag) {
          case 5:
            a = c;
            break;
          default:
            a = c;
        }
        "function" === typeof b ? b(a) : b.current = a;
      }
    }
    function Sj(a) {
      var b = a.alternate;
      null !== b && (a.alternate = null, Sj(b));
      a.child = null;
      a.deletions = null;
      a.sibling = null;
      5 === a.tag && (b = a.stateNode, null !== b && (delete b[Of], delete b[Pf], delete b[of], delete b[Qf], delete b[Rf]));
      a.stateNode = null;
      a.return = null;
      a.dependencies = null;
      a.memoizedProps = null;
      a.memoizedState = null;
      a.pendingProps = null;
      a.stateNode = null;
      a.updateQueue = null;
    }
    function Tj(a) {
      return 5 === a.tag || 3 === a.tag || 4 === a.tag;
    }
    function Uj(a) {
      a: for (; ; ) {
        for (; null === a.sibling; ) {
          if (null === a.return || Tj(a.return)) return null;
          a = a.return;
        }
        a.sibling.return = a.return;
        for (a = a.sibling; 5 !== a.tag && 6 !== a.tag && 18 !== a.tag; ) {
          if (a.flags & 2) continue a;
          if (null === a.child || 4 === a.tag) continue a;
          else a.child.return = a, a = a.child;
        }
        if (!(a.flags & 2)) return a.stateNode;
      }
    }
    function Vj(a, b, c) {
      var d = a.tag;
      if (5 === d || 6 === d) a = a.stateNode, b ? 8 === c.nodeType ? c.parentNode.insertBefore(a, b) : c.insertBefore(a, b) : (8 === c.nodeType ? (b = c.parentNode, b.insertBefore(a, c)) : (b = c, b.appendChild(a)), c = c._reactRootContainer, null !== c && void 0 !== c || null !== b.onclick || (b.onclick = Bf));
      else if (4 !== d && (a = a.child, null !== a)) for (Vj(a, b, c), a = a.sibling; null !== a; ) Vj(a, b, c), a = a.sibling;
    }
    function Wj(a, b, c) {
      var d = a.tag;
      if (5 === d || 6 === d) a = a.stateNode, b ? c.insertBefore(a, b) : c.appendChild(a);
      else if (4 !== d && (a = a.child, null !== a)) for (Wj(a, b, c), a = a.sibling; null !== a; ) Wj(a, b, c), a = a.sibling;
    }
    var X = null, Xj = false;
    function Yj(a, b, c) {
      for (c = c.child; null !== c; ) Zj(a, b, c), c = c.sibling;
    }
    function Zj(a, b, c) {
      if (lc && "function" === typeof lc.onCommitFiberUnmount) try {
        lc.onCommitFiberUnmount(kc, c);
      } catch (h) {
      }
      switch (c.tag) {
        case 5:
          U || Lj(c, b);
        case 6:
          var d = X, e = Xj;
          X = null;
          Yj(a, b, c);
          X = d;
          Xj = e;
          null !== X && (Xj ? (a = X, c = c.stateNode, 8 === a.nodeType ? a.parentNode.removeChild(c) : a.removeChild(c)) : X.removeChild(c.stateNode));
          break;
        case 18:
          null !== X && (Xj ? (a = X, c = c.stateNode, 8 === a.nodeType ? Kf(a.parentNode, c) : 1 === a.nodeType && Kf(a, c), bd(a)) : Kf(X, c.stateNode));
          break;
        case 4:
          d = X;
          e = Xj;
          X = c.stateNode.containerInfo;
          Xj = true;
          Yj(a, b, c);
          X = d;
          Xj = e;
          break;
        case 0:
        case 11:
        case 14:
        case 15:
          if (!U && (d = c.updateQueue, null !== d && (d = d.lastEffect, null !== d))) {
            e = d = d.next;
            do {
              var f = e, g = f.destroy;
              f = f.tag;
              void 0 !== g && (0 !== (f & 2) ? Mj(c, b, g) : 0 !== (f & 4) && Mj(c, b, g));
              e = e.next;
            } while (e !== d);
          }
          Yj(a, b, c);
          break;
        case 1:
          if (!U && (Lj(c, b), d = c.stateNode, "function" === typeof d.componentWillUnmount)) try {
            d.props = c.memoizedProps, d.state = c.memoizedState, d.componentWillUnmount();
          } catch (h) {
            W(c, b, h);
          }
          Yj(a, b, c);
          break;
        case 21:
          Yj(a, b, c);
          break;
        case 22:
          c.mode & 1 ? (U = (d = U) || null !== c.memoizedState, Yj(a, b, c), U = d) : Yj(a, b, c);
          break;
        default:
          Yj(a, b, c);
      }
    }
    function ak(a) {
      var b = a.updateQueue;
      if (null !== b) {
        a.updateQueue = null;
        var c = a.stateNode;
        null === c && (c = a.stateNode = new Kj());
        b.forEach(function(b2) {
          var d = bk.bind(null, a, b2);
          c.has(b2) || (c.add(b2), b2.then(d, d));
        });
      }
    }
    function ck(a, b) {
      var c = b.deletions;
      if (null !== c) for (var d = 0; d < c.length; d++) {
        var e = c[d];
        try {
          var f = a, g = b, h = g;
          a: for (; null !== h; ) {
            switch (h.tag) {
              case 5:
                X = h.stateNode;
                Xj = false;
                break a;
              case 3:
                X = h.stateNode.containerInfo;
                Xj = true;
                break a;
              case 4:
                X = h.stateNode.containerInfo;
                Xj = true;
                break a;
            }
            h = h.return;
          }
          if (null === X) throw Error(p(160));
          Zj(f, g, e);
          X = null;
          Xj = false;
          var k = e.alternate;
          null !== k && (k.return = null);
          e.return = null;
        } catch (l) {
          W(e, b, l);
        }
      }
      if (b.subtreeFlags & 12854) for (b = b.child; null !== b; ) dk(b, a), b = b.sibling;
    }
    function dk(a, b) {
      var c = a.alternate, d = a.flags;
      switch (a.tag) {
        case 0:
        case 11:
        case 14:
        case 15:
          ck(b, a);
          ek(a);
          if (d & 4) {
            try {
              Pj(3, a, a.return), Qj(3, a);
            } catch (t2) {
              W(a, a.return, t2);
            }
            try {
              Pj(5, a, a.return);
            } catch (t2) {
              W(a, a.return, t2);
            }
          }
          break;
        case 1:
          ck(b, a);
          ek(a);
          d & 512 && null !== c && Lj(c, c.return);
          break;
        case 5:
          ck(b, a);
          ek(a);
          d & 512 && null !== c && Lj(c, c.return);
          if (a.flags & 32) {
            var e = a.stateNode;
            try {
              ob(e, "");
            } catch (t2) {
              W(a, a.return, t2);
            }
          }
          if (d & 4 && (e = a.stateNode, null != e)) {
            var f = a.memoizedProps, g = null !== c ? c.memoizedProps : f, h = a.type, k = a.updateQueue;
            a.updateQueue = null;
            if (null !== k) try {
              "input" === h && "radio" === f.type && null != f.name && ab(e, f);
              vb(h, g);
              var l = vb(h, f);
              for (g = 0; g < k.length; g += 2) {
                var m = k[g], q = k[g + 1];
                "style" === m ? sb(e, q) : "dangerouslySetInnerHTML" === m ? nb(e, q) : "children" === m ? ob(e, q) : ta(e, m, q, l);
              }
              switch (h) {
                case "input":
                  bb(e, f);
                  break;
                case "textarea":
                  ib(e, f);
                  break;
                case "select":
                  var r2 = e._wrapperState.wasMultiple;
                  e._wrapperState.wasMultiple = !!f.multiple;
                  var y = f.value;
                  null != y ? fb(e, !!f.multiple, y, false) : r2 !== !!f.multiple && (null != f.defaultValue ? fb(
                    e,
                    !!f.multiple,
                    f.defaultValue,
                    true
                  ) : fb(e, !!f.multiple, f.multiple ? [] : "", false));
              }
              e[Pf] = f;
            } catch (t2) {
              W(a, a.return, t2);
            }
          }
          break;
        case 6:
          ck(b, a);
          ek(a);
          if (d & 4) {
            if (null === a.stateNode) throw Error(p(162));
            e = a.stateNode;
            f = a.memoizedProps;
            try {
              e.nodeValue = f;
            } catch (t2) {
              W(a, a.return, t2);
            }
          }
          break;
        case 3:
          ck(b, a);
          ek(a);
          if (d & 4 && null !== c && c.memoizedState.isDehydrated) try {
            bd(b.containerInfo);
          } catch (t2) {
            W(a, a.return, t2);
          }
          break;
        case 4:
          ck(b, a);
          ek(a);
          break;
        case 13:
          ck(b, a);
          ek(a);
          e = a.child;
          e.flags & 8192 && (f = null !== e.memoizedState, e.stateNode.isHidden = f, !f || null !== e.alternate && null !== e.alternate.memoizedState || (fk = B()));
          d & 4 && ak(a);
          break;
        case 22:
          m = null !== c && null !== c.memoizedState;
          a.mode & 1 ? (U = (l = U) || m, ck(b, a), U = l) : ck(b, a);
          ek(a);
          if (d & 8192) {
            l = null !== a.memoizedState;
            if ((a.stateNode.isHidden = l) && !m && 0 !== (a.mode & 1)) for (V = a, m = a.child; null !== m; ) {
              for (q = V = m; null !== V; ) {
                r2 = V;
                y = r2.child;
                switch (r2.tag) {
                  case 0:
                  case 11:
                  case 14:
                  case 15:
                    Pj(4, r2, r2.return);
                    break;
                  case 1:
                    Lj(r2, r2.return);
                    var n = r2.stateNode;
                    if ("function" === typeof n.componentWillUnmount) {
                      d = r2;
                      c = r2.return;
                      try {
                        b = d, n.props = b.memoizedProps, n.state = b.memoizedState, n.componentWillUnmount();
                      } catch (t2) {
                        W(d, c, t2);
                      }
                    }
                    break;
                  case 5:
                    Lj(r2, r2.return);
                    break;
                  case 22:
                    if (null !== r2.memoizedState) {
                      gk(q);
                      continue;
                    }
                }
                null !== y ? (y.return = r2, V = y) : gk(q);
              }
              m = m.sibling;
            }
            a: for (m = null, q = a; ; ) {
              if (5 === q.tag) {
                if (null === m) {
                  m = q;
                  try {
                    e = q.stateNode, l ? (f = e.style, "function" === typeof f.setProperty ? f.setProperty("display", "none", "important") : f.display = "none") : (h = q.stateNode, k = q.memoizedProps.style, g = void 0 !== k && null !== k && k.hasOwnProperty("display") ? k.display : null, h.style.display = rb("display", g));
                  } catch (t2) {
                    W(a, a.return, t2);
                  }
                }
              } else if (6 === q.tag) {
                if (null === m) try {
                  q.stateNode.nodeValue = l ? "" : q.memoizedProps;
                } catch (t2) {
                  W(a, a.return, t2);
                }
              } else if ((22 !== q.tag && 23 !== q.tag || null === q.memoizedState || q === a) && null !== q.child) {
                q.child.return = q;
                q = q.child;
                continue;
              }
              if (q === a) break a;
              for (; null === q.sibling; ) {
                if (null === q.return || q.return === a) break a;
                m === q && (m = null);
                q = q.return;
              }
              m === q && (m = null);
              q.sibling.return = q.return;
              q = q.sibling;
            }
          }
          break;
        case 19:
          ck(b, a);
          ek(a);
          d & 4 && ak(a);
          break;
        case 21:
          break;
        default:
          ck(
            b,
            a
          ), ek(a);
      }
    }
    function ek(a) {
      var b = a.flags;
      if (b & 2) {
        try {
          a: {
            for (var c = a.return; null !== c; ) {
              if (Tj(c)) {
                var d = c;
                break a;
              }
              c = c.return;
            }
            throw Error(p(160));
          }
          switch (d.tag) {
            case 5:
              var e = d.stateNode;
              d.flags & 32 && (ob(e, ""), d.flags &= -33);
              var f = Uj(a);
              Wj(a, f, e);
              break;
            case 3:
            case 4:
              var g = d.stateNode.containerInfo, h = Uj(a);
              Vj(a, h, g);
              break;
            default:
              throw Error(p(161));
          }
        } catch (k) {
          W(a, a.return, k);
        }
        a.flags &= -3;
      }
      b & 4096 && (a.flags &= -4097);
    }
    function hk(a, b, c) {
      V = a;
      ik(a);
    }
    function ik(a, b, c) {
      for (var d = 0 !== (a.mode & 1); null !== V; ) {
        var e = V, f = e.child;
        if (22 === e.tag && d) {
          var g = null !== e.memoizedState || Jj;
          if (!g) {
            var h = e.alternate, k = null !== h && null !== h.memoizedState || U;
            h = Jj;
            var l = U;
            Jj = g;
            if ((U = k) && !l) for (V = e; null !== V; ) g = V, k = g.child, 22 === g.tag && null !== g.memoizedState ? jk(e) : null !== k ? (k.return = g, V = k) : jk(e);
            for (; null !== f; ) V = f, ik(f), f = f.sibling;
            V = e;
            Jj = h;
            U = l;
          }
          kk(a);
        } else 0 !== (e.subtreeFlags & 8772) && null !== f ? (f.return = e, V = f) : kk(a);
      }
    }
    function kk(a) {
      for (; null !== V; ) {
        var b = V;
        if (0 !== (b.flags & 8772)) {
          var c = b.alternate;
          try {
            if (0 !== (b.flags & 8772)) switch (b.tag) {
              case 0:
              case 11:
              case 15:
                U || Qj(5, b);
                break;
              case 1:
                var d = b.stateNode;
                if (b.flags & 4 && !U) if (null === c) d.componentDidMount();
                else {
                  var e = b.elementType === b.type ? c.memoizedProps : Ci(b.type, c.memoizedProps);
                  d.componentDidUpdate(e, c.memoizedState, d.__reactInternalSnapshotBeforeUpdate);
                }
                var f = b.updateQueue;
                null !== f && sh(b, f, d);
                break;
              case 3:
                var g = b.updateQueue;
                if (null !== g) {
                  c = null;
                  if (null !== b.child) switch (b.child.tag) {
                    case 5:
                      c = b.child.stateNode;
                      break;
                    case 1:
                      c = b.child.stateNode;
                  }
                  sh(b, g, c);
                }
                break;
              case 5:
                var h = b.stateNode;
                if (null === c && b.flags & 4) {
                  c = h;
                  var k = b.memoizedProps;
                  switch (b.type) {
                    case "button":
                    case "input":
                    case "select":
                    case "textarea":
                      k.autoFocus && c.focus();
                      break;
                    case "img":
                      k.src && (c.src = k.src);
                  }
                }
                break;
              case 6:
                break;
              case 4:
                break;
              case 12:
                break;
              case 13:
                if (null === b.memoizedState) {
                  var l = b.alternate;
                  if (null !== l) {
                    var m = l.memoizedState;
                    if (null !== m) {
                      var q = m.dehydrated;
                      null !== q && bd(q);
                    }
                  }
                }
                break;
              case 19:
              case 17:
              case 21:
              case 22:
              case 23:
              case 25:
                break;
              default:
                throw Error(p(163));
            }
            U || b.flags & 512 && Rj(b);
          } catch (r2) {
            W(b, b.return, r2);
          }
        }
        if (b === a) {
          V = null;
          break;
        }
        c = b.sibling;
        if (null !== c) {
          c.return = b.return;
          V = c;
          break;
        }
        V = b.return;
      }
    }
    function gk(a) {
      for (; null !== V; ) {
        var b = V;
        if (b === a) {
          V = null;
          break;
        }
        var c = b.sibling;
        if (null !== c) {
          c.return = b.return;
          V = c;
          break;
        }
        V = b.return;
      }
    }
    function jk(a) {
      for (; null !== V; ) {
        var b = V;
        try {
          switch (b.tag) {
            case 0:
            case 11:
            case 15:
              var c = b.return;
              try {
                Qj(4, b);
              } catch (k) {
                W(b, c, k);
              }
              break;
            case 1:
              var d = b.stateNode;
              if ("function" === typeof d.componentDidMount) {
                var e = b.return;
                try {
                  d.componentDidMount();
                } catch (k) {
                  W(b, e, k);
                }
              }
              var f = b.return;
              try {
                Rj(b);
              } catch (k) {
                W(b, f, k);
              }
              break;
            case 5:
              var g = b.return;
              try {
                Rj(b);
              } catch (k) {
                W(b, g, k);
              }
          }
        } catch (k) {
          W(b, b.return, k);
        }
        if (b === a) {
          V = null;
          break;
        }
        var h = b.sibling;
        if (null !== h) {
          h.return = b.return;
          V = h;
          break;
        }
        V = b.return;
      }
    }
    var lk = Math.ceil, mk = ua.ReactCurrentDispatcher, nk = ua.ReactCurrentOwner, ok = ua.ReactCurrentBatchConfig, K = 0, Q = null, Y = null, Z = 0, fj = 0, ej = Uf(0), T = 0, pk = null, rh = 0, qk = 0, rk = 0, sk = null, tk = null, fk = 0, Gj = Infinity, uk = null, Oi = false, Pi = null, Ri = null, vk = false, wk = null, xk = 0, yk = 0, zk = null, Ak = -1, Bk = 0;
    function R() {
      return 0 !== (K & 6) ? B() : -1 !== Ak ? Ak : Ak = B();
    }
    function yi(a) {
      if (0 === (a.mode & 1)) return 1;
      if (0 !== (K & 2) && 0 !== Z) return Z & -Z;
      if (null !== Kg.transition) return 0 === Bk && (Bk = yc()), Bk;
      a = C;
      if (0 !== a) return a;
      a = window.event;
      a = void 0 === a ? 16 : jd(a.type);
      return a;
    }
    function gi(a, b, c, d) {
      if (50 < yk) throw yk = 0, zk = null, Error(p(185));
      Ac(a, c, d);
      if (0 === (K & 2) || a !== Q) a === Q && (0 === (K & 2) && (qk |= c), 4 === T && Ck(a, Z)), Dk(a, d), 1 === c && 0 === K && 0 === (b.mode & 1) && (Gj = B() + 500, fg && jg());
    }
    function Dk(a, b) {
      var c = a.callbackNode;
      wc(a, b);
      var d = uc(a, a === Q ? Z : 0);
      if (0 === d) null !== c && bc(c), a.callbackNode = null, a.callbackPriority = 0;
      else if (b = d & -d, a.callbackPriority !== b) {
        null != c && bc(c);
        if (1 === b) 0 === a.tag ? ig(Ek.bind(null, a)) : hg(Ek.bind(null, a)), Jf(function() {
          0 === (K & 6) && jg();
        }), c = null;
        else {
          switch (Dc(d)) {
            case 1:
              c = fc;
              break;
            case 4:
              c = gc;
              break;
            case 16:
              c = hc;
              break;
            case 536870912:
              c = jc;
              break;
            default:
              c = hc;
          }
          c = Fk(c, Gk.bind(null, a));
        }
        a.callbackPriority = b;
        a.callbackNode = c;
      }
    }
    function Gk(a, b) {
      Ak = -1;
      Bk = 0;
      if (0 !== (K & 6)) throw Error(p(327));
      var c = a.callbackNode;
      if (Hk() && a.callbackNode !== c) return null;
      var d = uc(a, a === Q ? Z : 0);
      if (0 === d) return null;
      if (0 !== (d & 30) || 0 !== (d & a.expiredLanes) || b) b = Ik(a, d);
      else {
        b = d;
        var e = K;
        K |= 2;
        var f = Jk();
        if (Q !== a || Z !== b) uk = null, Gj = B() + 500, Kk(a, b);
        do
          try {
            Lk();
            break;
          } catch (h) {
            Mk(a, h);
          }
        while (1);
        $g();
        mk.current = f;
        K = e;
        null !== Y ? b = 0 : (Q = null, Z = 0, b = T);
      }
      if (0 !== b) {
        2 === b && (e = xc(a), 0 !== e && (d = e, b = Nk(a, e)));
        if (1 === b) throw c = pk, Kk(a, 0), Ck(a, d), Dk(a, B()), c;
        if (6 === b) Ck(a, d);
        else {
          e = a.current.alternate;
          if (0 === (d & 30) && !Ok(e) && (b = Ik(a, d), 2 === b && (f = xc(a), 0 !== f && (d = f, b = Nk(a, f))), 1 === b)) throw c = pk, Kk(a, 0), Ck(a, d), Dk(a, B()), c;
          a.finishedWork = e;
          a.finishedLanes = d;
          switch (b) {
            case 0:
            case 1:
              throw Error(p(345));
            case 2:
              Pk(a, tk, uk);
              break;
            case 3:
              Ck(a, d);
              if ((d & 130023424) === d && (b = fk + 500 - B(), 10 < b)) {
                if (0 !== uc(a, 0)) break;
                e = a.suspendedLanes;
                if ((e & d) !== d) {
                  R();
                  a.pingedLanes |= a.suspendedLanes & e;
                  break;
                }
                a.timeoutHandle = Ff(Pk.bind(null, a, tk, uk), b);
                break;
              }
              Pk(a, tk, uk);
              break;
            case 4:
              Ck(a, d);
              if ((d & 4194240) === d) break;
              b = a.eventTimes;
              for (e = -1; 0 < d; ) {
                var g = 31 - oc(d);
                f = 1 << g;
                g = b[g];
                g > e && (e = g);
                d &= ~f;
              }
              d = e;
              d = B() - d;
              d = (120 > d ? 120 : 480 > d ? 480 : 1080 > d ? 1080 : 1920 > d ? 1920 : 3e3 > d ? 3e3 : 4320 > d ? 4320 : 1960 * lk(d / 1960)) - d;
              if (10 < d) {
                a.timeoutHandle = Ff(Pk.bind(null, a, tk, uk), d);
                break;
              }
              Pk(a, tk, uk);
              break;
            case 5:
              Pk(a, tk, uk);
              break;
            default:
              throw Error(p(329));
          }
        }
      }
      Dk(a, B());
      return a.callbackNode === c ? Gk.bind(null, a) : null;
    }
    function Nk(a, b) {
      var c = sk;
      a.current.memoizedState.isDehydrated && (Kk(a, b).flags |= 256);
      a = Ik(a, b);
      2 !== a && (b = tk, tk = c, null !== b && Fj(b));
      return a;
    }
    function Fj(a) {
      null === tk ? tk = a : tk.push.apply(tk, a);
    }
    function Ok(a) {
      for (var b = a; ; ) {
        if (b.flags & 16384) {
          var c = b.updateQueue;
          if (null !== c && (c = c.stores, null !== c)) for (var d = 0; d < c.length; d++) {
            var e = c[d], f = e.getSnapshot;
            e = e.value;
            try {
              if (!He(f(), e)) return false;
            } catch (g) {
              return false;
            }
          }
        }
        c = b.child;
        if (b.subtreeFlags & 16384 && null !== c) c.return = b, b = c;
        else {
          if (b === a) break;
          for (; null === b.sibling; ) {
            if (null === b.return || b.return === a) return true;
            b = b.return;
          }
          b.sibling.return = b.return;
          b = b.sibling;
        }
      }
      return true;
    }
    function Ck(a, b) {
      b &= ~rk;
      b &= ~qk;
      a.suspendedLanes |= b;
      a.pingedLanes &= ~b;
      for (a = a.expirationTimes; 0 < b; ) {
        var c = 31 - oc(b), d = 1 << c;
        a[c] = -1;
        b &= ~d;
      }
    }
    function Ek(a) {
      if (0 !== (K & 6)) throw Error(p(327));
      Hk();
      var b = uc(a, 0);
      if (0 === (b & 1)) return Dk(a, B()), null;
      var c = Ik(a, b);
      if (0 !== a.tag && 2 === c) {
        var d = xc(a);
        0 !== d && (b = d, c = Nk(a, d));
      }
      if (1 === c) throw c = pk, Kk(a, 0), Ck(a, b), Dk(a, B()), c;
      if (6 === c) throw Error(p(345));
      a.finishedWork = a.current.alternate;
      a.finishedLanes = b;
      Pk(a, tk, uk);
      Dk(a, B());
      return null;
    }
    function Qk(a, b) {
      var c = K;
      K |= 1;
      try {
        return a(b);
      } finally {
        K = c, 0 === K && (Gj = B() + 500, fg && jg());
      }
    }
    function Rk(a) {
      null !== wk && 0 === wk.tag && 0 === (K & 6) && Hk();
      var b = K;
      K |= 1;
      var c = ok.transition, d = C;
      try {
        if (ok.transition = null, C = 1, a) return a();
      } finally {
        C = d, ok.transition = c, K = b, 0 === (K & 6) && jg();
      }
    }
    function Hj() {
      fj = ej.current;
      E(ej);
    }
    function Kk(a, b) {
      a.finishedWork = null;
      a.finishedLanes = 0;
      var c = a.timeoutHandle;
      -1 !== c && (a.timeoutHandle = -1, Gf(c));
      if (null !== Y) for (c = Y.return; null !== c; ) {
        var d = c;
        wg(d);
        switch (d.tag) {
          case 1:
            d = d.type.childContextTypes;
            null !== d && void 0 !== d && $f();
            break;
          case 3:
            zh();
            E(Wf);
            E(H);
            Eh();
            break;
          case 5:
            Bh(d);
            break;
          case 4:
            zh();
            break;
          case 13:
            E(L);
            break;
          case 19:
            E(L);
            break;
          case 10:
            ah(d.type._context);
            break;
          case 22:
          case 23:
            Hj();
        }
        c = c.return;
      }
      Q = a;
      Y = a = Pg(a.current, null);
      Z = fj = b;
      T = 0;
      pk = null;
      rk = qk = rh = 0;
      tk = sk = null;
      if (null !== fh) {
        for (b = 0; b < fh.length; b++) if (c = fh[b], d = c.interleaved, null !== d) {
          c.interleaved = null;
          var e = d.next, f = c.pending;
          if (null !== f) {
            var g = f.next;
            f.next = e;
            d.next = g;
          }
          c.pending = d;
        }
        fh = null;
      }
      return a;
    }
    function Mk(a, b) {
      do {
        var c = Y;
        try {
          $g();
          Fh.current = Rh;
          if (Ih) {
            for (var d = M.memoizedState; null !== d; ) {
              var e = d.queue;
              null !== e && (e.pending = null);
              d = d.next;
            }
            Ih = false;
          }
          Hh = 0;
          O = N = M = null;
          Jh = false;
          Kh = 0;
          nk.current = null;
          if (null === c || null === c.return) {
            T = 1;
            pk = b;
            Y = null;
            break;
          }
          a: {
            var f = a, g = c.return, h = c, k = b;
            b = Z;
            h.flags |= 32768;
            if (null !== k && "object" === typeof k && "function" === typeof k.then) {
              var l = k, m = h, q = m.tag;
              if (0 === (m.mode & 1) && (0 === q || 11 === q || 15 === q)) {
                var r2 = m.alternate;
                r2 ? (m.updateQueue = r2.updateQueue, m.memoizedState = r2.memoizedState, m.lanes = r2.lanes) : (m.updateQueue = null, m.memoizedState = null);
              }
              var y = Ui(g);
              if (null !== y) {
                y.flags &= -257;
                Vi(y, g, h, f, b);
                y.mode & 1 && Si(f, l, b);
                b = y;
                k = l;
                var n = b.updateQueue;
                if (null === n) {
                  var t2 = /* @__PURE__ */ new Set();
                  t2.add(k);
                  b.updateQueue = t2;
                } else n.add(k);
                break a;
              } else {
                if (0 === (b & 1)) {
                  Si(f, l, b);
                  tj();
                  break a;
                }
                k = Error(p(426));
              }
            } else if (I && h.mode & 1) {
              var J = Ui(g);
              if (null !== J) {
                0 === (J.flags & 65536) && (J.flags |= 256);
                Vi(J, g, h, f, b);
                Jg(Ji(k, h));
                break a;
              }
            }
            f = k = Ji(k, h);
            4 !== T && (T = 2);
            null === sk ? sk = [f] : sk.push(f);
            f = g;
            do {
              switch (f.tag) {
                case 3:
                  f.flags |= 65536;
                  b &= -b;
                  f.lanes |= b;
                  var x = Ni(f, k, b);
                  ph(f, x);
                  break a;
                case 1:
                  h = k;
                  var w = f.type, u = f.stateNode;
                  if (0 === (f.flags & 128) && ("function" === typeof w.getDerivedStateFromError || null !== u && "function" === typeof u.componentDidCatch && (null === Ri || !Ri.has(u)))) {
                    f.flags |= 65536;
                    b &= -b;
                    f.lanes |= b;
                    var F = Qi(f, h, b);
                    ph(f, F);
                    break a;
                  }
              }
              f = f.return;
            } while (null !== f);
          }
          Sk(c);
        } catch (na) {
          b = na;
          Y === c && null !== c && (Y = c = c.return);
          continue;
        }
        break;
      } while (1);
    }
    function Jk() {
      var a = mk.current;
      mk.current = Rh;
      return null === a ? Rh : a;
    }
    function tj() {
      if (0 === T || 3 === T || 2 === T) T = 4;
      null === Q || 0 === (rh & 268435455) && 0 === (qk & 268435455) || Ck(Q, Z);
    }
    function Ik(a, b) {
      var c = K;
      K |= 2;
      var d = Jk();
      if (Q !== a || Z !== b) uk = null, Kk(a, b);
      do
        try {
          Tk();
          break;
        } catch (e) {
          Mk(a, e);
        }
      while (1);
      $g();
      K = c;
      mk.current = d;
      if (null !== Y) throw Error(p(261));
      Q = null;
      Z = 0;
      return T;
    }
    function Tk() {
      for (; null !== Y; ) Uk(Y);
    }
    function Lk() {
      for (; null !== Y && !cc(); ) Uk(Y);
    }
    function Uk(a) {
      var b = Vk(a.alternate, a, fj);
      a.memoizedProps = a.pendingProps;
      null === b ? Sk(a) : Y = b;
      nk.current = null;
    }
    function Sk(a) {
      var b = a;
      do {
        var c = b.alternate;
        a = b.return;
        if (0 === (b.flags & 32768)) {
          if (c = Ej(c, b, fj), null !== c) {
            Y = c;
            return;
          }
        } else {
          c = Ij(c, b);
          if (null !== c) {
            c.flags &= 32767;
            Y = c;
            return;
          }
          if (null !== a) a.flags |= 32768, a.subtreeFlags = 0, a.deletions = null;
          else {
            T = 6;
            Y = null;
            return;
          }
        }
        b = b.sibling;
        if (null !== b) {
          Y = b;
          return;
        }
        Y = b = a;
      } while (null !== b);
      0 === T && (T = 5);
    }
    function Pk(a, b, c) {
      var d = C, e = ok.transition;
      try {
        ok.transition = null, C = 1, Wk(a, b, c, d);
      } finally {
        ok.transition = e, C = d;
      }
      return null;
    }
    function Wk(a, b, c, d) {
      do
        Hk();
      while (null !== wk);
      if (0 !== (K & 6)) throw Error(p(327));
      c = a.finishedWork;
      var e = a.finishedLanes;
      if (null === c) return null;
      a.finishedWork = null;
      a.finishedLanes = 0;
      if (c === a.current) throw Error(p(177));
      a.callbackNode = null;
      a.callbackPriority = 0;
      var f = c.lanes | c.childLanes;
      Bc(a, f);
      a === Q && (Y = Q = null, Z = 0);
      0 === (c.subtreeFlags & 2064) && 0 === (c.flags & 2064) || vk || (vk = true, Fk(hc, function() {
        Hk();
        return null;
      }));
      f = 0 !== (c.flags & 15990);
      if (0 !== (c.subtreeFlags & 15990) || f) {
        f = ok.transition;
        ok.transition = null;
        var g = C;
        C = 1;
        var h = K;
        K |= 4;
        nk.current = null;
        Oj(a, c);
        dk(c, a);
        Oe(Df);
        dd = !!Cf;
        Df = Cf = null;
        a.current = c;
        hk(c);
        dc();
        K = h;
        C = g;
        ok.transition = f;
      } else a.current = c;
      vk && (vk = false, wk = a, xk = e);
      f = a.pendingLanes;
      0 === f && (Ri = null);
      mc(c.stateNode);
      Dk(a, B());
      if (null !== b) for (d = a.onRecoverableError, c = 0; c < b.length; c++) e = b[c], d(e.value, { componentStack: e.stack, digest: e.digest });
      if (Oi) throw Oi = false, a = Pi, Pi = null, a;
      0 !== (xk & 1) && 0 !== a.tag && Hk();
      f = a.pendingLanes;
      0 !== (f & 1) ? a === zk ? yk++ : (yk = 0, zk = a) : yk = 0;
      jg();
      return null;
    }
    function Hk() {
      if (null !== wk) {
        var a = Dc(xk), b = ok.transition, c = C;
        try {
          ok.transition = null;
          C = 16 > a ? 16 : a;
          if (null === wk) var d = false;
          else {
            a = wk;
            wk = null;
            xk = 0;
            if (0 !== (K & 6)) throw Error(p(331));
            var e = K;
            K |= 4;
            for (V = a.current; null !== V; ) {
              var f = V, g = f.child;
              if (0 !== (V.flags & 16)) {
                var h = f.deletions;
                if (null !== h) {
                  for (var k = 0; k < h.length; k++) {
                    var l = h[k];
                    for (V = l; null !== V; ) {
                      var m = V;
                      switch (m.tag) {
                        case 0:
                        case 11:
                        case 15:
                          Pj(8, m, f);
                      }
                      var q = m.child;
                      if (null !== q) q.return = m, V = q;
                      else for (; null !== V; ) {
                        m = V;
                        var r2 = m.sibling, y = m.return;
                        Sj(m);
                        if (m === l) {
                          V = null;
                          break;
                        }
                        if (null !== r2) {
                          r2.return = y;
                          V = r2;
                          break;
                        }
                        V = y;
                      }
                    }
                  }
                  var n = f.alternate;
                  if (null !== n) {
                    var t2 = n.child;
                    if (null !== t2) {
                      n.child = null;
                      do {
                        var J = t2.sibling;
                        t2.sibling = null;
                        t2 = J;
                      } while (null !== t2);
                    }
                  }
                  V = f;
                }
              }
              if (0 !== (f.subtreeFlags & 2064) && null !== g) g.return = f, V = g;
              else b: for (; null !== V; ) {
                f = V;
                if (0 !== (f.flags & 2048)) switch (f.tag) {
                  case 0:
                  case 11:
                  case 15:
                    Pj(9, f, f.return);
                }
                var x = f.sibling;
                if (null !== x) {
                  x.return = f.return;
                  V = x;
                  break b;
                }
                V = f.return;
              }
            }
            var w = a.current;
            for (V = w; null !== V; ) {
              g = V;
              var u = g.child;
              if (0 !== (g.subtreeFlags & 2064) && null !== u) u.return = g, V = u;
              else b: for (g = w; null !== V; ) {
                h = V;
                if (0 !== (h.flags & 2048)) try {
                  switch (h.tag) {
                    case 0:
                    case 11:
                    case 15:
                      Qj(9, h);
                  }
                } catch (na) {
                  W(h, h.return, na);
                }
                if (h === g) {
                  V = null;
                  break b;
                }
                var F = h.sibling;
                if (null !== F) {
                  F.return = h.return;
                  V = F;
                  break b;
                }
                V = h.return;
              }
            }
            K = e;
            jg();
            if (lc && "function" === typeof lc.onPostCommitFiberRoot) try {
              lc.onPostCommitFiberRoot(kc, a);
            } catch (na) {
            }
            d = true;
          }
          return d;
        } finally {
          C = c, ok.transition = b;
        }
      }
      return false;
    }
    function Xk(a, b, c) {
      b = Ji(c, b);
      b = Ni(a, b, 1);
      a = nh(a, b, 1);
      b = R();
      null !== a && (Ac(a, 1, b), Dk(a, b));
    }
    function W(a, b, c) {
      if (3 === a.tag) Xk(a, a, c);
      else for (; null !== b; ) {
        if (3 === b.tag) {
          Xk(b, a, c);
          break;
        } else if (1 === b.tag) {
          var d = b.stateNode;
          if ("function" === typeof b.type.getDerivedStateFromError || "function" === typeof d.componentDidCatch && (null === Ri || !Ri.has(d))) {
            a = Ji(c, a);
            a = Qi(b, a, 1);
            b = nh(b, a, 1);
            a = R();
            null !== b && (Ac(b, 1, a), Dk(b, a));
            break;
          }
        }
        b = b.return;
      }
    }
    function Ti(a, b, c) {
      var d = a.pingCache;
      null !== d && d.delete(b);
      b = R();
      a.pingedLanes |= a.suspendedLanes & c;
      Q === a && (Z & c) === c && (4 === T || 3 === T && (Z & 130023424) === Z && 500 > B() - fk ? Kk(a, 0) : rk |= c);
      Dk(a, b);
    }
    function Yk(a, b) {
      0 === b && (0 === (a.mode & 1) ? b = 1 : (b = sc, sc <<= 1, 0 === (sc & 130023424) && (sc = 4194304)));
      var c = R();
      a = ih(a, b);
      null !== a && (Ac(a, b, c), Dk(a, c));
    }
    function uj(a) {
      var b = a.memoizedState, c = 0;
      null !== b && (c = b.retryLane);
      Yk(a, c);
    }
    function bk(a, b) {
      var c = 0;
      switch (a.tag) {
        case 13:
          var d = a.stateNode;
          var e = a.memoizedState;
          null !== e && (c = e.retryLane);
          break;
        case 19:
          d = a.stateNode;
          break;
        default:
          throw Error(p(314));
      }
      null !== d && d.delete(b);
      Yk(a, c);
    }
    var Vk;
    Vk = function(a, b, c) {
      if (null !== a) if (a.memoizedProps !== b.pendingProps || Wf.current) dh = true;
      else {
        if (0 === (a.lanes & c) && 0 === (b.flags & 128)) return dh = false, yj(a, b, c);
        dh = 0 !== (a.flags & 131072) ? true : false;
      }
      else dh = false, I && 0 !== (b.flags & 1048576) && ug(b, ng, b.index);
      b.lanes = 0;
      switch (b.tag) {
        case 2:
          var d = b.type;
          ij(a, b);
          a = b.pendingProps;
          var e = Yf(b, H.current);
          ch(b, c);
          e = Nh(null, b, d, a, e, c);
          var f = Sh();
          b.flags |= 1;
          "object" === typeof e && null !== e && "function" === typeof e.render && void 0 === e.$$typeof ? (b.tag = 1, b.memoizedState = null, b.updateQueue = null, Zf(d) ? (f = true, cg(b)) : f = false, b.memoizedState = null !== e.state && void 0 !== e.state ? e.state : null, kh(b), e.updater = Ei, b.stateNode = e, e._reactInternals = b, Ii(b, d, a, c), b = jj(null, b, d, true, f, c)) : (b.tag = 0, I && f && vg(b), Xi(null, b, e, c), b = b.child);
          return b;
        case 16:
          d = b.elementType;
          a: {
            ij(a, b);
            a = b.pendingProps;
            e = d._init;
            d = e(d._payload);
            b.type = d;
            e = b.tag = Zk(d);
            a = Ci(d, a);
            switch (e) {
              case 0:
                b = cj(null, b, d, a, c);
                break a;
              case 1:
                b = hj(null, b, d, a, c);
                break a;
              case 11:
                b = Yi(null, b, d, a, c);
                break a;
              case 14:
                b = $i(null, b, d, Ci(d.type, a), c);
                break a;
            }
            throw Error(p(
              306,
              d,
              ""
            ));
          }
          return b;
        case 0:
          return d = b.type, e = b.pendingProps, e = b.elementType === d ? e : Ci(d, e), cj(a, b, d, e, c);
        case 1:
          return d = b.type, e = b.pendingProps, e = b.elementType === d ? e : Ci(d, e), hj(a, b, d, e, c);
        case 3:
          a: {
            kj(b);
            if (null === a) throw Error(p(387));
            d = b.pendingProps;
            f = b.memoizedState;
            e = f.element;
            lh(a, b);
            qh(b, d, null, c);
            var g = b.memoizedState;
            d = g.element;
            if (f.isDehydrated) if (f = { element: d, isDehydrated: false, cache: g.cache, pendingSuspenseBoundaries: g.pendingSuspenseBoundaries, transitions: g.transitions }, b.updateQueue.baseState = f, b.memoizedState = f, b.flags & 256) {
              e = Ji(Error(p(423)), b);
              b = lj(a, b, d, c, e);
              break a;
            } else if (d !== e) {
              e = Ji(Error(p(424)), b);
              b = lj(a, b, d, c, e);
              break a;
            } else for (yg = Lf(b.stateNode.containerInfo.firstChild), xg = b, I = true, zg = null, c = Vg(b, null, d, c), b.child = c; c; ) c.flags = c.flags & -3 | 4096, c = c.sibling;
            else {
              Ig();
              if (d === e) {
                b = Zi(a, b, c);
                break a;
              }
              Xi(a, b, d, c);
            }
            b = b.child;
          }
          return b;
        case 5:
          return Ah(b), null === a && Eg(b), d = b.type, e = b.pendingProps, f = null !== a ? a.memoizedProps : null, g = e.children, Ef(d, e) ? g = null : null !== f && Ef(d, f) && (b.flags |= 32), gj(a, b), Xi(a, b, g, c), b.child;
        case 6:
          return null === a && Eg(b), null;
        case 13:
          return oj(a, b, c);
        case 4:
          return yh(b, b.stateNode.containerInfo), d = b.pendingProps, null === a ? b.child = Ug(b, null, d, c) : Xi(a, b, d, c), b.child;
        case 11:
          return d = b.type, e = b.pendingProps, e = b.elementType === d ? e : Ci(d, e), Yi(a, b, d, e, c);
        case 7:
          return Xi(a, b, b.pendingProps, c), b.child;
        case 8:
          return Xi(a, b, b.pendingProps.children, c), b.child;
        case 12:
          return Xi(a, b, b.pendingProps.children, c), b.child;
        case 10:
          a: {
            d = b.type._context;
            e = b.pendingProps;
            f = b.memoizedProps;
            g = e.value;
            G(Wg, d._currentValue);
            d._currentValue = g;
            if (null !== f) if (He(f.value, g)) {
              if (f.children === e.children && !Wf.current) {
                b = Zi(a, b, c);
                break a;
              }
            } else for (f = b.child, null !== f && (f.return = b); null !== f; ) {
              var h = f.dependencies;
              if (null !== h) {
                g = f.child;
                for (var k = h.firstContext; null !== k; ) {
                  if (k.context === d) {
                    if (1 === f.tag) {
                      k = mh(-1, c & -c);
                      k.tag = 2;
                      var l = f.updateQueue;
                      if (null !== l) {
                        l = l.shared;
                        var m = l.pending;
                        null === m ? k.next = k : (k.next = m.next, m.next = k);
                        l.pending = k;
                      }
                    }
                    f.lanes |= c;
                    k = f.alternate;
                    null !== k && (k.lanes |= c);
                    bh(
                      f.return,
                      c,
                      b
                    );
                    h.lanes |= c;
                    break;
                  }
                  k = k.next;
                }
              } else if (10 === f.tag) g = f.type === b.type ? null : f.child;
              else if (18 === f.tag) {
                g = f.return;
                if (null === g) throw Error(p(341));
                g.lanes |= c;
                h = g.alternate;
                null !== h && (h.lanes |= c);
                bh(g, c, b);
                g = f.sibling;
              } else g = f.child;
              if (null !== g) g.return = f;
              else for (g = f; null !== g; ) {
                if (g === b) {
                  g = null;
                  break;
                }
                f = g.sibling;
                if (null !== f) {
                  f.return = g.return;
                  g = f;
                  break;
                }
                g = g.return;
              }
              f = g;
            }
            Xi(a, b, e.children, c);
            b = b.child;
          }
          return b;
        case 9:
          return e = b.type, d = b.pendingProps.children, ch(b, c), e = eh(e), d = d(e), b.flags |= 1, Xi(a, b, d, c), b.child;
        case 14:
          return d = b.type, e = Ci(d, b.pendingProps), e = Ci(d.type, e), $i(a, b, d, e, c);
        case 15:
          return bj(a, b, b.type, b.pendingProps, c);
        case 17:
          return d = b.type, e = b.pendingProps, e = b.elementType === d ? e : Ci(d, e), ij(a, b), b.tag = 1, Zf(d) ? (a = true, cg(b)) : a = false, ch(b, c), Gi(b, d, e), Ii(b, d, e, c), jj(null, b, d, true, a, c);
        case 19:
          return xj(a, b, c);
        case 22:
          return dj(a, b, c);
      }
      throw Error(p(156, b.tag));
    };
    function Fk(a, b) {
      return ac(a, b);
    }
    function $k(a, b, c, d) {
      this.tag = a;
      this.key = c;
      this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null;
      this.index = 0;
      this.ref = null;
      this.pendingProps = b;
      this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null;
      this.mode = d;
      this.subtreeFlags = this.flags = 0;
      this.deletions = null;
      this.childLanes = this.lanes = 0;
      this.alternate = null;
    }
    function Bg(a, b, c, d) {
      return new $k(a, b, c, d);
    }
    function aj(a) {
      a = a.prototype;
      return !(!a || !a.isReactComponent);
    }
    function Zk(a) {
      if ("function" === typeof a) return aj(a) ? 1 : 0;
      if (void 0 !== a && null !== a) {
        a = a.$$typeof;
        if (a === Da) return 11;
        if (a === Ga) return 14;
      }
      return 2;
    }
    function Pg(a, b) {
      var c = a.alternate;
      null === c ? (c = Bg(a.tag, b, a.key, a.mode), c.elementType = a.elementType, c.type = a.type, c.stateNode = a.stateNode, c.alternate = a, a.alternate = c) : (c.pendingProps = b, c.type = a.type, c.flags = 0, c.subtreeFlags = 0, c.deletions = null);
      c.flags = a.flags & 14680064;
      c.childLanes = a.childLanes;
      c.lanes = a.lanes;
      c.child = a.child;
      c.memoizedProps = a.memoizedProps;
      c.memoizedState = a.memoizedState;
      c.updateQueue = a.updateQueue;
      b = a.dependencies;
      c.dependencies = null === b ? null : { lanes: b.lanes, firstContext: b.firstContext };
      c.sibling = a.sibling;
      c.index = a.index;
      c.ref = a.ref;
      return c;
    }
    function Rg(a, b, c, d, e, f) {
      var g = 2;
      d = a;
      if ("function" === typeof a) aj(a) && (g = 1);
      else if ("string" === typeof a) g = 5;
      else a: switch (a) {
        case ya:
          return Tg(c.children, e, f, b);
        case za:
          g = 8;
          e |= 8;
          break;
        case Aa:
          return a = Bg(12, c, b, e | 2), a.elementType = Aa, a.lanes = f, a;
        case Ea:
          return a = Bg(13, c, b, e), a.elementType = Ea, a.lanes = f, a;
        case Fa:
          return a = Bg(19, c, b, e), a.elementType = Fa, a.lanes = f, a;
        case Ia:
          return pj(c, e, f, b);
        default:
          if ("object" === typeof a && null !== a) switch (a.$$typeof) {
            case Ba:
              g = 10;
              break a;
            case Ca:
              g = 9;
              break a;
            case Da:
              g = 11;
              break a;
            case Ga:
              g = 14;
              break a;
            case Ha:
              g = 16;
              d = null;
              break a;
          }
          throw Error(p(130, null == a ? a : typeof a, ""));
      }
      b = Bg(g, c, b, e);
      b.elementType = a;
      b.type = d;
      b.lanes = f;
      return b;
    }
    function Tg(a, b, c, d) {
      a = Bg(7, a, d, b);
      a.lanes = c;
      return a;
    }
    function pj(a, b, c, d) {
      a = Bg(22, a, d, b);
      a.elementType = Ia;
      a.lanes = c;
      a.stateNode = { isHidden: false };
      return a;
    }
    function Qg(a, b, c) {
      a = Bg(6, a, null, b);
      a.lanes = c;
      return a;
    }
    function Sg(a, b, c) {
      b = Bg(4, null !== a.children ? a.children : [], a.key, b);
      b.lanes = c;
      b.stateNode = { containerInfo: a.containerInfo, pendingChildren: null, implementation: a.implementation };
      return b;
    }
    function al(a, b, c, d, e) {
      this.tag = b;
      this.containerInfo = a;
      this.finishedWork = this.pingCache = this.current = this.pendingChildren = null;
      this.timeoutHandle = -1;
      this.callbackNode = this.pendingContext = this.context = null;
      this.callbackPriority = 0;
      this.eventTimes = zc(0);
      this.expirationTimes = zc(-1);
      this.entangledLanes = this.finishedLanes = this.mutableReadLanes = this.expiredLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0;
      this.entanglements = zc(0);
      this.identifierPrefix = d;
      this.onRecoverableError = e;
      this.mutableSourceEagerHydrationData = null;
    }
    function bl(a, b, c, d, e, f, g, h, k) {
      a = new al(a, b, c, h, k);
      1 === b ? (b = 1, true === f && (b |= 8)) : b = 0;
      f = Bg(3, null, null, b);
      a.current = f;
      f.stateNode = a;
      f.memoizedState = { element: d, isDehydrated: c, cache: null, transitions: null, pendingSuspenseBoundaries: null };
      kh(f);
      return a;
    }
    function cl(a, b, c) {
      var d = 3 < arguments.length && void 0 !== arguments[3] ? arguments[3] : null;
      return { $$typeof: wa, key: null == d ? null : "" + d, children: a, containerInfo: b, implementation: c };
    }
    function dl(a) {
      if (!a) return Vf;
      a = a._reactInternals;
      a: {
        if (Vb(a) !== a || 1 !== a.tag) throw Error(p(170));
        var b = a;
        do {
          switch (b.tag) {
            case 3:
              b = b.stateNode.context;
              break a;
            case 1:
              if (Zf(b.type)) {
                b = b.stateNode.__reactInternalMemoizedMergedChildContext;
                break a;
              }
          }
          b = b.return;
        } while (null !== b);
        throw Error(p(171));
      }
      if (1 === a.tag) {
        var c = a.type;
        if (Zf(c)) return bg(a, c, b);
      }
      return b;
    }
    function el(a, b, c, d, e, f, g, h, k) {
      a = bl(c, d, true, a, e, f, g, h, k);
      a.context = dl(null);
      c = a.current;
      d = R();
      e = yi(c);
      f = mh(d, e);
      f.callback = void 0 !== b && null !== b ? b : null;
      nh(c, f, e);
      a.current.lanes = e;
      Ac(a, e, d);
      Dk(a, d);
      return a;
    }
    function fl(a, b, c, d) {
      var e = b.current, f = R(), g = yi(e);
      c = dl(c);
      null === b.context ? b.context = c : b.pendingContext = c;
      b = mh(f, g);
      b.payload = { element: a };
      d = void 0 === d ? null : d;
      null !== d && (b.callback = d);
      a = nh(e, b, g);
      null !== a && (gi(a, e, g, f), oh(a, e, g));
      return g;
    }
    function gl(a) {
      a = a.current;
      if (!a.child) return null;
      switch (a.child.tag) {
        case 5:
          return a.child.stateNode;
        default:
          return a.child.stateNode;
      }
    }
    function hl(a, b) {
      a = a.memoizedState;
      if (null !== a && null !== a.dehydrated) {
        var c = a.retryLane;
        a.retryLane = 0 !== c && c < b ? c : b;
      }
    }
    function il(a, b) {
      hl(a, b);
      (a = a.alternate) && hl(a, b);
    }
    function jl() {
      return null;
    }
    var kl = "function" === typeof reportError ? reportError : function(a) {
      console.error(a);
    };
    function ll(a) {
      this._internalRoot = a;
    }
    ml.prototype.render = ll.prototype.render = function(a) {
      var b = this._internalRoot;
      if (null === b) throw Error(p(409));
      fl(a, b, null, null);
    };
    ml.prototype.unmount = ll.prototype.unmount = function() {
      var a = this._internalRoot;
      if (null !== a) {
        this._internalRoot = null;
        var b = a.containerInfo;
        Rk(function() {
          fl(null, a, null, null);
        });
        b[uf] = null;
      }
    };
    function ml(a) {
      this._internalRoot = a;
    }
    ml.prototype.unstable_scheduleHydration = function(a) {
      if (a) {
        var b = Hc();
        a = { blockedOn: null, target: a, priority: b };
        for (var c = 0; c < Qc.length && 0 !== b && b < Qc[c].priority; c++) ;
        Qc.splice(c, 0, a);
        0 === c && Vc(a);
      }
    };
    function nl(a) {
      return !(!a || 1 !== a.nodeType && 9 !== a.nodeType && 11 !== a.nodeType);
    }
    function ol(a) {
      return !(!a || 1 !== a.nodeType && 9 !== a.nodeType && 11 !== a.nodeType && (8 !== a.nodeType || " react-mount-point-unstable " !== a.nodeValue));
    }
    function pl() {
    }
    function ql(a, b, c, d, e) {
      if (e) {
        if ("function" === typeof d) {
          var f = d;
          d = function() {
            var a2 = gl(g);
            f.call(a2);
          };
        }
        var g = el(b, d, a, 0, null, false, false, "", pl);
        a._reactRootContainer = g;
        a[uf] = g.current;
        sf(8 === a.nodeType ? a.parentNode : a);
        Rk();
        return g;
      }
      for (; e = a.lastChild; ) a.removeChild(e);
      if ("function" === typeof d) {
        var h = d;
        d = function() {
          var a2 = gl(k);
          h.call(a2);
        };
      }
      var k = bl(a, 0, false, null, null, false, false, "", pl);
      a._reactRootContainer = k;
      a[uf] = k.current;
      sf(8 === a.nodeType ? a.parentNode : a);
      Rk(function() {
        fl(b, k, c, d);
      });
      return k;
    }
    function rl(a, b, c, d, e) {
      var f = c._reactRootContainer;
      if (f) {
        var g = f;
        if ("function" === typeof e) {
          var h = e;
          e = function() {
            var a2 = gl(g);
            h.call(a2);
          };
        }
        fl(b, g, a, e);
      } else g = ql(c, b, a, e, d);
      return gl(g);
    }
    Ec = function(a) {
      switch (a.tag) {
        case 3:
          var b = a.stateNode;
          if (b.current.memoizedState.isDehydrated) {
            var c = tc(b.pendingLanes);
            0 !== c && (Cc(b, c | 1), Dk(b, B()), 0 === (K & 6) && (Gj = B() + 500, jg()));
          }
          break;
        case 13:
          Rk(function() {
            var b2 = ih(a, 1);
            if (null !== b2) {
              var c2 = R();
              gi(b2, a, 1, c2);
            }
          }), il(a, 1);
      }
    };
    Fc = function(a) {
      if (13 === a.tag) {
        var b = ih(a, 134217728);
        if (null !== b) {
          var c = R();
          gi(b, a, 134217728, c);
        }
        il(a, 134217728);
      }
    };
    Gc = function(a) {
      if (13 === a.tag) {
        var b = yi(a), c = ih(a, b);
        if (null !== c) {
          var d = R();
          gi(c, a, b, d);
        }
        il(a, b);
      }
    };
    Hc = function() {
      return C;
    };
    Ic = function(a, b) {
      var c = C;
      try {
        return C = a, b();
      } finally {
        C = c;
      }
    };
    yb = function(a, b, c) {
      switch (b) {
        case "input":
          bb(a, c);
          b = c.name;
          if ("radio" === c.type && null != b) {
            for (c = a; c.parentNode; ) c = c.parentNode;
            c = c.querySelectorAll("input[name=" + JSON.stringify("" + b) + '][type="radio"]');
            for (b = 0; b < c.length; b++) {
              var d = c[b];
              if (d !== a && d.form === a.form) {
                var e = Db(d);
                if (!e) throw Error(p(90));
                Wa(d);
                bb(d, e);
              }
            }
          }
          break;
        case "textarea":
          ib(a, c);
          break;
        case "select":
          b = c.value, null != b && fb(a, !!c.multiple, b, false);
      }
    };
    Gb = Qk;
    Hb = Rk;
    var sl = { usingClientEntryPoint: false, Events: [Cb, ue, Db, Eb, Fb, Qk] }, tl = { findFiberByHostInstance: Wc, bundleType: 0, version: "18.3.1", rendererPackageName: "react-dom" };
    var ul = { bundleType: tl.bundleType, version: tl.version, rendererPackageName: tl.rendererPackageName, rendererConfig: tl.rendererConfig, overrideHookState: null, overrideHookStateDeletePath: null, overrideHookStateRenamePath: null, overrideProps: null, overridePropsDeletePath: null, overridePropsRenamePath: null, setErrorHandler: null, setSuspenseHandler: null, scheduleUpdate: null, currentDispatcherRef: ua.ReactCurrentDispatcher, findHostInstanceByFiber: function(a) {
      a = Zb(a);
      return null === a ? null : a.stateNode;
    }, findFiberByHostInstance: tl.findFiberByHostInstance || jl, findHostInstancesForRefresh: null, scheduleRefresh: null, scheduleRoot: null, setRefreshHandler: null, getCurrentFiber: null, reconcilerVersion: "18.3.1-next-f1338f8080-20240426" };
    if ("undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__) {
      var vl = __REACT_DEVTOOLS_GLOBAL_HOOK__;
      if (!vl.isDisabled && vl.supportsFiber) try {
        kc = vl.inject(ul), lc = vl;
      } catch (a) {
      }
    }
    reactDom_production_min.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = sl;
    reactDom_production_min.createPortal = function(a, b) {
      var c = 2 < arguments.length && void 0 !== arguments[2] ? arguments[2] : null;
      if (!nl(b)) throw Error(p(200));
      return cl(a, b, null, c);
    };
    reactDom_production_min.createRoot = function(a, b) {
      if (!nl(a)) throw Error(p(299));
      var c = false, d = "", e = kl;
      null !== b && void 0 !== b && (true === b.unstable_strictMode && (c = true), void 0 !== b.identifierPrefix && (d = b.identifierPrefix), void 0 !== b.onRecoverableError && (e = b.onRecoverableError));
      b = bl(a, 1, false, null, null, c, false, d, e);
      a[uf] = b.current;
      sf(8 === a.nodeType ? a.parentNode : a);
      return new ll(b);
    };
    reactDom_production_min.findDOMNode = function(a) {
      if (null == a) return null;
      if (1 === a.nodeType) return a;
      var b = a._reactInternals;
      if (void 0 === b) {
        if ("function" === typeof a.render) throw Error(p(188));
        a = Object.keys(a).join(",");
        throw Error(p(268, a));
      }
      a = Zb(b);
      a = null === a ? null : a.stateNode;
      return a;
    };
    reactDom_production_min.flushSync = function(a) {
      return Rk(a);
    };
    reactDom_production_min.hydrate = function(a, b, c) {
      if (!ol(b)) throw Error(p(200));
      return rl(null, a, b, true, c);
    };
    reactDom_production_min.hydrateRoot = function(a, b, c) {
      if (!nl(a)) throw Error(p(405));
      var d = null != c && c.hydratedSources || null, e = false, f = "", g = kl;
      null !== c && void 0 !== c && (true === c.unstable_strictMode && (e = true), void 0 !== c.identifierPrefix && (f = c.identifierPrefix), void 0 !== c.onRecoverableError && (g = c.onRecoverableError));
      b = el(b, null, a, 1, null != c ? c : null, e, false, f, g);
      a[uf] = b.current;
      sf(a);
      if (d) for (a = 0; a < d.length; a++) c = d[a], e = c._getVersion, e = e(c._source), null == b.mutableSourceEagerHydrationData ? b.mutableSourceEagerHydrationData = [c, e] : b.mutableSourceEagerHydrationData.push(
        c,
        e
      );
      return new ml(b);
    };
    reactDom_production_min.render = function(a, b, c) {
      if (!ol(b)) throw Error(p(200));
      return rl(null, a, b, false, c);
    };
    reactDom_production_min.unmountComponentAtNode = function(a) {
      if (!ol(a)) throw Error(p(40));
      return a._reactRootContainer ? (Rk(function() {
        rl(null, null, a, false, function() {
          a._reactRootContainer = null;
          a[uf] = null;
        });
      }), true) : false;
    };
    reactDom_production_min.unstable_batchedUpdates = Qk;
    reactDom_production_min.unstable_renderSubtreeIntoContainer = function(a, b, c, d) {
      if (!ol(c)) throw Error(p(200));
      if (null == a || void 0 === a._reactInternals) throw Error(p(38));
      return rl(a, b, c, false, d);
    };
    reactDom_production_min.version = "18.3.1-next-f1338f8080-20240426";
    return reactDom_production_min;
  }
  var hasRequiredReactDom;
  function requireReactDom() {
    if (hasRequiredReactDom) return reactDom.exports;
    hasRequiredReactDom = 1;
    function checkDCE() {
      if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ === "undefined" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE !== "function") {
        return;
      }
      try {
        __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(checkDCE);
      } catch (err) {
        console.error(err);
      }
    }
    {
      checkDCE();
      reactDom.exports = requireReactDom_production_min();
    }
    return reactDom.exports;
  }
  var hasRequiredClient;
  function requireClient() {
    if (hasRequiredClient) return client;
    hasRequiredClient = 1;
    var m = requireReactDom();
    {
      client.createRoot = m.createRoot;
      client.hydrateRoot = m.hydrateRoot;
    }
    return client;
  }
  var clientExports = requireClient();
  const QueryClientContext = reactExports.createContext(void 0);
  const useQueryClient = (queryClient) => {
    const client2 = reactExports.useContext(QueryClientContext);
    if (!client2) throw new Error("No QueryClient set, use QueryClientProvider to set one");
    return client2;
  };
  const QueryClientProvider = ({ client: client2, children }) => {
    reactExports.useEffect(() => {
      client2.mount();
      return () => {
        client2.unmount();
      };
    }, [client2]);
    return /* @__PURE__ */ jsxRuntimeExports.jsx(QueryClientContext.Provider, {
      value: client2,
      children
    });
  };
  const defaultTimeoutProvider = {
    setTimeout: (callback, delay) => setTimeout(callback, delay),
    clearTimeout: (timeoutId) => clearTimeout(timeoutId),
    setInterval: (callback, delay) => setInterval(callback, delay),
    clearInterval: (intervalId) => clearInterval(intervalId)
  };
  var TimeoutManager = (_a = class {
    constructor() {
      __privateAdd(this, _provider, defaultTimeoutProvider);
      __privateAdd(this, _providerCalled, false);
    }
    /**
    * `setTimeoutProvider` can be used to set a custom implementation of the
    * `setTimeout`, `clearTimeout`, `setInterval`, `clearInterval` functions,
    * called a `TimeoutProvider`.
    *
    * This may be useful if you notice event loop performance issues with
    * thousands of queries. A custom TimeoutProvider could also support timer
    * delays longer than the global `setTimeout` maximum delay value of about
    * 24 days.
    *
    * It is important to call `setTimeoutProvider` before creating a
    * QueryClient or queries, so that the same provider is used consistently
    * for all timers in the application, since different TimeoutProviders
    * cannot cancel each others' timers.
    * @param provider - The `TimeoutProvider` to use for all timers from now on.
    * @example
    * ```ts
    * import { timeoutManager, QueryClient } from '@tanstack/query-core'
    * import { CustomTimeoutProvider } from './CustomTimeoutProvider'
    *
    * timeoutManager.setTimeoutProvider(new CustomTimeoutProvider())
    *
    * export const queryClient = new QueryClient()
    * ```
    */
    setTimeoutProvider(provider) {
      __privateSet(this, _provider, provider);
    }
    /**
    * `setTimeout` schedules a callback to run after approximately `delay`
    * milliseconds, like the global `setTimeout` function. The callback can be
    * canceled with `clearTimeout`.
    *
    * It returns a timer ID, which may be a number or an object that can be
    * coerced to a number via `Symbol.toPrimitive`.
    * @param callback - The function to call when the timeout elapses.
    * @param delay - The time to wait before calling `callback`, in milliseconds.
    * @returns The timer ID, to pass to {@link TimeoutManager#clearTimeout}.
    * @example
    * ```ts
    * import { timeoutManager } from '@tanstack/query-core'
    *
    * const timeoutId = timeoutManager.setTimeout(
    *   () => console.log('ran at:', new Date()),
    *   1000,
    * )
    *
    * const timeoutIdNumber: number = Number(timeoutId)
    * ```
    */
    setTimeout(callback, delay) {
      return __privateGet(this, _provider).setTimeout(callback, delay);
    }
    /**
    * `clearTimeout` cancels a timeout callback scheduled with `setTimeout`,
    * like the global `clearTimeout` function. It should be called with a
    * timer ID returned by `setTimeout`.
    * @param timeoutId - The timer ID returned by `setTimeout`, or `undefined`.
    * @example
    * ```ts
    * import { timeoutManager } from '@tanstack/query-core'
    *
    * const timeoutId = timeoutManager.setTimeout(
    *   () => console.log('ran at:', new Date()),
    *   1000,
    * )
    *
    * timeoutManager.clearTimeout(timeoutId)
    * ```
    */
    clearTimeout(timeoutId) {
      __privateGet(this, _provider).clearTimeout(timeoutId);
    }
    /**
    * `setInterval` schedules a callback to be called approximately every
    * `delay` milliseconds, like the global `setInterval` function.
    *
    * Like `setTimeout`, it returns a timer ID, which may be a number or an
    * object that can be coerced to a number via `Symbol.toPrimitive`.
    * @param callback - The function to call on every interval.
    * @param delay - The time between calls, in milliseconds.
    * @returns The timer ID, to pass to {@link TimeoutManager#clearInterval}.
    * @example
    * ```ts
    * import { timeoutManager } from '@tanstack/query-core'
    *
    * const intervalId = timeoutManager.setInterval(
    *   () => console.log('ran at:', new Date()),
    *   1000,
    * )
    * ```
    */
    setInterval(callback, delay) {
      return __privateGet(this, _provider).setInterval(callback, delay);
    }
    /**
    * `clearInterval` can be used to cancel an interval, like the global
    * `clearInterval` function. It should be called with an interval ID
    * returned by `setInterval`.
    * @param intervalId - The timer ID returned by `setInterval`, or `undefined`.
    * @example
    * ```ts
    * import { timeoutManager } from '@tanstack/query-core'
    *
    * const intervalId = timeoutManager.setInterval(
    *   () => console.log('ran at:', new Date()),
    *   1000,
    * )
    *
    * timeoutManager.clearInterval(intervalId)
    * ```
    */
    clearInterval(intervalId) {
      __privateGet(this, _provider).clearInterval(intervalId);
    }
  }, _provider = new WeakMap(), _providerCalled = new WeakMap(), _a);
  const timeoutManager = new TimeoutManager();
  function systemSetTimeoutZero(callback) {
    setTimeout(callback, 0);
  }
  const isServer$1 = typeof window === "undefined" || "Deno" in globalThis;
  function noop() {
  }
  function functionalUpdate(updater, input) {
    return typeof updater === "function" ? updater(input) : updater;
  }
  function isValidTimeout(value) {
    return typeof value === "number" && value >= 0 && value !== Infinity;
  }
  function timeUntilStale(updatedAt, staleTime) {
    return Math.max(updatedAt + (staleTime || 0) - Date.now(), 0);
  }
  function resolveQueryValue(value, query) {
    return typeof value === "function" ? value(query) : value;
  }
  function matchQuery(filters2, query) {
    const { type = "all", exact, fetchStatus, predicate, queryKey, stale } = filters2;
    if (queryKey) {
      if (exact) {
        if (query.queryHash !== hashQueryKeyByOptions(queryKey, query.options)) return false;
      } else if (!partialMatchKey(query.queryKey, queryKey)) return false;
    }
    if (type !== "all") {
      const isActive = query.isActive();
      if (type === "active" && !isActive) return false;
      if (type === "inactive" && isActive) return false;
    }
    if (typeof stale === "boolean" && query.isStale() !== stale) return false;
    if (fetchStatus && fetchStatus !== query.state.fetchStatus) return false;
    if (predicate && !predicate(query)) return false;
    return true;
  }
  function matchMutation(filters2, mutation) {
    const { exact, status, predicate, mutationKey } = filters2;
    if (mutationKey) {
      if (!mutation.options.mutationKey) return false;
      if (exact) {
        if (hashKey(mutation.options.mutationKey) !== hashKey(mutationKey)) return false;
      } else if (!partialMatchKey(mutation.options.mutationKey, mutationKey)) return false;
    }
    if (status && mutation.state.status !== status) return false;
    if (predicate && !predicate(mutation)) return false;
    return true;
  }
  function hashQueryKeyByOptions(queryKey, options) {
    return (options?.queryKeyHashFn || hashKey)(queryKey);
  }
  function hashKey(queryKey) {
    return JSON.stringify(queryKey, (_, val) => isPlainObject(val) ? Object.keys(val).sort().reduce((result, key) => {
      result[key] = val[key];
      return result;
    }, {}) : val);
  }
  function partialMatchKey(a, b) {
    if (a === b) return true;
    if (typeof a !== typeof b) return false;
    if (a && b && typeof a === "object" && typeof b === "object") {
      if (Array.isArray(a) && Array.isArray(b)) {
        if (b.length > a.length) return false;
        for (let i = 0; i < b.length; i++) if (!partialMatchKey(a[i], b[i])) return false;
        return true;
      }
      const bKeys = Object.keys(b);
      for (const key of bKeys) if (!partialMatchKey(a[key], b[key])) return false;
      return true;
    }
    return false;
  }
  const hasOwn = Object.prototype.hasOwnProperty;
  function replaceEqualDeep(a, b, depth = 0) {
    if (a === b) return a;
    if (depth > 500) return b;
    const array = isPlainArray(a) && isPlainArray(b);
    if (!array && !(isPlainObject(a) && isPlainObject(b))) return b;
    const aSize = (array ? a : Object.keys(a)).length;
    const bItems = array ? b : Object.keys(b);
    const bSize = bItems.length;
    const copy = array ? new Array(bSize) : {};
    let equalItems = 0;
    for (let i = 0; i < bSize; i++) {
      const key = array ? i : bItems[i];
      const aItem = a[key];
      const bItem = b[key];
      if (aItem === bItem) {
        copy[key] = aItem;
        if (array ? i < aSize : hasOwn.call(a, key)) equalItems++;
        continue;
      }
      if (aItem === null || bItem === null || typeof aItem !== "object" || typeof bItem !== "object") {
        copy[key] = bItem;
        continue;
      }
      const v = replaceEqualDeep(aItem, bItem, depth + 1);
      copy[key] = v;
      if (v === aItem) equalItems++;
    }
    return aSize === bSize && equalItems === aSize ? a : copy;
  }
  function shallowEqualObjects(a, b) {
    if (!b || Object.keys(a).length !== Object.keys(b).length) return false;
    for (const key in a) if (a[key] !== b[key]) return false;
    return true;
  }
  function isPlainArray(value) {
    return Array.isArray(value) && value.length === Object.keys(value).length;
  }
  function isPlainObject(o) {
    if (!hasObjectPrototype(o)) return false;
    const objectPrototype = Object.getPrototypeOf(o);
    const ctor = objectPrototype?.constructor;
    if (ctor === void 0) return true;
    if (typeof ctor !== "function") return false;
    const prot = ctor.prototype;
    if (!hasObjectPrototype(prot)) return false;
    if (!prot.hasOwnProperty("isPrototypeOf")) return false;
    if (objectPrototype !== Object.prototype) return false;
    return true;
  }
  function hasObjectPrototype(o) {
    return Object.prototype.toString.call(o) === "[object Object]";
  }
  function sleep(timeout) {
    return new Promise((resolve) => {
      timeoutManager.setTimeout(resolve, timeout);
    });
  }
  function replaceData(prevData, data, options) {
    if (typeof options.structuralSharing === "function") return options.structuralSharing(prevData, data);
    else if (options.structuralSharing !== false) {
      return replaceEqualDeep(prevData, data);
    }
    return data;
  }
  function addToEnd(items, item, max = 0) {
    const newItems = [...items, item];
    return max && newItems.length > max ? newItems.slice(1) : newItems;
  }
  function addToStart(items, item, max = 0) {
    const newItems = [item, ...items];
    return max && newItems.length > max ? newItems.slice(0, -1) : newItems;
  }
  const skipToken = Symbol();
  function ensureQueryFn(options, fetchOptions) {
    if (!options.queryFn && fetchOptions?.initialPromise) return () => fetchOptions.initialPromise;
    if (!options.queryFn || options.queryFn === skipToken) return () => Promise.reject(/* @__PURE__ */ new Error(`Missing queryFn: '${options.queryHash}'`));
    return options.queryFn;
  }
  function shouldThrowError(throwOnError, params) {
    if (typeof throwOnError === "function") return throwOnError(...params);
    return !!throwOnError;
  }
  function addConsumeAwareSignal(object, getSignal, onCancelled) {
    let consumed = false;
    let signal;
    Object.defineProperty(object, "signal", {
      enumerable: true,
      get: () => {
        signal ?? (signal = getSignal());
        if (consumed) return signal;
        consumed = true;
        if (signal.aborted) onCancelled();
        else signal.addEventListener("abort", onCancelled, { once: true });
        return signal;
      }
    });
    return object;
  }
  let isServerFn = () => isServer$1;
  const isServer = () => isServerFn();
  var Subscribable = class {
    constructor() {
      this.listeners = /* @__PURE__ */ new Set();
      this.subscribe = this.subscribe.bind(this);
    }
    /**
    * Registers a listener to be called on every update this object notifies about. Returns a function
    * that removes the listener again — call it to stop listening. The base class never drops a listener
    * on its own, though some subclasses clear all of theirs in `destroy()`.
    * @param listener - Called on each update, with whatever the subclass passes to its subscribers.
    * @returns A function that removes the listener.
    * @example
    * ```ts
    * const unsubscribe = subscribable.subscribe(() => {
    *   // react to the update
    * })
    *
    * unsubscribe()
    * ```
    */
    subscribe(listener) {
      this.listeners.add(listener);
      this.onSubscribe();
      return () => {
        this.listeners.delete(listener);
        this.onUnsubscribe();
      };
    }
    /**
    * Returns `true` while at least one listener is registered, `false` once they have all unsubscribed.
    * @returns `true` if at least one listener is registered.
    */
    hasListeners() {
      return this.listeners.size > 0;
    }
    /**
    * Called after a listener is added. Does nothing here; subclasses override it, e.g. to start
    * tracking what they observe once the first listener subscribes.
    */
    onSubscribe() {
    }
    /**
    * Called after a listener is removed. Does nothing here; subclasses override it, e.g. to clean up
    * once the last listener unsubscribes.
    */
    onUnsubscribe() {
    }
  };
  var FocusManager = (_b = class extends Subscribable {
    constructor() {
      super();
      __privateAdd(this, _focused);
      __privateAdd(this, _cleanup);
      __privateAdd(this, _setup);
      __privateSet(this, _setup, (onFocus) => {
        if (typeof window !== "undefined" && window.addEventListener) {
          const listener = () => onFocus();
          window.addEventListener("visibilitychange", listener, false);
          return () => {
            window.removeEventListener("visibilitychange", listener);
          };
        }
      });
    }
    onSubscribe() {
      if (!__privateGet(this, _cleanup)) this.setEventListener(__privateGet(this, _setup));
    }
    onUnsubscribe() {
      var _a2;
      if (!this.hasListeners()) {
        (_a2 = __privateGet(this, _cleanup)) == null ? void 0 : _a2.call(this);
        __privateSet(this, _cleanup, void 0);
      }
    }
    /**
    * `setEventListener` can be used to set a custom event listener that will
    * be used to determine the focus state. The provided `setup` function
    * receives a `setFocused` callback: call it with a `boolean` to manually
    * set the focus state, or with no arguments to re-evaluate the current
    * focus state and notify subscribers.
    * @param setup - Receives the `setFocused` callback, registers the event listener, and may return
    * a cleanup function that is called when the listener is replaced or no longer needed.
    * @example
    * ```ts
    * import { focusManager } from '@tanstack/query-core'
    *
    * focusManager.setEventListener((handleFocus) => {
    *   const listener = () => handleFocus()
    *   // Listen to visibilitychange
    *   if (typeof window !== 'undefined' && window.addEventListener) {
    *     window.addEventListener('visibilitychange', listener, false)
    *   }
    *
    *   return () => {
    *     // Be sure to unsubscribe if a new handler is set
    *     window.removeEventListener('visibilitychange', listener)
    *   }
    * })
    * ```
    */
    setEventListener(setup) {
      var _a2;
      __privateSet(this, _setup, setup);
      (_a2 = __privateGet(this, _cleanup)) == null ? void 0 : _a2.call(this);
      __privateSet(this, _cleanup, setup((focused) => {
        if (typeof focused === "boolean") this.setFocused(focused);
        else this.onFocus();
      }));
    }
    /**
    * `setFocused` can be used to manually set the focus state. Set `undefined`
    * to fall back to the default focus check.
    * @param focused - The focus state, or `undefined` to use the default focus check.
    * @example
    * ```ts
    * import { focusManager } from '@tanstack/query-core'
    *
    * // Set focused
    * focusManager.setFocused(true)
    *
    * // Set unfocused
    * focusManager.setFocused(false)
    *
    * // Fallback to the default focus check
    * focusManager.setFocused(undefined)
    * ```
    */
    setFocused(focused) {
      if (__privateGet(this, _focused) !== focused) {
        __privateSet(this, _focused, focused);
        this.onFocus();
      }
    }
    /**
    * `onFocus` notifies all subscribed listeners with the current focus state.
    */
    onFocus() {
      const isFocused = this.isFocused();
      this.listeners.forEach((listener) => {
        listener(isFocused);
      });
    }
    /**
    * `isFocused` can be used to get the current focus state.
    * @returns The focus state set with `setFocused`, or otherwise whether the document is visible.
    */
    isFocused() {
      if (typeof __privateGet(this, _focused) === "boolean") return __privateGet(this, _focused);
      return globalThis.document?.visibilityState !== "hidden";
    }
  }, _focused = new WeakMap(), _cleanup = new WeakMap(), _setup = new WeakMap(), _b);
  const focusManager = new FocusManager();
  const defaultScheduler = systemSetTimeoutZero;
  function createNotifyManager() {
    let queue = [];
    let transactions = 0;
    let notifyFn = (callback) => {
      callback();
    };
    let batchNotifyFn = (callback) => {
      callback();
    };
    let scheduleFn = defaultScheduler;
    const schedule = (callback) => {
      if (transactions) queue.push(callback);
      else scheduleFn(() => {
        notifyFn(callback);
      });
    };
    const flush = () => {
      const originalQueue = queue;
      queue = [];
      if (originalQueue.length) scheduleFn(() => {
        batchNotifyFn(() => {
          originalQueue.forEach((callback) => {
            notifyFn(callback);
          });
        });
      });
    };
    return {
      /**
      * Batches all updates scheduled inside the passed callback.
      * This is mainly used internally to optimize query client updating.
      * Batches can be nested; the queue is only flushed once the outermost `batch` call finishes.
      * The return value of `callback` is passed through.
      * @param callback - The function to run in the batch.
      * @returns The return value of `callback`.
      */
      batch: (callback) => {
        let result;
        transactions++;
        try {
          result = callback();
        } finally {
          transactions--;
          if (!transactions) flush();
        }
        return result;
      },
      /**
      * All calls to the wrapped function will be batched.
      * @param callback - The function to wrap.
      * @returns A function that schedules a call to `callback` with the given arguments.
      */
      batchCalls: (callback) => {
        return (...args) => {
          schedule(() => {
            callback(...args);
          });
        };
      },
      /**
      * Schedules a function to be run on the next batch.
      * By default, the batch is run with a `setTimeout`, but this can be configured via `setScheduler`.
      */
      schedule,
      /**
      * Use this method to set a custom notify function.
      * This can be used to for example wrap notifications with `React.act` while running tests.
      * @param fn - Receives each notification callback and must call it.
      */
      setNotifyFunction: (fn) => {
        notifyFn = fn;
      },
      /**
      * Use this method to set a custom function to batch notifications together into a single tick.
      * Framework adapters use this to plug in their own batching primitive, so that a single query
      * update only triggers one re-render instead of one per subscriber.
      * @param fn - Receives a function that runs a batch of notifications and must call it.
      * @example
      * ```ts
      * import { notifyManager } from '@tanstack/query-core'
      * import { batch } from 'solid-js'
      *
      * notifyManager.setBatchNotifyFunction(batch)
      * ```
      */
      setBatchNotifyFunction: (fn) => {
        batchNotifyFn = fn;
      },
      /**
      * Configures a custom callback that schedules when the next batch runs.
      * The default behavior is `setTimeout(callback, 0)`.
      * @param fn - Receives a callback that runs the next batch, and schedules it.
      * @example
      * ```ts
      * import { notifyManager } from '@tanstack/query-core'
      *
      * // Schedule batches in the next microtask
      * notifyManager.setScheduler(queueMicrotask)
      *
      * // Schedule batches before the next frame is rendered
      * notifyManager.setScheduler(requestAnimationFrame)
      *
      * // Schedule batches some time in the future
      * notifyManager.setScheduler((cb) => setTimeout(cb, 10))
      * ```
      */
      setScheduler: (fn) => {
        scheduleFn = fn;
      }
    };
  }
  const notifyManager = createNotifyManager();
  var OnlineManager = (_c = class extends Subscribable {
    constructor() {
      super();
      __privateAdd(this, _online, true);
      __privateAdd(this, _cleanup2);
      __privateAdd(this, _setup2);
      __privateSet(this, _setup2, (onOnline) => {
        if (typeof window !== "undefined" && window.addEventListener) {
          const onlineListener = () => onOnline(true);
          const offlineListener = () => onOnline(false);
          window.addEventListener("online", onlineListener, false);
          window.addEventListener("offline", offlineListener, false);
          return () => {
            window.removeEventListener("online", onlineListener);
            window.removeEventListener("offline", offlineListener);
          };
        }
      });
    }
    onSubscribe() {
      if (!__privateGet(this, _cleanup2)) this.setEventListener(__privateGet(this, _setup2));
    }
    onUnsubscribe() {
      var _a2;
      if (!this.hasListeners()) {
        (_a2 = __privateGet(this, _cleanup2)) == null ? void 0 : _a2.call(this);
        __privateSet(this, _cleanup2, void 0);
      }
    }
    /**
    * `setEventListener` can be used to set a custom event listener that will
    * be used to determine the online state. The provided `setup` function
    * receives a `setOnline` callback that should be called with a `boolean`
    * whenever the online state changes.
    * @param setup - Receives the `setOnline` callback, registers the event listener, and may return
    * a cleanup function that is called when the listener is replaced or no longer needed.
    * @example
    * ```ts
    * import NetInfo from '@react-native-community/netinfo'
    * import { onlineManager } from '@tanstack/query-core'
    *
    * onlineManager.setEventListener((setOnline) => {
    *   return NetInfo.addEventListener((state) => {
    *     setOnline(!!state.isConnected)
    *   })
    * })
    * ```
    */
    setEventListener(setup) {
      var _a2;
      __privateSet(this, _setup2, setup);
      (_a2 = __privateGet(this, _cleanup2)) == null ? void 0 : _a2.call(this);
      __privateSet(this, _cleanup2, setup(this.setOnline.bind(this)));
    }
    /**
    * `setOnline` can be used to manually set the online state.
    * @param online - The online state.
    * @example
    * ```ts
    * import { onlineManager } from '@tanstack/query-core'
    *
    * // Set to online
    * onlineManager.setOnline(true)
    *
    * // Set to offline
    * onlineManager.setOnline(false)
    * ```
    */
    setOnline(online) {
      if (__privateGet(this, _online) !== online) {
        __privateSet(this, _online, online);
        this.listeners.forEach((listener) => {
          listener(online);
        });
      }
    }
    /**
    * `isOnline` can be used to get the current online state.
    * @returns `true` if online.
    */
    isOnline() {
      return __privateGet(this, _online);
    }
  }, _online = new WeakMap(), _cleanup2 = new WeakMap(), _setup2 = new WeakMap(), _c);
  const onlineManager = new OnlineManager();
  function defaultRetryDelay(failureCount) {
    return Math.min(1e3 * 2 ** failureCount, 3e4);
  }
  function canFetch(networkMode) {
    return (networkMode ?? "online") === "online" ? onlineManager.isOnline() : true;
  }
  var CancelledError = class extends Error {
    constructor(options) {
      super("CancelledError");
      this.revert = options?.revert;
      this.silent = options?.silent;
    }
  };
  function createRetryer(config) {
    let isRetryCancelled = false;
    let failureCount = 0;
    let continueFn;
    let status = "pending";
    let promiseResolve;
    let promiseReject;
    const promise = new Promise((resolve2, reject2) => {
      promiseResolve = resolve2;
      promiseReject = reject2;
    });
    promise.catch(noop);
    const isResolved = () => status !== "pending";
    const cancel = (cancelOptions) => {
      if (!isResolved()) {
        const error = new CancelledError(cancelOptions);
        reject(error);
        config.onCancel?.(error);
      }
    };
    const cancelRetry = () => {
      isRetryCancelled = true;
    };
    const continueRetry = () => {
      isRetryCancelled = false;
    };
    const canContinue = () => focusManager.isFocused() && (config.networkMode === "always" || onlineManager.isOnline()) && config.canRun();
    const canStart = () => canFetch(config.networkMode) && config.canRun();
    const resolve = (value) => {
      if (!isResolved()) {
        continueFn?.();
        status = "resolved";
        promiseResolve(value);
      }
    };
    const reject = (value) => {
      if (!isResolved()) {
        continueFn?.();
        status = "rejected";
        promiseReject(value);
      }
    };
    const pause = (canResume) => {
      return new Promise((continueResolve) => {
        continueFn = (value) => {
          if (isResolved() || canResume()) continueResolve(value);
        };
        config.onPause?.();
      }).then(() => {
        continueFn = void 0;
        if (!isResolved()) config.onContinue?.();
      });
    };
    const run = () => {
      if (isResolved()) return;
      let promiseOrValue;
      const initialPromise = failureCount === 0 ? config.initialPromise : void 0;
      try {
        promiseOrValue = initialPromise ?? config.fn();
      } catch (error) {
        promiseOrValue = Promise.reject(error);
      }
      Promise.resolve(promiseOrValue).then(resolve).catch((error) => {
        if (isResolved()) return;
        const retry = config.retry ?? (isServer() ? 0 : 3);
        const retryDelay = config.retryDelay ?? defaultRetryDelay;
        const delay = typeof retryDelay === "function" ? retryDelay(failureCount, error) : retryDelay;
        const shouldRetry = retry === true || typeof retry === "number" && failureCount < retry || typeof retry === "function" && retry(failureCount, error);
        if (isRetryCancelled || !shouldRetry) {
          reject(error);
          return;
        }
        failureCount++;
        config.onFail?.(failureCount, error);
        sleep(delay).then(() => {
          return canContinue() ? void 0 : pause(canContinue);
        }).then(() => {
          if (isRetryCancelled) reject(error);
          else run();
        });
      });
    };
    return {
      promise,
      status: () => status,
      cancel,
      continue: () => {
        continueFn?.();
        return promise;
      },
      cancelRetry,
      continueRetry,
      canStart,
      start: () => {
        if (canStart()) run();
        else pause(canStart).then(run);
        return promise;
      }
    };
  }
  var Removable = (_d = class {
    constructor() {
      __privateAdd(this, _gcTimeout);
    }
    /**
    * Clears the pending garbage collection timeout, so the entry is no longer scheduled for removal.
    * A subclass may override this to release what it holds on to as well — `Query` also cancels any
    * in-flight fetch.
    */
    destroy() {
      this.clearGcTimeout();
    }
    /**
    * Schedules the entry to be removed from its cache after `gcTime`, replacing any timeout scheduled
    * before. Nothing is scheduled if `gcTime` is `Infinity`.
    */
    scheduleGc() {
      this.clearGcTimeout();
      if (isValidTimeout(this.gcTime)) __privateSet(this, _gcTimeout, timeoutManager.setTimeout(() => {
        this.optionalRemove();
      }, this.gcTime));
    }
    /**
    * Updates `gcTime`, keeping the longest one seen so far. Without a value, it defaults to 5 minutes
    * on the client and `Infinity` on the server.
    * @param newGcTime - The `gcTime` from the latest options, if any.
    */
    updateGcTime(newGcTime) {
      this.gcTime = Math.max(this.gcTime || 0, newGcTime ?? (isServer() ? Infinity : 3e5));
    }
    /**
    * Cancels the scheduled removal, if there is one.
    */
    clearGcTimeout() {
      if (__privateGet(this, _gcTimeout) !== void 0) {
        timeoutManager.clearTimeout(__privateGet(this, _gcTimeout));
        __privateSet(this, _gcTimeout, void 0);
      }
    }
  }, _gcTimeout = new WeakMap(), _d);
  function infiniteQueryBehavior(pages) {
    return { onFetch: (context, query) => {
      const options = context.options;
      const direction = context.fetchOptions?.meta?.fetchMore?.direction;
      const oldPages = context.state.data?.pages || [];
      const oldPageParams = context.state.data?.pageParams || [];
      let result = {
        pages: [],
        pageParams: []
      };
      let currentPage = 0;
      const fetchFn = async () => {
        let cancelled = false;
        const addSignalProperty = (object) => {
          addConsumeAwareSignal(object, () => context.signal, () => cancelled = true);
        };
        const queryFn = ensureQueryFn(context.options, context.fetchOptions);
        const fetchPage = async (data, param, previous) => {
          if (cancelled) return Promise.reject(context.signal.reason);
          if (param == null && data.pages.length) return Promise.resolve(data);
          const createQueryFnContext = () => {
            const queryFnContext2 = {
              client: context.client,
              queryKey: context.queryKey,
              pageParam: param,
              direction: previous ? "backward" : "forward",
              meta: context.options.meta
            };
            addSignalProperty(queryFnContext2);
            return queryFnContext2;
          };
          const queryFnContext = createQueryFnContext();
          const page = await queryFn(queryFnContext);
          const { maxPages } = context.options;
          const addTo = previous ? addToStart : addToEnd;
          return {
            pages: addTo(data.pages, page, maxPages),
            pageParams: addTo(data.pageParams, param, maxPages)
          };
        };
        if (direction && oldPages.length) {
          const previous = direction === "backward";
          const pageParamFn = previous ? getPreviousPageParam : getNextPageParam;
          const oldData = {
            pages: oldPages,
            pageParams: oldPageParams
          };
          result = await fetchPage(oldData, pageParamFn(options, oldData), previous);
        } else {
          const remainingPages = pages ?? oldPages.length;
          do {
            const param = currentPage === 0 ? oldPageParams[0] === void 0 ? options.initialPageParam : oldPageParams[0] : getNextPageParam(options, result);
            if (currentPage > 0 && param == null) break;
            result = await fetchPage(result, param);
            currentPage++;
          } while (currentPage < remainingPages);
        }
        return result;
      };
      if (context.options.persister) context.fetchFn = () => {
        return context.options.persister?.(fetchFn, {
          client: context.client,
          queryKey: context.queryKey,
          meta: context.options.meta,
          signal: context.signal
        }, query);
      };
      else context.fetchFn = fetchFn;
    } };
  }
  function getNextPageParam(options, { pages, pageParams }) {
    const lastIndex = pages.length - 1;
    return pages.length > 0 ? options.getNextPageParam(pages[lastIndex], pages, pageParams[lastIndex], pageParams) : void 0;
  }
  function getPreviousPageParam(options, { pages, pageParams }) {
    return pages.length > 0 ? options.getPreviousPageParam?.(pages[0], pages, pageParams[0], pageParams) : void 0;
  }
  function hasNextPage(options, data) {
    if (!data) return false;
    return getNextPageParam(options, data) != null;
  }
  function hasPreviousPage(options, data) {
    if (!data || !options.getPreviousPageParam) return false;
    return getPreviousPageParam(options, data) != null;
  }
  var Query = (_e = class extends Removable {
    constructor(config) {
      super();
      __privateAdd(this, _Query_instances);
      __privateAdd(this, _queryType);
      __privateAdd(this, _initialState);
      __privateAdd(this, _revertState);
      __privateAdd(this, _cache);
      __privateAdd(this, _client);
      __privateAdd(this, _retryer);
      __privateAdd(this, _defaultOptions);
      __privateAdd(this, _abortSignalConsumed);
      __privateSet(this, _abortSignalConsumed, false);
      __privateSet(this, _defaultOptions, config.defaultOptions);
      this.setOptions(config.options);
      this.observers = [];
      __privateSet(this, _client, config.client);
      __privateSet(this, _cache, __privateGet(this, _client).getQueryCache());
      this.queryKey = config.queryKey;
      this.queryHash = config.queryHash;
      __privateSet(this, _initialState, getDefaultState$1(this.options));
      this.state = config.state ?? __privateGet(this, _initialState);
      this.scheduleGc();
    }
    /**
    * The `meta` object passed in the query's options, if any.
    * @returns The query's `meta`, or `undefined` if none was set.
    */
    get meta() {
      return this.options.meta;
    }
    /**
    * `'infinite'` for an infinite query, otherwise `undefined`.
    * @internal
    * @returns The type of the query, set from the `_type` option (e.g. `'infinite'`).
    */
    get queryType() {
      return __privateGet(this, _queryType);
    }
    /**
    * The promise for the currently in-flight fetch, if the query is fetching.
    * `undefined` when the query is not fetching.
    * @returns The promise of the in-flight fetch, or `undefined`.
    */
    get promise() {
      return __privateGet(this, _retryer)?.promise;
    }
    /**
    * Replaces the query's options and applies their `gcTime`. If the query has no data yet, it gets
    * the `initialData` from the new options, if any.
    * @internal
    * @param options - The new query options, merged on top of the query's default options.
    */
    setOptions(options) {
      this.options = {
        ...__privateGet(this, _defaultOptions),
        ...options
      };
      if (options?._type) __privateSet(this, _queryType, options._type);
      this.updateGcTime(this.options.gcTime);
      if (this.state && this.state.data === void 0) {
        const defaultState = getDefaultState$1(this.options);
        if (defaultState.data !== void 0) {
          this.setState(successState(defaultState.data, defaultState.dataUpdatedAt));
          __privateSet(this, _initialState, defaultState);
        }
      }
    }
    optionalRemove() {
      if (!this.observers.length && this.state.fetchStatus === "idle") __privateGet(this, _cache).remove(this);
    }
    /**
    * Writes new data to the query and marks it as successfully fetched.
    * @internal
    * @param newData - The data to write. Structural sharing with the current data is applied.
    * @param options - Set `updatedAt` to override the timestamp, and `manual` to mark the write as
    * manual (e.g. from `queryClient.setQueryData`).
    * @returns The data that was written.
    */
    setData(newData, options) {
      const data = replaceData(this.state.data, newData, this.options);
      __privateMethod(this, _Query_instances, dispatch_fn).call(this, {
        data,
        type: "success",
        dataUpdatedAt: options?.updatedAt,
        manual: options?.manual
      });
      return data;
    }
    /**
    * Merges the given partial state directly into this query's state, notifying observers. Used
    * by persistence and broadcast plugins to restore a state snapshot, and by devtools to let a
    * user manually trigger a loading/error state or edit the cached data.
    * @param state - The partial state to merge into the query's state.
    */
    setState(state) {
      __privateMethod(this, _Query_instances, dispatch_fn).call(this, {
        type: "setState",
        state
      });
    }
    /**
    * Cancels the query's currently in-flight fetch, if any.
    * - Returns a promise that resolves once the cancellation has settled.
    * - If no fetch is in progress, resolves immediately.
    * @param options - Set `revert` to restore the state from before the fetch started, and `silent`
    * to suppress the cancellation error when a new fetch replaces the cancelled one.
    * @returns A promise that resolves once the cancellation has settled.
    * @example
    * ```ts
    * await query.cancel()
    * ```
    */
    cancel(options) {
      const promise = __privateGet(this, _retryer)?.promise;
      __privateGet(this, _retryer)?.cancel(options);
      return promise ? promise.then(noop).catch(noop) : Promise.resolve();
    }
    /**
    * Clears the query's garbage collection timeout and silently cancels any
    * in-flight fetch. Called by `QueryCache` when the query is removed from
    * the cache.
    * @see {@link Query#cancel}
    */
    destroy() {
      super.destroy();
      this.cancel({ silent: true });
    }
    /**
    * The state the query was created with.
    * @internal
    * @returns The state the query had when it was first created, used by {@link Query#reset}.
    */
    get resetState() {
      return __privateGet(this, _initialState);
    }
    /**
    * Resets the query back to its initial state (the state it had when it was
    * first created, e.g. any `initialData`), destroying it first to cancel any
    * in-flight fetch.
    */
    reset() {
      this.destroy();
      this.setState(this.resetState);
    }
    /**
    * Returns `true` if the query has at least one observer for which `enabled`
    * does not resolve to `false`.
    * @returns `true` if the query has an enabled observer.
    */
    isActive() {
      return this.observers.some((observer) => resolveQueryValue(observer.options.enabled, this) !== false);
    }
    /**
    * Returns `true` if the query is disabled, meaning it will not fetch
    * automatically.
    * - If the query has observers, it is disabled when none of them are active
    *   (see `isActive`).
    * - If the query has no observers, it is disabled when its `queryFn` is
    *   `skipToken` or it has never been fetched.
    * @returns `true` if the query is disabled.
    */
    isDisabled() {
      if (this.getObserversCount() > 0) return !this.isActive();
      return this.options.queryFn === skipToken || !this.isFetched();
    }
    /**
    * Returns `true` if the query has been fetched, i.e. it has resolved with
    * either data or an error at least once.
    * @returns `true` if the query has been fetched.
    */
    isFetched() {
      return this.state.dataUpdateCount + this.state.errorUpdateCount > 0;
    }
    /**
    * Returns `true` if the query has at least one observer configured with
    * `staleTime: 'static'`, meaning it is treated as never stale.
    * @returns `true` if the query is static.
    */
    isStatic() {
      if (this.getObserversCount() > 0) return this.observers.some((observer) => resolveQueryValue(observer.options.staleTime, this) === "static");
      return false;
    }
    /**
    * Returns `true` if the query is stale.
    * - If the query has observers, defers to whether any observer's current
    *   result reports `isStale` (which accounts for each observer's own
    *   `staleTime` and `enabled` state).
    * - If the query has no observers, it is considered stale when it has no
    *   data or has been invalidated.
    * @returns `true` if the query is stale.
    * @see {@link Query#isStaleByTime}
    * @example
    * ```ts
    * if (query.isStale()) {
    *   // refetch or otherwise treat the cached data as outdated
    * }
    * ```
    */
    isStale() {
      if (this.getObserversCount() > 0) return this.observers.some((observer) => observer.getCurrentResult().isStale);
      return this.state.data === void 0 || this.state.isInvalidated;
    }
    /**
    * Returns `true` if the query's data is stale relative to the given
    * `staleTime` (defaults to `0`).
    * - A query with no data is always stale.
    * - `staleTime: 'static'` is never stale.
    * - An invalidated query is always stale.
    * - Otherwise, staleness is based on elapsed time since `dataUpdatedAt`.
    * @param staleTime - The time, in milliseconds, after which data is considered stale, or
    * `'static'` to never treat existing data as stale. A query without data is stale either way.
    * @returns `true` if the query's data is stale.
    * @see {@link Query#isStale}
    * @example
    * ```ts
    * const isStale = query.isStaleByTime(1000 * 60)
    * ```
    */
    isStaleByTime(staleTime = 0) {
      if (this.state.data === void 0) return true;
      if (staleTime === "static") return false;
      if (this.state.isInvalidated) return true;
      return !timeUntilStale(this.state.dataUpdatedAt, staleTime);
    }
    /**
    * Refetches the query when the window regains focus, if an observer wants that, and continues a
    * paused fetch.
    * @internal
    */
    onFocus() {
      this.observers.find((x) => x.shouldFetchOnWindowFocus())?.refetch({ cancelRefetch: false });
      __privateGet(this, _retryer)?.continue();
    }
    /**
    * Refetches the query when the app reconnects, if an observer wants that, and continues a paused
    * fetch.
    * @internal
    */
    onOnline() {
      this.observers.find((x) => x.shouldFetchOnReconnect())?.refetch({ cancelRefetch: false });
      __privateGet(this, _retryer)?.continue();
    }
    /**
    * Subscribes an observer to the query and stops its garbage collection.
    * @internal
    * @param observer - The observer to add. Adding an observer that is already subscribed does
    * nothing.
    */
    addObserver(observer) {
      if (!this.observers.includes(observer)) {
        this.observers.push(observer);
        this.clearGcTimeout();
        __privateGet(this, _cache).notify({
          type: "observerAdded",
          query: this,
          observer
        });
      }
    }
    /**
    * Unsubscribes an observer from the query.
    * @internal
    * @param observer - The observer to remove. When the last observer is removed, the in-flight
    * fetch is cancelled if its abort signal was consumed (otherwise only its retries are stopped),
    * and garbage collection is scheduled.
    */
    removeObserver(observer) {
      const index = this.observers.indexOf(observer);
      if (index !== -1) {
        this.observers.splice(index, 1);
        if (!this.observers.length) {
          if (__privateGet(this, _retryer)) {
            if (__privateGet(this, _abortSignalConsumed) || this.state.fetchStatus === "paused" && this.state.status === "pending") __privateGet(this, _retryer).cancel({ revert: true });
            else __privateGet(this, _retryer).cancelRetry();
          }
          this.scheduleGc();
        }
        __privateGet(this, _cache).notify({
          type: "observerRemoved",
          query: this,
          observer
        });
      }
    }
    /**
    * Returns the number of observers currently subscribed to this query.
    * @returns The number of observers.
    * @example
    * ```ts
    * if (query.getObserversCount() === 0) {
    *   // no component is currently watching this query
    * }
    * ```
    */
    getObserversCount() {
      return this.observers.length;
    }
    /**
    * Marks the query as invalidated, unless it is already invalidated. This
    * updates `state.isInvalidated` and notifies observers, but does not by
    * itself trigger a refetch.
    * @example
    * ```ts
    * query.invalidate()
    * ```
    */
    invalidate() {
      if (!this.state.isInvalidated) __privateMethod(this, _Query_instances, dispatch_fn).call(this, { type: "invalidate" });
    }
    /**
    * Fetches the query, i.e. runs its `queryFn` (through any configured
    * retryer/behavior) and updates the query's state with the result.
    * - If a fetch is already in flight, returns its promise instead of
    *   starting a new one, unless `fetchOptions.cancelRefetch` is set and the
    *   query already has data, in which case the current fetch is silently
    *   cancelled first.
    * - If `options` is passed, it replaces the query's current options
    *   before fetching.
    * @param options - Query options that replace the query's current options before fetching. They
    * are not applied when an in-flight fetch is reused.
    * @param fetchOptions - Set `cancelRefetch` to cancel an in-flight fetch first (only if the query
    * already has data), and `meta` to pass extra information to the query's behavior.
    * @returns A promise that resolves with the fetched data, or rejects with the fetch error. If the
    * fetch is cancelled with `revert` while the query has data, it resolves with the restored data
    * instead.
    */
    async fetch(options, fetchOptions) {
      if (this.state.fetchStatus !== "idle" && __privateGet(this, _retryer)?.status() !== "rejected") {
        if (this.state.data !== void 0 && fetchOptions?.cancelRefetch) this.cancel({ silent: true });
        else if (__privateGet(this, _retryer)) {
          __privateGet(this, _retryer).continueRetry();
          return __privateGet(this, _retryer).promise;
        }
      }
      if (options) this.setOptions(options);
      if (!this.options.queryFn) {
        const observer = this.observers.find((x) => x.options.queryFn);
        if (observer) this.setOptions(observer.options);
      }
      const abortController = new AbortController();
      const addSignalProperty = (object) => {
        Object.defineProperty(object, "signal", {
          enumerable: true,
          get: () => {
            __privateSet(this, _abortSignalConsumed, true);
            return abortController.signal;
          }
        });
      };
      const fetchFn = () => {
        const queryFn = ensureQueryFn(this.options, fetchOptions);
        const createQueryFnContext = () => {
          const queryFnContext2 = {
            client: __privateGet(this, _client),
            queryKey: this.queryKey,
            meta: this.meta
          };
          addSignalProperty(queryFnContext2);
          return queryFnContext2;
        };
        const queryFnContext = createQueryFnContext();
        __privateSet(this, _abortSignalConsumed, false);
        if (this.options.persister) return this.options.persister(queryFn, queryFnContext, this);
        return queryFn(queryFnContext);
      };
      const createFetchContext = () => {
        const context2 = {
          fetchOptions,
          options: this.options,
          queryKey: this.queryKey,
          client: __privateGet(this, _client),
          state: this.state,
          fetchFn
        };
        addSignalProperty(context2);
        return context2;
      };
      const context = createFetchContext();
      (__privateGet(this, _queryType) === "infinite" ? infiniteQueryBehavior(this.options.pages) : this.options.behavior)?.onFetch(context, this);
      __privateSet(this, _revertState, this.state);
      if (this.state.fetchStatus === "idle" || this.state.fetchMeta !== context.fetchOptions?.meta) __privateMethod(this, _Query_instances, dispatch_fn).call(this, {
        type: "fetch",
        meta: context.fetchOptions?.meta
      });
      const retryer = __privateSet(this, _retryer, createRetryer({
        initialPromise: fetchOptions?.initialPromise,
        fn: context.fetchFn,
        onCancel: (error) => {
          if (error instanceof CancelledError && error.revert) this.setState({
            ...__privateGet(this, _revertState),
            fetchStatus: "idle"
          });
          abortController.abort();
        },
        onFail: (failureCount, error) => {
          __privateMethod(this, _Query_instances, dispatch_fn).call(this, {
            type: "failed",
            failureCount,
            error
          });
        },
        onPause: () => {
          __privateMethod(this, _Query_instances, dispatch_fn).call(this, { type: "pause" });
        },
        onContinue: () => {
          __privateMethod(this, _Query_instances, dispatch_fn).call(this, { type: "continue" });
        },
        retry: context.options.retry,
        retryDelay: context.options.retryDelay,
        networkMode: context.options.networkMode,
        canRun: () => true
      }));
      try {
        const data = await retryer.start();
        if (data === void 0) {
          if (false) ;
          throw new Error(`${this.queryHash} data is undefined`);
        }
        this.setData(data);
        __privateGet(this, _cache).config.onSuccess?.(data, this);
        __privateGet(this, _cache).config.onSettled?.(data, this.state.error, this);
        return data;
      } catch (error) {
        if (error instanceof CancelledError) {
          if (error.silent) return __privateGet(this, _retryer).promise;
          else if (error.revert) {
            if (this.state.data === void 0) throw error;
            return this.state.data;
          }
        }
        __privateMethod(this, _Query_instances, dispatch_fn).call(this, {
          type: "error",
          error
        });
        __privateGet(this, _cache).config.onError?.(error, this);
        __privateGet(this, _cache).config.onSettled?.(this.state.data, error, this);
        throw error;
      } finally {
        if (__privateGet(this, _retryer) === retryer) __privateSet(this, _retryer, void 0);
        this.scheduleGc();
      }
    }
  }, _queryType = new WeakMap(), _initialState = new WeakMap(), _revertState = new WeakMap(), _cache = new WeakMap(), _client = new WeakMap(), _retryer = new WeakMap(), _defaultOptions = new WeakMap(), _abortSignalConsumed = new WeakMap(), _Query_instances = new WeakSet(), dispatch_fn = function(action) {
    const reducer = (state) => {
      switch (action.type) {
        case "failed":
          return {
            ...state,
            fetchFailureCount: action.failureCount,
            fetchFailureReason: action.error
          };
        case "pause":
          return {
            ...state,
            fetchStatus: "paused"
          };
        case "continue":
          return {
            ...state,
            fetchStatus: "fetching"
          };
        case "fetch":
          return {
            ...state,
            ...fetchState(state.data, this.options),
            fetchMeta: action.meta ?? null
          };
        case "success":
          const newState = {
            ...state,
            ...successState(action.data, action.dataUpdatedAt),
            dataUpdateCount: state.dataUpdateCount + 1,
            ...!action.manual && {
              fetchStatus: "idle",
              fetchFailureCount: 0,
              fetchFailureReason: null
            }
          };
          __privateSet(this, _revertState, action.manual ? newState : void 0);
          return newState;
        case "error":
          const error = action.error;
          return {
            ...state,
            error,
            errorUpdateCount: state.errorUpdateCount + 1,
            errorUpdatedAt: Date.now(),
            fetchFailureCount: state.fetchFailureCount + 1,
            fetchFailureReason: error,
            fetchStatus: "idle",
            status: "error",
            isInvalidated: true
          };
        case "invalidate":
          return {
            ...state,
            isInvalidated: true
          };
        case "setState":
          return {
            ...state,
            ...action.state
          };
      }
    };
    this.state = reducer(this.state);
    notifyManager.batch(() => {
      this.observers.slice().forEach((observer) => {
        observer.onQueryUpdate();
      });
      __privateGet(this, _cache).notify({
        query: this,
        type: "updated",
        action
      });
    });
  }, _e);
  function fetchState(data, options) {
    return {
      fetchFailureCount: 0,
      fetchFailureReason: null,
      fetchStatus: canFetch(options.networkMode) ? "fetching" : "paused",
      ...data === void 0 && {
        error: null,
        status: "pending"
      }
    };
  }
  function successState(data, dataUpdatedAt) {
    return {
      data,
      dataUpdatedAt: dataUpdatedAt ?? Date.now(),
      error: null,
      isInvalidated: false,
      status: "success"
    };
  }
  function getDefaultState$1(options) {
    const data = typeof options.initialData === "function" ? options.initialData() : options.initialData;
    const hasData = data !== void 0;
    const initialDataUpdatedAt = hasData ? typeof options.initialDataUpdatedAt === "function" ? options.initialDataUpdatedAt() : options.initialDataUpdatedAt : 0;
    return {
      data,
      dataUpdateCount: 0,
      dataUpdatedAt: hasData ? initialDataUpdatedAt ?? Date.now() : 0,
      error: null,
      errorUpdateCount: 0,
      errorUpdatedAt: 0,
      fetchFailureCount: 0,
      fetchFailureReason: null,
      fetchMeta: null,
      isInvalidated: false,
      status: hasData ? "success" : "pending",
      fetchStatus: "idle"
    };
  }
  var QueryObserver = (_f = class extends Subscribable {
    constructor(client2, options) {
      super();
      __privateAdd(this, _QueryObserver_instances);
      __privateAdd(this, _client2);
      __privateAdd(this, _currentQuery);
      __privateAdd(this, _currentQueryInitialState);
      __privateAdd(this, _currentResult);
      __privateAdd(this, _currentResultState);
      __privateAdd(this, _currentResultOptions);
      __privateAdd(this, _selectError);
      __privateAdd(this, _selectFn);
      __privateAdd(this, _selectResult);
      __privateAdd(this, _lastQueryWithDefinedData);
      __privateAdd(this, _staleTimeoutId);
      __privateAdd(this, _refetchIntervalId);
      __privateAdd(this, _currentRefetchInterval);
      __privateAdd(this, _trackedProps, /* @__PURE__ */ new Set());
      this.options = options;
      __privateSet(this, _client2, client2);
      __privateSet(this, _selectError, null);
      this.bindMethods();
      this.setOptions(options);
    }
    /**
    * Binds the methods of the result (`refetch`) to the observer, so they keep working when destructured
    * from it. Subclasses override it to bind their own result methods as well.
    */
    bindMethods() {
      this.refetch = this.refetch.bind(this);
    }
    onSubscribe() {
      if (this.listeners.size === 1) {
        __privateGet(this, _currentQuery).addObserver(this);
        if (shouldFetchOnMount(__privateGet(this, _currentQuery), this.options)) __privateMethod(this, _QueryObserver_instances, executeFetch_fn).call(this);
        else this.updateResult();
        __privateMethod(this, _QueryObserver_instances, updateTimers_fn).call(this);
      }
    }
    onUnsubscribe() {
      if (!this.hasListeners()) this.destroy();
    }
    /**
    * Returns whether the observed query is currently stale and configured
    * (via the `refetchOnReconnect` option) to refetch when the network
    * reconnects.
    * @returns `true` if the observer should refetch the query on reconnect.
    */
    shouldFetchOnReconnect() {
      return shouldFetchOn(__privateGet(this, _currentQuery), this.options, this.options.refetchOnReconnect);
    }
    /**
    * Returns whether the observed query is currently stale and configured
    * (via the `refetchOnWindowFocus` option) to refetch when the window
    * regains focus.
    * @returns `true` if the observer should refetch the query on window focus.
    */
    shouldFetchOnWindowFocus() {
      return shouldFetchOn(__privateGet(this, _currentQuery), this.options, this.options.refetchOnWindowFocus);
    }
    /**
    * Stops observing the current query: clears all listeners, cancels the
    * stale and refetch-interval timers, and removes this observer from the
    * query it was observing.
    */
    destroy() {
      this.listeners = /* @__PURE__ */ new Set();
      __privateMethod(this, _QueryObserver_instances, clearStaleTimeout_fn).call(this);
      __privateMethod(this, _QueryObserver_instances, clearRefetchInterval_fn).call(this);
      __privateGet(this, _currentQuery).removeObserver(this);
    }
    /**
    * Updates the observer's options. This will re-resolve the query being
    * observed (switching to a different query if the `queryKey` changed),
    * trigger a fetch if the new options require one and the observer has
    * subscribers, recompute the current result, and reschedule the stale and
    * refetch-interval timers as needed.
    * @param options - The new observer options. They are defaulted with {@link
    * QueryClient#defaultQueryOptions} before being applied.
    * @throws {Error} If `enabled` is neither a boolean nor a function.
    * @example
    * ```ts
    * observer.setOptions({ queryKey: ['posts', 1], queryFn: () => fetchPost(1) })
    * // later: switch to a different query, reusing the same observer
    * observer.setOptions({ queryKey: ['posts', 2], queryFn: () => fetchPost(2) })
    * ```
    */
    setOptions(options) {
      const prevOptions = this.options;
      const prevQuery = __privateGet(this, _currentQuery);
      this.options = __privateGet(this, _client2).defaultQueryOptions(options);
      if (this.options.enabled !== void 0 && typeof this.options.enabled !== "boolean" && typeof this.options.enabled !== "function" && typeof resolveQueryValue(this.options.enabled, __privateGet(this, _currentQuery)) !== "boolean") throw new Error("Expected enabled to be a boolean or a callback that returns a boolean");
      __privateMethod(this, _QueryObserver_instances, updateQuery_fn).call(this);
      __privateGet(this, _currentQuery).setOptions(this.options);
      if (prevOptions._defaulted && !shallowEqualObjects(this.options, prevOptions)) __privateGet(this, _client2).getQueryCache().notify({
        type: "observerOptionsUpdated",
        query: __privateGet(this, _currentQuery),
        observer: this
      });
      const mounted = this.hasListeners();
      if (mounted && shouldFetchOptionally(__privateGet(this, _currentQuery), prevQuery, this.options, prevOptions)) __privateMethod(this, _QueryObserver_instances, executeFetch_fn).call(this);
      this.updateResult();
      if (mounted && (__privateGet(this, _currentQuery) !== prevQuery || resolveQueryValue(this.options.enabled, __privateGet(this, _currentQuery)) !== resolveQueryValue(prevOptions.enabled, __privateGet(this, _currentQuery)) || resolveQueryValue(this.options.staleTime, __privateGet(this, _currentQuery)) !== resolveQueryValue(prevOptions.staleTime, __privateGet(this, _currentQuery)))) __privateMethod(this, _QueryObserver_instances, updateStaleTimeout_fn).call(this);
      const nextRefetchInterval = __privateMethod(this, _QueryObserver_instances, computeRefetchInterval_fn).call(this);
      if (mounted && (__privateGet(this, _currentQuery) !== prevQuery || resolveQueryValue(this.options.enabled, __privateGet(this, _currentQuery)) !== resolveQueryValue(prevOptions.enabled, __privateGet(this, _currentQuery)) || nextRefetchInterval !== __privateGet(this, _currentRefetchInterval))) __privateMethod(this, _QueryObserver_instances, updateRefetchInterval_fn).call(this, nextRefetchInterval);
    }
    /**
    * Computes the result the observer would produce for the given (already-defaulted) options
    * right now, building the underlying `Query` if it doesn't exist yet, without waiting for a
    * subscription callback. Called by framework adapters on every render (e.g. `useQuery`) so the
    * returned value is available synchronously, ahead of `setOptions` triggering an actual fetch.
    * @param options - The defaulted observer options to compute the result for.
    * @returns The result for the given options.
    */
    getOptimisticResult(options) {
      const query = __privateGet(this, _client2).getQueryCache().build(__privateGet(this, _client2), options);
      const result = this.createResult(query, options);
      if (!shallowEqualObjects(this.getCurrentResult(), result)) {
        __privateSet(this, _currentResult, result);
        __privateSet(this, _currentResultOptions, this.options);
        __privateSet(this, _currentResultState, __privateGet(this, _currentQuery).state);
      }
      return result;
    }
    /**
    * Returns the most recently computed `QueryObserverResult` for the
    * observed query. This is a point-in-time read; to be notified of updates
    * as they happen, subscribe to the observer instead (its inherited
    * `subscribe` method).
    * @returns The observer's latest result.
    * @example
    * ```ts
    * const result = observer.getCurrentResult()
    * console.log(result.status, result.data)
    * ```
    */
    getCurrentResult() {
      return __privateGet(this, _currentResult);
    }
    /**
    * Wraps a `QueryObserverResult` in a `Proxy` that records which properties are read, via
    * {@link QueryObserver#trackProp} (and an optional `onPropTracked` callback). Used by framework
    * adapters when `notifyOnChangeProps` is not set, to implement its default "only re-render on
    * properties you actually read" behavior.
    * @param result - The result to wrap.
    * @param onPropTracked - Called with the name of each property that is read.
    * @returns A proxy of `result` that tracks property reads.
    */
    trackResult(result, onPropTracked) {
      return new Proxy(result, { get: (target, key) => {
        this.trackProp(key);
        onPropTracked?.(key);
        return Reflect.get(target, key);
      } });
    }
    /**
    * Records that the given `QueryObserverResult` property was read, so a subsequent update only
    * notifies this observer if a tracked property actually changed. Normally called indirectly via
    * {@link QueryObserver#trackResult}'s proxy; exposed directly for adapters that track property
    * access themselves (e.g. through their own reactivity system) instead of via the proxy.
    * @param key - The name of the property that was read.
    */
    trackProp(key) {
      __privateGet(this, _trackedProps).add(key);
    }
    /**
    * Returns the `Query` instance this observer is currently observing.
    * @returns The observed query.
    */
    getCurrentQuery() {
      return __privateGet(this, _currentQuery);
    }
    /**
    * Refetches the observed query and returns a promise that resolves with
    * the resulting `QueryObserverResult`.
    * @param options - Set `cancelRefetch` to `false` to keep a running fetch instead of cancelling
    * it, and `throwOnError` to `true` to reject when the refetch fails.
    * @returns A promise that resolves with the result after the refetch.
    * @example
    * ```ts
    * const result = await observer.refetch({ cancelRefetch: false })
    * console.log(result.data)
    * ```
    */
    refetch({ ...options } = {}) {
      return this.fetch({ ...options });
    }
    /**
    * Fetches a query defined by the given options without affecting this
    * observer's own tracked query or result, and returns a promise that
    * resolves with the `QueryObserverResult` for that fetch. This is useful
    * for prefetching data that another observer (e.g. a query about to be
    * navigated to) will need, ahead of time.
    * @param options - The observer options of the query to fetch.
    * @returns A promise that resolves with the result for the fetched query.
    * @example
    * ```ts
    * const result = await observer.fetchOptimistic({
    *   queryKey: ['posts', 2],
    *   queryFn: () => fetchPost(2),
    * })
    * console.log(result.data)
    * ```
    */
    fetchOptimistic(options) {
      const defaultedOptions = __privateGet(this, _client2).defaultQueryOptions(options);
      const query = __privateGet(this, _client2).getQueryCache().build(__privateGet(this, _client2), defaultedOptions);
      let unsubscribe = () => {
      };
      let resolveEarly;
      const cachePromise = new Promise((resolve) => {
        resolveEarly = resolve;
        unsubscribe = __privateGet(this, _client2).getQueryCache().subscribe((event) => {
          if (event.type === "updated" && event.query.queryHash === query.queryHash && query.state.data !== void 0) {
            unsubscribe();
            resolve(this.createResult(query, defaultedOptions));
          }
        });
      });
      return Promise.race([query.fetch(defaultedOptions).then(() => {
        const result = this.createResult(query, defaultedOptions);
        resolveEarly?.(result);
        return result;
      }).finally(() => {
        unsubscribe();
      }), cachePromise]);
    }
    /**
    * Fetches the observed query and updates the result once the fetch settles. Used by `refetch` and,
    * in `InfiniteQueryObserver`, to fetch more pages.
    * @param fetchOptions - Options for this fetch. `cancelRefetch` defaults to `true`.
    * @returns A promise that resolves with the updated result.
    */
    fetch(fetchOptions) {
      return __privateMethod(this, _QueryObserver_instances, executeFetch_fn).call(this, {
        ...fetchOptions,
        cancelRefetch: fetchOptions.cancelRefetch ?? true
      }).then(() => {
        this.updateResult();
        return __privateGet(this, _currentResult);
      });
    }
    /**
    * Computes the result for a query and options from the query's state, applying `select`,
    * `placeholderData`, and the derived flags. Subclasses override it to add their own fields.
    * @param query - The query to compute the result for.
    * @param options - The observer options to compute the result with.
    * @returns The computed result.
    */
    createResult(query, options) {
      const prevQuery = __privateGet(this, _currentQuery);
      const prevOptions = this.options;
      const prevResult = __privateGet(this, _currentResult);
      const prevResultState = __privateGet(this, _currentResultState);
      const prevResultOptions = __privateGet(this, _currentResultOptions);
      const queryInitialState = query !== prevQuery ? query.state : __privateGet(this, _currentQueryInitialState);
      const { state } = query;
      let newState = { ...state };
      let isPlaceholderData = false;
      let data;
      if (options._optimisticResults) {
        const mounted = this.hasListeners();
        const fetchOnMount = !mounted && shouldFetchOnMount(query, options);
        const fetchOptionally = mounted && shouldFetchOptionally(query, prevQuery, options, prevOptions);
        if (fetchOnMount || fetchOptionally) newState = {
          ...newState,
          ...fetchState(state.data, query.options)
        };
        if (options._optimisticResults === "isRestoring") newState.fetchStatus = "idle";
      }
      let { error, errorUpdatedAt, status } = newState;
      data = newState.data;
      let skipSelect = false;
      if (options.placeholderData !== void 0 && data === void 0 && status === "pending") {
        let placeholderData;
        if (prevResult?.isPlaceholderData && options.placeholderData === prevResultOptions?.placeholderData) {
          placeholderData = prevResult.data;
          skipSelect = true;
        } else placeholderData = typeof options.placeholderData === "function" ? options.placeholderData(__privateGet(this, _lastQueryWithDefinedData)?.state.data, __privateGet(this, _lastQueryWithDefinedData)) : options.placeholderData;
        if (placeholderData !== void 0) {
          status = "success";
          data = replaceData(prevResult?.data, placeholderData, options);
          isPlaceholderData = true;
        }
      }
      if (options.select && data !== void 0 && !skipSelect) {
        if (prevResult && data === prevResultState?.data && options.select === __privateGet(this, _selectFn)) data = __privateGet(this, _selectResult);
        else try {
          __privateSet(this, _selectFn, options.select);
          data = options.select(data);
          data = replaceData(prevResult?.data, data, options);
          __privateSet(this, _selectResult, data);
          __privateSet(this, _selectError, null);
        } catch (selectError) {
          __privateSet(this, _selectError, selectError);
        }
      } else if (data === void 0) __privateSet(this, _selectError, null);
      if (__privateGet(this, _selectError)) {
        error = __privateGet(this, _selectError);
        data = __privateGet(this, _selectResult);
        errorUpdatedAt = Date.now();
        status = "error";
        isPlaceholderData = false;
      }
      const isFetching = newState.fetchStatus === "fetching";
      const isPending = status === "pending";
      const isError = status === "error";
      const isLoading = isPending && isFetching;
      const hasData = data !== void 0;
      return {
        status,
        fetchStatus: newState.fetchStatus,
        isPending,
        isSuccess: status === "success",
        isError,
        isInitialLoading: isLoading,
        isLoading,
        data,
        dataUpdatedAt: newState.dataUpdatedAt,
        error,
        errorUpdatedAt,
        failureCount: newState.fetchFailureCount,
        failureReason: newState.fetchFailureReason,
        errorUpdateCount: newState.errorUpdateCount,
        isFetched: query.isFetched(),
        isFetchedAfterMount: newState.dataUpdateCount > queryInitialState.dataUpdateCount || newState.errorUpdateCount > queryInitialState.errorUpdateCount,
        isFetching,
        isRefetching: isFetching && !isPending,
        isLoadingError: isError && !hasData,
        isPaused: newState.fetchStatus === "paused",
        isPlaceholderData,
        isRefetchError: isError && hasData,
        isStale: isStale(query, options),
        refetch: this.refetch,
        isEnabled: resolveQueryValue(options.enabled, query) !== false
      };
    }
    /**
    * Recomputes and stores the current result from the current query/options, notifying listeners
    * if it changed. Framework adapters call this right after subscribing to make sure no query
    * update was missed in the gap between creating the observer and subscribing to it.
    */
    updateResult() {
      const prevResult = __privateGet(this, _currentResult);
      const nextResult = this.createResult(__privateGet(this, _currentQuery), this.options);
      __privateSet(this, _currentResultState, __privateGet(this, _currentQuery).state);
      __privateSet(this, _currentResultOptions, this.options);
      if (__privateGet(this, _currentResultState).data !== void 0) __privateSet(this, _lastQueryWithDefinedData, __privateGet(this, _currentQuery));
      if (shallowEqualObjects(nextResult, prevResult)) return;
      __privateSet(this, _currentResult, nextResult);
      const shouldNotifyListeners = () => {
        if (!prevResult) return true;
        const { notifyOnChangeProps } = this.options;
        const notifyOnChangePropsValue = typeof notifyOnChangeProps === "function" ? notifyOnChangeProps() : notifyOnChangeProps;
        if (notifyOnChangePropsValue === "all" || !notifyOnChangePropsValue && !__privateGet(this, _trackedProps).size) return true;
        const includedProps = new Set(notifyOnChangePropsValue ?? __privateGet(this, _trackedProps));
        if (this.options.throwOnError) includedProps.add("error");
        return Object.keys(__privateGet(this, _currentResult)).some((key) => {
          const typedKey = key;
          return __privateGet(this, _currentResult)[typedKey] !== prevResult[typedKey] && includedProps.has(typedKey);
        });
      };
      const notifyListeners = shouldNotifyListeners();
      notifyManager.batch(() => {
        if (notifyListeners) this.listeners.forEach((listener) => {
          listener(__privateGet(this, _currentResult));
        });
        __privateGet(this, _client2).getQueryCache().notify({
          query: __privateGet(this, _currentQuery),
          type: "observerResultsUpdated"
        });
      });
    }
    /**
    * Updates the observer's result when the observed query changes, and reschedules its timers if it
    * has listeners.
    * @internal
    */
    onQueryUpdate() {
      this.updateResult();
      if (this.hasListeners()) __privateMethod(this, _QueryObserver_instances, updateTimers_fn).call(this);
    }
  }, _client2 = new WeakMap(), _currentQuery = new WeakMap(), _currentQueryInitialState = new WeakMap(), _currentResult = new WeakMap(), _currentResultState = new WeakMap(), _currentResultOptions = new WeakMap(), _selectError = new WeakMap(), _selectFn = new WeakMap(), _selectResult = new WeakMap(), _lastQueryWithDefinedData = new WeakMap(), _staleTimeoutId = new WeakMap(), _refetchIntervalId = new WeakMap(), _currentRefetchInterval = new WeakMap(), _trackedProps = new WeakMap(), _QueryObserver_instances = new WeakSet(), executeFetch_fn = function(fetchOptions) {
    __privateMethod(this, _QueryObserver_instances, updateQuery_fn).call(this);
    let promise = __privateGet(this, _currentQuery).fetch(this.options, fetchOptions);
    if (!fetchOptions?.throwOnError) promise = promise.catch(noop);
    return promise;
  }, shouldScheduleTimer_fn = function(timeout) {
    return !isServer() && resolveQueryValue(this.options.enabled, __privateGet(this, _currentQuery)) !== false && isValidTimeout(timeout);
  }, updateStaleTimeout_fn = function() {
    __privateMethod(this, _QueryObserver_instances, clearStaleTimeout_fn).call(this);
    const staleTime = resolveQueryValue(this.options.staleTime, __privateGet(this, _currentQuery));
    if (__privateGet(this, _currentResult).isStale || !__privateMethod(this, _QueryObserver_instances, shouldScheduleTimer_fn).call(this, staleTime)) return;
    const timeout = timeUntilStale(__privateGet(this, _currentResult).dataUpdatedAt, staleTime) + 1;
    __privateSet(this, _staleTimeoutId, timeoutManager.setTimeout(() => {
      if (!__privateGet(this, _currentResult).isStale) this.updateResult();
    }, timeout));
  }, computeRefetchInterval_fn = function() {
    return resolveQueryValue(this.options.refetchInterval, __privateGet(this, _currentQuery)) ?? false;
  }, updateRefetchInterval_fn = function(nextInterval) {
    __privateMethod(this, _QueryObserver_instances, clearRefetchInterval_fn).call(this);
    __privateSet(this, _currentRefetchInterval, nextInterval);
    if (__privateGet(this, _currentRefetchInterval) === 0 || !__privateMethod(this, _QueryObserver_instances, shouldScheduleTimer_fn).call(this, __privateGet(this, _currentRefetchInterval))) return;
    __privateSet(this, _refetchIntervalId, timeoutManager.setInterval(() => {
      if (this.options.refetchIntervalInBackground || focusManager.isFocused()) __privateMethod(this, _QueryObserver_instances, executeFetch_fn).call(this);
    }, __privateGet(this, _currentRefetchInterval)));
  }, updateTimers_fn = function() {
    __privateMethod(this, _QueryObserver_instances, updateStaleTimeout_fn).call(this);
    __privateMethod(this, _QueryObserver_instances, updateRefetchInterval_fn).call(this, __privateMethod(this, _QueryObserver_instances, computeRefetchInterval_fn).call(this));
  }, clearStaleTimeout_fn = function() {
    if (__privateGet(this, _staleTimeoutId) !== void 0) {
      timeoutManager.clearTimeout(__privateGet(this, _staleTimeoutId));
      __privateSet(this, _staleTimeoutId, void 0);
    }
  }, clearRefetchInterval_fn = function() {
    if (__privateGet(this, _refetchIntervalId) !== void 0) {
      timeoutManager.clearInterval(__privateGet(this, _refetchIntervalId));
      __privateSet(this, _refetchIntervalId, void 0);
    }
  }, updateQuery_fn = function() {
    const query = __privateGet(this, _client2).getQueryCache().build(__privateGet(this, _client2), this.options);
    if (query === __privateGet(this, _currentQuery)) return;
    const prevQuery = __privateGet(this, _currentQuery);
    __privateSet(this, _currentQuery, query);
    __privateSet(this, _currentQueryInitialState, query.state);
    if (this.hasListeners()) {
      prevQuery?.removeObserver(this);
      query.addObserver(this);
    }
  }, _f);
  function shouldLoadOnMount(query, options) {
    return resolveQueryValue(options.enabled, query) !== false && query.state.data === void 0 && !(query.state.status === "error" && resolveQueryValue(options.retryOnMount, query) === false);
  }
  function shouldFetchOnMount(query, options) {
    return shouldLoadOnMount(query, options) || query.state.data !== void 0 && shouldFetchOn(query, options, options.refetchOnMount);
  }
  function shouldFetchOn(query, options, field) {
    if (resolveQueryValue(options.enabled, query) !== false && resolveQueryValue(options.staleTime, query) !== "static") {
      const value = resolveQueryValue(field, query);
      return value === "always" || value !== false && isStale(query, options);
    }
    return false;
  }
  function shouldFetchOptionally(query, prevQuery, options, prevOptions) {
    return (query !== prevQuery || resolveQueryValue(prevOptions.enabled, query) === false) && (!options.suspense || query.state.status !== "error") && isStale(query, options);
  }
  function isStale(query, options) {
    return resolveQueryValue(options.enabled, query) !== false && query.isStaleByTime(resolveQueryValue(options.staleTime, query));
  }
  var InfiniteQueryObserver = class extends QueryObserver {
    constructor(client2, options) {
      super(client2, options);
    }
    bindMethods() {
      super.bindMethods();
      this.fetchNextPage = this.fetchNextPage.bind(this);
      this.fetchPreviousPage = this.fetchPreviousPage.bind(this);
    }
    /**
    * Updates the observer's options. Behaves the same as
    * `QueryObserver.setOptions`, additionally marking the options as
    * belonging to an infinite query before delegating to the base
    * implementation.
    * @param options - The new infinite query observer options.
    */
    setOptions(options) {
      options._type = "infinite";
      super.setOptions(options);
    }
    /**
    * The infinite-query counterpart of {@link QueryObserver#getOptimisticResult}, marking the
    * options as an infinite query before delegating to it. Called by framework adapters (e.g.
    * `useInfiniteQuery`) ahead of subscribing, to compute the current `InfiniteQueryObserverResult`
    * synchronously.
    * @param options - The defaulted infinite query observer options to compute the result for.
    * @returns The result for the given options.
    */
    getOptimisticResult(options) {
      options._type = "infinite";
      return super.getOptimisticResult(options);
    }
    /**
    * Fetches the next page of the infinite query and returns a promise that
    * resolves with the resulting `InfiniteQueryObserverResult`. The page
    * param used for the fetch is determined by `getNextPageParam`, which
    * receives the current pages/page params and whose result also determines
    * `hasNextPage`.
    * @param options - Set `cancelRefetch` to `false` to ignore the call while a fetch is running,
    * and `throwOnError` to `true` to reject when the fetch fails.
    * @returns A promise that resolves with the result after the next page is fetched. With
    * `cancelRefetch: false`, a running fetch is reused instead, so the next page may not be fetched.
    * @see {@link InfiniteQueryObserver#fetchPreviousPage}
    * @example
    * ```ts
    * const { hasNextPage } = observer.getCurrentResult()
    *
    * if (hasNextPage) {
    *   await observer.fetchNextPage()
    * }
    * ```
    */
    fetchNextPage(options) {
      return this.fetch({
        ...options,
        meta: { fetchMore: { direction: "forward" } }
      });
    }
    /**
    * Fetches the previous page of the infinite query and returns a promise
    * that resolves with the resulting `InfiniteQueryObserverResult`. The page
    * param used for the fetch is determined by `getPreviousPageParam`, which
    * receives the current pages/page params and whose result also determines
    * `hasPreviousPage`.
    * @param options - Set `cancelRefetch` to `false` to ignore the call while a fetch is running,
    * and `throwOnError` to `true` to reject when the fetch fails.
    * @returns A promise that resolves with the result after the previous page is fetched. With
    * `cancelRefetch: false`, a running fetch is reused instead, so the previous page may not be fetched.
    * @see {@link InfiniteQueryObserver#fetchNextPage}
    * @example
    * ```ts
    * const { hasPreviousPage } = observer.getCurrentResult()
    *
    * if (hasPreviousPage) {
    *   await observer.fetchPreviousPage()
    * }
    * ```
    */
    fetchPreviousPage(options) {
      return this.fetch({
        ...options,
        meta: { fetchMore: { direction: "backward" } }
      });
    }
    createResult(query, options) {
      const { state } = query;
      const parentResult = super.createResult(query, options);
      const { isFetching, isRefetching, isError, isRefetchError } = parentResult;
      const fetchDirection = state.fetchMeta?.fetchMore?.direction;
      const isFetchNextPageError = isError && fetchDirection === "forward";
      const isFetchingNextPage = isFetching && fetchDirection === "forward";
      const isFetchPreviousPageError = isError && fetchDirection === "backward";
      const isFetchingPreviousPage = isFetching && fetchDirection === "backward";
      return {
        ...parentResult,
        fetchNextPage: this.fetchNextPage,
        fetchPreviousPage: this.fetchPreviousPage,
        hasNextPage: hasNextPage(options, state.data),
        hasPreviousPage: hasPreviousPage(options, state.data),
        isFetchNextPageError,
        isFetchingNextPage,
        isFetchPreviousPageError,
        isFetchingPreviousPage,
        isRefetchError: isRefetchError && !isFetchNextPageError && !isFetchPreviousPageError,
        isRefetching: isRefetching && !isFetchingNextPage && !isFetchingPreviousPage
      };
    }
  };
  var Mutation = (_g = class extends Removable {
    constructor(config) {
      super();
      __privateAdd(this, _Mutation_instances);
      __privateAdd(this, _client3);
      __privateAdd(this, _observers);
      __privateAdd(this, _mutationCache);
      __privateAdd(this, _retryer2);
      __privateSet(this, _client3, config.client);
      this.mutationId = config.mutationId;
      __privateSet(this, _mutationCache, config.mutationCache);
      __privateSet(this, _observers, []);
      this.state = config.state || getDefaultState();
      this.setOptions(config.options);
      this.scheduleGc();
    }
    /**
    * Replaces the mutation's options and applies their `gcTime`.
    * @internal
    * @param options - The new mutation options.
    */
    setOptions(options) {
      this.options = options;
      this.updateGcTime(this.options.gcTime);
    }
    /**
    * The `meta` object passed in the mutation's options, if any.
    * @returns The mutation's `meta`, or `undefined` if none was set.
    */
    get meta() {
      return this.options.meta;
    }
    /**
    * Subscribes an observer to the mutation and stops its garbage collection.
    * @internal
    * @param observer - The observer to add. Adding an observer that is already subscribed does
    * nothing.
    */
    addObserver(observer) {
      if (!__privateGet(this, _observers).includes(observer)) {
        __privateGet(this, _observers).push(observer);
        this.clearGcTimeout();
        __privateGet(this, _mutationCache).notify({
          type: "observerAdded",
          mutation: this,
          observer
        });
      }
    }
    /**
    * Unsubscribes an observer from the mutation.
    * @internal
    * @param observer - The observer to remove. Garbage collection is scheduled afterwards.
    */
    removeObserver(observer) {
      __privateSet(this, _observers, __privateGet(this, _observers).filter((x) => x !== observer));
      this.scheduleGc();
      __privateGet(this, _mutationCache).notify({
        type: "observerRemoved",
        mutation: this,
        observer
      });
    }
    optionalRemove() {
      if (!__privateGet(this, _observers).length) {
        if (this.state.status === "pending") this.scheduleGc();
        else __privateGet(this, _mutationCache).remove(this);
      }
    }
    /**
    * Resumes a mutation that is currently paused or was restored from a
    * dehydrated, still-`pending` state.
    *
    * - If this mutation has an active retryer (it paused mid-attempt, e.g. due
    *   to the network mode or scope-based queuing), its retryer is resumed.
    * - Otherwise, if the mutation's status is still `pending` (e.g. it was
    *   dehydrated while an attempt was in flight and never got a retryer in
    *   this instance), `execute` is called again with the last known variables.
    * - Otherwise the mutation has already settled and this resolves immediately
    *   without running anything again.
    * @returns A promise that settles with the resumed mutation: it rejects if the mutation fails.
    * It resolves immediately if the mutation has already settled.
    * @see {@link Mutation#execute}
    * @example
    * ```ts
    * // typically driven by reconnect handling, e.g. queryClient.resumePausedMutations()
    * const mutation = mutationCache.find({ mutationKey: ['addPost'] })
    * await mutation?.continue()
    * ```
    */
    continue() {
      return __privateGet(this, _retryer2)?.continue() ?? (this.state.status === "pending" ? this.execute(this.state.variables) : Promise.resolve());
    }
    /**
    * Runs the mutation function for the given variables through a retryer, and
    * drives the mutation's state and lifecycle callbacks through to settlement.
    *
    * If this mutation's state is already `pending` when `execute` is called
    * (i.e. it was restored, still in-flight, from a dehydrated state), the
    * `onMutate` step is skipped and a `continue` action is dispatched to
    * unpause it; otherwise a `pending` action is dispatched first, then the
    * mutation cache's `onMutate` and the mutation's own `onMutate` option are
    * awaited in that order, and the resulting context is stored.
    *
    * The mutation function is then run (subject to `retry`/`retryDelay`/
    * `networkMode`, and to the mutation cache's scope-based serialization).
    * On success, the cache's `onSuccess`/`onSettled` callbacks run before the
    * mutation's own `onSuccess`/`onSettled` options, a `success` action is
    * dispatched, and the resolved data is returned. On failure, the same
    * cache-then-option ordering is used for `onError`/`onSettled`, but each of
    * those four callbacks is individually caught so that a throwing callback
    * cannot mask the original error; an `error` action is then dispatched and
    * the original error is re-thrown.
    * @param variables - The variables passed to the `mutationFn`.
    * @returns A promise that resolves with the mutation's data, or rejects with its error.
    * @see {@link Mutation#continue}
    * @example
    * ```ts
    * // Called internally by `MutationObserver.mutate` and `Mutation.continue` —
    * // applications normally trigger mutations through those, not this method.
    * const data = await mutation.execute(variables)
    * ```
    */
    async execute(variables) {
      const onContinue = () => {
        __privateMethod(this, _Mutation_instances, dispatch_fn2).call(this, { type: "continue" });
      };
      const mutationFnContext = {
        client: __privateGet(this, _client3),
        meta: this.options.meta,
        mutationKey: this.options.mutationKey
      };
      const retryer = __privateSet(this, _retryer2, createRetryer({
        fn: () => {
          if (!this.options.mutationFn) return Promise.reject(/* @__PURE__ */ new Error("No mutationFn found"));
          return this.options.mutationFn(variables, mutationFnContext);
        },
        onFail: (failureCount, error) => {
          __privateMethod(this, _Mutation_instances, dispatch_fn2).call(this, {
            type: "failed",
            failureCount,
            error
          });
        },
        onPause: () => {
          __privateMethod(this, _Mutation_instances, dispatch_fn2).call(this, { type: "pause" });
        },
        onContinue,
        retry: this.options.retry ?? 0,
        retryDelay: this.options.retryDelay,
        networkMode: this.options.networkMode,
        canRun: () => __privateGet(this, _mutationCache).canRun(this)
      }));
      const restored = this.state.status === "pending";
      const isPaused = !retryer.canStart();
      try {
        if (restored) onContinue();
        else {
          __privateMethod(this, _Mutation_instances, dispatch_fn2).call(this, {
            type: "pending",
            variables,
            isPaused
          });
          if (__privateGet(this, _mutationCache).config.onMutate) await __privateGet(this, _mutationCache).config.onMutate(variables, this, mutationFnContext);
          const context = await this.options.onMutate?.(variables, mutationFnContext);
          if (context !== this.state.context) __privateMethod(this, _Mutation_instances, dispatch_fn2).call(this, {
            type: "pending",
            context,
            variables,
            isPaused
          });
        }
        const data = await retryer.start();
        await __privateGet(this, _mutationCache).config.onSuccess?.(data, variables, this.state.context, this, mutationFnContext);
        await this.options.onSuccess?.(data, variables, this.state.context, mutationFnContext);
        await __privateGet(this, _mutationCache).config.onSettled?.(data, null, this.state.variables, this.state.context, this, mutationFnContext);
        await this.options.onSettled?.(data, null, variables, this.state.context, mutationFnContext);
        __privateMethod(this, _Mutation_instances, dispatch_fn2).call(this, {
          type: "success",
          data
        });
        return data;
      } catch (error) {
        try {
          await __privateGet(this, _mutationCache).config.onError?.(error, variables, this.state.context, this, mutationFnContext);
        } catch (e) {
          Promise.reject(e);
        }
        try {
          await this.options.onError?.(error, variables, this.state.context, mutationFnContext);
        } catch (e) {
          Promise.reject(e);
        }
        try {
          await __privateGet(this, _mutationCache).config.onSettled?.(void 0, error, this.state.variables, this.state.context, this, mutationFnContext);
        } catch (e) {
          Promise.reject(e);
        }
        try {
          await this.options.onSettled?.(void 0, error, variables, this.state.context, mutationFnContext);
        } catch (e) {
          Promise.reject(e);
        }
        __privateMethod(this, _Mutation_instances, dispatch_fn2).call(this, {
          type: "error",
          error
        });
        throw error;
      } finally {
        if (__privateGet(this, _retryer2) === retryer) __privateSet(this, _retryer2, void 0);
        __privateGet(this, _mutationCache).runNext(this);
      }
    }
  }, _client3 = new WeakMap(), _observers = new WeakMap(), _mutationCache = new WeakMap(), _retryer2 = new WeakMap(), _Mutation_instances = new WeakSet(), dispatch_fn2 = function(action) {
    const reducer = (state) => {
      switch (action.type) {
        case "failed":
          return {
            ...state,
            failureCount: action.failureCount,
            failureReason: action.error
          };
        case "pause":
          return {
            ...state,
            isPaused: true
          };
        case "continue":
          return {
            ...state,
            isPaused: false
          };
        case "pending":
          return {
            ...state,
            context: action.context,
            data: void 0,
            failureCount: 0,
            failureReason: null,
            error: null,
            isPaused: action.isPaused,
            status: "pending",
            variables: action.variables,
            submittedAt: Date.now()
          };
        case "success":
          return {
            ...state,
            data: action.data,
            failureCount: 0,
            failureReason: null,
            error: null,
            status: "success",
            isPaused: false
          };
        case "error":
          return {
            ...state,
            data: void 0,
            error: action.error,
            failureCount: state.failureCount + 1,
            failureReason: action.error,
            isPaused: false,
            status: "error"
          };
      }
    };
    this.state = reducer(this.state);
    notifyManager.batch(() => {
      __privateGet(this, _observers).forEach((observer) => {
        observer.onMutationUpdate(action);
      });
      __privateGet(this, _mutationCache).notify({
        mutation: this,
        type: "updated",
        action
      });
    });
  }, _g);
  function getDefaultState() {
    return {
      context: void 0,
      data: void 0,
      error: null,
      failureCount: 0,
      failureReason: null,
      isPaused: false,
      status: "idle",
      variables: void 0,
      submittedAt: 0
    };
  }
  var MutationCache = (_h = class extends Subscribable {
    constructor(config = {}) {
      super();
      __privateAdd(this, _mutations);
      __privateAdd(this, _scopes);
      __privateAdd(this, _mutationId);
      this.config = config;
      __privateSet(this, _mutations, /* @__PURE__ */ new Set());
      __privateSet(this, _scopes, /* @__PURE__ */ new Map());
      __privateSet(this, _mutationId, 0);
    }
    /**
    * Creates a mutation and adds it to the cache.
    * @internal
    * @param client - The client the mutation belongs to, used to default its options.
    * @param options - The mutation options. They are defaulted with {@link
    * QueryClient#defaultMutationOptions}.
    * @param state - The initial state of the mutation, e.g. when restoring a dehydrated mutation.
    * @returns The new mutation, already added to the cache.
    */
    build(client2, options, state) {
      const mutation = new Mutation({
        client: client2,
        mutationCache: this,
        mutationId: ++__privateWrapper(this, _mutationId)._,
        options: client2.defaultMutationOptions(options),
        state
      });
      this.add(mutation);
      return mutation;
    }
    /**
    * Adds a mutation to the cache.
    * @internal
    * @param mutation - The mutation to add. If it has a `scope`, it is queued in that scope.
    */
    add(mutation) {
      __privateGet(this, _mutations).add(mutation);
      const scope = scopeFor(mutation);
      if (typeof scope === "string") {
        const scopedMutations = __privateGet(this, _scopes).get(scope);
        if (scopedMutations) scopedMutations.push(mutation);
        else __privateGet(this, _scopes).set(scope, [mutation]);
      }
      this.notify({
        type: "added",
        mutation
      });
    }
    /**
    * Removes a mutation from the cache.
    * @internal
    * @param mutation - The mutation to remove, also from its scope's queue.
    */
    remove(mutation) {
      if (__privateGet(this, _mutations).delete(mutation)) {
        const scope = scopeFor(mutation);
        if (typeof scope === "string") {
          const scopedMutations = __privateGet(this, _scopes).get(scope);
          if (scopedMutations) {
            if (scopedMutations.length > 1) {
              const index = scopedMutations.indexOf(mutation);
              if (index !== -1) scopedMutations.splice(index, 1);
            } else if (scopedMutations[0] === mutation) __privateGet(this, _scopes).delete(scope);
          }
        }
      }
      this.notify({
        type: "removed",
        mutation
      });
    }
    /**
    * Checks whether a mutation can run now, given the other mutations in its `scope`.
    * @internal
    * @param mutation - The mutation to check.
    * @returns `true` if the mutation has no `scope`, or no other mutation in its scope is pending
    * ahead of it.
    */
    canRun(mutation) {
      const scope = scopeFor(mutation);
      if (typeof scope === "string") {
        const firstPendingMutation = __privateGet(this, _scopes).get(scope)?.find((m) => m.state.status === "pending");
        return !firstPendingMutation || firstPendingMutation === mutation;
      } else return true;
    }
    /**
    * Continues the next paused mutation in the same `scope` after a mutation finishes.
    * @internal
    * @param mutation - The mutation that finished.
    * @returns A promise that resolves once the next paused mutation in the same scope has continued,
    * or immediately if there is none.
    */
    runNext(mutation) {
      const scope = scopeFor(mutation);
      if (typeof scope === "string") return __privateGet(this, _scopes).get(scope)?.find((m) => m !== mutation && m.state.isPaused)?.continue() ?? Promise.resolve();
      else return Promise.resolve();
    }
    /**
    * Removes all mutations from the cache.
    * @example
    * ```ts
    * const mutationCache = queryClient.getMutationCache()
    *
    * mutationCache.clear()
    * ```
    */
    clear() {
      notifyManager.batch(() => {
        const mutations = this.getAll();
        __privateGet(this, _mutations).clear();
        __privateGet(this, _scopes).clear();
        mutations.forEach((mutation) => {
          this.notify({
            type: "removed",
            mutation
          });
        });
      });
    }
    /**
    * Returns all mutations within the cache.
    *
    * This is not typically needed for most applications, but can come in handy when needing more
    * information about a mutation in rare scenarios.
    * @returns Every mutation in the cache.
    * @example
    * ```ts
    * const mutationCache = queryClient.getMutationCache()
    *
    * const mutations = mutationCache.getAll()
    * ```
    */
    getAll() {
      return Array.from(__privateGet(this, _mutations));
    }
    /**
    * A slightly more advanced method that can be used to get an existing mutation instance from
    * the cache. If the mutation does not exist, `undefined` is returned.
    *
    * This is not typically needed for most applications, but can come in handy when needing more
    * information about a mutation in rare scenarios.
    * @param filters - The filters to match. `exact` defaults to `true`.
    * @returns The first matching mutation, or `undefined`.
    * @see {@link MutationCache#findAll}
    * @example
    * ```ts
    * const mutationCache = queryClient.getMutationCache()
    *
    * const mutation = mutationCache.find({ mutationKey: ['addPost'] })
    * ```
    */
    find(filters2) {
      const defaultedFilters = {
        exact: true,
        ...filters2
      };
      return this.getAll().find((mutation) => matchMutation(defaultedFilters, mutation));
    }
    /**
    * An even more advanced method that can be used to get existing mutation instances from the
    * cache that match the given filters. If no mutations match, an empty array is returned.
    *
    * This is not typically needed for most applications, but can come in handy when needing more
    * information about mutations in rare scenarios.
    * @param filters - The filters to match. Without filters, every mutation is returned.
    * @returns The matching mutations.
    * @see {@link MutationCache#find}
    * @example
    * ```ts
    * const mutationCache = queryClient.getMutationCache()
    *
    * const mutations = mutationCache.findAll({ mutationKey: ['addPost'] })
    * ```
    */
    findAll(filters2 = {}) {
      return this.getAll().filter((mutation) => matchMutation(filters2, mutation));
    }
    /**
    * Notifies every cache listener of an event, in one batch.
    * @internal
    * @param event - The event passed to every listener.
    */
    notify(event) {
      notifyManager.batch(() => {
        this.listeners.forEach((listener) => {
          listener(event);
        });
      });
    }
    /**
    * Continues every paused mutation, e.g. when the app comes back online.
    * @internal
    * @returns A promise that resolves once every paused mutation has continued and settled.
    */
    resumePausedMutations() {
      const pausedMutations = this.getAll().filter((x) => x.state.isPaused);
      return notifyManager.batch(() => Promise.all(pausedMutations.map((mutation) => mutation.continue().catch(noop))));
    }
  }, _mutations = new WeakMap(), _scopes = new WeakMap(), _mutationId = new WeakMap(), _h);
  function scopeFor(mutation) {
    return mutation.options.scope?.id;
  }
  var MutationObserver = (_i = class extends Subscribable {
    constructor(client2, options) {
      super();
      __privateAdd(this, _MutationObserver_instances);
      __privateAdd(this, _client4);
      __privateAdd(this, _currentResult2);
      __privateAdd(this, _currentMutation);
      __privateAdd(this, _mutateOptions);
      __privateSet(this, _client4, client2);
      this.setOptions(options);
      this.bindMethods();
      __privateMethod(this, _MutationObserver_instances, updateResult_fn).call(this);
    }
    /**
    * Binds the methods of the result (`mutate` and `reset`) to the observer, so they keep working when
    * destructured from it.
    */
    bindMethods() {
      this.mutate = this.mutate.bind(this);
      this.reset = this.reset.bind(this);
    }
    /**
    * Updates the observer's options.
    *
    * If the new `mutationKey` differs from the previous one (and both were
    * defined), the observer is reset, detaching it from the mutation it was
    * observing. Otherwise, if the currently observed mutation is still
    * `pending`, its options are updated in place as well.
    * @param options - The new mutation observer options. They are defaulted with {@link
    * QueryClient#defaultMutationOptions} before being applied.
    * @example
    * ```ts
    * observer.setOptions({
    *   mutationFn: (variables: { title: string }) => addPost(variables),
    *   onSuccess: (data) => console.log(data),
    * })
    * ```
    */
    setOptions(options) {
      const prevOptions = this.options;
      this.options = __privateGet(this, _client4).defaultMutationOptions(options);
      if (!shallowEqualObjects(this.options, prevOptions)) __privateGet(this, _client4).getMutationCache().notify({
        type: "observerOptionsUpdated",
        mutation: __privateGet(this, _currentMutation),
        observer: this
      });
      if (prevOptions?.mutationKey && this.options.mutationKey && hashKey(prevOptions.mutationKey) !== hashKey(this.options.mutationKey)) this.reset();
      else if (__privateGet(this, _currentMutation)?.state.status === "pending") __privateGet(this, _currentMutation).setOptions(this.options);
    }
    onSubscribe() {
      if (this.listeners.size === 1 && __privateGet(this, _currentMutation)) {
        __privateGet(this, _currentMutation).addObserver(this);
        __privateMethod(this, _MutationObserver_instances, updateResult_fn).call(this);
      }
    }
    onUnsubscribe() {
      if (!this.hasListeners()) __privateGet(this, _currentMutation)?.removeObserver(this);
    }
    /**
    * Updates the observer's result when the observed mutation changes, and notifies its listeners.
    * @internal
    * @param action - The action that updated the observed mutation, passed on to the observer's
    * callbacks.
    */
    onMutationUpdate(action) {
      __privateMethod(this, _MutationObserver_instances, updateResult_fn).call(this);
      __privateMethod(this, _MutationObserver_instances, notify_fn).call(this, action);
    }
    /**
    * Returns the observer's current result, derived from the observed
    * mutation's state (or the default, `idle` state if no mutation has been
    * built yet, e.g. before the first `mutate()` call or after `reset()`).
    * @returns The observer's latest result.
    */
    getCurrentResult() {
      return __privateGet(this, _currentResult2);
    }
    /**
    * Detaches the observer from the mutation it is currently observing (if
    * any) and resets the observed result back to its default, `idle` state.
    *
    * This does not cancel an in-flight mutation; the mutation itself keeps
    * running to completion and its own callbacks still fire, but this
    * observer stops reflecting its state and a subsequent `mutate()` call
    * will build a brand new mutation.
    * @see {@link MutationObserver#mutate}
    * @example
    * ```ts
    * observer.reset()
    * ```
    */
    reset() {
      __privateGet(this, _currentMutation)?.removeObserver(this);
      __privateSet(this, _currentMutation, void 0);
      __privateMethod(this, _MutationObserver_instances, updateResult_fn).call(this);
      __privateMethod(this, _MutationObserver_instances, notify_fn).call(this);
    }
    /**
    * Builds a new `Mutation` in the `MutationCache` using the observer's
    * current options, detaches this observer from any previously observed
    * mutation, attaches it to the new one, and executes it with the given
    * variables.
    *
    * The optional per-call `options` (`onSuccess`/`onError`/`onSettled`) are
    * invoked once the mutation settles, in addition to any callbacks defined
    * on the observer's own options.
    * @param variables - The variables passed to the `mutationFn`.
    * @param options - Per-call `onSuccess`, `onError`, and `onSettled` callbacks.
    * @returns A promise that resolves with the mutation's data, or rejects with its error.
    * @example
    * ```ts
    * await observer.mutate(
    *   { title: 'New post' },
    *   { onSuccess: (data) => console.log(data) },
    * )
    * ```
    */
    mutate(variables, options) {
      __privateSet(this, _mutateOptions, options);
      __privateGet(this, _currentMutation)?.removeObserver(this);
      __privateSet(this, _currentMutation, __privateGet(this, _client4).getMutationCache().build(__privateGet(this, _client4), this.options));
      __privateGet(this, _currentMutation).addObserver(this);
      return __privateGet(this, _currentMutation).execute(variables);
    }
  }, _client4 = new WeakMap(), _currentResult2 = new WeakMap(), _currentMutation = new WeakMap(), _mutateOptions = new WeakMap(), _MutationObserver_instances = new WeakSet(), updateResult_fn = function() {
    const state = __privateGet(this, _currentMutation)?.state ?? getDefaultState();
    __privateSet(this, _currentResult2, {
      ...state,
      isPending: state.status === "pending",
      isSuccess: state.status === "success",
      isError: state.status === "error",
      isIdle: state.status === "idle",
      mutate: this.mutate,
      reset: this.reset
    });
  }, notify_fn = function(action) {
    notifyManager.batch(() => {
      const mutateOptions = __privateGet(this, _mutateOptions);
      if (mutateOptions && this.hasListeners()) {
        const variables = __privateGet(this, _currentResult2).variables;
        const onMutateResult = __privateGet(this, _currentResult2).context;
        const context = {
          client: __privateGet(this, _client4),
          meta: this.options.meta,
          mutationKey: this.options.mutationKey
        };
        if (action?.type === "success") {
          try {
            mutateOptions.onSuccess?.(action.data, variables, onMutateResult, context);
          } catch (e) {
            Promise.reject(e);
          }
          try {
            mutateOptions.onSettled?.(action.data, null, variables, onMutateResult, context);
          } catch (e) {
            Promise.reject(e);
          }
        } else if (action?.type === "error") {
          try {
            mutateOptions.onError?.(action.error, variables, onMutateResult, context);
          } catch (e) {
            Promise.reject(e);
          }
          try {
            mutateOptions.onSettled?.(void 0, action.error, variables, onMutateResult, context);
          } catch (e) {
            Promise.reject(e);
          }
        }
      }
      this.listeners.forEach((listener) => {
        listener(__privateGet(this, _currentResult2));
      });
    });
  }, _i);
  var QueryCache = (_j = class extends Subscribable {
    constructor(config = {}) {
      super();
      __privateAdd(this, _queries);
      this.config = config;
      __privateSet(this, _queries, /* @__PURE__ */ new Map());
    }
    /**
    * Returns the existing `Query` instance for the given options' `queryKey`/`queryHash`, or
    * builds and adds a new one to the cache if none exists yet. Used by framework adapters and
    * plugins (e.g. broadcast/persistence) that need to get-or-create a `Query` directly, bypassing
    * the reactive `QueryObserver` machinery.
    * @param client - The client the query belongs to, used to default its options.
    * @param options - The query options, including the `queryKey`. A new query is created with the
    * options defaulted by {@link QueryClient#defaultQueryOptions}.
    * @param state - The initial state of a newly created query, e.g. when hydrating. Ignored if the
    * query already exists.
    * @returns The existing or newly created query.
    * @example
    * ```ts
    * const queryCache = queryClient.getQueryCache()
    *
    * const query = queryCache.build(queryClient, {
    *   queryKey: ['posts'],
    *   queryFn: fetchPosts,
    * })
    * ```
    */
    build(client2, options, state) {
      const queryKey = options.queryKey;
      const queryHash = options.queryHash ?? hashQueryKeyByOptions(queryKey, options);
      let query = this.get(queryHash);
      if (!query) {
        query = new Query({
          client: client2,
          queryKey,
          queryHash,
          options: client2.defaultQueryOptions(options),
          state,
          defaultOptions: client2.getQueryDefaults(queryKey)
        });
        this.add(query);
      }
      return query;
    }
    /**
    * Adds a query to the cache.
    * @internal
    * @param query - The query to add. If a query with the same hash is already cached, nothing
    * happens.
    */
    add(query) {
      if (!__privateGet(this, _queries).has(query.queryHash)) {
        __privateGet(this, _queries).set(query.queryHash, query);
        this.notify({
          type: "added",
          query
        });
      }
    }
    /**
    * Destroys the given `Query` and removes it from the cache, notifying subscribers with a
    * `'removed'` event. A no-op if the query is no longer the one currently stored under its hash
    * (e.g. it was already replaced). Used by plugins (e.g. the broadcast client) that mirror
    * removals across `QueryCache` instances.
    * @param query - The query to remove.
    * @example
    * ```ts
    * const queryCache = queryClient.getQueryCache()
    * const query = queryCache.find({ queryKey: ['posts'] })
    *
    * if (query) {
    *   queryCache.remove(query)
    * }
    * ```
    */
    remove(query) {
      if (__privateGet(this, _queries).get(query.queryHash) === query) {
        query.destroy();
        __privateGet(this, _queries).delete(query.queryHash);
        this.notify({
          type: "removed",
          query
        });
      }
    }
    /**
    * Removes all queries from the cache.
    * @example
    * ```ts
    * const queryCache = queryClient.getQueryCache()
    *
    * queryCache.clear()
    * ```
    */
    clear() {
      notifyManager.batch(() => {
        this.getAll().forEach((query) => {
          this.remove(query);
        });
      });
    }
    /**
    * Returns the `Query` instance stored under the given `queryHash`, or `undefined` if none
    * exists. Unlike {@link QueryCache#find}, this looks up by the already-computed hash rather
    * than by `QueryFilters`. Used by plugins (e.g. broadcast/hydration) that already have a hash
    * to look up directly.
    * @param queryHash - The hash of the query to look up.
    * @returns The query stored under the hash, or `undefined`.
    * @example
    * ```ts
    * const queryCache = queryClient.getQueryCache()
    * const queryHash = hashKey(['posts'])
    *
    * const query = queryCache.get(queryHash)
    * ```
    */
    get(queryHash) {
      return __privateGet(this, _queries).get(queryHash);
    }
    /**
    * Returns all queries within the cache.
    * @returns Every query in the cache.
    * @example
    * ```ts
    * const queryCache = queryClient.getQueryCache()
    *
    * const queries = queryCache.getAll()
    * ```
    */
    getAll() {
      return [...__privateGet(this, _queries).values()];
    }
    /**
    * A slightly more advanced method that can be used to get an existing query instance from the
    * cache. This instance not only contains all the state for the query, but all of the instances,
    * and underlying guts of the query as well. If the query does not exist, `undefined` is
    * returned.
    *
    * This is not typically needed for most applications, but can come in handy when needing more
    * information about a query in rare scenarios (e.g. looking at `query.state.dataUpdatedAt` to
    * decide whether a query is fresh enough to be used as an initial value).
    * @param filters - The filters to match, including the required `queryKey`. `exact` defaults to
    * `true`.
    * @returns The first matching query, or `undefined`.
    * @see {@link QueryCache#findAll}
    * @example
    * ```ts
    * const queryCache = queryClient.getQueryCache()
    *
    * const query = queryCache.find({ queryKey: ['posts'] })
    * ```
    */
    find(filters2) {
      const defaultedFilters = {
        exact: true,
        ...filters2
      };
      return this.getAll().find((query) => matchQuery(defaultedFilters, query));
    }
    /**
    * An even more advanced method that can be used to get existing query instances from the cache
    * that partially match a query key. If no queries match, an empty array is returned.
    *
    * This is not typically needed for most applications, but can come in handy when needing more
    * information about queries in rare scenarios.
    * @param filters - The filters to match. Without filters, every query is returned.
    * @returns The matching queries.
    * @see {@link QueryCache#find}
    * @example
    * ```ts
    * const queryCache = queryClient.getQueryCache()
    *
    * const queries = queryCache.findAll({ queryKey: ['posts'] })
    * ```
    */
    findAll(filters2 = {}) {
      const queries = this.getAll();
      return Object.keys(filters2).length > 0 ? queries.filter((query) => matchQuery(filters2, query)) : queries;
    }
    /**
    * Notifies every cache listener of an event, in one batch.
    * @internal
    * @param event - The event passed to every listener.
    */
    notify(event) {
      notifyManager.batch(() => {
        this.listeners.forEach((listener) => {
          listener(event);
        });
      });
    }
    /**
    * Calls {@link Query#onFocus} on every cached query, in one batch.
    * @internal
    */
    onFocus() {
      notifyManager.batch(() => {
        this.getAll().forEach((query) => {
          query.onFocus();
        });
      });
    }
    /**
    * Calls {@link Query#onOnline} on every cached query, in one batch.
    * @internal
    */
    onOnline() {
      notifyManager.batch(() => {
        this.getAll().forEach((query) => {
          query.onOnline();
        });
      });
    }
  }, _queries = new WeakMap(), _j);
  var QueryClient = (_k = class {
    constructor(config = {}) {
      __privateAdd(this, _queryCache);
      __privateAdd(this, _mutationCache2);
      __privateAdd(this, _defaultOptions2);
      __privateAdd(this, _queryDefaults);
      __privateAdd(this, _mutationDefaults);
      __privateAdd(this, _mountCount);
      __privateAdd(this, _unsubscribeFocus);
      __privateAdd(this, _unsubscribeOnline);
      __privateSet(this, _queryCache, config.queryCache || new QueryCache());
      __privateSet(this, _mutationCache2, config.mutationCache || new MutationCache());
      __privateSet(this, _defaultOptions2, config.defaultOptions || {});
      __privateSet(this, _queryDefaults, /* @__PURE__ */ new Map());
      __privateSet(this, _mutationDefaults, /* @__PURE__ */ new Map());
      __privateSet(this, _mountCount, 0);
    }
    /**
    * Called by a framework adapter's `QueryClientProvider`-equivalent when it mounts, to start
    * listening for focus/online events and resume paused mutations. Ref-counted via an internal
    * mount count, so nested or multiple providers sharing the same `QueryClient` don't tear down
    * the shared listeners until the last one unmounts.
    */
    mount() {
      __privateWrapper(this, _mountCount)._++;
      if (__privateGet(this, _mountCount) !== 1) return;
      __privateSet(this, _unsubscribeFocus, focusManager.subscribe(async (focused) => {
        if (focused) {
          await this.resumePausedMutations();
          __privateGet(this, _queryCache).onFocus();
        }
      }));
      __privateSet(this, _unsubscribeOnline, onlineManager.subscribe(async (online) => {
        if (online) {
          await this.resumePausedMutations();
          __privateGet(this, _queryCache).onOnline();
        }
      }));
    }
    /**
    * The inverse of {@link QueryClient#mount} — called by a framework adapter's
    * `QueryClientProvider`-equivalent when it unmounts. Only tears down the focus/online
    * listeners once the mount count returns to `0`.
    */
    unmount() {
      var _a2, _b2;
      __privateWrapper(this, _mountCount)._--;
      if (__privateGet(this, _mountCount) !== 0) return;
      (_a2 = __privateGet(this, _unsubscribeFocus)) == null ? void 0 : _a2.call(this);
      __privateSet(this, _unsubscribeFocus, void 0);
      (_b2 = __privateGet(this, _unsubscribeOnline)) == null ? void 0 : _b2.call(this);
      __privateSet(this, _unsubscribeOnline, void 0);
    }
    /**
    * Returns the number of queries in the cache that are currently fetching, optionally
    * matching a set of filters. This includes background-fetching, loading new pages, and
    * loading more infinite query results.
    * @param filters - Narrows down which fetching queries are counted. Without filters, every
    * fetching query is counted.
    * @returns The number of matching queries whose `fetchStatus` is `'fetching'`.
    * @example
    * ```ts
    * if (queryClient.isFetching()) {
    *   console.log('At least one query is fetching!')
    * }
    * ```
    */
    isFetching(filters2) {
      return __privateGet(this, _queryCache).findAll({
        ...filters2,
        fetchStatus: "fetching"
      }).length;
    }
    /**
    * Returns the number of mutations in the cache that are currently pending, optionally
    * matching a set of filters.
    * @param filters - Narrows down which pending mutations are counted. Without filters, every
    * pending mutation is counted.
    * @returns The number of matching mutations whose `status` is `'pending'`.
    * @example
    * ```ts
    * if (queryClient.isMutating()) {
    *   console.log('At least one mutation is pending!')
    * }
    * ```
    */
    isMutating(filters2) {
      return __privateGet(this, _mutationCache2).findAll({
        ...filters2,
        status: "pending"
      }).length;
    }
    /**
    * Imperative (non-reactive) way to retrieve data for a QueryKey.
    * Should only be used in callbacks or functions where reading the latest data is necessary, e.g. for optimistic updates.
    *
    * Hint: Do not use this function inside a component, because it won't receive updates.
    * Use `useQuery` to create a `QueryObserver` that subscribes to changes.
    * @param queryKey - The query key of the query to read.
    * @returns The cached data for the query, or `undefined` if no query with this key has been observed yet.
    * @see {@link QueryClient#getQueriesData}
    */
    getQueryData(queryKey) {
      const options = this.defaultQueryOptions({ queryKey });
      return __privateGet(this, _queryCache).get(options.queryHash)?.state.data;
    }
    /**
    * Returns the cached data of a query, or fetches it if there is none. With `revalidateIfStale`,
    * stale cached data is also refetched in the background.
    * @param options - The query options. If the query has no cached data yet, it is fetched with
    * these options.
    * @returns A promise that resolves to the cached data, or to the fetched data if nothing was
    * cached yet.
    * @deprecated Use queryClient.query({ ...options, staleTime: 'static' }) instead. This method will be removed in the next major version.
    */
    ensureQueryData(options) {
      const defaultedOptions = this.defaultQueryOptions(options);
      const query = __privateGet(this, _queryCache).build(this, defaultedOptions);
      const cachedData = query.state.data;
      if (cachedData === void 0) return this.fetchQuery(options);
      if (options.revalidateIfStale && query.isStaleByTime(resolveQueryValue(defaultedOptions.staleTime, query))) this.prefetchQuery(defaultedOptions);
      return Promise.resolve(cachedData);
    }
    /**
    * Imperative (non-reactive) way to retrieve the cached data of multiple queries at once.
    * Only queries matching the given filters are returned; if none match, an empty array is
    * returned.
    *
    * Because the matched queries can hold data of different shapes (e.g. a broad filter can match
    * queries with unrelated data types), the `TQueryFnData` generic defaults to `unknown` rather
    * than being inferred. Passing a more specific type is a convenience for call sites that know
    * every matched query holds the same shape — it is not checked against the actual cache
    * contents.
    * @param filters - The filters that select which queries to read.
    * @returns An array of query key and data pairs. The data is `undefined` for a query with no cached data.
    * @see {@link QueryClient#getQueryData}
    * @example
    * ```ts
    * const data = queryClient.getQueriesData({ queryKey: ['posts'] })
    * ```
    */
    getQueriesData(filters2) {
      return __privateGet(this, _queryCache).findAll(filters2).map(({ queryKey, state }) => {
        return [queryKey, state.data];
      });
    }
    /**
    * Synchronous way to immediately update a query's cached data. If the updater (or the value
    * passed) resolves to `undefined`, the cache is left untouched and no query is created;
    * otherwise, if the query does not exist yet, it will be created. To update multiple queries
    * at once by partially matching query keys, use {@link QueryClient#setQueriesData} instead.
    *
    * Updates must be performed immutably: do not mutate `oldData`, or data previously retrieved
    * via {@link QueryClient#getQueryData}, in place.
    * @param queryKey - The query key to set data for.
    * @param updater - Either the new data, or a function that receives the current data (which
    * may be `undefined`) and returns the new data.
    * @param options - Set `updatedAt` to override the timestamp the written data is recorded with.
    * @returns The data that was written, or `undefined` if the updater returned `undefined` — in that case
    * the write is skipped and the cache is left unchanged.
    * @example
    * ```ts
    * queryClient.setQueryData(['posts'], newPosts)
    *
    * // Or, using an updater function that receives the current data:
    * queryClient.setQueryData(['posts'], (oldPosts) => [...oldPosts, newPost])
    * ```
    */
    setQueryData(queryKey, updater, options) {
      const defaultedOptions = this.defaultQueryOptions({ queryKey });
      const prevData = __privateGet(this, _queryCache).get(defaultedOptions.queryHash)?.state.data;
      const data = functionalUpdate(updater, prevData);
      if (data === void 0) return;
      return __privateGet(this, _queryCache).build(this, defaultedOptions).setData(data, {
        ...options,
        manual: true
      });
    }
    /**
    * Synchronous way to immediately update the cached data of multiple queries at once, using
    * filters or partial query key matching. Only queries that already exist and match the given
    * filters are updated; no new cache entries are created. Internally this calls
    * {@link QueryClient#setQueryData} for each matching query.
    * @param filters - The filters that select which existing queries to update.
    * @param updater - Either the new data, or a function that receives each matched query's current
    * data (which may be `undefined`) and returns the new data.
    * @param options - Set `updatedAt` to override the timestamp the written data is recorded with.
    * @returns One `[queryKey, data]` tuple per matched query, in the same shape and with the same
    * `undefined` case as {@link QueryClient#setQueryData}.
    * @example
    * ```ts
    * queryClient.setQueriesData({ queryKey: ['posts'] }, (oldPosts) =>
    *   oldPosts ? oldPosts.filter((post) => post.id !== deletedId) : oldPosts,
    * )
    * ```
    */
    setQueriesData(filters2, updater, options) {
      return notifyManager.batch(() => __privateGet(this, _queryCache).findAll(filters2).map(({ queryKey }) => [queryKey, this.setQueryData(queryKey, updater, options)]));
    }
    /**
    * Imperative (non-reactive) way to retrieve an existing query's state. If the query does not
    * exist, `undefined` is returned.
    * @param queryKey - The query key of the query to read.
    * @returns The query's state, or `undefined` if no query with this key exists.
    * @example
    * ```ts
    * const state = queryClient.getQueryState(['posts'])
    * console.log(state?.dataUpdatedAt)
    * ```
    */
    getQueryState(queryKey) {
      const options = this.defaultQueryOptions({ queryKey });
      return __privateGet(this, _queryCache).get(options.queryHash)?.state;
    }
    /**
    * Removes queries from the cache that match the given filters. Unlike
    * {@link QueryClient#invalidateQueries} or {@link QueryClient#refetchQueries}, this removes
    * matching queries from the cache instead of refetching them. Without filters, every query in
    * the cache is removed.
    * @param filters - The filters that select which queries to remove. Without filters, every query
    * is removed.
    * @example
    * ```ts
    * queryClient.removeQueries({ queryKey: ['posts'], exact: true })
    * ```
    */
    removeQueries(filters2) {
      const queryCache = __privateGet(this, _queryCache);
      notifyManager.batch(() => {
        queryCache.findAll(filters2).forEach((query) => {
          queryCache.remove(query);
        });
      });
    }
    /**
    * Resets queries matching the given filters back to their initial state (e.g. any
    * `initialData`), notifying subscribers rather than removing them. Active queries among the
    * matched set are then refetched, and the returned promise resolves once that refetch settles.
    * @param filters - The filters that select which queries to reset. Without filters, every query
    * is reset.
    * @param options - Passed to the refetch of the active matched queries, e.g. `cancelRefetch` and
    * `throwOnError`.
    * @returns A promise that resolves once the refetch of the active matched queries settles.
    * @example
    * ```ts
    * await queryClient.resetQueries({ queryKey: ['posts'], exact: true })
    * ```
    */
    resetQueries(filters2, options) {
      const queryCache = __privateGet(this, _queryCache);
      return notifyManager.batch(() => {
        const matched = queryCache.findAll(filters2);
        const queriesToRefetch = new Set(matched);
        matched.forEach((query) => {
          query.reset();
        });
        return this.refetchQueries({
          type: "active",
          predicate: (query) => queriesToRefetch.has(query)
        }, options);
      });
    }
    /**
    * Cancels outgoing fetches for queries matching the given filters. Most useful when performing
    * optimistic updates, since any outgoing refetch that resolves afterwards would otherwise
    * overwrite the optimistic update. By default (`revert: true`), a cancelled query's data is
    * reverted to its state before the outgoing fetch started.
    *
    * The returned promise never rejects, even if individual cancellations fail.
    * @param filters - The filters that select which queries to cancel. Without filters, every query
    * is cancelled.
    * @param cancelOptions - Passed to each matched query's cancellation. `revert` defaults to
    * `true`.
    * @returns A promise that resolves once every cancellation has settled.
    * @example
    * ```ts
    * await queryClient.cancelQueries({ queryKey: ['posts'], exact: true })
    * ```
    */
    cancelQueries(filters2, cancelOptions = {}) {
      const defaultedCancelOptions = {
        revert: true,
        ...cancelOptions
      };
      const promises = notifyManager.batch(() => __privateGet(this, _queryCache).findAll(filters2).map((query) => query.cancel(defaultedCancelOptions)));
      return Promise.all(promises).then(noop).catch(noop);
    }
    /**
    * Marks queries matching the given filters as invalidated. Unlike
    * {@link QueryClient#removeQueries}, invalidated queries stay in the cache.
    *
    * Unless `filters.refetchType` is `'none'`, matching queries are then refetched via
    * {@link QueryClient#refetchQueries}, using `filters.refetchType` if set, otherwise
    * `filters.type`, otherwise `'active'`.
    * @param filters - The filters that select which queries to invalidate, plus `refetchType` to
    * control which of them to refetch afterwards. Without filters, every query is invalidated.
    * @param options - Passed to {@link QueryClient#refetchQueries}, e.g. `cancelRefetch` and
    * `throwOnError`.
    * @returns A promise that resolves once the refetch settles, or immediately if `refetchType` is
    * `'none'`.
    * @example
    * ```ts
    * await queryClient.invalidateQueries({ queryKey: ['posts'], refetchType: 'active' })
    * ```
    */
    invalidateQueries(filters2, options = {}) {
      return notifyManager.batch(() => {
        __privateGet(this, _queryCache).findAll(filters2).forEach((query) => {
          query.invalidate();
        });
        if (filters2?.refetchType === "none") return Promise.resolve();
        return this.refetchQueries({
          ...filters2,
          type: filters2?.refetchType ?? filters2?.type ?? "active"
        }, options);
      });
    }
    /**
    * Refetches queries matching the given filters, regardless of whether they are stale. Without
    * filters, every query in the cache is refetched. Queries that are disabled, or static (only
    * have observers with a static `staleTime`), are never refetched.
    *
    * By default (`cancelRefetch: true`), a currently running fetch is cancelled before the new
    * one starts. The returned promise resolves once all matching queries have settled; it does
    * not reject on individual query failures unless `throwOnError` is set.
    * @param filters - The filters that select which queries to refetch. Without filters, every query
    * in the cache is included.
    * @param options - Set `cancelRefetch` to `false` to keep a running fetch instead of cancelling
    * it, and `throwOnError` to `true` to reject when a refetch fails.
    * @returns A promise that resolves once every matched query has settled.
    * @example
    * ```ts
    * // refetch all active queries partially matching a query key:
    * await queryClient.refetchQueries({ queryKey: ['posts'], type: 'active' })
    * ```
    */
    refetchQueries(filters2, options = {}) {
      const fetchOptions = {
        ...options,
        cancelRefetch: options.cancelRefetch ?? true
      };
      const promises = notifyManager.batch(() => __privateGet(this, _queryCache).findAll(filters2).filter((query) => !query.isDisabled() && !query.isStatic()).map((query) => {
        let promise = query.fetch(void 0, fetchOptions);
        if (!fetchOptions.throwOnError) promise = promise.catch(noop);
        return query.state.fetchStatus === "paused" ? Promise.resolve() : promise;
      }));
      return Promise.all(promises).then(noop);
    }
    /**
    * Asynchronous method to fetch and cache a query, resolving with the data or throwing with
    * the error.
    *
    * If the query already exists in the cache and its data is not stale (per the given
    * `staleTime`), the cached data is returned without fetching. Otherwise, the query is fetched
    * and the promise resolves once the fetch settles. If a `select` function is provided, it is
    * applied to the data in both cases (cached or freshly fetched) before it is returned.
    *
    * Unlike a reactive observer, retries are disabled by default here (`retry: false`) unless
    * explicitly configured, since there is no component to catch a thrown error and retry through
    * re-render.
    *
    * The accepted options are `QueryObserverOptions` minus the fields that only make sense for a
    * reactive observer — `enabled`, `refetchInterval`, `refetchIntervalInBackground`,
    * `refetchOnWindowFocus`, `refetchOnReconnect`, `refetchOnMount`, `retryOnMount`,
    * `notifyOnChangeProps`, `throwOnError`, `suspense`, and `placeholderData` are not part of this
    * method's options.
    *
    * This method replaces the deprecated `fetchQuery`, and — combined with
    * `{ staleTime: 'static' }` — the deprecated `ensureQueryData`.
    * @param options - The query options, including the `queryKey` and the `queryFn` used if the
    * query needs to fetch.
    * @returns A promise that resolves to the data, or to the result of `select` if provided. It
    * rejects with the error from the fetch or from `select`.
    * @example
    * ```ts
    * try {
    *   const data = await queryClient.query({ queryKey, queryFn, staleTime: 10000 })
    * } catch (error) {
    *   console.log(error)
    * }
    * ```
    */
    async query(options) {
      const defaultedOptions = this.defaultQueryOptions(options);
      if (defaultedOptions.retry === void 0) defaultedOptions.retry = false;
      const query = __privateGet(this, _queryCache).build(this, defaultedOptions);
      const queryData = query.isStaleByTime(resolveQueryValue(defaultedOptions.staleTime, query)) ? await query.fetch(defaultedOptions) : query.state.data;
      const select = defaultedOptions.select;
      if (select) return select(queryData);
      return queryData;
    }
    /**
    * Fetches and caches a query, or returns its cached data if it isn't stale. Unlike in observers,
    * the fetch isn't retried unless `retry` is set.
    * @param options - The query options, including the `queryKey` and the `queryFn` used if the
    * query needs to fetch.
    * @returns A promise that resolves to the cached or fetched data, or rejects with the fetch
    * error.
    * @deprecated Use queryClient.query(options) instead. This method will be removed in the next major version.
    */
    fetchQuery(options) {
      const defaultedOptions = this.defaultQueryOptions(options);
      if (defaultedOptions.retry === void 0) defaultedOptions.retry = false;
      const query = __privateGet(this, _queryCache).build(this, defaultedOptions);
      return query.isStaleByTime(resolveQueryValue(defaultedOptions.staleTime, query)) ? query.fetch(defaultedOptions) : Promise.resolve(query.state.data);
    }
    /**
    * Fetches and caches a query like {@link QueryClient#fetchQuery}, but ignores the result and any
    * error.
    * @param options - The query options, including the `queryKey` and the `queryFn` used if the
    * query needs to fetch.
    * @returns A promise that resolves once the fetch settles. It never rejects.
    * @deprecated Use queryClient.query(options) instead. You can swallow errors with `.catch(noop)`. This method will be removed in the next major version.
    */
    prefetchQuery(options) {
      return this.fetchQuery(options).then(noop).catch(noop);
    }
    /**
    * Asynchronous method to fetch and cache an infinite query, resolving with an
    * {@link InfiniteData} object or throwing with the error.
    *
    * Behaves like {@link QueryClient#query}, accepting the same options (minus
    * `initialPageParam`), plus the required `initialPageParam`, and an optional `pages` /
    * `getNextPageParam` pair used to refetch a fixed number of pages from the start.
    *
    * This method replaces the deprecated `fetchInfiniteQuery`, and — combined with
    * `{ staleTime: 'static' }` — the deprecated `ensureInfiniteQueryData`.
    * @param options - The infinite query options, including the `queryKey`, the `queryFn`, and the
    * `initialPageParam`.
    * @returns A promise that resolves to the {@link InfiniteData}, or to the result of `select` if
    * provided. It rejects with the error from the fetch or from `select`.
    * @example
    * ```ts
    * try {
    *   const data = await queryClient.infiniteQuery({ queryKey, queryFn, initialPageParam: 0 })
    *   console.log(data.pages)
    * } catch (error) {
    *   console.log(error)
    * }
    * ```
    */
    infiniteQuery(options) {
      options._type = "infinite";
      return this.query(options);
    }
    /**
    * Fetches and caches an infinite query, or returns its cached data if it isn't stale.
    * @param options - The infinite query options, including the `queryKey`, the `queryFn`, and the
    * `initialPageParam`.
    * @returns A promise that resolves to the cached or fetched {@link InfiniteData}, or rejects with
    * the fetch error.
    * @deprecated Use queryClient.infiniteQuery(options) instead. This method will be removed in the next major version.
    */
    fetchInfiniteQuery(options) {
      options._type = "infinite";
      return this.fetchQuery(options);
    }
    /**
    * Fetches and caches an infinite query like {@link QueryClient#fetchInfiniteQuery}, but ignores
    * the result and any error.
    * @param options - The infinite query options, including the `queryKey`, the `queryFn`, and the
    * `initialPageParam`.
    * @returns A promise that resolves once the fetch settles. It never rejects.
    * @deprecated Use queryClient.infiniteQuery(options) instead. You can swallow errors with `.catch(noop)`. This method will be removed in the next major version.
    */
    prefetchInfiniteQuery(options) {
      return this.fetchInfiniteQuery(options).then(noop).catch(noop);
    }
    /**
    * Returns the cached data of an infinite query, or fetches it if there is none. With
    * `revalidateIfStale`, stale cached data is also refetched in the background.
    * @param options - The infinite query options. If the query has no cached data yet, it is fetched
    * with these options.
    * @returns A promise that resolves to the cached {@link InfiniteData}, or to the fetched data if
    * nothing was cached yet.
    * @deprecated Use queryClient.infiniteQuery({ ...options, staleTime: 'static' }) instead. This method will be removed in the next major version.
    */
    ensureInfiniteQueryData(options) {
      options._type = "infinite";
      return this.ensureQueryData(options);
    }
    /**
    * Resumes mutations that were paused because there was no network connection. Does nothing
    * (resolving immediately) if the client is currently offline.
    * @returns A promise that resolves once the resumed mutations have settled.
    * @example
    * ```ts
    * import { QueryClient } from '@tanstack/query-core'
    *
    * const queryClient = new QueryClient()
    * await queryClient.resumePausedMutations()
    * ```
    */
    resumePausedMutations() {
      if (onlineManager.isOnline()) return __privateGet(this, _mutationCache2).resumePausedMutations();
      return Promise.resolve();
    }
    /**
    * Returns the query cache this client is connected to.
    * @returns The {@link QueryCache} instance.
    * @example
    * ```ts
    * import { QueryClient } from '@tanstack/query-core'
    *
    * const queryClient = new QueryClient()
    * const queryCache = queryClient.getQueryCache()
    * const queries = queryCache.findAll({ queryKey: ['posts'] })
    * ```
    */
    getQueryCache() {
      return __privateGet(this, _queryCache);
    }
    /**
    * Returns the mutation cache this client is connected to.
    * @returns The {@link MutationCache} instance.
    * @example
    * ```ts
    * import { QueryClient } from '@tanstack/query-core'
    *
    * const queryClient = new QueryClient()
    * const mutationCache = queryClient.getMutationCache()
    * const mutations = mutationCache.findAll({ status: 'pending' })
    * ```
    */
    getMutationCache() {
      return __privateGet(this, _mutationCache2);
    }
    /**
    * Returns the default options that were set when creating the client, or via
    * {@link QueryClient#setDefaultOptions}.
    * @returns The client's current default options.
    * @example
    * ```ts
    * import { QueryClient } from '@tanstack/query-core'
    *
    * const queryClient = new QueryClient()
    * const defaultOptions = queryClient.getDefaultOptions()
    * ```
    */
    getDefaultOptions() {
      return __privateGet(this, _defaultOptions2);
    }
    /**
    * Dynamically sets the default options for this client, overwriting any previously defined
    * default options.
    * @param options - The new default options for queries and mutations.
    * @see {@link QueryClient#getDefaultOptions}
    * @example
    * ```ts
    * import { QueryClient } from '@tanstack/query-core'
    *
    * const queryClient = new QueryClient()
    * queryClient.setDefaultOptions({
    *   queries: {
    *     staleTime: Infinity,
    *   },
    * })
    * ```
    */
    setDefaultOptions(options) {
      __privateSet(this, _defaultOptions2, options);
    }
    /**
    * Sets default options for queries whose query key partially matches the given `queryKey`.
    *
    * If several registered query defaults match a given query key, they are merged together in
    * registration order by {@link QueryClient#getQueryDefaults}, so register defaults from the
    * most generic key to the least generic one — more specific defaults should be registered
    * after more generic ones so they take precedence.
    * @param queryKey - The query key that query keys are partially matched against.
    * @param options - The default options applied to matching queries.
    * @example
    * ```ts
    * queryClient.setQueryDefaults(['posts'], { queryFn: fetchPosts })
    *
    * await queryClient.query({ queryKey: ['posts'] })
    * ```
    */
    setQueryDefaults(queryKey, options) {
      __privateGet(this, _queryDefaults).set(hashKey(queryKey), {
        queryKey,
        defaultOptions: options
      });
    }
    /**
    * Returns the default options registered for queries whose query key partially matches the
    * given `queryKey`, via {@link QueryClient#setQueryDefaults}. If multiple registered defaults
    * match, they are merged together in registration order.
    * @param queryKey - The query key to look up registered defaults for.
    * @returns The merged default options of every registration that matches, or an empty object if
    * none match.
    * @example
    * ```ts
    * const defaultOptions = queryClient.getQueryDefaults(['posts'])
    * ```
    */
    getQueryDefaults(queryKey) {
      const defaults = [...__privateGet(this, _queryDefaults).values()];
      const result = {};
      defaults.forEach((queryDefault) => {
        if (partialMatchKey(queryKey, queryDefault.queryKey)) Object.assign(result, queryDefault.defaultOptions);
      });
      return result;
    }
    /**
    * Sets default options for mutations whose mutation key partially matches the given
    * `mutationKey`. As with {@link QueryClient#setQueryDefaults}, the order of registration
    * matters when several registered defaults match the same mutation key.
    * @param mutationKey - The mutation key that mutation keys are partially matched against.
    * @param options - The default options applied to matching mutations.
    * @see {@link QueryClient#getMutationDefaults}
    * @example
    * ```ts
    * queryClient.setMutationDefaults(['addPost'], { mutationFn: addPost })
    * ```
    */
    setMutationDefaults(mutationKey, options) {
      __privateGet(this, _mutationDefaults).set(hashKey(mutationKey), {
        mutationKey,
        defaultOptions: options
      });
    }
    /**
    * Returns the default options registered for mutations whose mutation key partially matches
    * the given `mutationKey`, via {@link QueryClient#setMutationDefaults}. If multiple registered
    * defaults match, they are merged together in registration order.
    * @param mutationKey - The mutation key to look up registered defaults for.
    * @returns The merged default options of every registration that matches, or an empty object if
    * none match.
    * @example
    * ```ts
    * const defaultOptions = queryClient.getMutationDefaults(['addPost'])
    * ```
    */
    getMutationDefaults(mutationKey) {
      const defaults = [...__privateGet(this, _mutationDefaults).values()];
      const result = {};
      defaults.forEach((queryDefault) => {
        if (partialMatchKey(mutationKey, queryDefault.mutationKey)) Object.assign(result, queryDefault.defaultOptions);
      });
      return result;
    }
    /**
    * Called by framework adapters (e.g. inside `useQuery`) to resolve the options passed by the
    * caller into their final, defaulted form: merging the client's own `defaultOptions.queries`,
    * then `queryClient.setQueryDefaults` for the given `queryKey`, then the caller's options on
    * top. A no-op if the options are already defaulted (`_defaulted: true`).
    * @param options - The query options passed by the caller.
    * @returns The defaulted options, with `queryHash` and dependent defaults (e.g.
    * `refetchOnReconnect`) filled in.
    */
    defaultQueryOptions(options) {
      if (options._defaulted) return options;
      const defaultedOptions = {
        ...__privateGet(this, _defaultOptions2).queries,
        ...this.getQueryDefaults(options.queryKey),
        ...options,
        _defaulted: true
      };
      if (!defaultedOptions.queryHash) defaultedOptions.queryHash = hashQueryKeyByOptions(defaultedOptions.queryKey, defaultedOptions);
      if (defaultedOptions.refetchOnReconnect === void 0) defaultedOptions.refetchOnReconnect = defaultedOptions.networkMode !== "always";
      if (defaultedOptions.throwOnError === void 0) defaultedOptions.throwOnError = !!defaultedOptions.suspense;
      if (!defaultedOptions.networkMode && defaultedOptions.persister) defaultedOptions.networkMode = "offlineFirst";
      if (defaultedOptions.queryFn === skipToken) defaultedOptions.enabled = false;
      return defaultedOptions;
    }
    /**
    * The mutation counterpart of {@link QueryClient#defaultQueryOptions}. Called by framework
    * adapters (e.g. inside `useMutation`) to merge the client's `defaultOptions.mutations`, then
    * `queryClient.setMutationDefaults` for the given `mutationKey`, then the caller's options on
    * top. A no-op if the options are already defaulted (`_defaulted: true`).
    * @param options - The mutation options passed by the caller.
    * @returns The defaulted options.
    */
    defaultMutationOptions(options) {
      if (options?._defaulted) return options;
      return {
        ...__privateGet(this, _defaultOptions2).mutations,
        ...options?.mutationKey && this.getMutationDefaults(options.mutationKey),
        ...options,
        _defaulted: true
      };
    }
    /**
    * Clears both the query cache and the mutation cache this client is connected to.
    * @example
    * ```ts
    * import { QueryClient } from '@tanstack/query-core'
    *
    * const queryClient = new QueryClient()
    * queryClient.clear()
    * ```
    */
    clear() {
      __privateGet(this, _queryCache).clear();
      __privateGet(this, _mutationCache2).clear();
    }
  }, _queryCache = new WeakMap(), _mutationCache2 = new WeakMap(), _defaultOptions2 = new WeakMap(), _queryDefaults = new WeakMap(), _mutationDefaults = new WeakMap(), _mountCount = new WeakMap(), _unsubscribeFocus = new WeakMap(), _unsubscribeOnline = new WeakMap(), _k);
  const IsRestoringContext = reactExports.createContext(false);
  const useIsRestoring = () => reactExports.useContext(IsRestoringContext);
  IsRestoringContext.Provider;
  function createValue() {
    let isReset = false;
    return {
      /**
      * Clears the reset state, so queries know not to try again until the boundary is reset again.
      */
      clearReset: () => {
        isReset = false;
      },
      /**
      * Resets any query errors within the boundary, so queries know they can try again.
      */
      reset: () => {
        isReset = true;
      },
      /**
      * Returns whether the boundary has been reset and not yet cleared.
      * @returns `true` if the boundary has been reset and not yet cleared.
      */
      isReset: () => {
        return isReset;
      }
    };
  }
  const QueryErrorResetBoundaryContext = reactExports.createContext(createValue());
  const useQueryErrorResetBoundary = () => reactExports.useContext(QueryErrorResetBoundaryContext);
  const ensurePreventErrorBoundaryRetry = (options, errorResetBoundary, query) => {
    const throwOnError = query?.state.status === "error" && typeof options.throwOnError === "function" ? shouldThrowError(options.throwOnError, [query.state.error, query]) : options.throwOnError;
    if (options.suspense || throwOnError) {
      if (!errorResetBoundary.isReset()) options.retryOnMount = false;
    }
  };
  const useClearResetErrorBoundary = (errorResetBoundary) => {
    reactExports.useEffect(() => {
      errorResetBoundary.clearReset();
    }, [errorResetBoundary]);
  };
  const getHasError = ({ result, errorResetBoundary, throwOnError, query, suspense }) => {
    return result.isError && !errorResetBoundary.isReset() && !result.isFetching && query && (suspense && result.data === void 0 || shouldThrowError(throwOnError, [result.error, query]));
  };
  const ensureSuspenseTimers = (defaultedOptions) => {
    if (defaultedOptions.suspense) {
      const MIN_SUSPENSE_TIME_MS = 1e3;
      const clamp = (value) => value === "static" ? value : Math.max(value ?? MIN_SUSPENSE_TIME_MS, MIN_SUSPENSE_TIME_MS);
      const originalStaleTime = defaultedOptions.staleTime;
      defaultedOptions.staleTime = typeof originalStaleTime === "function" ? (...args) => clamp(originalStaleTime(...args)) : clamp(originalStaleTime);
      if (typeof defaultedOptions.gcTime === "number") defaultedOptions.gcTime = Math.max(defaultedOptions.gcTime, MIN_SUSPENSE_TIME_MS);
    }
  };
  const shouldSuspend = (defaultedOptions, result) => defaultedOptions?.suspense && result.isPending;
  const fetchOptimistic = (defaultedOptions, observer, errorResetBoundary) => observer.fetchOptimistic(defaultedOptions).catch(() => {
    errorResetBoundary.clearReset();
  });
  function useBaseQuery(options, Observer, queryClient) {
    const isRestoring = useIsRestoring();
    const errorResetBoundary = useQueryErrorResetBoundary();
    const client2 = useQueryClient();
    const defaultedOptions = client2.defaultQueryOptions(options);
    const query = client2.getQueryCache().get(defaultedOptions.queryHash);
    const subscribed = options.subscribed !== false;
    defaultedOptions._optimisticResults = isRestoring ? "isRestoring" : subscribed ? "optimistic" : void 0;
    ensureSuspenseTimers(defaultedOptions);
    ensurePreventErrorBoundaryRetry(defaultedOptions, errorResetBoundary, query);
    useClearResetErrorBoundary(errorResetBoundary);
    const [observer] = reactExports.useState(() => new Observer(client2, defaultedOptions));
    const result = observer.getOptimisticResult(defaultedOptions);
    const shouldSubscribe = !isRestoring && subscribed;
    reactExports.useSyncExternalStore(reactExports.useCallback((onStoreChange) => {
      const unsubscribe = shouldSubscribe ? observer.subscribe(notifyManager.batchCalls(onStoreChange)) : noop;
      observer.updateResult();
      return unsubscribe;
    }, [observer, shouldSubscribe]), () => observer.getCurrentResult(), () => observer.getCurrentResult());
    reactExports.useEffect(() => {
      observer.setOptions(defaultedOptions);
    }, [defaultedOptions, observer]);
    if (shouldSuspend(defaultedOptions, result)) throw fetchOptimistic(defaultedOptions, observer, errorResetBoundary);
    if (getHasError({
      result,
      errorResetBoundary,
      throwOnError: defaultedOptions.throwOnError,
      query,
      suspense: defaultedOptions.suspense
    })) throw result.error;
    return !defaultedOptions.notifyOnChangeProps ? observer.trackResult(result) : result;
  }
  function useQuery(options, queryClient) {
    return useBaseQuery(options, QueryObserver);
  }
  function useMutation(options, queryClient) {
    const client2 = useQueryClient();
    const [observer] = reactExports.useState(() => new MutationObserver(client2, options));
    reactExports.useEffect(() => {
      observer.setOptions(options);
    }, [observer, options]);
    const result = reactExports.useSyncExternalStore(reactExports.useCallback((onStoreChange) => observer.subscribe(notifyManager.batchCalls(onStoreChange)), [observer]), () => observer.getCurrentResult(), () => observer.getCurrentResult());
    const mutate = reactExports.useCallback((...args) => {
      observer.mutate(args[0], args[1]).catch(noop);
    }, [observer]);
    if (result.error && shouldThrowError(observer.options.throwOnError, [result.error])) throw result.error;
    return {
      ...result,
      mutate,
      mutateAsync: result.mutate
    };
  }
  function useInfiniteQuery(options, queryClient) {
    return useBaseQuery(options, InfiniteQueryObserver);
  }
  const PREFIX = "fpvracepits:";
  function topicMatches(pattern, topic) {
    if (pattern === "*" || pattern === topic) return true;
    if (pattern.endsWith(".*")) return topic.startsWith(pattern.slice(0, -1));
    return false;
  }
  class BridgeError extends Error {
    constructor(message) {
      super(message);
      this.name = "BridgeError";
    }
  }
  class Bridge {
    constructor(host, source = host, target = typeof window !== "undefined" ? window : null) {
      __publicField(this, "seq", 0);
      __publicField(this, "waiting", /* @__PURE__ */ new Map());
      __publicField(this, "initValue", null);
      __publicField(this, "initWaiters", []);
      __publicField(this, "themeListeners", /* @__PURE__ */ new Set());
      __publicField(this, "contextListeners", /* @__PURE__ */ new Set());
      __publicField(this, "listeners", /* @__PURE__ */ new Set());
      /** Every public topic any part of the page asked for: the host keeps only the last list, so it is sent whole. */
      __publicField(this, "topics", /* @__PURE__ */ new Map());
      __publicField(this, "asked", false);
      this.host = host;
      this.source = source;
      target?.addEventListener("message", (e) => {
        if (this.source !== null && e.source !== this.source) return;
        this.receive(e.data);
      });
    }
    post(msg2) {
      this.host.postMessage(msg2, "*");
    }
    nextId() {
      return `p${++this.seq}`;
    }
    /** Handle one message from the host (the window listener calls this; tests may too). */
    receive(data) {
      if (typeof data !== "object" || data === null) return;
      const m = data;
      if (typeof m.type !== "string" || !m.type.startsWith(PREFIX)) return;
      switch (m.type.slice(PREFIX.length)) {
        case "init": {
          const init = normaliseInit(m);
          this.initValue = init;
          this.initWaiters.splice(0).forEach((fn) => fn(init));
          this.themeListeners.forEach((fn) => fn(init));
          break;
        }
        case "theme": {
          if (!this.initValue) break;
          const next = {
            ...this.initValue,
            theme: isStrings(m.theme) ? m.theme : this.initValue.theme,
            tokens: isStrings(m.tokens) ? m.tokens : this.initValue.tokens,
            mode: m.mode === "dark" ? "dark" : "light"
          };
          this.initValue = next;
          this.themeListeners.forEach((fn) => fn(next));
          break;
        }
        case "context": {
          if (!this.initValue || typeof m.context !== "object" || m.context === null) break;
          const next = { ...this.initValue, context: { ...this.initValue.context, ...m.context } };
          this.initValue = next;
          this.contextListeners.forEach((fn) => fn(next));
          break;
        }
        case "event": {
          if (typeof m.topic !== "string") break;
          const ev = { topic: m.topic, data: m.data, seq: typeof m.seq === "number" ? m.seq : 0 };
          for (const l of Array.from(this.listeners)) if (l.patterns.some((p) => topicMatches(p, ev.topic))) l.fn(ev);
          break;
        }
        case "action-result":
        case "confirm-result":
        case "api-result": {
          const id = typeof m.requestId === "string" ? m.requestId : "";
          const w = this.waiting.get(id);
          if (!w) break;
          this.waiting.delete(id);
          w.resolve(m);
          break;
        }
      }
    }
    /** Ask for init (once) and wait for it. */
    ready() {
      if (this.initValue) return Promise.resolve(this.initValue);
      const p = new Promise((resolve) => this.initWaiters.push(resolve));
      if (!this.asked) {
        this.asked = true;
        this.post({ type: `${PREFIX}ready` });
      }
      return p;
    }
    /** The init message, once it came. */
    get init() {
      return this.initValue;
    }
    /** Context changes the app sends after init. Returns an unsubscribe. */
    onContext(fn) {
      this.contextListeners.add(fn);
      return () => this.contextListeners.delete(fn);
    }
    /** Theme changes (and the first init). Returns an unsubscribe. */
    onTheme(fn) {
      this.themeListeners.add(fn);
      return () => this.themeListeners.delete(fn);
    }
    request(msg2) {
      const requestId = this.nextId();
      return new Promise((resolve, reject) => {
        this.waiting.set(requestId, { resolve, reject });
        this.post({ ...msg2, requestId });
      });
    }
    /** Run one of this plugin's actions (POST /plugins/{id}/actions/{name} with the viewer's session). */
    async action(name, params = {}) {
      const r2 = await this.request({ type: `${PREFIX}action`, action: name, params });
      if (!r2.ok) throw new BridgeError(typeof r2.error === "string" && r2.error ? r2.error : "failed");
      return r2.result;
    }
    /** The app's REST API (/api/v1, relative path) with the plugin's own token and scopes. */
    api(method, path, body) {
      return this.request({ type: `${PREFIX}api`, method, path, ...body === void 0 ? {} : { body } });
    }
    /** The host's own confirm dialog. */
    async confirm(opts) {
      const r2 = await this.request({ type: `${PREFIX}confirm`, ...opts });
      return r2.ok === true;
    }
    /**
     * Live topics: the plugin's own (`plugin.<id>.*`, always forwarded) and public ones (the plugin needs the `stream`
     * scope). Returns an unsubscribe.
     */
    subscribe(patterns, fn) {
      const entry = { patterns: [...patterns], fn };
      this.listeners.add(entry);
      let changed = false;
      for (const p of patterns) {
        const n = this.topics.get(p) ?? 0;
        this.topics.set(p, n + 1);
        if (n === 0 && !p.startsWith("plugin.")) changed = true;
      }
      if (changed) this.sendTopics();
      return () => {
        this.listeners.delete(entry);
        let dropped = false;
        for (const p of patterns) {
          const n = (this.topics.get(p) ?? 1) - 1;
          if (n <= 0) {
            this.topics.delete(p);
            if (!p.startsWith("plugin.")) dropped = true;
          } else this.topics.set(p, n);
        }
        if (dropped) this.sendTopics();
      };
    }
    sendTopics() {
      const topics = Array.from(this.topics.keys()).filter((p) => !p.startsWith("plugin."));
      this.post({ type: `${PREFIX}subscribe`, topics: topics.slice(0, 32) });
    }
    navigate(to) {
      this.post({ type: `${PREFIX}navigate`, to });
    }
    toast(t2) {
      this.post({
        type: `${PREFIX}toast`,
        title: t2.title,
        ...t2.description ? { description: t2.description } : {},
        ...t2.tone ? { tone: t2.tone } : {}
      });
    }
    /** A dialog page is done (`result` goes back to the host page; nothing means cancelled). */
    close(result) {
      this.post({ type: `${PREFIX}close`, ...result === void 0 ? {} : { result } });
    }
    /** Make an event the app's current one on this device (after a meeting sync made or chose it). */
    setCurrentEvent(eventId) {
      this.post({ type: `${PREFIX}current-event`, eventId });
    }
    copy(text) {
      this.post({ type: `${PREFIX}copy`, text });
    }
    /** Ask for a height (inline panels; the host keeps it within 160–2000 px). */
    resize(height) {
      this.post({ type: `${PREFIX}resize`, height: Math.ceil(height) });
    }
  }
  function isStrings(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v);
  }
  function normaliseInit(m) {
    const route = typeof m.route === "object" && m.route || {};
    const r2 = route;
    const user = typeof m.user === "object" && m.user || {};
    return {
      pluginId: typeof m.pluginId === "string" ? m.pluginId : "",
      panelId: typeof m.panelId === "string" ? m.panelId : "",
      theme: isStrings(m.theme) ? m.theme : {},
      tokens: isStrings(m.tokens) ? m.tokens : {},
      mode: m.mode === "dark" ? "dark" : "light",
      locale: typeof m.locale === "string" && m.locale ? m.locale : "en",
      context: typeof m.context === "object" && m.context !== null && !Array.isArray(m.context) ? m.context : {},
      route: {
        path: typeof r2.path === "string" ? r2.path : "/",
        query: typeof r2.query === "string" ? r2.query : "",
        hash: typeof r2.hash === "string" ? r2.hash : ""
      },
      user: { role: typeof user.role === "string" ? user.role : "admin" }
    };
  }
  let current = null;
  function bridge() {
    if (!current) {
      const parent = typeof window !== "undefined" ? window.parent : null;
      current = new Bridge(parent ?? { postMessage: () => void 0 }, parent);
    }
    return current;
  }
  class MessageSyntaxError extends Error {
  }
  function parse(src) {
    let i = 0;
    const fail = (why) => {
      throw new MessageSyntaxError(`${why} at ${i} in ${JSON.stringify(src)}`);
    };
    const ws = () => {
      while (i < src.length && /\s/.test(src[i])) i++;
    };
    const ident = () => {
      ws();
      const m = /^[^\s{},#<>]+/.exec(src.slice(i));
      if (!m) fail("expected a name");
      i += m[0].length;
      ws();
      return m[0];
    };
    const nodes = (inPlural, closeTag) => {
      const out2 = [];
      let text = "";
      const flush = () => {
        if (text) out2.push(text);
        text = "";
      };
      while (i < src.length) {
        const c = src[i];
        if (c === "'" && src[i + 1] === "'") {
          text += "'";
          i += 2;
          continue;
        }
        if (c === "}") break;
        if (c === "<" && src[i + 1] === "/") {
          if (closeTag === null) fail("unexpected closing tag");
          break;
        }
        if (c === "<" && /^<[A-Za-z][\w-]*>/.test(src.slice(i))) {
          flush();
          const name = /^<([A-Za-z][\w-]*)>/.exec(src.slice(i))[1];
          i += name.length + 2;
          const children = nodes(inPlural, name);
          const close = `</${name}>`;
          if (!src.startsWith(close, i)) fail(`expected ${close}`);
          i += close.length;
          out2.push({ k: "tag", name, children });
          continue;
        }
        if (c === "#" && inPlural) {
          flush();
          out2.push({ k: "hash" });
          i++;
          continue;
        }
        if (c === "{") {
          flush();
          i++;
          out2.push(placeholder(inPlural));
          continue;
        }
        text += c;
        i++;
      }
      flush();
      return out2;
    };
    const cases = (inPlural, allowOffset) => {
      const out2 = {};
      let offset = 0;
      ws();
      if (allowOffset && src.startsWith("offset:", i)) {
        i += 7;
        const m = /^\d+/.exec(src.slice(i));
        if (!m) fail("expected an offset");
        offset = Number(m[0]);
        i += m[0].length;
      }
      for (; ; ) {
        ws();
        if (src[i] === "}") break;
        const key = ident();
        if (src[i] !== "{") fail(`expected { after ${key}`);
        i++;
        out2[key] = nodes(inPlural, null);
        if (src[i] !== "}") fail("unclosed case");
        i++;
      }
      if (!out2.other) fail("plural and select need an `other` case");
      return { offset, cases: out2 };
    };
    const placeholder = (inPlural) => {
      const name = ident();
      if (src[i] === "}") {
        i++;
        return { k: "arg", name };
      }
      if (src[i] !== ",") fail("expected , or }");
      i++;
      const type = ident();
      if (src[i] !== ",") fail("expected , after the type");
      i++;
      let node;
      if (type === "plural" || type === "selectordinal") {
        const c = cases(true, true);
        node = { k: "plural", name, ordinal: type === "selectordinal", offset: c.offset, cases: c.cases };
      } else if (type === "select") {
        node = { k: "select", name, cases: cases(inPlural, false).cases };
      } else {
        return fail(`unknown type ${type}`);
      }
      if (src[i] !== "}") fail("unclosed placeholder");
      i++;
      return node;
    };
    const out = nodes(false, null);
    if (i < src.length) fail("unexpected }");
    return out;
  }
  const pluralRules = /* @__PURE__ */ new Map();
  function rules(locale2, ordinal) {
    const key = `${locale2}|${ordinal}`;
    let r2 = pluralRules.get(key);
    if (!r2) {
      r2 = new Intl.PluralRules(locale2, { type: ordinal ? "ordinal" : "cardinal" });
      pluralRules.set(key, r2);
    }
    return r2;
  }
  function stringify(v, locale2) {
    if (v === null || v === void 0) return "";
    if (v instanceof Date) return v.toLocaleString(locale2);
    return String(v);
  }
  function render(ns, values, locale2, text, tag, hash = null) {
    const out = [];
    for (const n of ns) {
      if (typeof n === "string") {
        out.push(text(n));
        continue;
      }
      switch (n.k) {
        case "hash":
          out.push(text(hash === null ? "#" : String(hash)));
          break;
        case "arg": {
          const v = values[n.name];
          out.push(typeof v === "object" && v !== null && !(v instanceof Date) ? v : text(stringify(v, locale2)));
          break;
        }
        case "plural": {
          const raw = Number(values[n.name] ?? 0);
          const num = raw - n.offset;
          const exact = n.cases[`=${raw}`];
          const branch = exact ?? n.cases[rules(locale2, n.ordinal).select(num)] ?? n.cases.other;
          out.push(...render(branch, values, locale2, text, tag, num));
          break;
        }
        case "select": {
          const branch = n.cases[String(values[n.name])] ?? n.cases.other;
          out.push(...render(branch, values, locale2, text, tag, hash));
          break;
        }
        case "tag":
          out.push(tag(n.name, render(n.children, values, locale2, text, tag, hash)));
          break;
      }
    }
    return out;
  }
  const parsed = /* @__PURE__ */ new Map();
  function compile(src) {
    let ns = parsed.get(src);
    if (ns === void 0) {
      try {
        ns = parse(src);
      } catch (e) {
        ns = null;
      }
      parsed.set(src, ns);
    }
    return ns ?? [src];
  }
  function formatText(src, values, locale2) {
    return render(
      compile(src),
      values,
      locale2,
      (s) => s,
      (_name, children) => children.join("")
    ).join("");
  }
  const SOURCE_LOCALE = "en";
  const LOCALES = [
    { code: "en", name: "English", english: "English", dir: "ltr" },
    { code: "ar", name: "العربية", english: "Arabic", dir: "rtl" },
    { code: "bn", name: "বাংলা", english: "Bengali", dir: "ltr" },
    { code: "cs", name: "Čeština", english: "Czech", dir: "ltr" },
    { code: "da", name: "Dansk", english: "Danish", dir: "ltr" },
    { code: "de", name: "Deutsch", english: "German", dir: "ltr" },
    { code: "el", name: "Ελληνικά", english: "Greek", dir: "ltr" },
    { code: "es", name: "Español", english: "Spanish", dir: "ltr" },
    { code: "fa", name: "فارسی", english: "Persian", dir: "rtl" },
    { code: "fi", name: "Suomi", english: "Finnish", dir: "ltr" },
    { code: "fil", name: "Filipino", english: "Filipino", dir: "ltr" },
    { code: "fr", name: "Français", english: "French", dir: "ltr" },
    { code: "he", name: "עברית", english: "Hebrew", dir: "rtl" },
    { code: "hi", name: "हिन्दी", english: "Hindi", dir: "ltr" },
    { code: "hu", name: "Magyar", english: "Hungarian", dir: "ltr" },
    { code: "id", name: "Bahasa Indonesia", english: "Indonesian", dir: "ltr" },
    { code: "it", name: "Italiano", english: "Italian", dir: "ltr" },
    { code: "ja", name: "日本語", english: "Japanese", dir: "ltr" },
    { code: "ko", name: "한국어", english: "Korean", dir: "ltr" },
    { code: "mr", name: "मराठी", english: "Marathi", dir: "ltr" },
    { code: "ms", name: "Bahasa Melayu", english: "Malay", dir: "ltr" },
    { code: "nb", name: "Norsk bokmål", english: "Norwegian", dir: "ltr" },
    { code: "nl", name: "Nederlands", english: "Dutch", dir: "ltr" },
    { code: "pl", name: "Polski", english: "Polish", dir: "ltr" },
    { code: "pt-BR", name: "Português (Brasil)", english: "Portuguese (Brazil)", dir: "ltr" },
    { code: "pt-PT", name: "Português (Portugal)", english: "Portuguese (Portugal)", dir: "ltr" },
    { code: "ro", name: "Română", english: "Romanian", dir: "ltr" },
    { code: "ru", name: "Русский", english: "Russian", dir: "ltr" },
    { code: "sk", name: "Slovenčina", english: "Slovak", dir: "ltr" },
    { code: "sv", name: "Svenska", english: "Swedish", dir: "ltr" },
    { code: "sw", name: "Kiswahili", english: "Swahili", dir: "ltr" },
    { code: "ta", name: "தமிழ்", english: "Tamil", dir: "ltr" },
    { code: "te", name: "తెలుగు", english: "Telugu", dir: "ltr" },
    { code: "th", name: "ไทย", english: "Thai", dir: "ltr" },
    { code: "tr", name: "Türkçe", english: "Turkish", dir: "ltr" },
    { code: "uk", name: "Українська", english: "Ukrainian", dir: "ltr" },
    { code: "ur", name: "اردو", english: "Urdu", dir: "rtl" },
    { code: "vi", name: "Tiếng Việt", english: "Vietnamese", dir: "ltr" },
    { code: "zh-Hans", name: "简体中文", english: "Chinese (Simplified)", dir: "ltr" },
    { code: "zh-Hant", name: "繁體中文", english: "Chinese (Traditional)", dir: "ltr" }
  ];
  const BY_CODE = new Map(LOCALES.map((l) => [l.code.toLowerCase(), l]));
  function localeInfo(code) {
    return BY_CODE.get(code.toLowerCase()) ?? LOCALES[0];
  }
  const ALIASES = {
    iw: "he",
    in: "id",
    tl: "fil",
    no: "nb",
    nn: "nb",
    pt: "pt-BR",
    zh: "zh-Hans"
  };
  const HANT_REGIONS = /* @__PURE__ */ new Set(["tw", "hk", "mo"]);
  function matchLocale(tag) {
    const parts = tag.trim().replace(/_/g, "-").toLowerCase().split("-").filter(Boolean);
    const lang = parts[0];
    if (!lang) return null;
    const exact = BY_CODE.get(parts.join("-"));
    if (exact) return exact.code;
    if (lang === "zh") {
      if (parts.includes("hant") || parts.some((p) => HANT_REGIONS.has(p))) return "zh-Hant";
      return "zh-Hans";
    }
    if (lang === "pt") return parts.some((p) => p !== "pt" && p !== "br" && p.length === 2) ? "pt-PT" : "pt-BR";
    const base = BY_CODE.get(lang);
    if (base) return base.code;
    const alias = ALIASES[lang];
    return alias ?? null;
  }
  function pickLocale(preferred) {
    for (const tag of preferred) {
      const m = matchLocale(tag);
      if (m) return m;
    }
    return SOURCE_LOCALE;
  }
  function systemLanguages() {
    if (typeof navigator === "undefined") return [];
    const list = navigator.languages?.length ? navigator.languages : navigator.language ? [navigator.language] : [];
    return [...list];
  }
  function msg(text) {
    return text;
  }
  const CONTEXT_SEP = "";
  function messageKey(text, context) {
    return context ? `${context}${CONTEXT_SEP}${text}` : text;
  }
  let locale = SOURCE_LOCALE;
  let catalog = {};
  const listeners = /* @__PURE__ */ new Set();
  function formatLocale() {
    for (const tag of systemLanguages()) {
      if (pickLocale([tag]) !== locale) continue;
      try {
        return Intl.DateTimeFormat.supportedLocalesOf([tag]).length ? tag : locale;
      } catch {
        return locale;
      }
    }
    return locale;
  }
  function lookup(text, context) {
    return catalog[messageKey(text, context)] || text;
  }
  function t(text, values) {
    const s = lookup(text);
    return values || s.includes("{") || s.includes("<") ? formatText(s, values ?? {}, locale) : s;
  }
  function tr(text, values = {}) {
    const parts = render(
      compile(lookup(text)),
      values,
      locale,
      (s) => s,
      (name, children) => {
        const fn = values[name];
        return typeof fn === "function" ? fn(reactExports.createElement(reactExports.Fragment, null, ...children.map((c, i) => reactExports.createElement(reactExports.Fragment, { key: i }, c)))) : children;
      }
    );
    return reactExports.createElement(reactExports.Fragment, null, ...parts.map((p, i) => reactExports.createElement(reactExports.Fragment, { key: i }, p)));
  }
  function tVar(text, values) {
    return t(text, values);
  }
  const loaded = /* @__PURE__ */ new Map();
  const waiting$1 = /* @__PURE__ */ new Map();
  if (typeof window !== "undefined") {
    window.__frpAufpvCatalog = (code, messages) => {
      loaded.set(code, messages);
      waiting$1.get(code)?.splice(0).forEach((fn) => fn(messages));
    };
  }
  async function loadCatalog(code) {
    if (code === SOURCE_LOCALE) return {};
    const have = loaded.get(code);
    if (have) return have;
    if (typeof document === "undefined") return {};
    return new Promise((resolve) => {
      const list = waiting$1.get(code) ?? [];
      list.push(resolve);
      waiting$1.set(code, list);
      if (list.length > 1) return;
      const el = document.createElement("script");
      el.src = `i18n/${encodeURIComponent(code)}.js`;
      el.async = true;
      el.onerror = () => {
        console.warn("[i18n] could not load", code);
        waiting$1.get(code)?.splice(0).forEach((fn) => fn({}));
      };
      document.head.appendChild(el);
    });
  }
  function applyDocument(code) {
    if (typeof document === "undefined") return;
    const el = document.documentElement;
    el.lang = code;
    el.dir = localeInfo(code).dir;
  }
  function applyCatalog(code, messages) {
    locale = code;
    catalog = messages;
    applyDocument(code);
    listeners.forEach((fn) => fn());
  }
  async function activate(code) {
    const pick = pickLocale([code]);
    const messages = await loadCatalog(pick);
    applyCatalog(pick, messages);
  }
  function resolveLocale() {
    return pickLocale(systemLanguages());
  }
  const cache = /* @__PURE__ */ new Map();
  function cached(kind, opts, make) {
    const locale2 = formatLocale();
    const key = `${kind}|${locale2}|${JSON.stringify(opts)}`;
    let f = cache.get(key);
    if (!f) {
      f = make(locale2);
      cache.set(key, f);
    }
    return f;
  }
  const toDate = (d) => d instanceof Date ? d : new Date(d);
  function formatDate(d, opts = { dateStyle: "medium" }) {
    return cached("d", opts, (l) => new Intl.DateTimeFormat(l, opts)).format(toDate(d));
  }
  class ApiError extends Error {
    constructor(problem) {
      super(problem.detail ?? problem.title);
      __publicField(this, "status");
      __publicField(this, "problem");
      this.name = "ApiError";
      this.status = problem.status;
      this.problem = problem;
    }
    /** e.g. `not-found`, `invalid-transition`, `etag-mismatch`, `network-error`. */
    get code() {
      return this.problem.code;
    }
    get isNotFound() {
      return this.status === 404;
    }
    get isConflict() {
      return this.status === 409 || this.status === 412;
    }
    get isNetwork() {
      return this.status === 0;
    }
    get isValidation() {
      return this.status === 422 || this.status === 400;
    }
    /** Validation message for a field pointer (`/name`) if the server sent one. */
    fieldError(field) {
      const ptr = field.startsWith("/") ? field : `/${field}`;
      return this.problem.errors?.find((e) => e.field === ptr)?.message;
    }
    /** Someone else's change won (412, or a race-control 409 naming them). */
    get isStale() {
      return this.status === 412 || this.code === "stale-revision" || this.code === "invalid-transition" && !!this.problem.changedBy;
    }
    /** Who made the newer change, when the server knows. */
    get changedBy() {
      return typeof this.problem.changedBy === "string" && this.problem.changedBy ? this.problem.changedBy : void 0;
    }
    /** Friendly one-liner for toasts. */
    /** The upgrade prompt of a 402 `plan-feature`, if this is one. */
    get upgrade() {
      return this.problem.upgrade;
    }
    get userMessage() {
      if (this.code === "timeout") return t("The race laptop didn’t answer in time. Try again.");
      if (this.isNetwork) return t("Can’t reach the race server. Check the connection.");
      if (this.status === 412) {
        return this.changedBy ? t("Changed by {name} just now — your change wasn’t applied. Here’s the latest.", { name: this.changedBy }) : t("Someone else changed this just now — your change wasn’t applied. Here’s the latest.");
      }
      return this.problem.detail ?? this.problem.title;
    }
    static is(e) {
      return e instanceof ApiError;
    }
  }
  const isRecord = (v) => typeof v === "object" && v !== null;
  function toProblem(status, statusText, body, instance) {
    if (isRecord(body) && typeof body.title === "string") {
      return {
        ...body,
        type: typeof body.type === "string" ? body.type : "about:blank",
        title: body.title,
        status: typeof body.status === "number" ? body.status : status
      };
    }
    const detail = typeof body === "string" && body.trim() ? body.trim().slice(0, 500) : void 0;
    return {
      type: "about:blank",
      title: statusText || httpTitle(status),
      status,
      ...detail && { detail },
      ...instance && { instance },
      code: status === 404 ? "not-found" : void 0
    };
  }
  function httpTitle(status) {
    const titles = {
      400: t("Bad request"),
      401: t("Sign in required"),
      403: t("Not allowed"),
      404: t("Not found"),
      409: t("Conflict"),
      412: t("Changed by someone else"),
      422: t("Check the highlighted fields"),
      429: t("Too many requests"),
      500: t("Server error"),
      502: t("Upstream failed"),
      503: t("Unavailable")
    };
    return titles[status] ?? `HTTP ${status}`;
  }
  const HTTP_ACTION = "http";
  const PLUGIN_ROUTES = [
    /^\/platforms\/aufpv(\/|$)/,
    /^\/events\/[^/]+\/platform-links(\/|$)/,
    /^\/events\/[^/]+\/meeting-sync(\/|$)/,
    /^\/events\/[^/]+\/send-to-site\/aufpv$/,
    /^\/events\/[^/]+\/imports\/aufpv-pilot-pack(\/fetch)?$/,
    /^\/events\/[^/]+\/imports\/paste-round$/,
    // The registrations CSV is the app's own import, but a page can't upload a file through the bridge's `api` (it
    // sends JSON only): the plugin passes it on (SLOTS.md, "http").
    /^\/events\/[^/]+\/imports\/aufpv-csv$/,
    /^\/brackets\/[^/]+\/aufpv$/
  ];
  const pluginImports = /* @__PURE__ */ new Set();
  const etags = /* @__PURE__ */ new Map();
  const bare = (path) => path.replace(/[?#].*$/, "");
  function isPluginRoute(path) {
    const p = bare(path);
    if (PLUGIN_ROUTES.some((re) => re.test(p))) return true;
    const m = /^\/imports\/([^/]+)(\/commit)?$/.exec(p);
    return !!m && pluginImports.has(decodeURIComponent(m[1]));
  }
  function buildUrl(path, query) {
    const base = path.startsWith("/api/v1/") ? path.slice("/api/v1".length) : path.startsWith("/") ? path : `/${path}`;
    if (!query) return base;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (Array.isArray(value)) {
        const items = value.filter((v) => v !== null && v !== void 0);
        if (items.length) params.set(key, items.map(String).join(","));
      } else if (value !== null && value !== void 0 && value !== "") {
        params.set(key, String(value));
      }
    }
    const qs = params.toString();
    return qs ? `${base}${base.includes("?") ? "&" : "?"}${qs}` : base;
  }
  function newIdempotencyKey() {
    return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  }
  function networkError(url, detail) {
    return new ApiError({ type: "about:blank", title: t("Network error"), status: 0, code: "network-error", ...detail ? { detail } : {}, instance: url });
  }
  function base64Of(buf) {
    const bytes = new Uint8Array(buf);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(bin);
  }
  function bytesOf(b) {
    if (typeof b.arrayBuffer === "function") return b.arrayBuffer();
    return new Promise((resolve, reject) => {
      const r2 = new FileReader();
      r2.onload = () => resolve(r2.result);
      r2.onerror = () => reject(r2.error);
      r2.readAsArrayBuffer(b);
    });
  }
  async function fileBody(body) {
    const f = body instanceof FormData ? body.get("file") : body;
    if (!(f instanceof Blob)) return {};
    return {
      bodyBase64: base64Of(await bytesOf(f)),
      contentType: f.type || "application/octet-stream",
      ..."name" in f && typeof f.name === "string" && f.name ? { fileName: f.name } : {}
    };
  }
  async function viaPlugin(method, url, body, opts) {
    const headers = { ...opts.headers };
    if (opts.ifMatch) {
      const tag = opts.ifMatch === true ? etags.get(bare(url)) : opts.ifMatch;
      if (tag) headers["If-Match"] = tag;
    }
    if (opts.idempotencyKey) headers["Idempotency-Key"] = opts.idempotencyKey === true ? newIdempotencyKey() : opts.idempotencyKey;
    const params = { method, path: url };
    if (body instanceof FormData || body instanceof Blob) Object.assign(params, await fileBody(body));
    else if (typeof body === "string") Object.assign(params, { bodyText: body, contentType: opts.contentType ?? "text/plain" });
    else if (body !== void 0) params.body = body;
    if (Object.keys(headers).length) params.headers = headers;
    let reply;
    try {
      reply = await bridge().action(HTTP_ACTION, params) ?? {};
    } catch (e) {
      throw new ApiError({
        type: "about:blank",
        title: t("Server error"),
        status: 502,
        code: "plugin-error",
        detail: e instanceof BridgeError ? e.message : String(e),
        instance: url
      });
    }
    const status = typeof reply.status === "number" ? reply.status : 200;
    const lower = Object.fromEntries(Object.entries(reply.headers ?? {}).map(([k, v]) => [k.toLowerCase(), String(v)]));
    if (status >= 400 || status < 200) throw new ApiError(toProblem(status, "", reply.body, url));
    const etag = lower.etag || void 0;
    if (etag) etags.set(bare(url), etag);
    if (/\/imports\/paste-round$/.test(bare(url)) && reply.body && typeof reply.body === "object" && typeof reply.body.id === "string") {
      pluginImports.add(reply.body.id);
    }
    return { data: status === 204 ? void 0 : reply.body, status, etag };
  }
  async function viaCore(method, url, body) {
    if (body instanceof FormData || body instanceof Blob) {
      throw new ApiError({ type: "about:blank", title: t("Bad request"), status: 400, code: "unsupported-body", detail: "A page can’t upload a file through the app’s API.", instance: url });
    }
    let r2;
    try {
      r2 = await bridge().api(method, url, method === "GET" ? void 0 : body);
    } catch (e) {
      throw networkError(url, e instanceof Error ? e.message : String(e));
    }
    if (r2.ok) return { data: r2.status === 204 ? void 0 : r2.data, status: r2.status, etag: void 0 };
    if (r2.status === 0) throw networkError(url, typeof r2.error === "string" ? r2.error : void 0);
    throw new ApiError(toProblem(r2.status, "", r2.error, url));
  }
  async function request(method, path, body, opts = {}) {
    const url = buildUrl(path, opts.query);
    const run = isPluginRoute(url) ? viaPlugin(method, url, body, opts) : viaCore(method, url, body);
    if (!opts.timeoutMs) return run;
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(
          new ApiError({
            type: "about:blank",
            title: t("No answer"),
            status: 0,
            code: "timeout",
            detail: t("No answer after {seconds} s", { seconds: Math.round((opts.timeoutMs ?? 0) / 1e3) }),
            instance: url
          })
        ),
        opts.timeoutMs
      );
    });
    try {
      return await Promise.race([run, timeout]);
    } finally {
      clearTimeout(timer);
    }
  }
  const api = {
    get: async (path, opts) => (await request("GET", path, void 0, opts)).data,
    post: async (path, body, opts) => (await request("POST", path, body, opts)).data,
    put: async (path, body, opts) => (await request("PUT", path, body, opts)).data,
    patch: async (path, body, opts) => (await request("PATCH", path, body, opts)).data,
    del: async (path, opts) => (await request("DELETE", path, void 0, opts)).data,
    request,
    url: buildUrl
  };
  function createQueryKeys(scope) {
    return {
      all: [scope],
      lists: () => [scope, "list"],
      list: (params = {}) => [scope, "list", params],
      details: () => [scope, "detail"],
      detail: (id) => [scope, "detail", id],
      /** Anything else: `keys.custom('standings', eventId)`. */
      custom: (...rest) => [scope, ...rest]
    };
  }
  const queryKeys = {
    events: createQueryKeys("events")
  };
  const PLUGIN_ID = "au.org.aufpv.platform";
  const AUFPV_DESTINATION = `${PLUGIN_ID}/aufpv`;
  const PLUGIN_TOPICS = ["sync.status", "sync.meeting-setup", "sync.lap-correction", "sync.club-registrations"];
  function wireTopic(name, pluginId = PLUGIN_ID) {
    return PLUGIN_TOPICS.includes(name) ? `plugin.${pluginId}.${name}` : name;
  }
  function shortTopic(topic, pluginId = PLUGIN_ID) {
    const own = `plugin.${pluginId}.`;
    return topic.startsWith(own) ? topic.slice(own.length) : topic;
  }
  function useLive(topics, handler, options = {}) {
    const handlerRef = reactExports.useRef(handler);
    handlerRef.current = handler;
    const eventRef = reactExports.useRef(options.eventId);
    eventRef.current = options.eventId;
    const list = typeof topics === "string" ? [topics] : topics;
    const key = [...list].sort().join(",");
    const enabled = options.enabled ?? true;
    reactExports.useEffect(() => {
      if (!enabled || !key) return void 0;
      const b = bridge();
      const id = b.init?.pluginId || PLUGIN_ID;
      return b.subscribe(
        key.split(",").map((x) => wireTopic(x, id)),
        (ev) => {
          const data = ev.data;
          const msgEvent = data && typeof data === "object" && typeof data.eventId === "string" ? data.eventId : void 0;
          const eventId = eventRef.current;
          if (eventId && msgEvent && msgEvent !== eventId) return;
          handlerRef.current({ topic: shortTopic(ev.topic, id), data, seq: ev.seq, ...msgEvent ? { eventId: msgEvent } : {} });
        }
      );
    }, [key, enabled]);
  }
  const InitContext = reactExports.createContext(null);
  const EMPTY = {
    pluginId: "",
    panelId: "",
    theme: {},
    tokens: {},
    mode: "light",
    locale: "en",
    context: {},
    route: { path: "/", query: "", hash: "" },
    user: { role: "admin" }
  };
  function useInit() {
    return reactExports.useContext(InitContext) ?? EMPTY;
  }
  function usePageContext() {
    return useInit().context;
  }
  const Ctx = reactExports.createContext(null);
  async function fetchEvents() {
    try {
      const page = await api.get("/events", { query: { limit: 100, sort: "-start" } });
      return { items: Array.isArray(page) ? page : page.items, unavailable: false };
    } catch (e) {
      if (ApiError.is(e) && (e.status === 0 || e.status === 403 || e.status === 404 || e.status >= 500)) return { items: [], unavailable: true };
      throw e;
    }
  }
  function CurrentEventProvider({ children }) {
    const ctx = useInit().context;
    const fromSlot = ctx.eventId ?? ctx.currentEventId;
    const [picked, setPicked] = reactExports.useState(null);
    const stored = picked ?? (typeof fromSlot === "string" && fromSlot ? fromSlot : null);
    const q = useQuery({ queryKey: queryKeys.events.list({ sort: "-start" }), queryFn: fetchEvents, staleTime: 3e4 });
    const events = reactExports.useMemo(() => q.data?.items ?? [], [q.data]);
    const setEventId = reactExports.useCallback((id) => {
      setPicked(id);
      if (id) bridge().setCurrentEvent(id);
    }, []);
    const value = reactExports.useMemo(() => {
      const event = events.find((e) => e.id === stored) ?? events.find((e) => e.active) ?? events[0];
      return { eventId: event?.id ?? stored, event, events, setEventId, isLoading: q.isPending, unavailable: q.data?.unavailable ?? false };
    }, [events, stored, setEventId, q.isPending, q.data?.unavailable]);
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Ctx.Provider, { value, children });
  }
  function useCurrentEvent() {
    const v = reactExports.useContext(Ctx);
    if (!v) throw new Error("useCurrentEvent must be used inside <CurrentEventProvider>");
    return v;
  }
  const PageModeContext = reactExports.createContext("page");
  function usePageMode() {
    return reactExports.useContext(PageModeContext);
  }
  function applyTheme(init, root = document.documentElement) {
    const vars = { ...init.tokens, ...init.theme };
    for (const [name, value] of Object.entries(vars)) {
      if (!name.startsWith("--") || typeof value !== "string" || value.length > 2e3) continue;
      root.style.setProperty(name, value);
    }
    root.dataset.theme = init.mode;
    root.style.colorScheme = init.mode;
  }
  function createQueryClient() {
    return new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 5e3,
          refetchOnWindowFocus: false,
          retry: (count, err) => count < 2 && !(err && typeof err === "object" && "status" in err && err.status >= 400 && err.status < 500)
        },
        mutations: { retry: false }
      }
    });
  }
  const ALONE_AFTER_MS = 4e3;
  function PageRoot({ mode: mode2, children, client: client2 }) {
    const [init, setInit] = reactExports.useState(null);
    const [qc] = reactExports.useState(() => client2 ?? createQueryClient());
    reactExports.useEffect(() => {
      const b = bridge();
      let done = false;
      const offTheme = b.onTheme((i) => applyTheme(i));
      const offContext = b.onContext((i) => setInit(i));
      const off = () => {
        offTheme();
        offContext();
      };
      void b.ready().then(async (i) => {
        applyTheme(i);
        await activate(i.locale);
        done = true;
        setInit(i);
      });
      const alone = window.setTimeout(() => {
        if (done) return;
        void activate(resolveLocale()).then(() => setInit((cur) => cur ?? { pluginId: "", panelId: "", theme: {}, tokens: {}, mode: "light", locale: "en", context: {}, route: { path: "/", query: "", hash: "" }, user: { role: "admin" } }));
      }, ALONE_AFTER_MS);
      return () => {
        off();
        window.clearTimeout(alone);
      };
    }, []);
    if (!init) return null;
    return /* @__PURE__ */ jsxRuntimeExports.jsx(InitContext.Provider, { value: init, children: /* @__PURE__ */ jsxRuntimeExports.jsx(PageModeContext.Provider, { value: mode2, children: /* @__PURE__ */ jsxRuntimeExports.jsx(QueryClientProvider, { client: qc, children: /* @__PURE__ */ jsxRuntimeExports.jsx(CurrentEventProvider, { children: mode2 === "panel" ? /* @__PURE__ */ jsxRuntimeExports.jsx(AutoHeight, { children }) : children }) }) }) });
  }
  function AutoHeight({ children }) {
    const ref = reactExports.useRef(null);
    reactExports.useEffect(() => {
      const el = ref.current;
      if (!el || typeof ResizeObserver === "undefined") return void 0;
      let last = -1;
      const send = () => {
        const h = Math.ceil(el.getBoundingClientRect().height);
        if (h === last) return;
        last = h;
        bridge().resize(h);
      };
      const ro = new ResizeObserver(send);
      ro.observe(el);
      send();
      return () => ro.disconnect();
    }, []);
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { ref, children });
  }
  function r(e) {
    var t2, f, n = "";
    if ("string" == typeof e || "number" == typeof e) n += e;
    else if ("object" == typeof e) if (Array.isArray(e)) {
      var o = e.length;
      for (t2 = 0; t2 < o; t2++) e[t2] && (f = r(e[t2])) && (n && (n += " "), n += f);
    } else for (f in e) e[f] && (n && (n += " "), n += f);
    return n;
  }
  function clsx() {
    for (var e, t2, f = 0, n = "", o = arguments.length; f < o; f++) (e = arguments[f]) && (t2 = r(e)) && (n && (n += " "), n += t2);
    return n;
  }
  function initials(name) {
    const words = name.trim().split(/[\s_-]+/).filter(Boolean);
    if (words.length === 0) return "?";
    if (words.length === 1) return (words[0] ?? "").slice(0, 2).toUpperCase();
    return ((words[0]?.[0] ?? "") + (words[words.length - 1]?.[0] ?? "")).toUpperCase();
  }
  function hue(name) {
    let h = 0;
    for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
    return h;
  }
  const STATUS_LABEL$1 = { online: msg("online"), offline: msg("offline"), live: msg("live"), warning: msg("needs attention") };
  function Avatar({ name, src, size = "md", lane, status, decorative, className }) {
    const [failedSrc, setFailedSrc] = reactExports.useState(null);
    const [loadedSrc, setLoadedSrc] = reactExports.useState(null);
    const showImg = !!src && failedSrc !== src;
    const painted = showImg && loadedSrc === src;
    const ring = lane && lane >= 1 && lane <= 8 ? `var(--lane-${Math.round(lane)})` : void 0;
    const style = { "--_hue": hue(name), ...ring ? { "--_ring": ring } : {} };
    const label = status ? t("{name} ({status})", { name, status: tVar(STATUS_LABEL$1[status]) }) : name;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "span",
      {
        className: clsx("ui-avatar", `ui-avatar--${size}`, ring && "has-ring", className),
        style,
        role: decorative ? void 0 : "img",
        "aria-label": decorative ? void 0 : label,
        "aria-hidden": decorative || void 0,
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ui-avatar__inner", children: [
            painted ? null : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-avatar__initials", children: initials(name) }),
            showImg ? /* @__PURE__ */ jsxRuntimeExports.jsx(
              "img",
              {
                src,
                alt: "",
                className: clsx(!painted && "is-loading"),
                onError: () => setFailedSrc(src),
                onLoad: (e) => e.currentTarget.naturalWidth > 0 ? setLoadedSrc(src) : setFailedSrc(src)
              }
            ) : null
          ] }),
          status ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: clsx("ui-avatar__status", `is-${status}`), "aria-hidden": "true" }) : null
        ]
      }
    );
  }
  const ICONS = {
    home: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M3.5 10.5 12 3.75l8.5 6.75M5.75 9v10.25h4.5V14h3.5v5.25h4.5V9" }),
    flag: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M5 21V4m0 0h11.5l-2 4 2 4H5" }),
    stopwatch: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "13.5", r: "7.5" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 9.5v4l2.5 2M9.5 2.75h5M18.5 6.5l1.25-1.25" })
    ] }),
    rounds: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M8.5 6.5h11M8.5 12h11M8.5 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" }),
    users: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "9", cy: "8", r: "3.5" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M2.75 19.5c.6-3.3 3.1-5.25 6.25-5.25s5.65 1.95 6.25 5.25M15.5 4.75a3.5 3.5 0 0 1 0 6.5M17.5 14.5c2 .6 3.4 2.3 3.75 5" })
    ] }),
    user: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "8", r: "4" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M4.5 20.25c.75-3.9 3.75-6 7.5-6s6.75 2.1 7.5 6" })
    ] }),
    trophy: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M8 4h8v5.5a4 4 0 0 1-8 0V4Zm0 1.5H4.75v1.25A3.25 3.25 0 0 0 8 10M16 5.5h3.25v1.25A3.25 3.25 0 0 1 16 10M12 13.5V17m-4 3.25h8M9.25 17h5.5" }),
    video: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "2.75", y: "6", width: "13", height: "12", rx: "2.5" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "m15.75 10.25 5.5-3v9.5l-5.5-3" })
    ] }),
    broadcast: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "2" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M8.1 15.9a5.5 5.5 0 0 1 0-7.8M15.9 8.1a5.5 5.5 0 0 1 0 7.8M5.3 18.7a9.5 9.5 0 0 1 0-13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4" })
    ] }),
    settings: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "3" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" })
    ] }),
    search: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "10.75", cy: "10.75", r: "6.5" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "m15.5 15.5 5 5" })
    ] }),
    plus: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 5v14M5 12h14" }),
    minus: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M5 12h14" }),
    close: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M6 6l12 12M18 6 6 18" }),
    check: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "m4.75 12.5 4.5 4.5L19.5 6.75" }),
    "chevron-left": /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M14.5 5.5 8 12l6.5 6.5" }),
    "chevron-right": /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M9.5 5.5 16 12l-6.5 6.5" }),
    "chevron-up": /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M5.5 14.5 12 8l6.5 6.5" }),
    "chevron-down": /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M5.5 9.5 12 16l6.5-6.5" }),
    "chevron-up-down": /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "m8 9 4-4 4 4M8 15l4 4 4-4" }),
    "arrow-left": /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M19 12H5m6-6.5L4.5 12l6.5 6.5" }),
    "arrow-right": /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M5 12h14m-6-6.5 6.5 6.5-6.5 6.5" }),
    "arrow-up": /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 19V5m-6.5 6.5L12 5l6.5 6.5" }),
    "arrow-down": /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 5v14m-6.5-6.5L12 19l6.5-6.5" }),
    more: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M5.5 12h.01M12 12h.01M18.5 12h.01", strokeWidth: "2.75" }),
    menu: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M4 7h16M4 12h16M4 17h16" }),
    sun: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "4" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" })
    ] }),
    moon: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" }),
    "sun-moon": /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "8.25" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 3.75v16.5A8.25 8.25 0 0 0 12 3.75Z", fill: "currentColor", stroke: "none" })
    ] }),
    bell: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15l1.5-2ZM10 20.5a2.2 2.2 0 0 0 4 0" }),
    warning: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 4 2.75 19.5h18.5L12 4Zm0 6v4.25m0 2.75h.01" }),
    info: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "9" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 11v5.5M12 7.75h.01" })
    ] }),
    "check-circle": /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "9" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "m8 12.25 2.75 2.75L16.25 9.5" })
    ] }),
    "x-circle": /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "9" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "m9 9 6 6M15 9l-6 6" })
    ] }),
    play: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M7 4.75v14.5L19 12 7 4.75Z" }),
    pause: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M8 5v14M16 5v14" }),
    stop: /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "6", y: "6", width: "12", height: "12", rx: "2" }),
    next: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M5.5 5.5v13L15 12 5.5 5.5ZM18.5 5.5v13" }),
    refresh: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4.25h-4.25" }),
    upload: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 15.5V4m-4.5 4.5L12 4l4.5 4.5M4.5 15v3.25A1.75 1.75 0 0 0 6.25 20h11.5a1.75 1.75 0 0 0 1.75-1.75V15" }),
    download: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 4v11.5m-4.5-4.5L12 15.5l4.5-4.5M4.5 15v3.25A1.75 1.75 0 0 0 6.25 20h11.5a1.75 1.75 0 0 0 1.75-1.75V15" }),
    edit: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M14.5 5.5 18.5 9.5M4.5 19.5l1-4.5L16 4.5a1.4 1.4 0 0 1 2 0l1.5 1.5a1.4 1.4 0 0 1 0 2L9 18.5l-4.5 1Z" }),
    trash: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M4.5 6.5h15M9.5 6.5V4.75h5V6.5M6.5 6.5l.9 12.6A1.5 1.5 0 0 0 8.9 20.5h6.2a1.5 1.5 0 0 0 1.5-1.4l.9-12.6M10 10.5v6M14 10.5v6" }),
    copy: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "8.5", y: "8.5", width: "11.5", height: "11.5", rx: "2.25" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M15.5 8.5V6.25A2.25 2.25 0 0 0 13.25 4h-7A2.25 2.25 0 0 0 4 6.25v7a2.25 2.25 0 0 0 2.25 2.25H8.5" })
    ] }),
    link: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 1 0 5.66 5.66l1-1" }),
    external: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M13.5 4.5h6v6M19.5 4.5 11 13M17 14v4.25A1.75 1.75 0 0 1 15.25 20H5.75A1.75 1.75 0 0 1 4 18.25V8.75A1.75 1.75 0 0 1 5.75 7H10" }),
    eye: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "3" })
    ] }),
    "eye-off": /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M4 4l16 16M9.9 6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.7 3.4M6.5 7.6A15.6 15.6 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2" }),
    lock: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "4.75", y: "10.5", width: "14.5", height: "10", rx: "2.25" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M8 10.5V7.75a4 4 0 0 1 8 0v2.75" })
    ] }),
    wifi: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M2.5 9a14 14 0 0 1 19 0M5.75 12.5a9.25 9.25 0 0 1 12.5 0M9 16a4.5 4.5 0 0 1 6 0M12 19.5h.01" }),
    cloud: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M7 18.5a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9a4.75 4.75 0 0 1-.5 9.5H7Z" }),
    calendar: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "3.75", y: "5", width: "16.5", height: "15", rx: "2.5" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M3.75 9.75h16.5M8 3v4M16 3v4" })
    ] }),
    clock: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "8.75" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 7.25V12l3 2" })
    ] }),
    grid: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "4", y: "4", width: "6.5", height: "6.5", rx: "1.5" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "13.5", y: "4", width: "6.5", height: "6.5", rx: "1.5" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "4", y: "13.5", width: "6.5", height: "6.5", rx: "1.5" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "13.5", y: "13.5", width: "6.5", height: "6.5", rx: "1.5" })
    ] }),
    sliders: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M4 7h9m4 0h3M4 17h3m4 0h9M15 4.5v5M9 14.5v5" }),
    palette: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.75-.75 1.75-1.6 0-1.1-.9-1.4-.9-2.4 0-.9.7-1.5 1.6-1.5h2.05A3.95 3.95 0 0 0 20.5 11 7.95 7.95 0 0 0 12 3.5Z" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M7.5 11.5h.01M10 7.5h.01M14.5 7.5h.01M17 11h.01", strokeWidth: "2.5" })
    ] }),
    image: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "3.5", y: "4.5", width: "17", height: "15", rx: "2.5" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "9", cy: "9.5", r: "1.75" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "m3.5 16.5 4.75-4.25 4 3.5 2.75-2.25 5.5 4.5" })
    ] }),
    phone: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "6.5", y: "2.75", width: "11", height: "18.5", rx: "2.75" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M10.5 18h3" })
    ] }),
    globe: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "8.75" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M3.25 12h17.5M12 3.25c2.4 2.4 3.6 5.3 3.6 8.75S14.4 18.35 12 20.75C9.6 18.35 8.4 15.45 8.4 12S9.6 5.65 12 3.25Z" })
    ] }),
    monitor: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "2.75", y: "4", width: "18.5", height: "12.5", rx: "2.25" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M8.5 20.5h7M12 16.5v4" })
    ] }),
    layers: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 3.5 2.75 8.25 12 13l9.25-4.75L12 3.5ZM2.75 12.25 12 17l9.25-4.75M2.75 16.25 12 21l9.25-4.75" }),
    sparkles: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M10 3.5 11.6 8.4 16.5 10l-4.9 1.6L10 16.5l-1.6-4.9L3.5 10l4.9-1.6L10 3.5ZM17.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" }),
    grip: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01", strokeWidth: "2.75" }),
    filter: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M4 5.5h16l-6.25 7.25v5.5l-3.5 1.75v-7.25L4 5.5Z" }),
    sort: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M7.5 4.5v15m-3.5-3.5 3.5 3.5 3.5-3.5M16.5 19.5v-15M13 8l3.5-3.5L20 8" }),
    expand: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M14.5 4.5h5v5M9.5 19.5h-5v-5M19.5 4.5 13.5 10.5M4.5 19.5l6-6" }),
    map: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M9 4.5 3.75 6.5v13L9 17.5l6 2 5.25-2v-13L15 6.5l-6-2Zm0 0v13m6-11v13" }),
    collapse: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M19.5 9.5h-5v-5M4.5 14.5h5v5M14.5 9.5l6-6M9.5 14.5l-6 6" }),
    mic: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "9", y: "3", width: "6", height: "11", rx: "3" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" })
    ] }),
    volume: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M4 9.5v5h3.5l5 4v-13l-5 4H4ZM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" }),
    qr: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "4", y: "4", width: "6", height: "6", rx: "1" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "14", y: "4", width: "6", height: "6", rx: "1" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "4", y: "14", width: "6", height: "6", rx: "1" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM14 19.5h.01M19.5 14h.01" })
    ] }),
    keyboard: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "2.75", y: "6", width: "18.5", height: "12", rx: "2.25" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M6.5 9.75h.01M10 9.75h.01M14 9.75h.01M17.5 9.75h.01M8 14.25h8" })
    ] }),
    command: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M9 6.5V17.5M15 6.5v11M6.5 9H17.5M6.5 15h11M9 9H6.75a2.25 2.25 0 1 1 2.25-2.25V9Zm6 0h2.25A2.25 2.25 0 1 0 15 6.75V9Zm-6 6H6.75A2.25 2.25 0 1 0 9 17.25V15Zm6 0h2.25A2.25 2.25 0 1 1 15 17.25V15Z" }),
    chart: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M4 4v16h16M8 15l3.5-4 3 2.5L20 7" }),
    bolt: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M13 2.75 4.75 13.5H11l-1 7.75 8.25-10.75H12l1-7.75Z" }),
    camera: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M3.5 8.25A2.25 2.25 0 0 1 5.75 6h1.9l1.6-2.25h5.5L16.35 6h1.9a2.25 2.25 0 0 1 2.25 2.25v9.5A2.25 2.25 0 0 1 18.25 20H5.75A2.25 2.25 0 0 1 3.5 17.75v-9.5Z" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12.75", r: "3.75" })
    ] }),
    bracket: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M3.5 5h5v5h-5M3.5 14h5v5h-5M8.5 7.5H12v9H8.5M12 12h4M16 9.5h4.5v5H16z" }),
    eyedropper: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "m14.5 6.5 3 3M19 5a2.1 2.1 0 0 0-3 0l-2.5 2.5 3 3L19 8a2.1 2.1 0 0 0 0-3ZM13.5 7.5 5 16v3h3l8.5-8.5" }),
    text: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M5 6.5V5h14v1.5M12 5v14M9 19h6" }),
    help: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "9" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M9.5 9.5a2.5 2.5 0 1 1 3.6 2.24c-.7.35-1.1.96-1.1 1.76v.25M12 17h.01" })
    ] }),
    logout: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M14.5 4.5h3.25A1.75 1.75 0 0 1 19.5 6.25v11.5a1.75 1.75 0 0 1-1.75 1.75H14.5M10 16.5 5.5 12 10 7.5M5.5 12H15" }),
    dot: /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "4", fill: "currentColor", stroke: "none" }),
    signal: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M5 19.5v-3M9.5 19.5v-6.5M14 19.5v-10M18.5 19.5V5" }),
    shield: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 3 4.5 6v5.5c0 4.6 3.2 8 7.5 9.5 4.3-1.5 7.5-4.9 7.5-9.5V6L12 3Z" }),
    shapes: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "7.5", cy: "7.5", r: "3.75" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "13", y: "13", width: "7.5", height: "7.5", rx: "1.5" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "m16.75 3.5 4 6.75h-8l4-6.75ZM3.5 20.5l4-7 4 7h-8Z" })
    ] }),
    code: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "m8.5 7-5 5 5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15" }),
    import: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 3.5v11m-4.25-4.25L12 14.5l4.25-4.25M4 13.5v4.75A2.25 2.25 0 0 0 6.25 20.5h11.5A2.25 2.25 0 0 0 20 18.25V13.5" }),
    export: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 14.5v-11M7.75 7.75 12 3.5l4.25 4.25M4 13.5v4.75A2.25 2.25 0 0 0 6.25 20.5h11.5A2.25 2.25 0 0 0 20 18.25V13.5" }),
    undo: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M9 14.5 4.5 10 9 5.5M4.5 10h10a5 5 0 0 1 0 10H11" }),
    star: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "m12 3.5 2.6 5.3 5.9.85-4.25 4.15 1 5.85L12 16.9l-5.25 2.75 1-5.85L3.5 9.65l5.9-.85L12 3.5Z" }),
    /** Left ↔ right (a picture mirrored). */
    mirror: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 3.5v17M8.5 7.5 3.5 12l5 4.5v-9ZM15.5 7.5l5 4.5-5 4.5v-9Z" }),
    /** Upside down (a picture flipped). */
    flip: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M3.5 12h17M7.5 8.5 12 3.5l4.5 5h-9ZM7.5 15.5l4.5 5 4.5-5h-9Z" }),
    /** A crop's edges. */
    crop: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M6.5 3v14.5H21M3 6.5h14.5V21" })
  };
  function Icon({ name, size = "1.25em", label, strokeWidth = 1.75, className, ...rest }) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "svg",
      {
        viewBox: "0 0 24 24",
        width: size,
        height: size,
        fill: "none",
        stroke: "currentColor",
        strokeWidth,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        className: clsx("ui-icon", className),
        role: label ? "img" : void 0,
        "aria-label": label,
        "aria-hidden": label ? void 0 : true,
        focusable: "false",
        "data-icon": name,
        ...rest,
        children: [
          label ? /* @__PURE__ */ jsxRuntimeExports.jsx("title", { children: label }) : null,
          ICONS[name]
        ]
      }
    );
  }
  function Badge({ tone = "neutral", variant = "soft", dot, icon, size = "md", className, children, ...rest }) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: clsx("ui-badge", `ui-badge--${tone}`, `ui-badge--${variant}`, `ui-badge--${size}`, className), ...rest, children: [
      dot ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-badge__dot", "aria-hidden": "true" }) : null,
      icon ? /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: icon, size: "1.1em" }) : null,
      children
    ] });
  }
  const browserHandles = (e, target) => e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !!target && target !== "_self";
  function samePageTarget(to, here) {
    const [path, hash] = to.split("#");
    if (!hash || path && path !== here || typeof document === "undefined") return null;
    return document.getElementById(hash);
  }
  const Link = reactExports.forwardRef(function Link2({ to, replace: _replace, onClick, target, ...rest }, ref) {
    const here = useInit().route.path;
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      "a",
      {
        ref,
        href: to,
        target,
        onClick: (e) => {
          onClick?.(e);
          if (browserHandles(e, target)) return;
          e.preventDefault();
          const card = samePageTarget(to, here);
          if (card) card.scrollIntoView({ behavior: "smooth", block: "start" });
          else bridge().navigate(to);
        },
        ...rest
      }
    );
  });
  function useNavigate() {
    return (to) => bridge().navigate(to);
  }
  function useLocation() {
    const r2 = useInit().route;
    return { pathname: r2.path, search: r2.query, hash: r2.hash };
  }
  function Spinner({ size = 20, label = t("Loading"), className }) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      "span",
      {
        className: clsx("ui-spinner", className),
        role: label ? "status" : void 0,
        "aria-label": label ?? void 0,
        "aria-hidden": label ? void 0 : true,
        style: { width: size, height: size },
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { viewBox: "0 0 24 24", width: size, height: size, "aria-hidden": "true", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "11", fill: "currentColor", fillOpacity: "0.14" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("g", { className: "ui-spinner__blades", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: PROP_BLADES, fill: "currentColor" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "2.4", fill: "none", stroke: "currentColor", strokeWidth: "1.6" })
          ] })
        ] })
      }
    );
  }
  const PROP_BLADES = "M12 12C9.2 10.4 4.8 9.6 1.6 11.2c-.5 1.4 1.8 2.2 10.4.8zM12 12c2.8 1.6 7.2 2.4 10.4.8.5-1.4-1.8-2.2-10.4-.8z";
  function classes({ variant = "secondary", size = "md", block, loading }, className) {
    return clsx("ui-button", `ui-button--${variant}`, `ui-button--${size}`, block && "ui-button--block", loading && "is-loading", className);
  }
  function Content({ icon, iconEnd, loading, children }) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      loading ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-button__spinner", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Spinner, { size: 18, label: null }) }) : null,
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ui-button__content", children: [
        icon ? /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: icon, className: "ui-button__icon" }) : null,
        children !== void 0 && children !== null ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-button__label", children }) : null,
        iconEnd ? /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: iconEnd, className: "ui-button__icon" }) : null
      ] })
    ] });
  }
  const Button = reactExports.forwardRef(function Button2({ variant, size, icon, iconEnd, loading = false, block, className, children, disabled, type = "button", ...rest }, ref) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        ref,
        type,
        className: classes({ variant, size, block, loading }, className),
        disabled: disabled || loading,
        "aria-busy": loading || void 0,
        ...rest,
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(Content, { icon, iconEnd, loading, children })
      }
    );
  });
  const ButtonLink = reactExports.forwardRef(function ButtonLink2({ variant, size, icon, iconEnd, block, className, children, ...rest }, ref) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { ref, className: classes({ variant, size, block }, className), ...rest, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Content, { icon, iconEnd, children }) });
  });
  function Card({ variant = "elevated", padding = "md", as: Tag = "div", interactive, glow, className, ...rest }) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      Tag,
      {
        className: clsx("ui-card", `ui-card--${variant}`, `ui-card--pad-${padding}`, interactive && "ui-card--interactive", glow && "ui-card--glow", className),
        ...rest
      }
    );
  }
  function CardHeader({ title, subtitle, actions, eyebrow, headingLevel = 3, id }) {
    const H = `h${headingLevel}`;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ui-card__header", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ui-card__titles", children: [
        eyebrow ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-eyebrow", children: eyebrow }) : null,
        /* @__PURE__ */ jsxRuntimeExports.jsx(H, { className: "ui-card__title", id, children: title }),
        subtitle ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "ui-card__subtitle", children: subtitle }) : null
      ] }),
      actions ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ui-card__actions", children: actions }) : null
    ] });
  }
  function useStableId(id, prefix = "ui") {
    const auto = reactExports.useId();
    return id ?? `${prefix}-${auto.replace(/:/g, "")}`;
  }
  const Checkbox = reactExports.forwardRef(function Checkbox2({ label, description, indeterminate = false, onChange, className, id, disabled, ...rest }, ref) {
    const inner = reactExports.useRef(null);
    const cid = useStableId(id, "checkbox");
    const descId = description ? `${cid}-desc` : void 0;
    reactExports.useEffect(() => {
      if (inner.current) inner.current.indeterminate = indeterminate;
    }, [indeterminate]);
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: clsx("ui-checkbox", disabled && "is-disabled", className), htmlFor: cid, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ui-checkbox__box", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "input",
          {
            ref: (el) => {
              inner.current = el;
              if (typeof ref === "function") ref(el);
              else if (ref) ref.current = el;
            },
            id: cid,
            type: "checkbox",
            className: "ui-checkbox__input",
            disabled,
            "aria-labelledby": label ? `${cid}-label` : void 0,
            "aria-describedby": descId,
            "aria-checked": indeterminate ? "mixed" : void 0,
            onChange: (e) => onChange?.(e.target.checked),
            ...rest
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-checkbox__mark", "aria-hidden": "true", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: indeterminate ? "minus" : "check", strokeWidth: 2.75, size: 14 }) })
      ] }),
      label || description ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ui-checkbox__text", children: [
        label ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { id: `${cid}-label`, className: "ui-checkbox__label", children: label }) : null,
        description ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { id: descId, className: "ui-checkbox__description", children: description }) : null
      ] }) : null
    ] });
  });
  const IconButton = reactExports.forwardRef(function IconButton2({ icon, label, variant = "plain", size = "md", loading, pressed, className, type = "button", disabled, title, ...rest }, ref) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        ref,
        type,
        "aria-label": label,
        title: title ?? label,
        "aria-pressed": pressed,
        "aria-busy": loading || void 0,
        disabled: disabled || loading,
        className: clsx("ui-iconbutton", `ui-iconbutton--${variant}`, `ui-iconbutton--${size}`, className),
        ...rest,
        children: loading ? /* @__PURE__ */ jsxRuntimeExports.jsx(Spinner, { size: 16, label: null }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: icon })
      }
    );
  });
  var reactDomExports = requireReactDom();
  function Portal({ children, container }) {
    const [mounted, setMounted] = reactExports.useState(false);
    reactExports.useEffect(() => setMounted(true), []);
    if (!mounted || typeof document === "undefined") return null;
    return reactDomExports.createPortal(children, container ?? document.body);
  }
  const stack = [];
  function onKey(e) {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    const top = stack[stack.length - 1];
    if (top) {
      e.preventDefault();
      top.current(e);
    }
  }
  function useEscape(handler, enabled = true) {
    const ref = reactExports.useRef(handler);
    ref.current = handler;
    reactExports.useEffect(() => {
      if (!enabled) return void 0;
      const entry = { current: (e) => ref.current(e) };
      if (stack.length === 0) document.addEventListener("keydown", onKey);
      stack.push(entry);
      return () => {
        const i = stack.indexOf(entry);
        if (i !== -1) stack.splice(i, 1);
        if (stack.length === 0) document.removeEventListener("keydown", onKey);
      };
    }, [enabled]);
  }
  const FOCUSABLE = [
    "a[href]",
    "area[href]",
    "button:not([disabled])",
    'input:not([disabled]):not([type="hidden"])',
    "select:not([disabled])",
    "textarea:not([disabled])",
    "iframe",
    '[tabindex]:not([tabindex="-1"])',
    '[contenteditable="true"]'
  ].join(",");
  function focusableWithin(root) {
    return [...root.querySelectorAll(FOCUSABLE)].filter(
      (el) => !el.hasAttribute("inert") && el.getAttribute("aria-hidden") !== "true" && !el.closest("[inert]")
    );
  }
  function useFocusTrap(container, active, opts = {}) {
    const optsRef = reactExports.useRef(opts);
    optsRef.current = opts;
    reactExports.useEffect(() => {
      if (!active) return void 0;
      const root = container.current;
      if (!root) return void 0;
      const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const first = optsRef.current.initialFocus?.current ?? root.querySelector("[data-autofocus]") ?? focusableWithin(root)[0] ?? root;
      if (first === root && !root.hasAttribute("tabindex")) root.setAttribute("tabindex", "-1");
      first.focus({ preventScroll: true });
      const onKey2 = (e) => {
        if (e.key !== "Tab") return;
        const items = focusableWithin(root);
        if (items.length === 0) {
          e.preventDefault();
          root.focus();
          return;
        }
        const firstEl = items[0];
        const lastEl = items[items.length - 1];
        const activeEl = document.activeElement;
        if (e.shiftKey && (activeEl === firstEl || !root.contains(activeEl))) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && (activeEl === lastEl || !root.contains(activeEl))) {
          e.preventDefault();
          firstEl.focus();
        }
      };
      document.addEventListener("keydown", onKey2);
      return () => {
        document.removeEventListener("keydown", onKey2);
        if (optsRef.current.restoreFocus !== false && previous && document.contains(previous)) {
          previous.focus({ preventScroll: true });
        }
      };
    }, [active, container]);
  }
  function usePresence(open, exitMs = 220) {
    const [mounted, setMounted] = reactExports.useState(open);
    const [state, setState] = reactExports.useState(open ? "open" : "closed");
    reactExports.useEffect(() => {
      if (open) {
        setMounted(true);
        const raf = requestAnimationFrame(() => setState("open"));
        return () => cancelAnimationFrame(raf);
      }
      setState("closed");
      const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
      const t2 = setTimeout(() => setMounted(false), reduce ? 0 : exitMs);
      return () => clearTimeout(t2);
    }, [open, exitMs]);
    return { mounted: open || mounted, state: open ? mounted ? state : "closed" : "closed" };
  }
  let locks = 0;
  let saved = "";
  let savedPad = "";
  function useScrollLock(active) {
    reactExports.useEffect(() => {
      if (!active) return void 0;
      const body = document.body;
      if (locks === 0) {
        saved = body.style.overflow;
        savedPad = body.style.paddingInlineEnd;
        const gap = window.innerWidth - document.documentElement.clientWidth;
        body.style.overflow = "hidden";
        if (gap > 0) body.style.paddingInlineEnd = `${gap}px`;
      }
      locks += 1;
      return () => {
        locks -= 1;
        if (locks === 0) {
          body.style.overflow = saved;
          body.style.paddingInlineEnd = savedPad;
        }
      };
    }, [active]);
  }
  function Dialog({
    open,
    onOpenChange,
    title,
    description,
    children,
    actions,
    size = "md",
    dismissible = true,
    showClose,
    role = "dialog",
    initialFocus,
    className
  }) {
    const { mounted, state } = usePresence(open, 220);
    const ref = reactExports.useRef(null);
    const [ready, setReady] = reactExports.useState(false);
    const setPanel = reactExports.useCallback((el) => {
      ref.current = el;
      setReady(el !== null);
    }, []);
    const titleId = useStableId(void 0, "dialog-title");
    const descId = useStableId(void 0, "dialog-desc");
    const close = () => onOpenChange(false);
    const withClose = showClose ?? size !== "sm";
    const inline = usePageMode() === "panel";
    useFocusTrap(ref, open && ready && !inline, { initialFocus });
    useEscape(() => dismissible && close(), open);
    useScrollLock(open && !inline);
    if (!mounted) return null;
    if (inline) {
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          ref: setPanel,
          role,
          "aria-labelledby": titleId,
          "aria-describedby": description ? descId : void 0,
          className: clsx("ui-dialog", `ui-dialog--${size}`, "ui-dialog--inline", className),
          "data-state": state,
          tabIndex: -1,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ui-dialog__header", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { id: titleId, className: "ui-dialog__title", children: title }),
              withClose ? /* @__PURE__ */ jsxRuntimeExports.jsx(IconButton, { icon: "close", label: t("Close"), variant: "filled", size: "sm", onClick: close, className: "ui-dialog__close" }) : null
            ] }),
            description ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { id: descId, className: "ui-dialog__description", children: description }) : null,
            children ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ui-dialog__body", children }) : null,
            actions ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ui-dialog__actions", children: actions }) : null
          ]
        }
      );
    }
    return /* @__PURE__ */ jsxRuntimeExports.jsx(Portal, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ui-dialog-root", "data-state": state, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ui-overlay-scrim", "data-state": state, "aria-hidden": "true", onClick: dismissible ? close : void 0 }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          ref: setPanel,
          role,
          "aria-modal": "true",
          "aria-labelledby": titleId,
          "aria-describedby": description ? descId : void 0,
          className: clsx("ui-dialog", `ui-dialog--${size}`, className),
          "data-state": state,
          tabIndex: -1,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ui-dialog__header", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { id: titleId, className: "ui-dialog__title", children: title }),
              withClose ? /* @__PURE__ */ jsxRuntimeExports.jsx(IconButton, { icon: "close", label: t("Close"), variant: "filled", size: "sm", onClick: close, className: "ui-dialog__close" }) : null
            ] }),
            description ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { id: descId, className: "ui-dialog__description", children: description }) : null,
            children ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ui-dialog__body", children }) : null,
            actions ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ui-dialog__actions", children: actions }) : null
          ]
        }
      )
    ] }) });
  }
  function useConfirm() {
    return reactExports.useCallback((opts) => bridge().confirm(opts), []);
  }
  function GateGlow({ size = 96, className }) {
    const id = reactExports.useId().replace(/:/g, "");
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { className: clsx("ui-gate", className), width: size, height: size, viewBox: "0 0 96 96", "aria-hidden": "true", focusable: "false", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("defs", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("radialGradient", { id: `${id}g`, cx: "50%", cy: "55%", r: "50%", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "0", style: { stopColor: "var(--accent)", stopOpacity: 0.45 } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "1", style: { stopColor: "var(--accent)", stopOpacity: 0 } })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("linearGradient", { id: `${id}s`, x1: "0", x2: "1", y1: "0", y2: "1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "0", style: { stopColor: "var(--accent)" } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "1", style: { stopColor: "var(--info)" } })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "48", cy: "52", r: "46", fill: `url(#${id}g)` }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M22 78 V40 a26 26 0 0 1 52 0 V78", fill: "none", stroke: `url(#${id}s)`, strokeWidth: "5", strokeLinecap: "round" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { className: "ui-gate__trail", d: "M6 70 C 30 58, 54 76, 90 52", fill: "none", stroke: "var(--accent)", strokeOpacity: "0.8", strokeWidth: "2", strokeLinecap: "round", pathLength: 200 })
    ] });
  }
  const BRAND_IMAGES = {};
  function EmptyState({ icon = "sparkles", title, description, actions, size = "md", tone = "neutral", art = "icon", className }) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: clsx("ui-empty", `ui-empty--${size}`, `ui-empty--${tone}`, className), children: [
      art === "icon" ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-empty__icon", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: icon }) }) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-empty__art", children: art === "gate" ? /* @__PURE__ */ jsxRuntimeExports.jsx(GateArt, { size: size === "sm" ? 64 : 96 }) : art }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "ui-empty__title", children: title }),
      description ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "ui-empty__description", children: description }) : null,
      actions ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ui-empty__actions", children: actions }) : null
    ] });
  }
  function GateArt({ size }) {
    return BRAND_IMAGES.empty ? /* @__PURE__ */ jsxRuntimeExports.jsx("img", { className: "ui-empty__img", src: BRAND_IMAGES.empty, alt: "", "aria-hidden": "true", width: size, height: size, decoding: "async" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(GateGlow, { size });
  }
  const FieldContext = reactExports.createContext(null);
  function useFieldControl(own = {}) {
    const ctx = reactExports.useContext(FieldContext);
    if (!ctx) return own;
    const describedBy = [ctx.describedBy, own["aria-describedby"]].filter(Boolean).join(" ") || void 0;
    return {
      id: own.id ?? ctx.id,
      "aria-describedby": describedBy,
      "aria-invalid": own["aria-invalid"] ?? (ctx.invalid || void 0),
      required: own.required ?? (ctx.required || void 0)
    };
  }
  function Field({ label, hint, error, required = false, optional, id, hideLabel, inline, className, children }) {
    const controlId = useStableId(id, "field");
    const hintId = hint ? `${controlId}-hint` : void 0;
    const errorId = error ? `${controlId}-error` : void 0;
    const describedBy = [errorId, hintId].filter(Boolean).join(" ") || void 0;
    return /* @__PURE__ */ jsxRuntimeExports.jsx(FieldContext.Provider, { value: { id: controlId, describedBy, invalid: Boolean(error), required }, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: clsx("ui-field", inline && "ui-field--inline", error ? "is-invalid" : void 0, className), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { htmlFor: controlId, className: clsx("ui-field__label", hideLabel && "visually-hidden"), children: [
        label,
        required ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ui-field__required", "aria-hidden": "true", children: [
          " ",
          "*"
        ] }) : null,
        optional ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-field__optional", children: t("Optional") }) : null
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ui-field__control", children }),
      error ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { id: errorId, className: "ui-field__error", role: "alert", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "warning", size: "1em" }),
        error
      ] }) : null,
      hint ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { id: hintId, className: "ui-field__hint", children: hint }) : null
    ] }) });
  }
  function formatBytes$1(n) {
    if (n >= 1024 * 1024) return `${Math.round(n / (1024 * 1024) * 10) / 10} MB`;
    return `${Math.round(n / 1024)} KB`;
  }
  function matchesAccept(file, accept) {
    const rules2 = accept.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (rules2.length === 0) return true;
    const name = file.name.toLowerCase();
    const type = file.type.toLowerCase();
    return rules2.some((r2) => r2.startsWith(".") ? name.endsWith(r2) : r2.endsWith("/*") ? type.startsWith(r2.slice(0, -1)) : type === r2);
  }
  function FileDrop({
    label,
    accept = "image/*",
    multiple,
    maxBytes,
    onFiles,
    value,
    onClear,
    hint,
    icon = "image",
    disabled,
    previewBackground = "checker",
    className,
    noun
  }) {
    const id = useStableId(void 0, "filedrop");
    const input = reactExports.useRef(null);
    const [over, setOver] = reactExports.useState(false);
    const [error, setError] = reactExports.useState(null);
    const handle = (list) => {
      if (!list || list.length === 0) return;
      const files = Array.from(list).slice(0, multiple ? void 0 : 1);
      const wrong = files.find((f) => !matchesAccept(f, accept));
      if (wrong) {
        setError(t("“{name}” isn’t a supported file type.", { name: wrong.name }));
        return;
      }
      const big = maxBytes ? files.find((f) => f.size > maxBytes) : void 0;
      if (big && maxBytes) {
        setError(t("“{name}” is {size}. The limit is {limit}.", { name: big.name, size: formatBytes$1(big.size), limit: formatBytes$1(maxBytes) }));
        return;
      }
      setError(null);
      onFiles(files);
    };
    const browse = () => {
      if (!disabled) input.current?.click();
    };
    const onDrop = (e) => {
      e.preventDefault();
      setOver(false);
      if (!disabled) handle(e.dataTransfer.files);
    };
    const onKey2 = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        browse();
      }
    };
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: clsx("ui-filedrop", className), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          role: "button",
          tabIndex: disabled ? -1 : 0,
          "aria-disabled": disabled || void 0,
          "aria-labelledby": `${id}-label ${id}-cta`,
          "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : void 0,
          className: clsx("ui-filedrop__zone", over && "is-over", value && "has-value", disabled && "is-disabled"),
          onClick: browse,
          onKeyDown: onKey2,
          onDragEnter: (e) => {
            e.preventDefault();
            if (!disabled) setOver(true);
          },
          onDragOver: (e) => e.preventDefault(),
          onDragLeave: () => setOver(false),
          onDrop,
          "data-testid": "filedrop-zone",
          children: [
            value ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: clsx("ui-filedrop__preview", `ui-filedrop__preview--${previewBackground}`), children: /* @__PURE__ */ jsxRuntimeExports.jsx("img", { src: value, alt: "" }) }) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-filedrop__icon", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: icon, size: 28 }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ui-filedrop__text", "aria-hidden": "true", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { id: `${id}-label`, className: "ui-filedrop__label", children: label }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { id: `${id}-cta`, className: "ui-filedrop__cta", children: value ? t("Drop to replace, or click to choose") : t("Drop {noun} here, or click to choose", { noun: noun ?? t("an image") }) })
            ] })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "input",
        {
          ref: input,
          id,
          type: "file",
          accept,
          multiple,
          hidden: true,
          tabIndex: -1,
          "aria-hidden": "true",
          onChange: (e) => {
            handle(e.target.files);
            e.target.value = "";
          }
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ui-filedrop__footer", children: [
        error ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { id: `${id}-error`, className: "ui-filedrop__error", role: "alert", children: error }) : hint ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { id: `${id}-hint`, className: "ui-filedrop__hint", children: hint }) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", {}),
        value && onClear ? /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "ui-filedrop__clear", onClick: onClear, disabled, children: t("Remove") }) : null
      ] })
    ] });
  }
  function parsePlacement(p) {
    const [side, align] = p.split("-");
    return { side, align: align ?? "center" };
  }
  const OPPOSITE = { top: "bottom", bottom: "top", left: "right", right: "left" };
  function computePosition(anchor, floating, viewport, placement, offset = 8, padding = 8, dir = "ltr") {
    const parsed2 = parsePlacement(placement);
    const { side: preferred } = parsed2;
    const vertical = preferred === "top" || preferred === "bottom";
    const align = dir === "rtl" && vertical && parsed2.align !== "center" ? parsed2.align === "start" ? "end" : "start" : parsed2.align;
    const fits = (side2) => {
      switch (side2) {
        case "top":
          return anchor.top - offset - floating.height >= padding;
        case "bottom":
          return anchor.top + anchor.height + offset + floating.height <= viewport.height - padding;
        case "left":
          return anchor.left - offset - floating.width >= padding;
        case "right":
          return anchor.left + anchor.width + offset + floating.width <= viewport.width - padding;
      }
    };
    const side = fits(preferred) || !fits(OPPOSITE[preferred]) ? preferred : OPPOSITE[preferred];
    let top = 0;
    let left = 0;
    if (side === "top" || side === "bottom") {
      top = side === "top" ? anchor.top - offset - floating.height : anchor.top + anchor.height + offset;
      left = align === "start" ? anchor.left : align === "end" ? anchor.left + anchor.width - floating.width : anchor.left + anchor.width / 2 - floating.width / 2;
    } else {
      left = side === "left" ? anchor.left - offset - floating.width : anchor.left + anchor.width + offset;
      top = align === "start" ? anchor.top : align === "end" ? anchor.top + anchor.height - floating.height : anchor.top + anchor.height / 2 - floating.height / 2;
    }
    const maxLeft = Math.max(padding, viewport.width - floating.width - padding);
    const maxTop = Math.max(padding, viewport.height - floating.height - padding);
    left = Math.min(Math.max(left, padding), maxLeft);
    top = Math.min(Math.max(top, padding), maxTop);
    return { top: Math.round(top), left: Math.round(left), side };
  }
  function availableHeight(anchor, viewportHeight, side, offset = 8, padding = 8, floor = 200) {
    const room = side === "bottom" ? viewportHeight - (anchor.top + anchor.height + offset) - padding : side === "top" ? anchor.top - offset - padding : viewportHeight - 2 * padding;
    return Math.round(Math.max(Math.min(floor, viewportHeight - 2 * padding), room));
  }
  function useAnchorPosition(anchorRef, floatingRef, { placement = "bottom-start", offset = 8, padding = 8, enabled = true } = {}) {
    const [state, setState] = reactExports.useState({
      top: 0,
      left: 0,
      available: null,
      side: parsePlacement(placement).side,
      ready: false
    });
    const update = reactExports.useCallback(() => {
      const a = anchorRef.current;
      const f = floatingRef.current;
      if (!a || !f) return;
      const ar = a.getBoundingClientRect();
      const pos = computePosition(
        { top: ar.top, left: ar.left, width: ar.width, height: ar.height },
        { width: f.offsetWidth, height: f.offsetHeight },
        { width: window.innerWidth, height: window.innerHeight },
        placement,
        offset,
        padding,
        getComputedStyle(a).direction === "rtl" ? "rtl" : "ltr"
      );
      const available = availableHeight({ top: ar.top, left: ar.left, width: ar.width, height: ar.height }, window.innerHeight, pos.side, offset, padding);
      setState((s) => s.top === pos.top && s.left === pos.left && s.side === pos.side && s.available === available && s.ready ? s : { ...pos, available, ready: true });
    }, [anchorRef, floatingRef, placement, offset, padding]);
    reactExports.useLayoutEffect(() => {
      if (!enabled) {
        setState((s) => s.ready ? { ...s, ready: false } : s);
        return void 0;
      }
      update();
      window.addEventListener("resize", update);
      window.addEventListener("scroll", update, true);
      const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : void 0;
      if (floatingRef.current) ro?.observe(floatingRef.current);
      return () => {
        window.removeEventListener("resize", update);
        window.removeEventListener("scroll", update, true);
        ro?.disconnect();
      };
    }, [enabled, update, floatingRef]);
    return {
      style: { position: "fixed", top: state.top, left: state.left, visibility: state.ready ? void 0 : "hidden" },
      side: state.side,
      available: state.ready ? state.available : null,
      update
    };
  }
  function useClickOutside(refs, handler, enabled = true) {
    const handlerRef = reactExports.useRef(handler);
    handlerRef.current = handler;
    const refsRef = reactExports.useRef(refs);
    refsRef.current = refs;
    reactExports.useEffect(() => {
      if (!enabled) return void 0;
      const listener = (e) => {
        const target = e.target;
        if (!target) return;
        if (refsRef.current.some((r2) => r2.current?.contains(target))) return;
        handlerRef.current(e);
      };
      document.addEventListener("mousedown", listener);
      return () => document.removeEventListener("mousedown", listener);
    }, [enabled]);
  }
  function useControllableState(value, defaultValue, onChange) {
    const [inner, setInner] = reactExports.useState(defaultValue);
    const controlled = value !== void 0;
    const current2 = controlled ? value : inner;
    const onChangeRef = reactExports.useRef(onChange);
    onChangeRef.current = onChange;
    const set = reactExports.useCallback(
      (next) => {
        if (!controlled) setInner(next);
        onChangeRef.current?.(next);
      },
      [controlled]
    );
    return [current2, set];
  }
  function mergeRefs(...refs) {
    return (value) => {
      for (const ref of refs) {
        if (typeof ref === "function") ref(value);
        else if (ref) ref.current = value;
      }
    };
  }
  const SOLID_POPOVER_SCOPE = ".rv-stage, .rs-page, [data-solid-popovers]";
  function popoverWantsSolid(anchor) {
    if (typeof document !== "undefined" && document.documentElement.hasAttribute("data-frp-external-video")) return true;
    return !!anchor?.closest?.(SOLID_POPOVER_SCOPE);
  }
  function Popover({
    trigger,
    children,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    placement = "bottom-start",
    offset = 8,
    role = "dialog",
    matchWidth,
    className,
    style,
    autoFocus = true,
    onTriggerKeyDown,
    panelRef: panelRefProp,
    haspopup = "dialog",
    solid: solidProp,
    ...rest
  }) {
    const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
    const { mounted, state } = usePresence(open, 160);
    const anchorRef = reactExports.useRef(null);
    const panelRef = reactExports.useRef(null);
    const [panelEl, setPanelEl] = reactExports.useState(null);
    const id = useStableId(void 0, "popover");
    const { style: posStyle, side, available } = useAnchorPosition(anchorRef, panelRef, { placement, offset, enabled: mounted && panelEl !== null });
    const setPanelRefs = reactExports.useMemo(() => mergeRefs(panelRef, panelRefProp, setPanelEl), [panelRefProp]);
    const close = reactExports.useCallback(() => setOpen(false), [setOpen]);
    const closeAndReturn = reactExports.useCallback(() => {
      setOpen(false);
      anchorRef.current?.focus();
    }, [setOpen]);
    useEscape(closeAndReturn, open);
    useClickOutside([anchorRef, panelRef], close, open);
    const shown = posStyle.visibility !== "hidden";
    reactExports.useEffect(() => {
      if (!open || !autoFocus || !shown) return;
      const panel = panelEl;
      if (!panel) return;
      const target = panel.querySelector("[data-autofocus]") ?? focusableWithin(panel)[0] ?? panel;
      target.focus({ preventScroll: true });
    }, [open, panelEl, autoFocus, shown]);
    const triggerProps = {
      ref: (el) => {
        anchorRef.current = el;
      },
      onClick: () => setOpen(!open),
      onKeyDown: onTriggerKeyDown ? (e) => onTriggerKeyDown(e, open, setOpen) : void 0,
      "aria-expanded": open,
      "aria-haspopup": haspopup,
      "aria-controls": open ? id : void 0
    };
    let triggerNode;
    if (typeof trigger === "function") {
      triggerNode = trigger(triggerProps, open);
    } else if (reactExports.isValidElement(trigger)) {
      const original = trigger;
      const origClick = original.props.onClick;
      const origKey = original.props.onKeyDown;
      triggerNode = reactExports.cloneElement(original, {
        ...triggerProps,
        ref: mergeRefs(original.ref, triggerProps.ref),
        onClick: (e) => {
          origClick?.(e);
          if (!e.defaultPrevented) triggerProps.onClick(e);
        },
        onKeyDown: (e) => {
          origKey?.(e);
          triggerProps.onKeyDown?.(e);
        }
      });
    }
    const width = matchWidth && anchorRef.current ? anchorRef.current.getBoundingClientRect().width : void 0;
    const solid = mounted && (solidProp ?? popoverWantsSolid(anchorRef.current));
    const room = available != null ? { "--popover-avail": `${available}px` } : void 0;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      triggerNode,
      mounted ? /* @__PURE__ */ jsxRuntimeExports.jsx(Portal, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          ref: setPanelRefs,
          id,
          role,
          "aria-label": rest["aria-label"],
          tabIndex: -1,
          className: clsx("ui-popover", solid && "ui-popover--solid", className),
          "data-state": state,
          "data-side": side,
          style: { ...posStyle, ...room, minWidth: width, ...style },
          children: typeof children === "function" ? children({ close: closeAndReturn }) : children
        }
      ) }) : null
    ] });
  }
  function tidyMenu(items) {
    const isAction = (e) => !!e && e.kind !== "separator" && e.kind !== "label";
    const out = [];
    items.forEach((e, i) => {
      if (e.kind === "label") {
        let j = i + 1;
        while (j < items.length && items[j]?.kind === "separator") j += 1;
        if (!isAction(items[j])) return;
        out.push(e);
        return;
      }
      if (e.kind === "separator") {
        const prev = out[out.length - 1];
        if (!prev || prev.kind === "separator" || prev.kind === "label") return;
      }
      out.push(e);
    });
    while (out.length && (out[out.length - 1]?.kind === "separator" || out[out.length - 1]?.kind === "label")) out.pop();
    return out;
  }
  function Menu({ trigger, items, label, placement = "bottom-start", open: openProp, onOpenChange, className }) {
    const [innerOpen, setInnerOpen] = reactExports.useState(false);
    const open = openProp ?? innerOpen;
    const setOpen = (o) => {
      if (openProp === void 0) setInnerOpen(o);
      onOpenChange?.(o);
    };
    const panelRef = reactExports.useRef(null);
    const focusLast = reactExports.useRef(false);
    const typeahead = reactExports.useRef({ text: "", at: 0 });
    const itemEls = () => [...panelRef.current?.querySelectorAll('[data-menu-item]:not([aria-disabled="true"])') ?? []];
    const focusAt = (i) => {
      const els = itemEls();
      if (els.length === 0) return;
      els[(i + els.length) % els.length]?.focus();
    };
    const currentIndex = () => itemEls().indexOf(document.activeElement);
    const onTriggerKeyDown = (e, isOpen, set) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        focusLast.current = e.key === "ArrowUp";
        if (!isOpen) set(true);
        else focusAt(focusLast.current ? -1 : 0);
      }
    };
    reactExports.useEffect(() => {
      if (!open) return void 0;
      const raf = requestAnimationFrame(() => {
        if (!panelRef.current?.contains(document.activeElement)) focusAt(focusLast.current ? -1 : 0);
        focusLast.current = false;
      });
      return () => cancelAnimationFrame(raf);
    }, [open]);
    const onKeyDown = (e) => {
      const i = currentIndex();
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          focusAt(i + 1);
          return;
        case "ArrowUp":
          e.preventDefault();
          focusAt(i < 0 ? -1 : i - 1);
          return;
        case "Home":
          e.preventDefault();
          focusAt(0);
          return;
        case "End":
          e.preventDefault();
          focusAt(-1);
          return;
        case "Tab":
          setOpen(false);
          return;
      }
      if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const now = Date.now();
        const t2 = typeahead.current;
        t2.text = now - t2.at > 600 ? e.key.toLowerCase() : t2.text + e.key.toLowerCase();
        t2.at = now;
        const els = itemEls();
        const start2 = Math.max(0, i);
        const ordered = [...els.slice(start2 + (t2.text.length === 1 ? 1 : 0)), ...els.slice(0, start2 + (t2.text.length === 1 ? 1 : 0))];
        const match = ordered.find((el) => (el.dataset.label ?? "").toLowerCase().startsWith(t2.text));
        match?.focus();
      }
    };
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      Popover,
      {
        trigger,
        open,
        onOpenChange: setOpen,
        placement,
        role: "menu",
        "aria-label": label,
        haspopup: "menu",
        autoFocus: false,
        panelRef,
        onTriggerKeyDown,
        className: clsx("ui-menu", className),
        children: ({ close }) => /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ui-menu__list", onKeyDown, children: tidyMenu(items).map((item, idx) => {
          if (item.kind === "separator") return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { role: "separator", className: "ui-menu__separator" }, item.id ?? `sep-${idx}`);
          if (item.kind === "label")
            return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { role: "presentation", className: "ui-menu__label", children: item.label }, item.id ?? `label-${idx}`);
          const checkbox = item.kind === "checkbox";
          const select = () => {
            if (item.disabled) return;
            if (checkbox) item.onCheckedChange(!item.checked);
            else item.onSelect();
            close();
          };
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              role: checkbox ? "menuitemcheckbox" : "menuitem",
              "aria-checked": checkbox ? item.checked : void 0,
              "aria-disabled": item.disabled || void 0,
              tabIndex: -1,
              "data-menu-item": "",
              "data-label": item.label,
              className: clsx("ui-menu__item", !checkbox && item.destructive && "ui-menu__item--destructive", !checkbox && item.description && "ui-menu__item--described"),
              onClick: select,
              onKeyDown: (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  select();
                }
              },
              onMouseMove: (e) => {
                if (!item.disabled && document.activeElement !== e.currentTarget) e.currentTarget.focus({ preventScroll: true });
              },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-menu__check", "aria-hidden": "true", children: checkbox && item.checked ? /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "check" }) : null }),
                item.icon ? /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: item.icon, className: "ui-menu__icon" }) : null,
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ui-menu__text", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-menu__itemlabel", children: item.label }),
                  !checkbox && item.description ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-menu__description", title: item.description, children: item.description }) : null
                ] }),
                item.shortcut ? /* @__PURE__ */ jsxRuntimeExports.jsx("kbd", { className: "ui-menu__shortcut", children: item.shortcut }) : null
              ]
            },
            item.id
          );
        }) })
      }
    );
  }
  var browser = {};
  var canPromise;
  var hasRequiredCanPromise;
  function requireCanPromise() {
    if (hasRequiredCanPromise) return canPromise;
    hasRequiredCanPromise = 1;
    canPromise = function() {
      return typeof Promise === "function" && Promise.prototype && Promise.prototype.then;
    };
    return canPromise;
  }
  var qrcode = {};
  var utils$1 = {};
  var hasRequiredUtils$1;
  function requireUtils$1() {
    if (hasRequiredUtils$1) return utils$1;
    hasRequiredUtils$1 = 1;
    let toSJISFunction;
    const CODEWORDS_COUNT = [
      0,
      // Not used
      26,
      44,
      70,
      100,
      134,
      172,
      196,
      242,
      292,
      346,
      404,
      466,
      532,
      581,
      655,
      733,
      815,
      901,
      991,
      1085,
      1156,
      1258,
      1364,
      1474,
      1588,
      1706,
      1828,
      1921,
      2051,
      2185,
      2323,
      2465,
      2611,
      2761,
      2876,
      3034,
      3196,
      3362,
      3532,
      3706
    ];
    utils$1.getSymbolSize = function getSymbolSize(version2) {
      if (!version2) throw new Error('"version" cannot be null or undefined');
      if (version2 < 1 || version2 > 40) throw new Error('"version" should be in range from 1 to 40');
      return version2 * 4 + 17;
    };
    utils$1.getSymbolTotalCodewords = function getSymbolTotalCodewords(version2) {
      return CODEWORDS_COUNT[version2];
    };
    utils$1.getBCHDigit = function(data) {
      let digit = 0;
      while (data !== 0) {
        digit++;
        data >>>= 1;
      }
      return digit;
    };
    utils$1.setToSJISFunction = function setToSJISFunction(f) {
      if (typeof f !== "function") {
        throw new Error('"toSJISFunc" is not a valid function.');
      }
      toSJISFunction = f;
    };
    utils$1.isKanjiModeEnabled = function() {
      return typeof toSJISFunction !== "undefined";
    };
    utils$1.toSJIS = function toSJIS(kanji) {
      return toSJISFunction(kanji);
    };
    return utils$1;
  }
  var errorCorrectionLevel = {};
  var hasRequiredErrorCorrectionLevel;
  function requireErrorCorrectionLevel() {
    if (hasRequiredErrorCorrectionLevel) return errorCorrectionLevel;
    hasRequiredErrorCorrectionLevel = 1;
    (function(exports2) {
      exports2.L = { bit: 1 };
      exports2.M = { bit: 0 };
      exports2.Q = { bit: 3 };
      exports2.H = { bit: 2 };
      function fromString(string) {
        if (typeof string !== "string") {
          throw new Error("Param is not a string");
        }
        const lcStr = string.toLowerCase();
        switch (lcStr) {
          case "l":
          case "low":
            return exports2.L;
          case "m":
          case "medium":
            return exports2.M;
          case "q":
          case "quartile":
            return exports2.Q;
          case "h":
          case "high":
            return exports2.H;
          default:
            throw new Error("Unknown EC Level: " + string);
        }
      }
      exports2.isValid = function isValid(level) {
        return level && typeof level.bit !== "undefined" && level.bit >= 0 && level.bit < 4;
      };
      exports2.from = function from(value, defaultValue) {
        if (exports2.isValid(value)) {
          return value;
        }
        try {
          return fromString(value);
        } catch (e) {
          return defaultValue;
        }
      };
    })(errorCorrectionLevel);
    return errorCorrectionLevel;
  }
  var bitBuffer;
  var hasRequiredBitBuffer;
  function requireBitBuffer() {
    if (hasRequiredBitBuffer) return bitBuffer;
    hasRequiredBitBuffer = 1;
    function BitBuffer() {
      this.buffer = [];
      this.length = 0;
    }
    BitBuffer.prototype = {
      get: function(index) {
        const bufIndex = Math.floor(index / 8);
        return (this.buffer[bufIndex] >>> 7 - index % 8 & 1) === 1;
      },
      put: function(num, length) {
        for (let i = 0; i < length; i++) {
          this.putBit((num >>> length - i - 1 & 1) === 1);
        }
      },
      getLengthInBits: function() {
        return this.length;
      },
      putBit: function(bit) {
        const bufIndex = Math.floor(this.length / 8);
        if (this.buffer.length <= bufIndex) {
          this.buffer.push(0);
        }
        if (bit) {
          this.buffer[bufIndex] |= 128 >>> this.length % 8;
        }
        this.length++;
      }
    };
    bitBuffer = BitBuffer;
    return bitBuffer;
  }
  var bitMatrix;
  var hasRequiredBitMatrix;
  function requireBitMatrix() {
    if (hasRequiredBitMatrix) return bitMatrix;
    hasRequiredBitMatrix = 1;
    function BitMatrix(size) {
      if (!size || size < 1) {
        throw new Error("BitMatrix size must be defined and greater than 0");
      }
      this.size = size;
      this.data = new Uint8Array(size * size);
      this.reservedBit = new Uint8Array(size * size);
    }
    BitMatrix.prototype.set = function(row, col, value, reserved) {
      const index = row * this.size + col;
      this.data[index] = value;
      if (reserved) this.reservedBit[index] = true;
    };
    BitMatrix.prototype.get = function(row, col) {
      return this.data[row * this.size + col];
    };
    BitMatrix.prototype.xor = function(row, col, value) {
      this.data[row * this.size + col] ^= value;
    };
    BitMatrix.prototype.isReserved = function(row, col) {
      return this.reservedBit[row * this.size + col];
    };
    bitMatrix = BitMatrix;
    return bitMatrix;
  }
  var alignmentPattern = {};
  var hasRequiredAlignmentPattern;
  function requireAlignmentPattern() {
    if (hasRequiredAlignmentPattern) return alignmentPattern;
    hasRequiredAlignmentPattern = 1;
    (function(exports2) {
      const getSymbolSize = requireUtils$1().getSymbolSize;
      exports2.getRowColCoords = function getRowColCoords(version2) {
        if (version2 === 1) return [];
        const posCount = Math.floor(version2 / 7) + 2;
        const size = getSymbolSize(version2);
        const intervals = size === 145 ? 26 : Math.ceil((size - 13) / (2 * posCount - 2)) * 2;
        const positions = [size - 7];
        for (let i = 1; i < posCount - 1; i++) {
          positions[i] = positions[i - 1] - intervals;
        }
        positions.push(6);
        return positions.reverse();
      };
      exports2.getPositions = function getPositions(version2) {
        const coords = [];
        const pos = exports2.getRowColCoords(version2);
        const posLength = pos.length;
        for (let i = 0; i < posLength; i++) {
          for (let j = 0; j < posLength; j++) {
            if (i === 0 && j === 0 || // top-left
            i === 0 && j === posLength - 1 || // bottom-left
            i === posLength - 1 && j === 0) {
              continue;
            }
            coords.push([pos[i], pos[j]]);
          }
        }
        return coords;
      };
    })(alignmentPattern);
    return alignmentPattern;
  }
  var finderPattern = {};
  var hasRequiredFinderPattern;
  function requireFinderPattern() {
    if (hasRequiredFinderPattern) return finderPattern;
    hasRequiredFinderPattern = 1;
    const getSymbolSize = requireUtils$1().getSymbolSize;
    const FINDER_PATTERN_SIZE = 7;
    finderPattern.getPositions = function getPositions(version2) {
      const size = getSymbolSize(version2);
      return [
        // top-left
        [0, 0],
        // top-right
        [size - FINDER_PATTERN_SIZE, 0],
        // bottom-left
        [0, size - FINDER_PATTERN_SIZE]
      ];
    };
    return finderPattern;
  }
  var maskPattern = {};
  var hasRequiredMaskPattern;
  function requireMaskPattern() {
    if (hasRequiredMaskPattern) return maskPattern;
    hasRequiredMaskPattern = 1;
    (function(exports2) {
      exports2.Patterns = {
        PATTERN000: 0,
        PATTERN001: 1,
        PATTERN010: 2,
        PATTERN011: 3,
        PATTERN100: 4,
        PATTERN101: 5,
        PATTERN110: 6,
        PATTERN111: 7
      };
      const PenaltyScores = {
        N1: 3,
        N2: 3,
        N3: 40,
        N4: 10
      };
      exports2.isValid = function isValid(mask) {
        return mask != null && mask !== "" && !isNaN(mask) && mask >= 0 && mask <= 7;
      };
      exports2.from = function from(value) {
        return exports2.isValid(value) ? parseInt(value, 10) : void 0;
      };
      exports2.getPenaltyN1 = function getPenaltyN1(data) {
        const size = data.size;
        let points = 0;
        let sameCountCol = 0;
        let sameCountRow = 0;
        let lastCol = null;
        let lastRow = null;
        for (let row = 0; row < size; row++) {
          sameCountCol = sameCountRow = 0;
          lastCol = lastRow = null;
          for (let col = 0; col < size; col++) {
            let module = data.get(row, col);
            if (module === lastCol) {
              sameCountCol++;
            } else {
              if (sameCountCol >= 5) points += PenaltyScores.N1 + (sameCountCol - 5);
              lastCol = module;
              sameCountCol = 1;
            }
            module = data.get(col, row);
            if (module === lastRow) {
              sameCountRow++;
            } else {
              if (sameCountRow >= 5) points += PenaltyScores.N1 + (sameCountRow - 5);
              lastRow = module;
              sameCountRow = 1;
            }
          }
          if (sameCountCol >= 5) points += PenaltyScores.N1 + (sameCountCol - 5);
          if (sameCountRow >= 5) points += PenaltyScores.N1 + (sameCountRow - 5);
        }
        return points;
      };
      exports2.getPenaltyN2 = function getPenaltyN2(data) {
        const size = data.size;
        let points = 0;
        for (let row = 0; row < size - 1; row++) {
          for (let col = 0; col < size - 1; col++) {
            const last = data.get(row, col) + data.get(row, col + 1) + data.get(row + 1, col) + data.get(row + 1, col + 1);
            if (last === 4 || last === 0) points++;
          }
        }
        return points * PenaltyScores.N2;
      };
      exports2.getPenaltyN3 = function getPenaltyN3(data) {
        const size = data.size;
        let points = 0;
        let bitsCol = 0;
        let bitsRow = 0;
        for (let row = 0; row < size; row++) {
          bitsCol = bitsRow = 0;
          for (let col = 0; col < size; col++) {
            bitsCol = bitsCol << 1 & 2047 | data.get(row, col);
            if (col >= 10 && (bitsCol === 1488 || bitsCol === 93)) points++;
            bitsRow = bitsRow << 1 & 2047 | data.get(col, row);
            if (col >= 10 && (bitsRow === 1488 || bitsRow === 93)) points++;
          }
        }
        return points * PenaltyScores.N3;
      };
      exports2.getPenaltyN4 = function getPenaltyN4(data) {
        let darkCount = 0;
        const modulesCount = data.data.length;
        for (let i = 0; i < modulesCount; i++) darkCount += data.data[i];
        const k = Math.abs(Math.ceil(darkCount * 100 / modulesCount / 5) - 10);
        return k * PenaltyScores.N4;
      };
      function getMaskAt(maskPattern2, i, j) {
        switch (maskPattern2) {
          case exports2.Patterns.PATTERN000:
            return (i + j) % 2 === 0;
          case exports2.Patterns.PATTERN001:
            return i % 2 === 0;
          case exports2.Patterns.PATTERN010:
            return j % 3 === 0;
          case exports2.Patterns.PATTERN011:
            return (i + j) % 3 === 0;
          case exports2.Patterns.PATTERN100:
            return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0;
          case exports2.Patterns.PATTERN101:
            return i * j % 2 + i * j % 3 === 0;
          case exports2.Patterns.PATTERN110:
            return (i * j % 2 + i * j % 3) % 2 === 0;
          case exports2.Patterns.PATTERN111:
            return (i * j % 3 + (i + j) % 2) % 2 === 0;
          default:
            throw new Error("bad maskPattern:" + maskPattern2);
        }
      }
      exports2.applyMask = function applyMask(pattern, data) {
        const size = data.size;
        for (let col = 0; col < size; col++) {
          for (let row = 0; row < size; row++) {
            if (data.isReserved(row, col)) continue;
            data.xor(row, col, getMaskAt(pattern, row, col));
          }
        }
      };
      exports2.getBestMask = function getBestMask(data, setupFormatFunc) {
        const numPatterns = Object.keys(exports2.Patterns).length;
        let bestPattern = 0;
        let lowerPenalty = Infinity;
        for (let p = 0; p < numPatterns; p++) {
          setupFormatFunc(p);
          exports2.applyMask(p, data);
          const penalty = exports2.getPenaltyN1(data) + exports2.getPenaltyN2(data) + exports2.getPenaltyN3(data) + exports2.getPenaltyN4(data);
          exports2.applyMask(p, data);
          if (penalty < lowerPenalty) {
            lowerPenalty = penalty;
            bestPattern = p;
          }
        }
        return bestPattern;
      };
    })(maskPattern);
    return maskPattern;
  }
  var errorCorrectionCode = {};
  var hasRequiredErrorCorrectionCode;
  function requireErrorCorrectionCode() {
    if (hasRequiredErrorCorrectionCode) return errorCorrectionCode;
    hasRequiredErrorCorrectionCode = 1;
    const ECLevel = requireErrorCorrectionLevel();
    const EC_BLOCKS_TABLE = [
      // L  M  Q  H
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      2,
      2,
      1,
      2,
      2,
      4,
      1,
      2,
      4,
      4,
      2,
      4,
      4,
      4,
      2,
      4,
      6,
      5,
      2,
      4,
      6,
      6,
      2,
      5,
      8,
      8,
      4,
      5,
      8,
      8,
      4,
      5,
      8,
      11,
      4,
      8,
      10,
      11,
      4,
      9,
      12,
      16,
      4,
      9,
      16,
      16,
      6,
      10,
      12,
      18,
      6,
      10,
      17,
      16,
      6,
      11,
      16,
      19,
      6,
      13,
      18,
      21,
      7,
      14,
      21,
      25,
      8,
      16,
      20,
      25,
      8,
      17,
      23,
      25,
      9,
      17,
      23,
      34,
      9,
      18,
      25,
      30,
      10,
      20,
      27,
      32,
      12,
      21,
      29,
      35,
      12,
      23,
      34,
      37,
      12,
      25,
      34,
      40,
      13,
      26,
      35,
      42,
      14,
      28,
      38,
      45,
      15,
      29,
      40,
      48,
      16,
      31,
      43,
      51,
      17,
      33,
      45,
      54,
      18,
      35,
      48,
      57,
      19,
      37,
      51,
      60,
      19,
      38,
      53,
      63,
      20,
      40,
      56,
      66,
      21,
      43,
      59,
      70,
      22,
      45,
      62,
      74,
      24,
      47,
      65,
      77,
      25,
      49,
      68,
      81
    ];
    const EC_CODEWORDS_TABLE = [
      // L  M  Q  H
      7,
      10,
      13,
      17,
      10,
      16,
      22,
      28,
      15,
      26,
      36,
      44,
      20,
      36,
      52,
      64,
      26,
      48,
      72,
      88,
      36,
      64,
      96,
      112,
      40,
      72,
      108,
      130,
      48,
      88,
      132,
      156,
      60,
      110,
      160,
      192,
      72,
      130,
      192,
      224,
      80,
      150,
      224,
      264,
      96,
      176,
      260,
      308,
      104,
      198,
      288,
      352,
      120,
      216,
      320,
      384,
      132,
      240,
      360,
      432,
      144,
      280,
      408,
      480,
      168,
      308,
      448,
      532,
      180,
      338,
      504,
      588,
      196,
      364,
      546,
      650,
      224,
      416,
      600,
      700,
      224,
      442,
      644,
      750,
      252,
      476,
      690,
      816,
      270,
      504,
      750,
      900,
      300,
      560,
      810,
      960,
      312,
      588,
      870,
      1050,
      336,
      644,
      952,
      1110,
      360,
      700,
      1020,
      1200,
      390,
      728,
      1050,
      1260,
      420,
      784,
      1140,
      1350,
      450,
      812,
      1200,
      1440,
      480,
      868,
      1290,
      1530,
      510,
      924,
      1350,
      1620,
      540,
      980,
      1440,
      1710,
      570,
      1036,
      1530,
      1800,
      570,
      1064,
      1590,
      1890,
      600,
      1120,
      1680,
      1980,
      630,
      1204,
      1770,
      2100,
      660,
      1260,
      1860,
      2220,
      720,
      1316,
      1950,
      2310,
      750,
      1372,
      2040,
      2430
    ];
    errorCorrectionCode.getBlocksCount = function getBlocksCount(version2, errorCorrectionLevel2) {
      switch (errorCorrectionLevel2) {
        case ECLevel.L:
          return EC_BLOCKS_TABLE[(version2 - 1) * 4 + 0];
        case ECLevel.M:
          return EC_BLOCKS_TABLE[(version2 - 1) * 4 + 1];
        case ECLevel.Q:
          return EC_BLOCKS_TABLE[(version2 - 1) * 4 + 2];
        case ECLevel.H:
          return EC_BLOCKS_TABLE[(version2 - 1) * 4 + 3];
        default:
          return void 0;
      }
    };
    errorCorrectionCode.getTotalCodewordsCount = function getTotalCodewordsCount(version2, errorCorrectionLevel2) {
      switch (errorCorrectionLevel2) {
        case ECLevel.L:
          return EC_CODEWORDS_TABLE[(version2 - 1) * 4 + 0];
        case ECLevel.M:
          return EC_CODEWORDS_TABLE[(version2 - 1) * 4 + 1];
        case ECLevel.Q:
          return EC_CODEWORDS_TABLE[(version2 - 1) * 4 + 2];
        case ECLevel.H:
          return EC_CODEWORDS_TABLE[(version2 - 1) * 4 + 3];
        default:
          return void 0;
      }
    };
    return errorCorrectionCode;
  }
  var polynomial = {};
  var galoisField = {};
  var hasRequiredGaloisField;
  function requireGaloisField() {
    if (hasRequiredGaloisField) return galoisField;
    hasRequiredGaloisField = 1;
    const EXP_TABLE = new Uint8Array(512);
    const LOG_TABLE = new Uint8Array(256);
    (function initTables() {
      let x = 1;
      for (let i = 0; i < 255; i++) {
        EXP_TABLE[i] = x;
        LOG_TABLE[x] = i;
        x <<= 1;
        if (x & 256) {
          x ^= 285;
        }
      }
      for (let i = 255; i < 512; i++) {
        EXP_TABLE[i] = EXP_TABLE[i - 255];
      }
    })();
    galoisField.log = function log(n) {
      if (n < 1) throw new Error("log(" + n + ")");
      return LOG_TABLE[n];
    };
    galoisField.exp = function exp(n) {
      return EXP_TABLE[n];
    };
    galoisField.mul = function mul(x, y) {
      if (x === 0 || y === 0) return 0;
      return EXP_TABLE[LOG_TABLE[x] + LOG_TABLE[y]];
    };
    return galoisField;
  }
  var hasRequiredPolynomial;
  function requirePolynomial() {
    if (hasRequiredPolynomial) return polynomial;
    hasRequiredPolynomial = 1;
    (function(exports2) {
      const GF = requireGaloisField();
      exports2.mul = function mul(p1, p2) {
        const coeff = new Uint8Array(p1.length + p2.length - 1);
        for (let i = 0; i < p1.length; i++) {
          for (let j = 0; j < p2.length; j++) {
            coeff[i + j] ^= GF.mul(p1[i], p2[j]);
          }
        }
        return coeff;
      };
      exports2.mod = function mod(divident, divisor) {
        let result = new Uint8Array(divident);
        while (result.length - divisor.length >= 0) {
          const coeff = result[0];
          for (let i = 0; i < divisor.length; i++) {
            result[i] ^= GF.mul(divisor[i], coeff);
          }
          let offset = 0;
          while (offset < result.length && result[offset] === 0) offset++;
          result = result.slice(offset);
        }
        return result;
      };
      exports2.generateECPolynomial = function generateECPolynomial(degree) {
        let poly = new Uint8Array([1]);
        for (let i = 0; i < degree; i++) {
          poly = exports2.mul(poly, new Uint8Array([1, GF.exp(i)]));
        }
        return poly;
      };
    })(polynomial);
    return polynomial;
  }
  var reedSolomonEncoder;
  var hasRequiredReedSolomonEncoder;
  function requireReedSolomonEncoder() {
    if (hasRequiredReedSolomonEncoder) return reedSolomonEncoder;
    hasRequiredReedSolomonEncoder = 1;
    const Polynomial = requirePolynomial();
    function ReedSolomonEncoder(degree) {
      this.genPoly = void 0;
      this.degree = degree;
      if (this.degree) this.initialize(this.degree);
    }
    ReedSolomonEncoder.prototype.initialize = function initialize(degree) {
      this.degree = degree;
      this.genPoly = Polynomial.generateECPolynomial(this.degree);
    };
    ReedSolomonEncoder.prototype.encode = function encode(data) {
      if (!this.genPoly) {
        throw new Error("Encoder not initialized");
      }
      const paddedData = new Uint8Array(data.length + this.degree);
      paddedData.set(data);
      const remainder = Polynomial.mod(paddedData, this.genPoly);
      const start2 = this.degree - remainder.length;
      if (start2 > 0) {
        const buff = new Uint8Array(this.degree);
        buff.set(remainder, start2);
        return buff;
      }
      return remainder;
    };
    reedSolomonEncoder = ReedSolomonEncoder;
    return reedSolomonEncoder;
  }
  var version = {};
  var mode = {};
  var versionCheck = {};
  var hasRequiredVersionCheck;
  function requireVersionCheck() {
    if (hasRequiredVersionCheck) return versionCheck;
    hasRequiredVersionCheck = 1;
    versionCheck.isValid = function isValid(version2) {
      return !isNaN(version2) && version2 >= 1 && version2 <= 40;
    };
    return versionCheck;
  }
  var regex = {};
  var hasRequiredRegex;
  function requireRegex() {
    if (hasRequiredRegex) return regex;
    hasRequiredRegex = 1;
    const numeric = "[0-9]+";
    const alphanumeric = "[A-Z $%*+\\-./:]+";
    let kanji = "(?:[u3000-u303F]|[u3040-u309F]|[u30A0-u30FF]|[uFF00-uFFEF]|[u4E00-u9FAF]|[u2605-u2606]|[u2190-u2195]|u203B|[u2010u2015u2018u2019u2025u2026u201Cu201Du2225u2260]|[u0391-u0451]|[u00A7u00A8u00B1u00B4u00D7u00F7])+";
    kanji = kanji.replace(/u/g, "\\u");
    const byte = "(?:(?![A-Z0-9 $%*+\\-./:]|" + kanji + ")(?:.|[\r\n]))+";
    regex.KANJI = new RegExp(kanji, "g");
    regex.BYTE_KANJI = new RegExp("[^A-Z0-9 $%*+\\-./:]+", "g");
    regex.BYTE = new RegExp(byte, "g");
    regex.NUMERIC = new RegExp(numeric, "g");
    regex.ALPHANUMERIC = new RegExp(alphanumeric, "g");
    const TEST_KANJI = new RegExp("^" + kanji + "$");
    const TEST_NUMERIC = new RegExp("^" + numeric + "$");
    const TEST_ALPHANUMERIC = new RegExp("^[A-Z0-9 $%*+\\-./:]+$");
    regex.testKanji = function testKanji(str) {
      return TEST_KANJI.test(str);
    };
    regex.testNumeric = function testNumeric(str) {
      return TEST_NUMERIC.test(str);
    };
    regex.testAlphanumeric = function testAlphanumeric(str) {
      return TEST_ALPHANUMERIC.test(str);
    };
    return regex;
  }
  var hasRequiredMode;
  function requireMode() {
    if (hasRequiredMode) return mode;
    hasRequiredMode = 1;
    (function(exports2) {
      const VersionCheck = requireVersionCheck();
      const Regex = requireRegex();
      exports2.NUMERIC = {
        id: "Numeric",
        bit: 1 << 0,
        ccBits: [10, 12, 14]
      };
      exports2.ALPHANUMERIC = {
        id: "Alphanumeric",
        bit: 1 << 1,
        ccBits: [9, 11, 13]
      };
      exports2.BYTE = {
        id: "Byte",
        bit: 1 << 2,
        ccBits: [8, 16, 16]
      };
      exports2.KANJI = {
        id: "Kanji",
        bit: 1 << 3,
        ccBits: [8, 10, 12]
      };
      exports2.MIXED = {
        bit: -1
      };
      exports2.getCharCountIndicator = function getCharCountIndicator(mode2, version2) {
        if (!mode2.ccBits) throw new Error("Invalid mode: " + mode2);
        if (!VersionCheck.isValid(version2)) {
          throw new Error("Invalid version: " + version2);
        }
        if (version2 >= 1 && version2 < 10) return mode2.ccBits[0];
        else if (version2 < 27) return mode2.ccBits[1];
        return mode2.ccBits[2];
      };
      exports2.getBestModeForData = function getBestModeForData(dataStr) {
        if (Regex.testNumeric(dataStr)) return exports2.NUMERIC;
        else if (Regex.testAlphanumeric(dataStr)) return exports2.ALPHANUMERIC;
        else if (Regex.testKanji(dataStr)) return exports2.KANJI;
        else return exports2.BYTE;
      };
      exports2.toString = function toString(mode2) {
        if (mode2 && mode2.id) return mode2.id;
        throw new Error("Invalid mode");
      };
      exports2.isValid = function isValid(mode2) {
        return mode2 && mode2.bit && mode2.ccBits;
      };
      function fromString(string) {
        if (typeof string !== "string") {
          throw new Error("Param is not a string");
        }
        const lcStr = string.toLowerCase();
        switch (lcStr) {
          case "numeric":
            return exports2.NUMERIC;
          case "alphanumeric":
            return exports2.ALPHANUMERIC;
          case "kanji":
            return exports2.KANJI;
          case "byte":
            return exports2.BYTE;
          default:
            throw new Error("Unknown mode: " + string);
        }
      }
      exports2.from = function from(value, defaultValue) {
        if (exports2.isValid(value)) {
          return value;
        }
        try {
          return fromString(value);
        } catch (e) {
          return defaultValue;
        }
      };
    })(mode);
    return mode;
  }
  var hasRequiredVersion;
  function requireVersion() {
    if (hasRequiredVersion) return version;
    hasRequiredVersion = 1;
    (function(exports2) {
      const Utils = requireUtils$1();
      const ECCode = requireErrorCorrectionCode();
      const ECLevel = requireErrorCorrectionLevel();
      const Mode = requireMode();
      const VersionCheck = requireVersionCheck();
      const G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
      const G18_BCH = Utils.getBCHDigit(G18);
      function getBestVersionForDataLength(mode2, length, errorCorrectionLevel2) {
        for (let currentVersion = 1; currentVersion <= 40; currentVersion++) {
          if (length <= exports2.getCapacity(currentVersion, errorCorrectionLevel2, mode2)) {
            return currentVersion;
          }
        }
        return void 0;
      }
      function getReservedBitsCount(mode2, version2) {
        return Mode.getCharCountIndicator(mode2, version2) + 4;
      }
      function getTotalBitsFromDataArray(segments2, version2) {
        let totalBits = 0;
        segments2.forEach(function(data) {
          const reservedBits = getReservedBitsCount(data.mode, version2);
          totalBits += reservedBits + data.getBitsLength();
        });
        return totalBits;
      }
      function getBestVersionForMixedData(segments2, errorCorrectionLevel2) {
        for (let currentVersion = 1; currentVersion <= 40; currentVersion++) {
          const length = getTotalBitsFromDataArray(segments2, currentVersion);
          if (length <= exports2.getCapacity(currentVersion, errorCorrectionLevel2, Mode.MIXED)) {
            return currentVersion;
          }
        }
        return void 0;
      }
      exports2.from = function from(value, defaultValue) {
        if (VersionCheck.isValid(value)) {
          return parseInt(value, 10);
        }
        return defaultValue;
      };
      exports2.getCapacity = function getCapacity(version2, errorCorrectionLevel2, mode2) {
        if (!VersionCheck.isValid(version2)) {
          throw new Error("Invalid QR Code version");
        }
        if (typeof mode2 === "undefined") mode2 = Mode.BYTE;
        const totalCodewords = Utils.getSymbolTotalCodewords(version2);
        const ecTotalCodewords = ECCode.getTotalCodewordsCount(version2, errorCorrectionLevel2);
        const dataTotalCodewordsBits = (totalCodewords - ecTotalCodewords) * 8;
        if (mode2 === Mode.MIXED) return dataTotalCodewordsBits;
        const usableBits = dataTotalCodewordsBits - getReservedBitsCount(mode2, version2);
        switch (mode2) {
          case Mode.NUMERIC:
            return Math.floor(usableBits / 10 * 3);
          case Mode.ALPHANUMERIC:
            return Math.floor(usableBits / 11 * 2);
          case Mode.KANJI:
            return Math.floor(usableBits / 13);
          case Mode.BYTE:
          default:
            return Math.floor(usableBits / 8);
        }
      };
      exports2.getBestVersionForData = function getBestVersionForData(data, errorCorrectionLevel2) {
        let seg;
        const ecl = ECLevel.from(errorCorrectionLevel2, ECLevel.M);
        if (Array.isArray(data)) {
          if (data.length > 1) {
            return getBestVersionForMixedData(data, ecl);
          }
          if (data.length === 0) {
            return 1;
          }
          seg = data[0];
        } else {
          seg = data;
        }
        return getBestVersionForDataLength(seg.mode, seg.getLength(), ecl);
      };
      exports2.getEncodedBits = function getEncodedBits(version2) {
        if (!VersionCheck.isValid(version2) || version2 < 7) {
          throw new Error("Invalid QR Code version");
        }
        let d = version2 << 12;
        while (Utils.getBCHDigit(d) - G18_BCH >= 0) {
          d ^= G18 << Utils.getBCHDigit(d) - G18_BCH;
        }
        return version2 << 12 | d;
      };
    })(version);
    return version;
  }
  var formatInfo = {};
  var hasRequiredFormatInfo;
  function requireFormatInfo() {
    if (hasRequiredFormatInfo) return formatInfo;
    hasRequiredFormatInfo = 1;
    const Utils = requireUtils$1();
    const G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
    const G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
    const G15_BCH = Utils.getBCHDigit(G15);
    formatInfo.getEncodedBits = function getEncodedBits(errorCorrectionLevel2, mask) {
      const data = errorCorrectionLevel2.bit << 3 | mask;
      let d = data << 10;
      while (Utils.getBCHDigit(d) - G15_BCH >= 0) {
        d ^= G15 << Utils.getBCHDigit(d) - G15_BCH;
      }
      return (data << 10 | d) ^ G15_MASK;
    };
    return formatInfo;
  }
  var segments = {};
  var numericData;
  var hasRequiredNumericData;
  function requireNumericData() {
    if (hasRequiredNumericData) return numericData;
    hasRequiredNumericData = 1;
    const Mode = requireMode();
    function NumericData(data) {
      this.mode = Mode.NUMERIC;
      this.data = data.toString();
    }
    NumericData.getBitsLength = function getBitsLength(length) {
      return 10 * Math.floor(length / 3) + (length % 3 ? length % 3 * 3 + 1 : 0);
    };
    NumericData.prototype.getLength = function getLength() {
      return this.data.length;
    };
    NumericData.prototype.getBitsLength = function getBitsLength() {
      return NumericData.getBitsLength(this.data.length);
    };
    NumericData.prototype.write = function write(bitBuffer2) {
      let i, group, value;
      for (i = 0; i + 3 <= this.data.length; i += 3) {
        group = this.data.substr(i, 3);
        value = parseInt(group, 10);
        bitBuffer2.put(value, 10);
      }
      const remainingNum = this.data.length - i;
      if (remainingNum > 0) {
        group = this.data.substr(i);
        value = parseInt(group, 10);
        bitBuffer2.put(value, remainingNum * 3 + 1);
      }
    };
    numericData = NumericData;
    return numericData;
  }
  var alphanumericData;
  var hasRequiredAlphanumericData;
  function requireAlphanumericData() {
    if (hasRequiredAlphanumericData) return alphanumericData;
    hasRequiredAlphanumericData = 1;
    const Mode = requireMode();
    const ALPHA_NUM_CHARS = [
      "0",
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "A",
      "B",
      "C",
      "D",
      "E",
      "F",
      "G",
      "H",
      "I",
      "J",
      "K",
      "L",
      "M",
      "N",
      "O",
      "P",
      "Q",
      "R",
      "S",
      "T",
      "U",
      "V",
      "W",
      "X",
      "Y",
      "Z",
      " ",
      "$",
      "%",
      "*",
      "+",
      "-",
      ".",
      "/",
      ":"
    ];
    function AlphanumericData(data) {
      this.mode = Mode.ALPHANUMERIC;
      this.data = data;
    }
    AlphanumericData.getBitsLength = function getBitsLength(length) {
      return 11 * Math.floor(length / 2) + 6 * (length % 2);
    };
    AlphanumericData.prototype.getLength = function getLength() {
      return this.data.length;
    };
    AlphanumericData.prototype.getBitsLength = function getBitsLength() {
      return AlphanumericData.getBitsLength(this.data.length);
    };
    AlphanumericData.prototype.write = function write(bitBuffer2) {
      let i;
      for (i = 0; i + 2 <= this.data.length; i += 2) {
        let value = ALPHA_NUM_CHARS.indexOf(this.data[i]) * 45;
        value += ALPHA_NUM_CHARS.indexOf(this.data[i + 1]);
        bitBuffer2.put(value, 11);
      }
      if (this.data.length % 2) {
        bitBuffer2.put(ALPHA_NUM_CHARS.indexOf(this.data[i]), 6);
      }
    };
    alphanumericData = AlphanumericData;
    return alphanumericData;
  }
  var byteData;
  var hasRequiredByteData;
  function requireByteData() {
    if (hasRequiredByteData) return byteData;
    hasRequiredByteData = 1;
    const Mode = requireMode();
    function ByteData(data) {
      this.mode = Mode.BYTE;
      if (typeof data === "string") {
        this.data = new TextEncoder().encode(data);
      } else {
        this.data = new Uint8Array(data);
      }
    }
    ByteData.getBitsLength = function getBitsLength(length) {
      return length * 8;
    };
    ByteData.prototype.getLength = function getLength() {
      return this.data.length;
    };
    ByteData.prototype.getBitsLength = function getBitsLength() {
      return ByteData.getBitsLength(this.data.length);
    };
    ByteData.prototype.write = function(bitBuffer2) {
      for (let i = 0, l = this.data.length; i < l; i++) {
        bitBuffer2.put(this.data[i], 8);
      }
    };
    byteData = ByteData;
    return byteData;
  }
  var kanjiData;
  var hasRequiredKanjiData;
  function requireKanjiData() {
    if (hasRequiredKanjiData) return kanjiData;
    hasRequiredKanjiData = 1;
    const Mode = requireMode();
    const Utils = requireUtils$1();
    function KanjiData(data) {
      this.mode = Mode.KANJI;
      this.data = data;
    }
    KanjiData.getBitsLength = function getBitsLength(length) {
      return length * 13;
    };
    KanjiData.prototype.getLength = function getLength() {
      return this.data.length;
    };
    KanjiData.prototype.getBitsLength = function getBitsLength() {
      return KanjiData.getBitsLength(this.data.length);
    };
    KanjiData.prototype.write = function(bitBuffer2) {
      let i;
      for (i = 0; i < this.data.length; i++) {
        let value = Utils.toSJIS(this.data[i]);
        if (value >= 33088 && value <= 40956) {
          value -= 33088;
        } else if (value >= 57408 && value <= 60351) {
          value -= 49472;
        } else {
          throw new Error(
            "Invalid SJIS character: " + this.data[i] + "\nMake sure your charset is UTF-8"
          );
        }
        value = (value >>> 8 & 255) * 192 + (value & 255);
        bitBuffer2.put(value, 13);
      }
    };
    kanjiData = KanjiData;
    return kanjiData;
  }
  var dijkstra = { exports: {} };
  var hasRequiredDijkstra;
  function requireDijkstra() {
    if (hasRequiredDijkstra) return dijkstra.exports;
    hasRequiredDijkstra = 1;
    (function(module) {
      var dijkstra2 = {
        single_source_shortest_paths: function(graph, s, d) {
          var predecessors = {};
          var costs = {};
          costs[s] = 0;
          var open = dijkstra2.PriorityQueue.make();
          open.push(s, 0);
          var closest, u, v, cost_of_s_to_u, adjacent_nodes, cost_of_e, cost_of_s_to_u_plus_cost_of_e, cost_of_s_to_v, first_visit;
          while (!open.empty()) {
            closest = open.pop();
            u = closest.value;
            cost_of_s_to_u = closest.cost;
            adjacent_nodes = graph[u] || {};
            for (v in adjacent_nodes) {
              if (adjacent_nodes.hasOwnProperty(v)) {
                cost_of_e = adjacent_nodes[v];
                cost_of_s_to_u_plus_cost_of_e = cost_of_s_to_u + cost_of_e;
                cost_of_s_to_v = costs[v];
                first_visit = typeof costs[v] === "undefined";
                if (first_visit || cost_of_s_to_v > cost_of_s_to_u_plus_cost_of_e) {
                  costs[v] = cost_of_s_to_u_plus_cost_of_e;
                  open.push(v, cost_of_s_to_u_plus_cost_of_e);
                  predecessors[v] = u;
                }
              }
            }
          }
          if (typeof d !== "undefined" && typeof costs[d] === "undefined") {
            var msg2 = ["Could not find a path from ", s, " to ", d, "."].join("");
            throw new Error(msg2);
          }
          return predecessors;
        },
        extract_shortest_path_from_predecessor_list: function(predecessors, d) {
          var nodes = [];
          var u = d;
          while (u) {
            nodes.push(u);
            predecessors[u];
            u = predecessors[u];
          }
          nodes.reverse();
          return nodes;
        },
        find_path: function(graph, s, d) {
          var predecessors = dijkstra2.single_source_shortest_paths(graph, s, d);
          return dijkstra2.extract_shortest_path_from_predecessor_list(
            predecessors,
            d
          );
        },
        /**
         * A very naive priority queue implementation.
         */
        PriorityQueue: {
          make: function(opts) {
            var T = dijkstra2.PriorityQueue, t2 = {}, key;
            opts = opts || {};
            for (key in T) {
              if (T.hasOwnProperty(key)) {
                t2[key] = T[key];
              }
            }
            t2.queue = [];
            t2.sorter = opts.sorter || T.default_sorter;
            return t2;
          },
          default_sorter: function(a, b) {
            return a.cost - b.cost;
          },
          /**
           * Add a new item to the queue and ensure the highest priority element
           * is at the front of the queue.
           */
          push: function(value, cost) {
            var item = { value, cost };
            this.queue.push(item);
            this.queue.sort(this.sorter);
          },
          /**
           * Return the highest priority element in the queue.
           */
          pop: function() {
            return this.queue.shift();
          },
          empty: function() {
            return this.queue.length === 0;
          }
        }
      };
      {
        module.exports = dijkstra2;
      }
    })(dijkstra);
    return dijkstra.exports;
  }
  var hasRequiredSegments;
  function requireSegments() {
    if (hasRequiredSegments) return segments;
    hasRequiredSegments = 1;
    (function(exports2) {
      const Mode = requireMode();
      const NumericData = requireNumericData();
      const AlphanumericData = requireAlphanumericData();
      const ByteData = requireByteData();
      const KanjiData = requireKanjiData();
      const Regex = requireRegex();
      const Utils = requireUtils$1();
      const dijkstra2 = requireDijkstra();
      function getStringByteLength(str) {
        return unescape(encodeURIComponent(str)).length;
      }
      function getSegments(regex2, mode2, str) {
        const segments2 = [];
        let result;
        while ((result = regex2.exec(str)) !== null) {
          segments2.push({
            data: result[0],
            index: result.index,
            mode: mode2,
            length: result[0].length
          });
        }
        return segments2;
      }
      function getSegmentsFromString(dataStr) {
        const numSegs = getSegments(Regex.NUMERIC, Mode.NUMERIC, dataStr);
        const alphaNumSegs = getSegments(Regex.ALPHANUMERIC, Mode.ALPHANUMERIC, dataStr);
        let byteSegs;
        let kanjiSegs;
        if (Utils.isKanjiModeEnabled()) {
          byteSegs = getSegments(Regex.BYTE, Mode.BYTE, dataStr);
          kanjiSegs = getSegments(Regex.KANJI, Mode.KANJI, dataStr);
        } else {
          byteSegs = getSegments(Regex.BYTE_KANJI, Mode.BYTE, dataStr);
          kanjiSegs = [];
        }
        const segs = numSegs.concat(alphaNumSegs, byteSegs, kanjiSegs);
        return segs.sort(function(s1, s2) {
          return s1.index - s2.index;
        }).map(function(obj) {
          return {
            data: obj.data,
            mode: obj.mode,
            length: obj.length
          };
        });
      }
      function getSegmentBitsLength(length, mode2) {
        switch (mode2) {
          case Mode.NUMERIC:
            return NumericData.getBitsLength(length);
          case Mode.ALPHANUMERIC:
            return AlphanumericData.getBitsLength(length);
          case Mode.KANJI:
            return KanjiData.getBitsLength(length);
          case Mode.BYTE:
            return ByteData.getBitsLength(length);
        }
      }
      function mergeSegments(segs) {
        return segs.reduce(function(acc, curr) {
          const prevSeg = acc.length - 1 >= 0 ? acc[acc.length - 1] : null;
          if (prevSeg && prevSeg.mode === curr.mode) {
            acc[acc.length - 1].data += curr.data;
            return acc;
          }
          acc.push(curr);
          return acc;
        }, []);
      }
      function buildNodes(segs) {
        const nodes = [];
        for (let i = 0; i < segs.length; i++) {
          const seg = segs[i];
          switch (seg.mode) {
            case Mode.NUMERIC:
              nodes.push([
                seg,
                { data: seg.data, mode: Mode.ALPHANUMERIC, length: seg.length },
                { data: seg.data, mode: Mode.BYTE, length: seg.length }
              ]);
              break;
            case Mode.ALPHANUMERIC:
              nodes.push([
                seg,
                { data: seg.data, mode: Mode.BYTE, length: seg.length }
              ]);
              break;
            case Mode.KANJI:
              nodes.push([
                seg,
                { data: seg.data, mode: Mode.BYTE, length: getStringByteLength(seg.data) }
              ]);
              break;
            case Mode.BYTE:
              nodes.push([
                { data: seg.data, mode: Mode.BYTE, length: getStringByteLength(seg.data) }
              ]);
          }
        }
        return nodes;
      }
      function buildGraph(nodes, version2) {
        const table = {};
        const graph = { start: {} };
        let prevNodeIds = ["start"];
        for (let i = 0; i < nodes.length; i++) {
          const nodeGroup = nodes[i];
          const currentNodeIds = [];
          for (let j = 0; j < nodeGroup.length; j++) {
            const node = nodeGroup[j];
            const key = "" + i + j;
            currentNodeIds.push(key);
            table[key] = { node, lastCount: 0 };
            graph[key] = {};
            for (let n = 0; n < prevNodeIds.length; n++) {
              const prevNodeId = prevNodeIds[n];
              if (table[prevNodeId] && table[prevNodeId].node.mode === node.mode) {
                graph[prevNodeId][key] = getSegmentBitsLength(table[prevNodeId].lastCount + node.length, node.mode) - getSegmentBitsLength(table[prevNodeId].lastCount, node.mode);
                table[prevNodeId].lastCount += node.length;
              } else {
                if (table[prevNodeId]) table[prevNodeId].lastCount = node.length;
                graph[prevNodeId][key] = getSegmentBitsLength(node.length, node.mode) + 4 + Mode.getCharCountIndicator(node.mode, version2);
              }
            }
          }
          prevNodeIds = currentNodeIds;
        }
        for (let n = 0; n < prevNodeIds.length; n++) {
          graph[prevNodeIds[n]].end = 0;
        }
        return { map: graph, table };
      }
      function buildSingleSegment(data, modesHint) {
        let mode2;
        const bestMode = Mode.getBestModeForData(data);
        mode2 = Mode.from(modesHint, bestMode);
        if (mode2 !== Mode.BYTE && mode2.bit < bestMode.bit) {
          throw new Error('"' + data + '" cannot be encoded with mode ' + Mode.toString(mode2) + ".\n Suggested mode is: " + Mode.toString(bestMode));
        }
        if (mode2 === Mode.KANJI && !Utils.isKanjiModeEnabled()) {
          mode2 = Mode.BYTE;
        }
        switch (mode2) {
          case Mode.NUMERIC:
            return new NumericData(data);
          case Mode.ALPHANUMERIC:
            return new AlphanumericData(data);
          case Mode.KANJI:
            return new KanjiData(data);
          case Mode.BYTE:
            return new ByteData(data);
        }
      }
      exports2.fromArray = function fromArray(array) {
        return array.reduce(function(acc, seg) {
          if (typeof seg === "string") {
            acc.push(buildSingleSegment(seg, null));
          } else if (seg.data) {
            acc.push(buildSingleSegment(seg.data, seg.mode));
          }
          return acc;
        }, []);
      };
      exports2.fromString = function fromString(data, version2) {
        const segs = getSegmentsFromString(data, Utils.isKanjiModeEnabled());
        const nodes = buildNodes(segs);
        const graph = buildGraph(nodes, version2);
        const path = dijkstra2.find_path(graph.map, "start", "end");
        const optimizedSegs = [];
        for (let i = 1; i < path.length - 1; i++) {
          optimizedSegs.push(graph.table[path[i]].node);
        }
        return exports2.fromArray(mergeSegments(optimizedSegs));
      };
      exports2.rawSplit = function rawSplit(data) {
        return exports2.fromArray(
          getSegmentsFromString(data, Utils.isKanjiModeEnabled())
        );
      };
    })(segments);
    return segments;
  }
  var hasRequiredQrcode;
  function requireQrcode() {
    if (hasRequiredQrcode) return qrcode;
    hasRequiredQrcode = 1;
    const Utils = requireUtils$1();
    const ECLevel = requireErrorCorrectionLevel();
    const BitBuffer = requireBitBuffer();
    const BitMatrix = requireBitMatrix();
    const AlignmentPattern = requireAlignmentPattern();
    const FinderPattern = requireFinderPattern();
    const MaskPattern = requireMaskPattern();
    const ECCode = requireErrorCorrectionCode();
    const ReedSolomonEncoder = requireReedSolomonEncoder();
    const Version = requireVersion();
    const FormatInfo = requireFormatInfo();
    const Mode = requireMode();
    const Segments = requireSegments();
    function setupFinderPattern(matrix, version2) {
      const size = matrix.size;
      const pos = FinderPattern.getPositions(version2);
      for (let i = 0; i < pos.length; i++) {
        const row = pos[i][0];
        const col = pos[i][1];
        for (let r2 = -1; r2 <= 7; r2++) {
          if (row + r2 <= -1 || size <= row + r2) continue;
          for (let c = -1; c <= 7; c++) {
            if (col + c <= -1 || size <= col + c) continue;
            if (r2 >= 0 && r2 <= 6 && (c === 0 || c === 6) || c >= 0 && c <= 6 && (r2 === 0 || r2 === 6) || r2 >= 2 && r2 <= 4 && c >= 2 && c <= 4) {
              matrix.set(row + r2, col + c, true, true);
            } else {
              matrix.set(row + r2, col + c, false, true);
            }
          }
        }
      }
    }
    function setupTimingPattern(matrix) {
      const size = matrix.size;
      for (let r2 = 8; r2 < size - 8; r2++) {
        const value = r2 % 2 === 0;
        matrix.set(r2, 6, value, true);
        matrix.set(6, r2, value, true);
      }
    }
    function setupAlignmentPattern(matrix, version2) {
      const pos = AlignmentPattern.getPositions(version2);
      for (let i = 0; i < pos.length; i++) {
        const row = pos[i][0];
        const col = pos[i][1];
        for (let r2 = -2; r2 <= 2; r2++) {
          for (let c = -2; c <= 2; c++) {
            if (r2 === -2 || r2 === 2 || c === -2 || c === 2 || r2 === 0 && c === 0) {
              matrix.set(row + r2, col + c, true, true);
            } else {
              matrix.set(row + r2, col + c, false, true);
            }
          }
        }
      }
    }
    function setupVersionInfo(matrix, version2) {
      const size = matrix.size;
      const bits = Version.getEncodedBits(version2);
      let row, col, mod;
      for (let i = 0; i < 18; i++) {
        row = Math.floor(i / 3);
        col = i % 3 + size - 8 - 3;
        mod = (bits >> i & 1) === 1;
        matrix.set(row, col, mod, true);
        matrix.set(col, row, mod, true);
      }
    }
    function setupFormatInfo(matrix, errorCorrectionLevel2, maskPattern2) {
      const size = matrix.size;
      const bits = FormatInfo.getEncodedBits(errorCorrectionLevel2, maskPattern2);
      let i, mod;
      for (i = 0; i < 15; i++) {
        mod = (bits >> i & 1) === 1;
        if (i < 6) {
          matrix.set(i, 8, mod, true);
        } else if (i < 8) {
          matrix.set(i + 1, 8, mod, true);
        } else {
          matrix.set(size - 15 + i, 8, mod, true);
        }
        if (i < 8) {
          matrix.set(8, size - i - 1, mod, true);
        } else if (i < 9) {
          matrix.set(8, 15 - i - 1 + 1, mod, true);
        } else {
          matrix.set(8, 15 - i - 1, mod, true);
        }
      }
      matrix.set(size - 8, 8, 1, true);
    }
    function setupData(matrix, data) {
      const size = matrix.size;
      let inc = -1;
      let row = size - 1;
      let bitIndex = 7;
      let byteIndex = 0;
      for (let col = size - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        while (true) {
          for (let c = 0; c < 2; c++) {
            if (!matrix.isReserved(row, col - c)) {
              let dark = false;
              if (byteIndex < data.length) {
                dark = (data[byteIndex] >>> bitIndex & 1) === 1;
              }
              matrix.set(row, col - c, dark);
              bitIndex--;
              if (bitIndex === -1) {
                byteIndex++;
                bitIndex = 7;
              }
            }
          }
          row += inc;
          if (row < 0 || size <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    }
    function createData(version2, errorCorrectionLevel2, segments2) {
      const buffer = new BitBuffer();
      segments2.forEach(function(data) {
        buffer.put(data.mode.bit, 4);
        buffer.put(data.getLength(), Mode.getCharCountIndicator(data.mode, version2));
        data.write(buffer);
      });
      const totalCodewords = Utils.getSymbolTotalCodewords(version2);
      const ecTotalCodewords = ECCode.getTotalCodewordsCount(version2, errorCorrectionLevel2);
      const dataTotalCodewordsBits = (totalCodewords - ecTotalCodewords) * 8;
      if (buffer.getLengthInBits() + 4 <= dataTotalCodewordsBits) {
        buffer.put(0, 4);
      }
      while (buffer.getLengthInBits() % 8 !== 0) {
        buffer.putBit(0);
      }
      const remainingByte = (dataTotalCodewordsBits - buffer.getLengthInBits()) / 8;
      for (let i = 0; i < remainingByte; i++) {
        buffer.put(i % 2 ? 17 : 236, 8);
      }
      return createCodewords(buffer, version2, errorCorrectionLevel2);
    }
    function createCodewords(bitBuffer2, version2, errorCorrectionLevel2) {
      const totalCodewords = Utils.getSymbolTotalCodewords(version2);
      const ecTotalCodewords = ECCode.getTotalCodewordsCount(version2, errorCorrectionLevel2);
      const dataTotalCodewords = totalCodewords - ecTotalCodewords;
      const ecTotalBlocks = ECCode.getBlocksCount(version2, errorCorrectionLevel2);
      const blocksInGroup2 = totalCodewords % ecTotalBlocks;
      const blocksInGroup1 = ecTotalBlocks - blocksInGroup2;
      const totalCodewordsInGroup1 = Math.floor(totalCodewords / ecTotalBlocks);
      const dataCodewordsInGroup1 = Math.floor(dataTotalCodewords / ecTotalBlocks);
      const dataCodewordsInGroup2 = dataCodewordsInGroup1 + 1;
      const ecCount = totalCodewordsInGroup1 - dataCodewordsInGroup1;
      const rs = new ReedSolomonEncoder(ecCount);
      let offset = 0;
      const dcData = new Array(ecTotalBlocks);
      const ecData = new Array(ecTotalBlocks);
      let maxDataSize = 0;
      const buffer = new Uint8Array(bitBuffer2.buffer);
      for (let b = 0; b < ecTotalBlocks; b++) {
        const dataSize = b < blocksInGroup1 ? dataCodewordsInGroup1 : dataCodewordsInGroup2;
        dcData[b] = buffer.slice(offset, offset + dataSize);
        ecData[b] = rs.encode(dcData[b]);
        offset += dataSize;
        maxDataSize = Math.max(maxDataSize, dataSize);
      }
      const data = new Uint8Array(totalCodewords);
      let index = 0;
      let i, r2;
      for (i = 0; i < maxDataSize; i++) {
        for (r2 = 0; r2 < ecTotalBlocks; r2++) {
          if (i < dcData[r2].length) {
            data[index++] = dcData[r2][i];
          }
        }
      }
      for (i = 0; i < ecCount; i++) {
        for (r2 = 0; r2 < ecTotalBlocks; r2++) {
          data[index++] = ecData[r2][i];
        }
      }
      return data;
    }
    function createSymbol(data, version2, errorCorrectionLevel2, maskPattern2) {
      let segments2;
      if (Array.isArray(data)) {
        segments2 = Segments.fromArray(data);
      } else if (typeof data === "string") {
        let estimatedVersion = version2;
        if (!estimatedVersion) {
          const rawSegments = Segments.rawSplit(data);
          estimatedVersion = Version.getBestVersionForData(rawSegments, errorCorrectionLevel2);
        }
        segments2 = Segments.fromString(data, estimatedVersion || 40);
      } else {
        throw new Error("Invalid data");
      }
      const bestVersion = Version.getBestVersionForData(segments2, errorCorrectionLevel2);
      if (!bestVersion) {
        throw new Error("The amount of data is too big to be stored in a QR Code");
      }
      if (!version2) {
        version2 = bestVersion;
      } else if (version2 < bestVersion) {
        throw new Error(
          "\nThe chosen QR Code version cannot contain this amount of data.\nMinimum version required to store current data is: " + bestVersion + ".\n"
        );
      }
      const dataBits = createData(version2, errorCorrectionLevel2, segments2);
      const moduleCount = Utils.getSymbolSize(version2);
      const modules = new BitMatrix(moduleCount);
      setupFinderPattern(modules, version2);
      setupTimingPattern(modules);
      setupAlignmentPattern(modules, version2);
      setupFormatInfo(modules, errorCorrectionLevel2, 0);
      if (version2 >= 7) {
        setupVersionInfo(modules, version2);
      }
      setupData(modules, dataBits);
      if (isNaN(maskPattern2)) {
        maskPattern2 = MaskPattern.getBestMask(
          modules,
          setupFormatInfo.bind(null, modules, errorCorrectionLevel2)
        );
      }
      MaskPattern.applyMask(maskPattern2, modules);
      setupFormatInfo(modules, errorCorrectionLevel2, maskPattern2);
      return {
        modules,
        version: version2,
        errorCorrectionLevel: errorCorrectionLevel2,
        maskPattern: maskPattern2,
        segments: segments2
      };
    }
    qrcode.create = function create(data, options) {
      if (typeof data === "undefined" || data === "") {
        throw new Error("No input text");
      }
      let errorCorrectionLevel2 = ECLevel.M;
      let version2;
      let mask;
      if (typeof options !== "undefined") {
        errorCorrectionLevel2 = ECLevel.from(options.errorCorrectionLevel, ECLevel.M);
        version2 = Version.from(options.version);
        mask = MaskPattern.from(options.maskPattern);
        if (options.toSJISFunc) {
          Utils.setToSJISFunction(options.toSJISFunc);
        }
      }
      return createSymbol(data, version2, errorCorrectionLevel2, mask);
    };
    return qrcode;
  }
  var canvas = {};
  var utils = {};
  var hasRequiredUtils;
  function requireUtils() {
    if (hasRequiredUtils) return utils;
    hasRequiredUtils = 1;
    (function(exports2) {
      function hex2rgba(hex) {
        if (typeof hex === "number") {
          hex = hex.toString();
        }
        if (typeof hex !== "string") {
          throw new Error("Color should be defined as hex string");
        }
        let hexCode = hex.slice().replace("#", "").split("");
        if (hexCode.length < 3 || hexCode.length === 5 || hexCode.length > 8) {
          throw new Error("Invalid hex color: " + hex);
        }
        if (hexCode.length === 3 || hexCode.length === 4) {
          hexCode = Array.prototype.concat.apply([], hexCode.map(function(c) {
            return [c, c];
          }));
        }
        if (hexCode.length === 6) hexCode.push("F", "F");
        const hexValue = parseInt(hexCode.join(""), 16);
        return {
          r: hexValue >> 24 & 255,
          g: hexValue >> 16 & 255,
          b: hexValue >> 8 & 255,
          a: hexValue & 255,
          hex: "#" + hexCode.slice(0, 6).join("")
        };
      }
      exports2.getOptions = function getOptions(options) {
        if (!options) options = {};
        if (!options.color) options.color = {};
        const margin = typeof options.margin === "undefined" || options.margin === null || options.margin < 0 ? 4 : options.margin;
        const width = options.width && options.width >= 21 ? options.width : void 0;
        const scale = options.scale || 4;
        return {
          width,
          scale: width ? 4 : scale,
          margin,
          color: {
            dark: hex2rgba(options.color.dark || "#000000ff"),
            light: hex2rgba(options.color.light || "#ffffffff")
          },
          type: options.type,
          rendererOpts: options.rendererOpts || {}
        };
      };
      exports2.getScale = function getScale(qrSize, opts) {
        return opts.width && opts.width >= qrSize + opts.margin * 2 ? opts.width / (qrSize + opts.margin * 2) : opts.scale;
      };
      exports2.getImageWidth = function getImageWidth(qrSize, opts) {
        const scale = exports2.getScale(qrSize, opts);
        return Math.floor((qrSize + opts.margin * 2) * scale);
      };
      exports2.qrToImageData = function qrToImageData(imgData, qr, opts) {
        const size = qr.modules.size;
        const data = qr.modules.data;
        const scale = exports2.getScale(size, opts);
        const symbolSize = Math.floor((size + opts.margin * 2) * scale);
        const scaledMargin = opts.margin * scale;
        const palette = [opts.color.light, opts.color.dark];
        for (let i = 0; i < symbolSize; i++) {
          for (let j = 0; j < symbolSize; j++) {
            let posDst = (i * symbolSize + j) * 4;
            let pxColor = opts.color.light;
            if (i >= scaledMargin && j >= scaledMargin && i < symbolSize - scaledMargin && j < symbolSize - scaledMargin) {
              const iSrc = Math.floor((i - scaledMargin) / scale);
              const jSrc = Math.floor((j - scaledMargin) / scale);
              pxColor = palette[data[iSrc * size + jSrc] ? 1 : 0];
            }
            imgData[posDst++] = pxColor.r;
            imgData[posDst++] = pxColor.g;
            imgData[posDst++] = pxColor.b;
            imgData[posDst] = pxColor.a;
          }
        }
      };
    })(utils);
    return utils;
  }
  var hasRequiredCanvas;
  function requireCanvas() {
    if (hasRequiredCanvas) return canvas;
    hasRequiredCanvas = 1;
    (function(exports2) {
      const Utils = requireUtils();
      function clearCanvas(ctx, canvas2, size) {
        ctx.clearRect(0, 0, canvas2.width, canvas2.height);
        if (!canvas2.style) canvas2.style = {};
        canvas2.height = size;
        canvas2.width = size;
        canvas2.style.height = size + "px";
        canvas2.style.width = size + "px";
      }
      function getCanvasElement() {
        try {
          return document.createElement("canvas");
        } catch (e) {
          throw new Error("You need to specify a canvas element");
        }
      }
      exports2.render = function render2(qrData, canvas2, options) {
        let opts = options;
        let canvasEl = canvas2;
        if (typeof opts === "undefined" && (!canvas2 || !canvas2.getContext)) {
          opts = canvas2;
          canvas2 = void 0;
        }
        if (!canvas2) {
          canvasEl = getCanvasElement();
        }
        opts = Utils.getOptions(opts);
        const size = Utils.getImageWidth(qrData.modules.size, opts);
        const ctx = canvasEl.getContext("2d");
        const image = ctx.createImageData(size, size);
        Utils.qrToImageData(image.data, qrData, opts);
        clearCanvas(ctx, canvasEl, size);
        ctx.putImageData(image, 0, 0);
        return canvasEl;
      };
      exports2.renderToDataURL = function renderToDataURL(qrData, canvas2, options) {
        let opts = options;
        if (typeof opts === "undefined" && (!canvas2 || !canvas2.getContext)) {
          opts = canvas2;
          canvas2 = void 0;
        }
        if (!opts) opts = {};
        const canvasEl = exports2.render(qrData, canvas2, opts);
        const type = opts.type || "image/png";
        const rendererOpts = opts.rendererOpts || {};
        return canvasEl.toDataURL(type, rendererOpts.quality);
      };
    })(canvas);
    return canvas;
  }
  var svgTag = {};
  var hasRequiredSvgTag;
  function requireSvgTag() {
    if (hasRequiredSvgTag) return svgTag;
    hasRequiredSvgTag = 1;
    const Utils = requireUtils();
    function getColorAttrib(color, attrib) {
      const alpha = color.a / 255;
      const str = attrib + '="' + color.hex + '"';
      return alpha < 1 ? str + " " + attrib + '-opacity="' + alpha.toFixed(2).slice(1) + '"' : str;
    }
    function svgCmd(cmd, x, y) {
      let str = cmd + x;
      if (typeof y !== "undefined") str += " " + y;
      return str;
    }
    function qrToPath(data, size, margin) {
      let path = "";
      let moveBy = 0;
      let newRow = false;
      let lineLength = 0;
      for (let i = 0; i < data.length; i++) {
        const col = Math.floor(i % size);
        const row = Math.floor(i / size);
        if (!col && !newRow) newRow = true;
        if (data[i]) {
          lineLength++;
          if (!(i > 0 && col > 0 && data[i - 1])) {
            path += newRow ? svgCmd("M", col + margin, 0.5 + row + margin) : svgCmd("m", moveBy, 0);
            moveBy = 0;
            newRow = false;
          }
          if (!(col + 1 < size && data[i + 1])) {
            path += svgCmd("h", lineLength);
            lineLength = 0;
          }
        } else {
          moveBy++;
        }
      }
      return path;
    }
    svgTag.render = function render2(qrData, options, cb) {
      const opts = Utils.getOptions(options);
      const size = qrData.modules.size;
      const data = qrData.modules.data;
      const qrcodesize = size + opts.margin * 2;
      const bg = !opts.color.light.a ? "" : "<path " + getColorAttrib(opts.color.light, "fill") + ' d="M0 0h' + qrcodesize + "v" + qrcodesize + 'H0z"/>';
      const path = "<path " + getColorAttrib(opts.color.dark, "stroke") + ' d="' + qrToPath(data, size, opts.margin) + '"/>';
      const viewBox = 'viewBox="0 0 ' + qrcodesize + " " + qrcodesize + '"';
      const width = !opts.width ? "" : 'width="' + opts.width + '" height="' + opts.width + '" ';
      const svgTag2 = '<svg xmlns="http://www.w3.org/2000/svg" ' + width + viewBox + ' shape-rendering="crispEdges">' + bg + path + "</svg>\n";
      if (typeof cb === "function") {
        cb(null, svgTag2);
      }
      return svgTag2;
    };
    return svgTag;
  }
  var hasRequiredBrowser;
  function requireBrowser() {
    if (hasRequiredBrowser) return browser;
    hasRequiredBrowser = 1;
    const canPromise2 = requireCanPromise();
    const QRCode2 = requireQrcode();
    const CanvasRenderer = requireCanvas();
    const SvgRenderer = requireSvgTag();
    function renderCanvas(renderFunc, canvas2, text, opts, cb) {
      const args = [].slice.call(arguments, 1);
      const argsNum = args.length;
      const isLastArgCb = typeof args[argsNum - 1] === "function";
      if (!isLastArgCb && !canPromise2()) {
        throw new Error("Callback required as last argument");
      }
      if (isLastArgCb) {
        if (argsNum < 2) {
          throw new Error("Too few arguments provided");
        }
        if (argsNum === 2) {
          cb = text;
          text = canvas2;
          canvas2 = opts = void 0;
        } else if (argsNum === 3) {
          if (canvas2.getContext && typeof cb === "undefined") {
            cb = opts;
            opts = void 0;
          } else {
            cb = opts;
            opts = text;
            text = canvas2;
            canvas2 = void 0;
          }
        }
      } else {
        if (argsNum < 1) {
          throw new Error("Too few arguments provided");
        }
        if (argsNum === 1) {
          text = canvas2;
          canvas2 = opts = void 0;
        } else if (argsNum === 2 && !canvas2.getContext) {
          opts = text;
          text = canvas2;
          canvas2 = void 0;
        }
        return new Promise(function(resolve, reject) {
          try {
            const data = QRCode2.create(text, opts);
            resolve(renderFunc(data, canvas2, opts));
          } catch (e) {
            reject(e);
          }
        });
      }
      try {
        const data = QRCode2.create(text, opts);
        cb(null, renderFunc(data, canvas2, opts));
      } catch (e) {
        cb(e);
      }
    }
    browser.create = QRCode2.create;
    browser.toCanvas = renderCanvas.bind(null, CanvasRenderer.render);
    browser.toDataURL = renderCanvas.bind(null, CanvasRenderer.renderToDataURL);
    browser.toString = renderCanvas.bind(null, function(data, _, opts) {
      return SvgRenderer.render(data, opts);
    });
    return browser;
  }
  var browserExports = requireBrowser();
  const QR = /* @__PURE__ */ getDefaultExportFromCjs(browserExports);
  function qrPath(value, level = "M") {
    const { modules } = QR.create(value, { errorCorrectionLevel: level });
    const n = modules.size;
    let d = "";
    for (let y = 0; y < n; y++) {
      let x = 0;
      while (x < n) {
        if (modules.get(y, x)) {
          let run = 1;
          while (x + run < n && modules.get(y, x + run)) run++;
          d += `M${x} ${y}h${run}v1h-${run}z`;
          x += run;
        } else {
          x++;
        }
      }
    }
    return { path: d, size: n };
  }
  function QRCode({ value, size = 160, label, level = "M", caption, className }) {
    const qr = reactExports.useMemo(() => {
      try {
        return qrPath(value, level);
      } catch {
        return null;
      }
    }, [value, level]);
    const quiet = 2;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("figure", { className: clsx("ui-qr", className), style: { width: size }, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ui-qr__tile", children: qr ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        "svg",
        {
          viewBox: `${-quiet} ${-quiet} ${qr.size + quiet * 2} ${qr.size + quiet * 2}`,
          width: "100%",
          height: "100%",
          role: "img",
          "aria-label": label ?? t("QR code for {value}", { value }),
          shapeRendering: "crispEdges",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: qr.path, className: "ui-qr__modules" })
        }
      ) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-qr__error", children: t("Can’t make a QR code for this text.") }) }),
      caption ? /* @__PURE__ */ jsxRuntimeExports.jsx("figcaption", { className: "ui-qr__caption", children: value }) : null
    ] });
  }
  function SegmentedControl({
    options,
    value,
    defaultValue,
    onChange,
    label,
    size = "md",
    block,
    className
  }) {
    const first = options[0]?.value;
    const [current2, setCurrent] = useControllableState(value, defaultValue ?? first, (v) => v !== void 0 && onChange?.(v));
    const refs = reactExports.useRef([]);
    const [thumb, setThumb] = reactExports.useState(null);
    const index = Math.max(0, options.findIndex((o) => o.value === current2));
    reactExports.useLayoutEffect(() => {
      const el = refs.current[index];
      if (!el) return void 0;
      const measure = () => setThumb((t2) => t2 && t2.left === el.offsetLeft && t2.width === el.offsetWidth ? t2 : { left: el.offsetLeft, width: el.offsetWidth });
      measure();
      const ro = new ResizeObserver(measure);
      const parent = el.parentElement;
      if (parent) ro.observe(parent);
      refs.current.forEach((b) => b && ro.observe(b));
      return () => ro.disconnect();
    }, [index, options.length]);
    const move = (from, dir) => {
      for (let step = 1; step <= options.length; step++) {
        const i = (from + dir * step + options.length) % options.length;
        const opt = options[i];
        if (opt && !opt.disabled) {
          setCurrent(opt.value);
          refs.current[i]?.focus();
          return;
        }
      }
    };
    const onKey2 = (e, i) => {
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        move(i, 1);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        move(i, -1);
      }
    };
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { role: "radiogroup", "aria-label": label, className: clsx("ui-segmented", `ui-segmented--${size}`, block && "ui-segmented--block", className), children: [
      thumb ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-segmented__thumb", "aria-hidden": "true", style: { transform: `translateX(${thumb.left}px)`, width: thumb.width } }) : null,
      options.map((o, i) => {
        const selected = i === index;
        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            ref: (el) => {
              refs.current[i] = el;
            },
            type: "button",
            role: "radio",
            "aria-checked": selected,
            "aria-label": o["aria-label"],
            tabIndex: selected ? 0 : -1,
            disabled: o.disabled,
            className: clsx("ui-segmented__option", selected && "is-selected"),
            onClick: () => setCurrent(o.value),
            onKeyDown: (e) => onKey2(e, i),
            children: [
              o.icon ? /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: o.icon }) : null,
              o.label
            ]
          },
          o.value
        );
      })
    ] });
  }
  const Select = reactExports.forwardRef(function Select2({ options, placeholder, size = "md", invalid, className, disabled, id, required, children, onValueChange, onChange, ...rest }, ref) {
    const field = useFieldControl({ id, required, "aria-describedby": rest["aria-describedby"], "aria-invalid": invalid || void 0 });
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: clsx("ui-control", "ui-select", `ui-control--${size}`, (invalid || field["aria-invalid"]) && "is-invalid", disabled && "is-disabled", className), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "select",
        {
          ref,
          disabled,
          className: "ui-control__input ui-select__input",
          onChange: (e) => {
            onChange?.(e);
            onValueChange?.(e.target.value);
          },
          ...rest,
          ...field,
          children: [
            placeholder ? /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "", disabled: true, children: placeholder }) : null,
            options?.map((o) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: o.value, disabled: o.disabled, children: o.label }, o.value)),
            children
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "chevron-up-down", className: "ui-select__chevron", size: 16 })
    ] });
  });
  function Skeleton({ variant = "rect", lines = 1, width, height, announce, className, style }) {
    const label = typeof announce === "string" ? announce : t("Loading…");
    const a11y = announce ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { role: "status", className: "visually-hidden", children: label }) : null;
    if (variant === "text") {
      return /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: clsx("ui-skeleton-lines", className), style: { width, ...style }, children: [
        Array.from({ length: lines }, (_, i) => /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", className: "ui-skeleton ui-skeleton--text", style: { width: lines > 1 && i === lines - 1 ? "62%" : "100%", height } }, i)),
        a11y
      ] });
    }
    const busy = !!announce && variant === "rect";
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", className: clsx("ui-skeleton", `ui-skeleton--${variant}`, busy && "ui-skeleton--busy", className), style: { width, height, ...style }, children: busy ? /* @__PURE__ */ jsxRuntimeExports.jsx(Spinner, { size: 30, label: null }) : null }),
      a11y
    ] });
  }
  function Stat({ label, value, unit, delta, trend, tone = "neutral", emphasis = "none", size = "md", footnote, className }) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("dl", { className: clsx("ui-stat", `ui-stat--${size}`, emphasis !== "none" && `ui-stat--${emphasis}`, className), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("dt", { className: "ui-stat__label", children: label }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("dd", { className: "ui-stat__value", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-stat__number", children: value }),
        unit ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-stat__unit", children: unit }) : null
      ] }),
      delta !== void 0 && delta !== null ? /* @__PURE__ */ jsxRuntimeExports.jsxs("dd", { className: clsx("ui-stat__delta", `is-${tone}`), children: [
        trend && trend !== "flat" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: trend === "up" ? "arrow-up" : "arrow-down", size: "0.95em", strokeWidth: 2.25 }) : null,
        delta
      ] }) : null,
      footnote ? /* @__PURE__ */ jsxRuntimeExports.jsx("dd", { className: "ui-stat__footnote", children: footnote }) : null
    ] });
  }
  function StatGroup({ children, className, label }) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: clsx("ui-stat-group", className), role: label ? "group" : void 0, "aria-label": label, children });
  }
  const Switch = reactExports.forwardRef(function Switch2({ checked, defaultChecked = false, onChange, label, description, size = "md", className, disabled, id, ...rest }, ref) {
    const [on, setOn] = useControllableState(checked, defaultChecked, onChange);
    const field = useFieldControl({ id });
    const autoId = useStableId(field.id, "switch");
    const labelId = `${autoId}-label`;
    const descId = description ? `${autoId}-desc` : void 0;
    const control = /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        ref,
        type: "button",
        role: "switch",
        id: autoId,
        "aria-checked": on,
        "aria-labelledby": label ? labelId : void 0,
        "aria-describedby": [descId, field["aria-describedby"]].filter(Boolean).join(" ") || void 0,
        disabled,
        className: clsx("ui-switch", `ui-switch--${size}`, !label && className),
        onClick: () => setOn(!on),
        ...rest,
        children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-switch__thumb", "aria-hidden": "true" })
      }
    );
    if (!label) return control;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: clsx("ui-switch-row", disabled && "is-disabled", className), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ui-switch-row__text", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { id: labelId, className: "ui-switch-row__label", onClick: () => !disabled && setOn(!on), children: label }),
        description ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { id: descId, className: "ui-switch-row__description", children: description }) : null
      ] }),
      control
    ] });
  });
  const Textarea = reactExports.forwardRef(function Textarea2({ autosize, maxRows = 12, invalid, mono, className, disabled, id, required, rows = 3, onInput, ...rest }, ref) {
    const inner = reactExports.useRef(null);
    const field = useFieldControl({ id, required, "aria-describedby": rest["aria-describedby"], "aria-invalid": invalid || void 0 });
    const setRefs = (el) => {
      inner.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref) ref.current = el;
    };
    const resize = reactExports.useCallback(() => {
      const el = inner.current;
      if (!autosize || !el) return;
      el.style.height = "auto";
      const line = parseFloat(getComputedStyle(el).lineHeight) || 20;
      el.style.height = `${Math.min(el.scrollHeight, line * maxRows + 24)}px`;
    }, [autosize, maxRows]);
    reactExports.useEffect(resize, [resize, rest.value]);
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: clsx("ui-control", "ui-textarea", (invalid || field["aria-invalid"]) && "is-invalid", disabled && "is-disabled", className), children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      "textarea",
      {
        ref: setRefs,
        rows,
        disabled,
        className: clsx("ui-control__input", "ui-textarea__input", mono && "ui-textarea__input--mono"),
        onInput: (e) => {
          resize();
          onInput?.(e);
        },
        ...rest,
        ...field
      }
    ) });
  });
  const TextInput = reactExports.forwardRef(function TextInput2({ icon, trailing, size = "md", invalid, className, inputClassName, disabled, type = "text", id, required, ...rest }, ref) {
    const field = useFieldControl({
      id,
      required,
      "aria-describedby": rest["aria-describedby"],
      "aria-invalid": invalid || void 0
    });
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: clsx("ui-control", `ui-control--${size}`, (invalid || field["aria-invalid"]) && "is-invalid", disabled && "is-disabled", className), children: [
      icon ? /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: icon, className: "ui-control__icon" }) : null,
      /* @__PURE__ */ jsxRuntimeExports.jsx("input", { ref, type, disabled, className: clsx("ui-control__input", inputClassName), ...rest, ...field }),
      trailing ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-control__affix", children: trailing }) : null
    ] });
  });
  function useToast() {
    return reactExports.useCallback((opts) => bridge().toast(opts), []);
  }
  const aufpvKeys = createQueryKeys("aufpv");
  const PLATFORM = "/platforms/aufpv";
  function usePlatform(enabled = true) {
    return useQuery({
      queryKey: aufpvKeys.detail("aufpv"),
      queryFn: () => api.get(PLATFORM),
      enabled,
      // While a browser sign-in is waiting, check every 2 s (the other tab may finish at any moment).
      refetchInterval: (q) => q.state.data?.linkPending ? 2e3 : false
    });
  }
  function useClubs(enabled = true, poll = false) {
    return useQuery({
      queryKey: aufpvKeys.custom("clubs"),
      queryFn: () => api.get(`${PLATFORM}/clubs`),
      enabled,
      refetchInterval: poll ? 2e3 : false
    });
  }
  function useQueue(enabled) {
    return useQuery({
      queryKey: aufpvKeys.custom("queue"),
      queryFn: () => api.get(`${PLATFORM}/queue`, { query: { limit: 50 } }),
      enabled
    });
  }
  function useCorrections() {
    return useQuery({
      queryKey: aufpvKeys.custom("corrections"),
      queryFn: () => api.get(`${PLATFORM}/lap-corrections`)
    });
  }
  function useRemoteEvents(enabled) {
    return useQuery({
      queryKey: aufpvKeys.custom("remote-events"),
      queryFn: () => api.get(`${PLATFORM}/remote-events`),
      enabled,
      staleTime: 6e4
    });
  }
  function useEventLinks(eventId) {
    return useQuery({
      queryKey: aufpvKeys.custom("event-links", eventId),
      queryFn: () => api.get(`/events/${eventId}/platform-links`),
      enabled: !!eventId
    });
  }
  function useSyncLive() {
    const qc = useQueryClient();
    useLive(["sync.status", "sync.lap-correction"], (msg2) => {
      if (msg2.topic === "sync.status") {
        void qc.invalidateQueries({ queryKey: aufpvKeys.detail("aufpv") });
        void qc.invalidateQueries({ queryKey: aufpvKeys.custom("queue") });
      } else {
        void qc.invalidateQueries({ queryKey: aufpvKeys.custom("corrections") });
      }
    });
  }
  const errorText$2 = (e) => ApiError.is(e) ? e.userMessage : String(e);
  function onceAcrossSites(groups, days) {
    const siteApps = new Set(days.map((d) => d.appId).filter(Boolean));
    const fromAufpv = /* @__PURE__ */ new Set();
    for (const g of groups) for (const e of g.events) if (!e.appEventId && e.linkedEventId) fromAufpv.add(e.linkedEventId);
    return {
      groups: groups.map((g) => ({ ...g, events: g.events.filter((e) => !(e.appEventId && siteApps.has(e.appEventId))) })),
      days: days.filter((d) => !(d.appId && fromAufpv.has(d.appId)))
    };
  }
  function clubEventWhen(e) {
    if (!e.start) return "";
    const tz = e.timeZone || void 0;
    const start2 = new Date(e.start);
    if (Number.isNaN(start2.getTime())) return "";
    const day = new Intl.DateTimeFormat(void 0, { weekday: "long", day: "numeric", month: "long", timeZone: tz }).format(start2);
    const time = (d) => new Intl.DateTimeFormat(void 0, { hour: "numeric", minute: "2-digit", timeZone: tz }).format(d);
    const end = e.end ? new Date(e.end) : null;
    return end && !Number.isNaN(end.getTime()) ? `${day}, ${time(start2)} – ${time(end)}` : `${day}, ${time(start2)}`;
  }
  function useSetUpClubEvent() {
    const qc = useQueryClient();
    const toast = useToast();
    const [importing, setImporting] = reactExports.useState(null);
    const setUp = useMutation({
      mutationFn: async ({ e, club }) => {
        let eventId = e.linkedEventId ?? null;
        if (!eventId) {
          const created = await api.post(
            "/events",
            {
              name: e.name,
              ...e.start ? { start: e.start } : {},
              ...e.end ? { end: e.end } : {},
              ...e.timeZone ? { timeZone: e.timeZone } : {},
              ...e.location || e.address ? { location: [e.location, e.address].filter(Boolean).join(", ") } : {},
              classes: [{ name: "Open" }]
            },
            { idempotencyKey: true }
          );
          eventId = created.id;
        }
        await api.post(`/events/${eventId}/activate`, void 0);
        await api.put(`/events/${eventId}/platform-links/club-event`, { clubEventId: e.id, clubEventName: e.name, club });
        const info = await api.get(`${PLATFORM}/club-events/${encodeURIComponent(e.id)}/registrations`, { query: { club } }).catch(() => ({ rounds: 0 }));
        return { eventId, name: e.name, rounds: info.rounds ?? 0, club };
      },
      onSuccess: (r2) => {
        void qc.invalidateQueries();
        setImporting(r2);
      },
      onError: (err) => toast({ title: t("Couldn’t set up the event"), description: errorText$2(err), tone: "danger" })
    });
    return { setUp, importing, setImporting };
  }
  function ClubEventPilots({ picked, onPick }) {
    const list = useQuery({
      queryKey: aufpvKeys.custom("all-club-events"),
      queryFn: () => api.get(`${PLATFORM}/all-club-events`),
      retry: false
    });
    const take = useMutation({
      mutationFn: async ({ e, g }) => {
        const r2 = await api.get(`${PLATFORM}/club-events/${encodeURIComponent(e.id)}/registrations`, { query: { club: g.clubId } });
        return { e, g, regs: r2.registrations ?? [] };
      },
      // Each person with their AUFPV pilot id and the pilot here the app found for it: matched by id, never by name.
      onSuccess: ({ e, g, regs }) => onPick({
        id: e.id,
        name: e.name,
        club: g.clubId,
        clubName: g.club,
        registered: regs.length,
        names: regs.map((r2) => r2.name),
        people: regs.map((r2) => ({ name: r2.name, pilotId: r2.pilotId, appPilotId: r2.appPilotId }))
      })
    });
    const groups = list.data?.clubs ?? [];
    const several = groups.length > 1;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "ev-card", "aria-labelledby": "ev-club-h", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { id: "ev-club-h", className: "ev-card__title", children: t("Club events") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "ev-muted", children: t("Pick the event on your club’s site: everyone registered comes in, and its results go back to the club.") }),
      list.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { height: 56 }) : list.isError ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "ev-warning", role: "alert", children: t("Couldn’t load your club’s events: {why}", { why: ApiError.is(list.error) ? list.error.userMessage : String(list.error) }) }) : groups.every((g) => g.events.length === 0 && !g.error) ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "ev-muted", children: t("No upcoming events on your club’s site.") }) : groups.map((g) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ev-club", children: [
        several ? /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "ev-club__name", children: g.club }) : null,
        g.error ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "ev-warning", children: g.error }) : null,
        /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "ev-club__list", "aria-label": t("Upcoming events from {club}", { club: g.club }), children: g.events.map((e) => {
          const busy = take.isPending && take.variables?.e.id === e.id;
          const on = picked?.id === e.id && picked.club === g.clubId;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "ev-club__row", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ev-club__what", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: e.name }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ev-muted", children: [clubEventWhen(e), t("{count, plural, one {# registered} other {# registered}}", { count: e.registered })].filter(Boolean).join(" · ") })
            ] }),
            e.linkedEventId ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ev-muted", children: t("Already set up here") }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
              Button,
              {
                size: "sm",
                variant: on ? "primary" : "secondary",
                icon: on ? "check" : void 0,
                loading: busy,
                disabled: take.isPending && !busy,
                onClick: () => take.mutate({ e, g }),
                children: on ? t("Pilots brought in") : t("Bring in pilots")
              }
            )
          ] }, e.id);
        }) })
      ] }, g.clubId)),
      take.isError ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "ev-warning", role: "alert", children: t("Couldn’t read who’s registered: {why}", { why: ApiError.is(take.error) ? take.error.userMessage : String(take.error) }) }) : null
    ] });
  }
  function ClubEventPilotsDialog() {
    const [picked, setPicked] = reactExports.useState(null);
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "frp-page--padded", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      ClubEventPilots,
      {
        picked,
        onPick: (pick) => {
          setPicked(pick);
          bridge().close(pick);
        }
      }
    ) });
  }
  const clubKeys = createQueryKeys("clubsite");
  function isInvitesKey(key) {
    return key[0] === clubKeys.all[0] && key[1] === "invites";
  }
  function useClubSite() {
    const qc = useQueryClient();
    useLive(["clubsite.status", "settings.changed"], (msg2) => {
      void qc.invalidateQueries({ queryKey: clubKeys.all, predicate: (q) => !isInvitesKey(q.queryKey) });
      if (msg2.data?.invites) void qc.invalidateQueries({ queryKey: clubKeys.custom("invites", msg2.data.invites) });
    });
    return useQuery({
      queryKey: clubKeys.custom("status"),
      queryFn: () => api.get("/clubsite"),
      refetchInterval: (q) => q.state.data?.pairing?.status === "pending" ? 2e3 : 1e4
    });
  }
  function useSiteEvents(enabled) {
    return useQuery({ queryKey: clubKeys.custom("events"), queryFn: () => api.get("/clubsite/events"), enabled, retry: false });
  }
  const historyKeys = {
    all: ["club-history"],
    sites: () => [...historyKeys.all, "sites"],
    past: (site, club) => [...historyKeys.all, "past", site, club],
    saved: () => [...historyKeys.all, "saved"],
    one: (id) => [...historyKeys.all, "saved", id]
  };
  const enc = encodeURIComponent;
  function useHistoryLive() {
    const qc = useQueryClient();
    useLive("clubhistory.changed", () => void qc.invalidateQueries({ queryKey: historyKeys.all }));
  }
  function useHistorySites(enabled = true) {
    return useQuery({
      queryKey: historyKeys.sites(),
      enabled,
      retry: false,
      queryFn: () => api.get("/club-history/sites").then((r2) => r2.sites),
      staleTime: 6e4
    });
  }
  function usePastEvents(site, club, enabled = true) {
    useHistoryLive();
    return useInfiniteQuery({
      queryKey: historyKeys.past(site, club),
      enabled,
      initialPageParam: 0,
      retry: false,
      staleTime: 6e4,
      queryFn: ({ pageParam }) => api.get(
        `/club-history/sites/${enc(site)}/clubs/${enc(club)}/events${pageParam ? `?offset=${pageParam}` : ""}`
      ),
      getNextPageParam: (last, pages) => last.more ? pages.reduce((n, p) => n + p.events.length, 0) : void 0
    });
  }
  function useKeepResults() {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: ({ site, club, event }) => api.post(`/club-history/sites/${enc(site)}/clubs/${enc(club)}/events/${enc(event)}/save`),
      onSuccess: (r2) => {
        qc.setQueryData(historyKeys.one(r2.id), r2);
        void qc.invalidateQueries({ queryKey: historyKeys.all });
      }
    });
  }
  function dayLabel(date) {
    const [y, m, d] = date.split("-").map(Number);
    if (!y || !m || !d) return date;
    return formatDate(new Date(y, m - 1, d), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }
  function pastSummary(e) {
    if (!e.results) return t("No results on the website");
    if (e.heats > 0 && e.pilots > 0)
      return t("{heats, plural, one {# heat} other {# heats}}, {pilots, plural, one {# pilot} other {# pilots}}", { heats: e.heats, pilots: e.pilots });
    if (e.pilots > 0) return t("{pilots, plural, one {# pilot} other {# pilots}} with results", { pilots: e.pilots });
    return t("Results on the website");
  }
  function addressKey(address) {
    const raw = (address ?? "").trim();
    try {
      const u = new URL(raw);
      return (u.host + u.pathname).toLowerCase().replace(/\/+$/, "");
    } catch {
      return raw.toLowerCase().replace(/^https?:\/\//, "").replace(/\/+$/, "");
    }
  }
  function clubKeyFor(sites, site, address) {
    const want = addressKey(address);
    if (!want) return "";
    return sites?.find((s) => s.id === site)?.clubs.find((c) => addressKey(c.address) === want)?.key ?? "";
  }
  function PastEvents({ site, clubKey, address, clubName }) {
    const sites = useHistorySites(!clubKey);
    const key = clubKey || clubKeyFor(sites.data, site, address);
    if (!key) return null;
    return /* @__PURE__ */ jsxRuntimeExports.jsx(PastEventsList, { site, clubKey: key, clubName });
  }
  function PastEventsList({ site, clubKey, clubName }) {
    const [open, setOpen] = reactExports.useState(false);
    const q = usePastEvents(site, clubKey);
    const keep = useKeepResults();
    const toast = useToast();
    const navigate = useNavigate();
    const events = q.data?.pages.flatMap((p) => p.events) ?? [];
    const get = (e, go) => keep.mutate(
      { site, club: clubKey, event: e.id },
      {
        onSuccess: (r2) => {
          if (go) navigate(`/history/${r2.id}`);
          else toast({ title: t("Results updated"), description: e.title, tone: "success" });
        },
        onError: (err) => toast({ title: t("Couldn’t get the results"), description: ApiError.is(err) ? err.userMessage : void 0, tone: "danger" })
      }
    );
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("details", { className: "ch-past", "data-testid": `past-events-${site}-${clubKey}`, onToggle: (ev) => setOpen(ev.currentTarget.open), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("summary", { children: q.isSuccess ? q.hasNextPage ? t("Past events ({n}+)", { n: events.length }) : t("Past events ({n})", { n: events.length }) : t("Past events") }),
      !open ? null : q.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { height: 44, announce: t("Looking for {club}’s past events", { club: clubName }) }) : q.isError ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "ch-muted", role: "alert", children: [
        ApiError.is(q.error) ? q.error.userMessage : t("Couldn’t read the past events."),
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "tertiary", onClick: () => void q.refetch(), children: t("Try again") })
      ] }) : events.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "ch-muted", children: t("No past events at {club} yet.", { club: clubName }) }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "ch-list", "aria-label": t("{club}’s past events", { club: clubName }), children: events.map((e) => {
          const busy = keep.isPending && keep.variables?.event === e.id;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "ch-row", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ch-row__main", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ch-row__title", children: e.title }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ch-row__meta", children: [
                dayLabel(e.date),
                " · ",
                pastSummary(e),
                e.saved ? ` · ${t("Kept on this laptop")}` : ""
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ch-row__acts", children: e.savedId ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { className: "ui-button ui-button--secondary ui-button--sm", to: `/history/${e.savedId}`, children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-button__content", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-button__label", children: t("Open results") }) }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Button,
                {
                  size: "sm",
                  variant: "tertiary",
                  icon: "refresh",
                  loading: busy,
                  onClick: () => get(e, false),
                  "aria-label": t("Update {title}’s results", { title: e.title }),
                  children: t("Update")
                }
              )
            ] }) : e.results ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "secondary", icon: "download", loading: busy, onClick: () => get(e, true), children: t("Get results") }) : null })
          ] }, e.id);
        }) }),
        q.hasNextPage ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "tertiary", loading: q.isFetchingNextPage, onClick: () => void q.fetchNextPage(), children: t("Show older events") }) : null
      ] })
    ] });
  }
  const ACCOUNT = ["account"];
  const waiting = (a) => !!a?.sites.some((s) => s.pending?.status === "waiting");
  function useAccount() {
    const qc = useQueryClient();
    useLive("account.status", () => void qc.invalidateQueries({ queryKey: ACCOUNT }));
    return useQuery({
      queryKey: ACCOUNT,
      queryFn: () => api.get("/account", {}),
      staleTime: 15e3,
      retry: false,
      // While a sign-in waits for the browser, look every few seconds too (the live stream may be reconnecting).
      refetchInterval: (q) => waiting(q.state.data) ? 3e3 : false
    });
  }
  function useStartSignIn() {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: ({
        site,
        mode: mode2,
        choice,
        choices,
        allClubs
      }) => api.post(`/account/sites/${encodeURIComponent(site)}/sign-in`, {
        ...mode2 ? { mode: mode2 } : {},
        ...choice ? { choice } : {},
        ...choices?.length ? { choices } : {},
        ...allClubs ? { allClubs: true } : {}
      }),
      onSettled: () => void qc.invalidateQueries({ queryKey: ACCOUNT })
    });
  }
  function useSignInChoices(site, enabled = true) {
    return useQuery({
      queryKey: [...ACCOUNT, "choices", site],
      queryFn: () => api.get(`/account/sites/${encodeURIComponent(site)}/choices`, {}),
      enabled,
      staleTime: 6e4,
      retry: false
    });
  }
  function useAfterSignIn() {
    const qc = useQueryClient();
    return () => {
      void qc.invalidateQueries({ queryKey: ["clubsite"] });
      void qc.invalidateQueries({ queryKey: ["aufpv"] });
      void qc.invalidateQueries({ queryKey: ["network-mode"] });
    };
  }
  function useCancelSignIn() {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: (site) => api.del(`/account/sites/${encodeURIComponent(site)}/sign-in`),
      onSettled: () => void qc.invalidateQueries({ queryKey: ACCOUNT })
    });
  }
  function useSignOut() {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: (site) => api.del(`/account/sites/${encodeURIComponent(site)}`),
      onSettled: () => {
        void qc.invalidateQueries({ queryKey: ACCOUNT });
        void qc.invalidateQueries({ queryKey: ["clubsite"] });
        void qc.invalidateQueries({ queryKey: ["aufpv"] });
      }
    });
  }
  function onThisComputer() {
    if (typeof window === "undefined") return true;
    const h = window.location.hostname;
    return h === "localhost" || h === "127.0.0.1" || h === "[::1]" || h === "::1";
  }
  function signInLabel(site) {
    return t("Sign in with {site}", { site: site.name });
  }
  function choiceName(c) {
    return c.national ? t("{site} national", { site: c.name }) : c.name;
  }
  function clubsLine(names) {
    if (names.length <= 1) return names[0] ?? "";
    if (names.length === 2) return t("{a} and {b}", { a: names[0], b: names[1] });
    return t("{a}, {b} and {count} more", { a: names[0], b: names[1], count: names.length - 2 });
  }
  const sameSite = (a, b) => hostOnly(a).toLowerCase() === hostOnly(b).toLowerCase();
  function rememberedOf(site) {
    if (site.lastChoices?.length) return site.lastChoices.map((c) => c.url);
    return site.lastChoice ? [site.lastChoice.url] : [];
  }
  function ClubPicker({
    site,
    busy,
    preset,
    adding = false,
    onSignIn,
    onAllClubs,
    onCancel
  }) {
    const q = useSignInChoices(site.id);
    const [filter, setFilter] = reactExports.useState("");
    const [ticked, setTicked] = reactExports.useState(null);
    const list = q.data?.choices ?? [];
    reactExports.useEffect(() => {
      if (ticked !== null || !q.data) return;
      const start2 = preset ?? (q.data.lastAll?.length ? q.data.lastAll : q.data.last ? [q.data.last] : []);
      setTicked(q.data.choices.filter((c) => start2.some((u) => sameSite(u, c.url))).map((c) => c.url));
    }, [q.data]);
    const on = ticked ?? [];
    const toggle = (url) => setTicked((cur) => (cur ?? []).includes(url) ? (cur ?? []).filter((u) => u !== url) : [...cur ?? [], url]);
    const clubs = list.filter((c) => !c.national);
    const national = list.filter((c) => c.national);
    const f = filter.trim().toLowerCase();
    const shown = [...f ? clubs.filter((c) => c.name.toLowerCase().includes(f) || hostOnly(c.url).includes(f)) : clubs, ...national];
    const chosen = list.filter((c) => on.includes(c.url));
    const home = hostOnly(national[0]?.url) || site.name;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "acct-picker", "data-testid": `club-picker-${site.id}`, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "acct-site__title", children: adding ? t("Add a club") : t("Which clubs do you sign in to?") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "acct-muted", children: t("Tick your club, or several. One club: you sign in on its own website. Several: on {address}, with them ticked.", { address: home }) }),
      q.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { height: 96 }) : null,
      q.isError ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "acct-warn", children: ApiError.is(q.error) ? q.error.userMessage : t("Couldn’t load the clubs. Try again.") }) : null,
      clubs.length > 6 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        TextInput,
        {
          type: "search",
          icon: "search",
          size: "sm",
          value: filter,
          onChange: (e) => setFilter(e.target.value),
          placeholder: t("Search clubs"),
          "aria-label": t("Search clubs"),
          autoFocus: true
        }
      ) : null,
      list.length ? /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "acct-picker__list", "aria-label": t("Clubs on {site}", { site: site.name }), children: shown.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsx("li", { className: clsx("acct-picker__row", c.national && "is-national"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        Checkbox,
        {
          checked: on.includes(c.url),
          onChange: () => toggle(c.url),
          disabled: busy,
          label: /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "acct-picker__label", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "acct-picker__name", children: choiceName(c) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "acct-picker__host", children: hostOnly(c.url) })
          ] })
        }
      ) }, c.url)) }) : null,
      f && shown.length === national.length ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "acct-muted", children: t("No club called “{name}”.", { name: filter.trim() }) }) : null,
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "acct-site__acts", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Button,
          {
            size: "sm",
            variant: "primary",
            disabled: busy || chosen.length === 0,
            loading: busy,
            onClick: () => onSignIn(chosen.map((c) => c.url)),
            "data-testid": "club-picker-go",
            children: chosen.length === 0 ? t("Tick your club") : chosen.length === 1 ? t("Sign in to {club}", { club: choiceName(chosen[0]) }) : t("Sign in to {count} clubs", { count: chosen.length })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "tertiary", onClick: onCancel, children: t("Cancel") })
      ] }),
      onAllClubs ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "acct-muted", children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "acct-link", onClick: onAllClubs, disabled: busy, children: t("Or choose on {address} (All my clubs)", { address: home }) }) }) : null
    ] });
  }
  function SiteAbout({ about }) {
    if (!about?.points?.length) return null;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("details", { className: "acct-about", "data-testid": "site-about", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("summary", { children: about.title || t("How it works") }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("dl", { className: "acct-about__points", children: about.points.map((p) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "acct-about__point", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("dt", { children: p.title }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("dd", { children: p.text })
      ] }, p.title)) })
    ] });
  }
  function SiteSignIn({
    site,
    compact = false,
    secondary = false,
    hideOtherWays = false,
    bar = false,
    onSignedIn
  }) {
    const start2 = useStartSignIn();
    const cancel = useCancelSignIn();
    const signOut = useSignOut();
    const after = useAfterSignIn();
    const confirm = useConfirm();
    const toast = useToast();
    const [blocked, setBlocked] = reactExports.useState(null);
    const [picking, setPicking] = reactExports.useState(false);
    const [adding, setAdding] = reactExports.useState(false);
    const current2 = site.clubs.map((c) => c.address);
    const picker = /* @__PURE__ */ jsxRuntimeExports.jsx(
      ClubPicker,
      {
        site,
        busy: start2.isPending,
        adding,
        preset: adding ? current2 : void 0,
        onSignIn: (urls) => begin(void 0, urls),
        onAllClubs: () => begin(void 0, void 0, true),
        onCancel: () => {
          setPicking(false);
          setAdding(false);
        }
      }
    );
    const addClub = () => {
      setAdding(true);
      setPicking(true);
    };
    const was = reactExports.useRef(site.pending?.status);
    const p = site.pending;
    reactExports.useEffect(() => {
      if (was.current === "waiting" && p?.status === "signed-in") {
        after();
        setBlocked(null);
        onSignedIn?.(site);
        toast({
          title: t("Signed in to {site}", { site: site.name }),
          description: clubLine(site),
          tone: "success"
        });
      }
      was.current = p?.status;
    }, [p?.status]);
    const begin = (mode2, choices, allClubs = false) => {
      const browser2 = mode2 !== "device" && onThisComputer();
      const win = browser2 ? window.open("", "_blank") : null;
      setBlocked(null);
      start2.mutate(
        { site: site.id, mode: mode2, choices, allClubs },
        {
          onSuccess: (s) => {
            setPicking(false);
            setAdding(false);
            const url = s.pending?.authorizeUrl;
            if (s.pending?.mode === "browser" && url) {
              if (win && !win.closed) win.location.href = url;
              else setBlocked(url);
            } else {
              win?.close();
            }
          },
          onError: (e) => {
            win?.close();
            toast({
              title: t("Couldn’t start signing in"),
              description: ApiError.is(e) ? e.userMessage : void 0,
              tone: "danger"
            });
          }
        }
      );
    };
    const leave = async () => {
      const ok = await confirm({
        title: t("Sign out of {site}?", { site: site.name }),
        description: t("Results stop going to your clubs there. Nothing is lost: what waits to be sent stays on this laptop and goes when you sign in again."),
        confirmLabel: t("Sign out"),
        destructive: true
      });
      if (ok) signOut.mutate(site.id);
    };
    if (bar && site.signedIn && p?.status !== "waiting") {
      const refused = site.clubs.some((c) => c.refused);
      return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "acct-bar", "data-testid": `signin-${site.id}`, children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "acct-bar__line", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "acct-bar__who", children: site.person ? t("Signed in as {name}", { name: site.person }) : t("Signed in") }),
          refused ? /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "acct-link", onClick: () => begin(), children: t("Sign in again") }) : null,
          site.chooseClub ? /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "acct-link", onClick: addClub, "data-testid": `add-club-${site.id}`, children: t("Add a club") }) : null,
          /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "acct-link", onClick: () => void leave(), disabled: signOut.isPending, children: t("Sign out") })
        ] }),
        picking ? picker : null
      ] });
    }
    if ((!site.signedIn || bar) && p?.status === "waiting") {
      return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: clsx("acct-site", "is-waiting", compact && "is-compact"), "data-testid": `signin-${site.id}`, "aria-live": "polite", children: [
        p.mode === "device" ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "acct-device", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "acct-device__text", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "acct-site__title", children: t("Finish on your phone or computer") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "acct-muted", children: t("Go to {address} and enter this code. Pick your clubs there; this laptop signs in by itself.", { address: hostOnly(p.verificationUri) }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "acct-code", "data-testid": "signin-code", children: p.userCode })
          ] }),
          p.verificationUriComplete && !compact ? /* @__PURE__ */ jsxRuntimeExports.jsx(QRCode, { value: p.verificationUriComplete, size: 132, label: t("Scan to sign in") }) : null
        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "acct-site__title", children: t("Finish signing in in your browser") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "acct-muted", children: p.choices && p.choices.length > 1 ? t("Sign in on {address}: {clubs} are ticked there. Then come back here.", {
            address: hostOnly(p.authorizeUrl?.split("/oauth")[0]) || site.name,
            clubs: clubsLine(p.choices.map(choiceName))
          }) : p.choice && !p.choice.national ? t("Sign in on the {club} website, then come back here.", { club: p.choice.name }) : t("Sign in to {site}, pick your clubs, then come back here.", { site: site.name }) }),
          blocked || p.authorizeUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx("a", { className: "ui-button ui-button--secondary ui-button--sm", href: blocked ?? p.authorizeUrl, target: "_blank", rel: "noreferrer", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-button__content", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-button__label", children: t("Open the sign-in page") }) }) }) : null
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "acct-site__acts", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "tertiary", onClick: () => cancel.mutate(site.id), loading: cancel.isPending, children: t("Cancel") }),
          p.mode === "browser" && site.device ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "tertiary", onClick: () => begin("device", p.choices?.map((c) => c.url) ?? (p.choice ? [p.choice.url] : void 0)), children: t("Use a code on another device") }) : null
        ] })
      ] });
    }
    if (site.signedIn) {
      const pub = site.clubs.filter((c) => c.canPublish);
      return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: clsx("acct-site", "is-signed-in", compact && "is-compact"), "data-testid": `signin-${site.id}`, children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "acct-site__title", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "check-circle", size: 16 }),
          " ",
          site.person ? t("Signed in to {site} as {name}", {
            site: site.name,
            name: site.person
          }) : t("Signed in to {site}", { site: site.name })
        ] }),
        site.clubs.length ? /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "acct-clubs", "aria-label": t("Your clubs on {site}", { site: site.name }), children: site.clubs.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: clsx("acct-club", !c.canPublish && "is-off"), children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: c.canPublish ? "check" : "warning", size: 14 }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "acct-club__name", children: c.name }),
          c.problem ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "acct-club__problem", children: c.problem }) : null
        ] }, c.address)) }) : null,
        pub.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "acct-muted", children: t("You can’t publish results for any of these clubs yet. Ask a club admin, then sign in again.") }) : null,
        /* @__PURE__ */ jsxRuntimeExports.jsx(SiteAbout, { about: site.about }),
        site.clubs.some((c) => c.refused) ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "primary", onClick: () => begin(), loading: start2.isPending, children: t("Sign in again") }) : null,
        picking ? picker : null,
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "acct-site__acts", children: [
          site.chooseClub && !picking ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "secondary", icon: "plus", onClick: addClub, "data-testid": `add-club-${site.id}`, children: t("Add a club") }) : null,
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "tertiary", icon: "logout", onClick: () => void leave(), loading: signOut.isPending, children: t("Sign out of {site}", { site: site.name }) })
        ] })
      ] });
    }
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: clsx("acct-site", compact && "is-compact"), "data-testid": `signin-${site.id}`, children: [
      site.signInAgain ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "acct-warn", children: site.signInAgain }) : null,
      site.problem ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "acct-warn", children: site.problem }) : null,
      site.available && site.chooseClub && picking ? picker : site.available && site.chooseClub && (site.lastChoices?.length || site.lastChoice) ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Button,
          {
            variant: secondary ? "secondary" : "primary",
            block: !compact,
            icon: "user",
            onClick: () => begin(void 0, rememberedOf(site)),
            loading: start2.isPending,
            "data-testid": `signin-start-${site.id}`,
            children: t("Sign in to {club}", { club: site.lastChoices?.length ? clubsLine(site.lastChoices.map(choiceName)) : choiceName(site.lastChoice) })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "acct-muted acct-choice", children: [
          site.lastChoices?.length ? t("{site} · {count} clubs", { site: site.name, count: site.lastChoices.length }) : t("{site} · {address}", { site: site.name, address: hostOnly(site.lastChoice.url) }),
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "acct-link", onClick: () => setPicking(true), "data-testid": `choose-club-${site.id}`, children: t("Change clubs") })
        ] })
      ] }) : site.available ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        Button,
        {
          variant: secondary ? "secondary" : "primary",
          block: !compact,
          icon: "user",
          onClick: () => site.chooseClub ? setPicking(true) : begin(),
          loading: start2.isPending,
          "data-testid": `signin-start-${site.id}`,
          children: signInLabel(site)
        }
      ) : /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "acct-muted", children: site.unavailable ?? t("{site} doesn’t offer signing in from the app yet.", {
        site: site.name
      }) }),
      site.about?.intro ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "acct-muted", children: site.about.intro }) : null,
      /* @__PURE__ */ jsxRuntimeExports.jsx(SiteAbout, { about: site.about }),
      site.otherWays && !hideOtherWays ? /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { className: "acct-other", to: site.otherWays, children: t("Other ways to connect") }) : null
    ] });
  }
  function hostOnly(url) {
    return (url ?? "").replace(/^https?:\/\//, "").replace(/\/+$/, "");
  }
  function clubLine(site) {
    return site.clubs.filter((c) => c.canPublish).map((c) => c.name).join(", ");
  }
  const hostOf$2 = (u) => (u ?? "").replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const whatSyncs = () => t("Events come down to this laptop; results, laps and brackets go up as you race. Without internet they wait here.");
  const signInGives = () => t("Sign in to see your club’s events here and get them onto this laptop; results go back as you race.");
  function newEventFor(key, club, name, site) {
    return `/events/new?${new URLSearchParams({ for: key, club, name, ...site ? { site } : {} }).toString()}`;
  }
  function useReportClubSite(_site, _connected, _claims = []) {
  }
  function useOpenEvent() {
    const navigate = useNavigate();
    return (eventId) => navigate(`/events/${eventId}`);
  }
  const AccountAbove = reactExports.createContext(null);
  AccountAbove.Provider;
  function useAccountAbove() {
    const fromApp = usePageContext().accountAbove === true;
    return reactExports.useContext(AccountAbove) ?? fromApp;
  }
  function ClubSiteBlock({
    id,
    name,
    who,
    account,
    note,
    onRefresh,
    refreshing,
    children
  }) {
    const titleId = `ev-site-${id}`;
    const above = useAccountAbove();
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "ev-site", "aria-labelledby": titleId, "data-testid": `club-site-${id}`, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "ev-site__head", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("h3", { id: titleId, className: "ev-site__name", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "globe", size: 18 }),
          name
        ] }),
        who ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ev-site__who", children: who }) : null,
        account && !above ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ev-site__account", children: account }) : null
      ] }),
      note || onRefresh ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "ev-site__note", children: [
        note,
        onRefresh ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "tertiary", icon: "refresh", className: "ev-site__refresh", loading: refreshing, onClick: onRefresh, children: t("Check for new events") }) : null
      ] }) : null,
      children
    ] });
  }
  function ClubGroup({
    name,
    address,
    live,
    count,
    error,
    onRetry,
    newEvent,
    children
  }) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ev-club", role: "group", "aria-label": name, "data-testid": "club-group", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ev-club__head", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("h4", { className: "ev-club__name", children: [
          name,
          !error ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ev-club__count", children: [
            " · ",
            t("{count, plural, one {# event} other {# events}}", { count })
          ] }) : null
        ] }),
        live ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "success", size: "sm", dot: true, children: t("Live") }) : null,
        address ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ev-club__address", children: hostOf$2(address) }) : null,
        newEvent ? /* @__PURE__ */ jsxRuntimeExports.jsx(ButtonLink, { to: newEvent, size: "sm", variant: count === 0 && !error ? "secondary" : "tertiary", icon: "plus", className: "ev-club__new", children: t("New event for {club}", { club: name }) }) : null
      ] }),
      error ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "ev-muted", role: "status", children: [
        error,
        " ",
        onRetry ? /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "ev-club__retry", onClick: onRetry, children: t("Try again") }) : null
      ] }) : count === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "ev-muted", children: t("No upcoming events") }) : null,
      children
    ] });
  }
  function ClubEventList({ label, children }) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "ev-club__events", "aria-label": label, children });
  }
  function SmallDate({ iso }) {
    const d = iso ? new Date(iso) : null;
    const ok = d && !Number.isNaN(d.getTime());
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ev-date ev-date--sm", "aria-hidden": "true", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ev-date__month", children: ok ? formatDate(d, { month: "short" }) : "—" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ev-date__day", children: ok ? d.getDate() : "?" })
    ] });
  }
  function ClubEventRow({
    title,
    start: start2,
    meta,
    here,
    action,
    children
  }) {
    const open = useOpenEvent();
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "ev-club-event", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(SmallDate, { iso: start2 }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ev-club-event__main", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ev-club-event__name", children: title }),
        meta ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ev-club-event__meta", children: meta }) : null,
        children
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ev-club-event__action", children: here ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "secondary", icon: "arrow-right", onClick: () => open(here), children: t("Open") }) : action })
    ] });
  }
  const pilotKeys = createQueryKeys("pilots");
  const regKeys = createQueryKeys("registrations");
  const channelKeys = createQueryKeys("event-channels");
  function importMatchText(row, action, linkName) {
    if (action === "skip") return { text: t("Skipped"), tone: "neutral" };
    if (action === "create") return { text: row.photoFound === false ? t("New pilot · no photo in pack") : t("New pilot"), tone: "neutral" };
    const name = linkName ?? row.match.pilotName ?? row.suggestions?.[0]?.name;
    switch (row.match.kind) {
      case "exact":
      case "external-id":
        return { text: row.photoFound ? t("Matched existing pilot · photo updated") : t("Matched existing pilot"), tone: "success" };
      case "alias":
        return { text: name ? t("Matched {name} by alias", { name }) : t("Matched pilot by alias"), tone: "success" };
      case "fuzzy":
      case "ambiguous":
        return { text: name ? t("Did you mean {name}? → will link", { name }) : t("Did you mean someone else? → will link"), tone: "warning" };
      default:
        return { text: name ? t("Will link to {name}", { name }) : t("New pilot"), tone: name ? "warning" : "neutral" };
    }
  }
  function importResultSummary(p, r2) {
    if (!r2) return t("Import finished.");
    const created = r2.createdPilotIds?.length ?? 0;
    const updated = r2.updatedPilotIds?.length ?? 0;
    const total = p.counts?.pilots ?? p.pilots?.length ?? 0;
    const parts = [];
    parts.push(t("{count} matched", { count: updated }));
    parts.push(t("{count, plural, one {# new pilot} other {# new pilots}}", { count: created }));
    if (r2.photosUpdated) parts.push(t("{count, plural, one {# photo updated} other {# photos updated}}", { count: r2.photosUpdated }));
    if (r2.registeredCount !== void 0) parts.push(r2.registeredCount === total && total > 0 ? t("all {count} registered", { count: total }) : t("{count} registered", { count: r2.registeredCount }));
    if (r2.roundId) {
      const groups = p.groups?.length ?? r2.raceIds?.length ?? 0;
      parts.push(t("Round 1 created from {count, plural, one {# AUFPV group} other {# AUFPV groups}} with their channels", { count: groups }));
    }
    return parts.join(" · ");
  }
  function buildCommit(p, opts, decisions) {
    const overrides = [];
    for (const row of p.pilots ?? []) {
      const d = decisions[row.callsign];
      if (!d) continue;
      if (d.action === "skip") overrides.push({ callsign: row.callsign, skip: true });
      else if (d.action === "create") overrides.push({ callsign: row.callsign, create: true });
      else overrides.push({ callsign: row.callsign, pilotId: d.pilotId ?? row.match.pilotId ?? null });
    }
    const groups = (p.groups?.length ?? 0) > 0;
    return {
      createPilots: opts.createPilots,
      updatePhotos: opts.updatePhotos,
      updateNames: opts.updateNames,
      registerForEvent: opts.registerForEvent,
      createRound1FromGroups: groups && opts.createRound1FromGroups,
      applyChannels: true,
      keepExternalIds: true,
      overrides
    };
  }
  function defaultDecision(row) {
    return { action: row.proposedAction, pilotId: row.match.pilotId, pilotName: row.match.pilotName };
  }
  const VISIBLE = 8;
  function ImportPanel({ eventId, onClose, autoFetch = false, round1 = true }) {
    const qc = useQueryClient();
    const toast = useToast();
    const [preview, setPreview] = reactExports.useState(null);
    const [error, setError] = reactExports.useState(null);
    const [decisions, setDecisions] = reactExports.useState({});
    const [showAll, setShowAll] = reactExports.useState(false);
    const [opts, setOpts] = reactExports.useState({ createPilots: true, updatePhotos: true, updateNames: true, registerForEvent: true, createRound1FromGroups: round1 });
    const upload = useMutation({
      mutationFn: async (file) => {
        const form = new FormData();
        form.append("file", file);
        const isCsv = /\.csv$/i.test(file.name) || file.type === "text/csv";
        const isJson = /\.json$/i.test(file.name);
        if (isJson) {
          const body = JSON.parse(await file.text());
          return api.post(`/events/${eventId}/imports/paste-round`, body, { idempotencyKey: true });
        }
        return api.post(`/events/${eventId}/imports/${isCsv ? "aufpv-csv" : "aufpv-pilot-pack"}`, form, { idempotencyKey: true });
      },
      onMutate: () => setError(null),
      onSuccess: (p) => {
        setPreview(p);
        setDecisions({});
      },
      onError: (e) => setError(ApiError.is(e) ? e.userMessage : t("That file couldn’t be read. Is it the pilot pack from AUFPV?"))
    });
    const fetchPack = useMutation({
      mutationFn: () => api.post(`/events/${eventId}/imports/aufpv-pilot-pack/fetch`, {}, { idempotencyKey: true }),
      onMutate: () => setError(null),
      onSuccess: (p) => {
        setPreview(p);
        setDecisions({});
      },
      onError: (e) => {
        if (ApiError.is(e) && (e.status === 404 || e.status === 409 || e.status === 501)) setError(t("Link this event to AUFPV first (Settings → AUFPV), or download the pack and drop it here."));
        else setError(ApiError.is(e) ? e.userMessage : t("Couldn’t reach AUFPV."));
      }
    });
    const fetchedOnce = reactExports.useRef(false);
    reactExports.useEffect(() => {
      if (!autoFetch || fetchedOnce.current) return;
      fetchedOnce.current = true;
      fetchPack.mutate();
    }, [autoFetch]);
    const commit = useMutation({
      mutationFn: (p) => api.post(`/imports/${p.id}/commit`, buildCommit(p, opts, decisions), { idempotencyKey: true }),
      onSuccess: (p) => {
        setPreview(p);
        void qc.invalidateQueries({ queryKey: regKeys.all });
        void qc.invalidateQueries({ queryKey: pilotKeys.all });
        void qc.invalidateQueries({ queryKey: channelKeys.all });
      },
      onError: (e) => toast({ title: t("Import failed"), description: ApiError.is(e) ? e.userMessage : void 0, tone: "danger" })
    });
    const discard = () => {
      if (preview && preview.status === "preview") void api.del(`/imports/${preview.id}`).catch(() => void 0);
      setPreview(null);
      onClose();
    };
    const rows = reactExports.useMemo(() => preview?.pilots ?? [], [preview]);
    const decided = reactExports.useMemo(() => rows.map((r2) => ({ row: r2, d: decisions[r2.callsign] ?? defaultDecision(r2) })), [rows, decisions]);
    const toCheck = decided.filter(({ row, d }) => d.action === "link" && (row.match.kind === "fuzzy" || row.match.kind === "ambiguous")).length;
    const creating = decided.filter(({ d }) => d.action === "create").length;
    const importing = decided.filter(({ d }) => d.action !== "skip" && (d.action !== "create" || opts.createPilots)).length;
    const photos = preview?.counts?.photos ?? rows.filter((r2) => r2.photoFound).length;
    const groups = preview?.groups?.length ?? 0;
    const sorted = [...decided].sort((a, b) => rank(a) - rank(b));
    const visible = showAll ? sorted : sorted.slice(0, VISIBLE);
    const hidden = sorted.length - visible.length;
    if (preview && preview.status === "committed") {
      return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pl-banner pl-banner--success", role: "status", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "check-circle", size: 20 }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pl-banner__text", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: t("Pilot pack imported") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: importResultSummary(preview, preview.result) })
        ] }),
        preview.result?.roundId ? /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/", className: "pl-link", children: t("See round 1 heats") }) : null,
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "secondary", size: "sm", onClick: onClose, children: t("Dismiss") })
      ] });
    }
    if (!preview) {
      return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "pl-import", "aria-label": t("Import pilot pack"), children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pl-import__drop", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            FileDrop,
            {
              label: t("Drop the pilot pack .zip here"),
              accept: ".zip,.csv,.json,application/zip,text/csv",
              icon: "import",
              maxBytes: 200 * 1024 * 1024,
              hint: t("From AUFPV: Event → Registrations → Download pilot pack. Also accepts the AUFPV registrations CSV or a Paste Round file."),
              disabled: upload.isPending,
              onFiles: (f) => f[0] && upload.mutate(f[0])
            }
          ),
          upload.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "pl-fine", children: t("Reading the pack…") }) : null
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pl-import__side", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "pl-fine", children: t("Or, if this event is linked to AUFPV:") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "secondary", size: "lg", icon: "cloud", loading: fetchPack.isPending, onClick: () => fetchPack.mutate(), children: t("Get it from the club website") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "plain", onClick: onClose, children: t("Cancel") })
        ] }),
        error ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "pl-import__error", role: "alert", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "warning" }),
          " ",
          error
        ] }) : null
      ] });
    }
    const optionRows = [
      { key: "createPilots", label: t("{count, plural, one {Create the # new pilot} other {Create the # new pilots}}", { count: creating }), show: creating > 0 },
      { key: "updatePhotos", label: t("Update photos ({count})", { count: photos }), show: photos > 0 },
      { key: "updateNames", label: t("Update real names"), show: true },
      { key: "registerForEvent", label: t("Register everyone for this event"), show: true },
      { key: "createRound1FromGroups", label: t("Create round 1 from AUFPV groups + channels"), show: groups > 0 }
    ];
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "pl-import pl-import--preview", "aria-labelledby": "pl-imp-h", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "pl-import__head", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { id: "pl-imp-h", className: "pl-import__title", children: preview.fileName ?? t("AUFPV pilot pack") }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pl-import__badges", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "success", children: t("{count, plural, one {# pilot} other {# pilots}}", { count: rows.length }) }),
          photos ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "success", children: t("{count, plural, one {# photo} other {# photos}}", { count: photos }) }) : null,
          groups ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "info", children: t("{count, plural, one {# group with channels} other {# groups with channels}}", { count: groups }) }) : null,
          toCheck ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "warning", children: t("{count} to check", { count: toCheck }) }) : null
        ] })
      ] }),
      preview.warnings?.length ? /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "pl-import__warnings", children: preview.warnings.map((w, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "warning", size: 14 }),
        " ",
        w.message
      ] }, `${w.code}-${i}`)) }) : null,
      /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "pl-import__rows", "aria-label": t("Pilots in the pack"), children: visible.map(({ row, d }) => {
        const st = importMatchText(row, d.action, d.pilotName);
        const items = [
          ...row.match.pilotId ? [{ id: "match", label: row.match.pilotName ? t("Link to {name}", { name: row.match.pilotName }) : t("Link to matched pilot"), onSelect: () => setDecisions((x) => ({ ...x, [row.callsign]: { action: "link", pilotId: row.match.pilotId, pilotName: row.match.pilotName } })) }] : [],
          ...(row.suggestions ?? []).filter((s) => s.pilotId !== row.match.pilotId).slice(0, 4).map((s) => ({ id: `s-${s.pilotId}`, label: t("Link to {name}", { name: s.name }), onSelect: () => setDecisions((x) => ({ ...x, [row.callsign]: { action: "link", pilotId: s.pilotId, pilotName: s.name } })) })),
          { kind: "separator" },
          { id: "create", label: t("Create a new pilot"), icon: "plus", onSelect: () => setDecisions((x) => ({ ...x, [row.callsign]: { action: "create" } })) },
          { id: "skip", label: t("Skip this pilot"), icon: "minus", onSelect: () => setDecisions((x) => ({ ...x, [row.callsign]: { action: "skip" } })) }
        ];
        const flagged = st.tone === "warning";
        return /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: clsx("pl-improw", flagged && "is-flagged", d.action === "skip" && "is-skipped"), children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Avatar, { name: row.callsign, src: row.photoPreviewUrl, size: "md", decorative: true }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "pl-improw__names", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: row.callsign }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: [row.firstName, row.lastName].filter(Boolean).join(" ") || "—" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "pl-improw__group", children: [row.group, row.vtxChannel].filter(Boolean).join(" · ") || " " }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: clsx("pl-improw__match", `is-${st.tone}`), children: st.text }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Menu,
            {
              label: t("Change what happens to {name}", { name: row.callsign }),
              placement: "bottom-end",
              items,
              trigger: /* @__PURE__ */ jsxRuntimeExports.jsx(IconButton, { icon: "more", label: t("Change what happens to {name}", { name: row.callsign }), size: "sm" })
            }
          )
        ] }, row.callsign);
      }) }),
      hidden > 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "pl-more", onClick: () => setShowAll(true), children: sorted.slice(VISIBLE).every(({ row }) => row.match.kind === "exact" || row.match.kind === "external-id") ? t("+ {count} more · all matched to existing pilots", { count: hidden }) : t("+ {count} more", { count: hidden }) }) : null,
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pl-import__opts", children: optionRows.filter((o) => o.show).map((o) => /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pl-import__opt", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Switch, { label: o.label, checked: opts[o.key], onChange: (v) => setOpts((x) => ({ ...x, [o.key]: v })) }) }, o.key)) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pl-import__actions", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "secondary", size: "lg", onClick: discard, children: t("Cancel") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "primary", size: "lg", icon: "check", loading: commit.isPending, disabled: importing === 0, onClick: () => commit.mutate(preview), "data-testid": "import-commit", children: t("{count, plural, one {Import # pilot} other {Import # pilots}}", { count: importing }) })
      ] })
    ] });
  }
  function rank({ row, d }) {
    if (d.action === "link" && (row.match.kind === "fuzzy" || row.match.kind === "ambiguous")) return 0;
    if (d.action === "create") return 1;
    if (d.action === "skip") return 3;
    return 2;
  }
  const registered = (e) => e.capacity ? t("{count, plural, one {# pilot registered of {capacity}} other {# pilots registered of {capacity}}}", { count: e.registered, capacity: e.capacity }) : t("{count, plural, one {# pilot registered} other {# pilots registered}}", { count: e.registered });
  function AufpvSiteEvents({ context }) {
    const on = true;
    const platform = usePlatform(on);
    const linked = !!platform.data?.linked;
    const list = useQuery({
      queryKey: aufpvKeys.custom("all-club-events"),
      queryFn: () => api.get(`${PLATFORM}/all-club-events`),
      enabled: linked,
      staleTime: 3e4,
      retry: false
    });
    const cs = useClubSite();
    const siteDays = useSiteEvents(!!cs.data?.paired);
    const groups = onceAcrossSites(list.data?.clubs ?? [], siteDays.data ?? []).groups;
    const claims = reactExports.useMemo(() => {
      const out = [];
      for (const g of list.data?.clubs ?? []) for (const e of g.events) if (e.linkedEventId && !e.appEventId) out.push(e.linkedEventId);
      return out.sort();
    }, [list.data]);
    useReportClubSite("aufpv", platform.isPending ? void 0 : linked, claims);
    const acct = useAccount();
    const site = acct.data?.sites.find((x) => x.id === "aufpv");
    const local = reactExports.useMemo(() => new Set(context.localIds ?? []), [context.localIds]);
    const { setUp, importing, setImporting } = useSetUpClubEvent();
    const qc = useQueryClient();
    const navigate = useNavigate();
    if (!linked) {
      return /* @__PURE__ */ jsxRuntimeExports.jsx(ClubSiteBlock, { id: "aufpv", name: "AUFPV", note: signInGives(), children: site ? /* @__PURE__ */ jsxRuntimeExports.jsx(SiteSignIn, { site, compact: true, hideOtherWays: true }) : null });
    }
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      ClubSiteBlock,
      {
        id: "aufpv",
        name: "AUFPV",
        account: site?.signedIn ? /* @__PURE__ */ jsxRuntimeExports.jsx(SiteSignIn, { site, bar: true }) : void 0,
        who: site?.signedIn ? void 0 : t("Connected with a club key"),
        note: whatSyncs(),
        refreshing: list.isFetching,
        onRefresh: () => void list.refetch(),
        children: [
          site && !site.signedIn ? /* @__PURE__ */ jsxRuntimeExports.jsx(SiteSignIn, { site, compact: true, hideOtherWays: true }) : null,
          list.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { height: 56, announce: t("Loading events") }) : list.isError ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "ev-muted", role: "status", children: [
            ApiError.is(list.error) ? list.error.userMessage : t("Couldn’t get the clubs’ events"),
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "ev-club__retry", onClick: () => void list.refetch(), children: t("Try again") })
          ] }) : groups.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "ev-muted", children: t("No clubs connected yet.") }) : groups.map((g) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            ClubGroup,
            {
              name: g.club,
              address: g.site,
              live: g.live,
              count: g.events.length,
              error: g.error,
              onRetry: () => void list.refetch(),
              newEvent: newEventFor(AUFPV_DESTINATION, g.clubId, g.club, g.site),
              children: [
                importing && importing.club === g.clubId ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ev-club__import", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "ev-muted", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: importing.name }),
                    " ",
                    t("is set up. Check the pilots below, then press Import.")
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    ImportPanel,
                    {
                      eventId: importing.eventId,
                      autoFetch: true,
                      round1: importing.rounds === 0,
                      onClose: () => {
                        setImporting(null);
                        void qc.invalidateQueries();
                        navigate("/");
                      }
                    }
                  )
                ] }) : null,
                g.events.length ? /* @__PURE__ */ jsxRuntimeExports.jsx(ClubEventList, { label: t("Upcoming events from {club}", { club: g.club }), children: g.events.map((e) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                  ClubEventRow,
                  {
                    title: e.name,
                    start: e.start,
                    meta: [clubEventWhen(e), e.location, registered(e)].filter(Boolean).join(" · "),
                    here: e.linkedEventId && local.has(e.linkedEventId) ? e.linkedEventId : null,
                    action: /* @__PURE__ */ jsxRuntimeExports.jsx(
                      Button,
                      {
                        variant: "primary",
                        icon: "download",
                        loading: setUp.isPending && setUp.variables?.e.id === e.id && setUp.variables.club === g.clubId,
                        onClick: () => setUp.mutate({ e, club: g.clubId }),
                        children: t("Set up this event")
                      }
                    )
                  },
                  e.id
                )) }) : null,
                /* @__PURE__ */ jsxRuntimeExports.jsx(PastEvents, { site: "aufpv", clubKey: g.clubId, clubName: g.club })
              ]
            },
            g.clubId
          ))
        ]
      }
    );
  }
  function ClubEventsPanel() {
    const context = usePageContext();
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ev-clubs frp-embedded", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AufpvSiteEvents, { context }) });
  }
  function ImportPackDialog() {
    const init = useInit();
    const ctx = init.context;
    const { eventId: current2 } = useCurrentEvent();
    const eventId = typeof ctx.eventId === "string" && ctx.eventId ? ctx.eventId : current2;
    const autoFetch = ctx.autoFetch === true || new URLSearchParams(init.route.query).get("fetch") === "1";
    if (!eventId) {
      return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "frp-page--padded", children: /* @__PURE__ */ jsxRuntimeExports.jsx(EmptyState, { size: "sm", icon: "calendar", title: t("No event yet"), description: t("Create an event first — then check pilots in here on the day.") }) });
    }
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "frp-page--padded", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ImportPanel, { eventId, autoFetch, onClose: () => bridge().close() }) });
  }
  const eventKeys = createQueryKeys("events-feature");
  const timeoutMs = 2e4;
  const eventsApi = {
    get: (id) => api.get(`/events/${id}`, { timeoutMs })
  };
  function toDateInput(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function SendToAufpv({ context }) {
    const platform = usePlatform();
    const clubs = useClubs(!!platform.data?.linked);
    const list = clubs.data?.clubs ?? [];
    const [club, setClub] = reactExports.useState("");
    const chosen = club || list.find((c) => c.live)?.id || list[0]?.id || "";
    const matches = useQuery({
      queryKey: aufpvKeys.custom("send-matches", context.eventId, chosen),
      queryFn: () => api.get(`/events/${context.eventId}/send-to-site/aufpv`, { query: { club: chosen } }),
      enabled: !!chosen,
      retry: false
    });
    const [pick, setPick] = reactExports.useState(null);
    const ev = useQuery({ queryKey: eventKeys.detail(context.eventId), queryFn: () => eventsApi.get(context.eventId), staleTime: 6e4, retry: false });
    const day = ev.data?.end || ev.data?.start || "";
    const upcoming = !!day && toDateInput(new Date(day)) >= toDateInput(/* @__PURE__ */ new Date());
    const [openRegistration, setOpenRegistration] = reactExports.useState(true);
    const qc = useQueryClient();
    const toast = useToast();
    const send = useMutation({
      mutationFn: (siteEventId) => api.post(`/events/${context.eventId}/send-to-site/aufpv`, {
        club: chosen,
        siteEventId,
        ...siteEventId === 0 && upcoming && openRegistration ? { openRegistration: true } : {}
      }),
      onSuccess: (r2) => {
        void qc.invalidateQueries({ queryKey: aufpvKeys.all });
        toast({
          title: r2.created ? t("Created on AUFPV for {club}", { club: r2.clubName }) : t("Sent to {club} on AUFPV", { club: r2.clubName }),
          description: [
            t("Everything goes up now, and it stays in step from here."),
            r2.registrationNote ?? (r2.registration === "open" ? t("Pilots can register there now.") : "")
          ].filter(Boolean).join(" "),
          tone: r2.registrationNote ? "warning" : "success"
        });
        context.done?.();
      },
      onError: (e) => toast({ title: t("Couldn’t send it to AUFPV"), description: ApiError.is(e) ? e.userMessage : void 0, tone: "danger" })
    });
    if (!platform.data?.linked || list.length === 0) return null;
    const events = matches.data?.events ?? [];
    const suggested = events.find((e) => e.suggested);
    const current2 = pick ?? (suggested ? suggested.id : 0);
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "ev-send__site", "data-testid": "send-to-aufpv", "aria-label": "AUFPV", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "ev-send__name", children: "AUFPV" }),
      list.length > 1 ? /* @__PURE__ */ jsxRuntimeExports.jsx(Field, { label: t("Club"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        Select,
        {
          value: chosen,
          onValueChange: (v) => {
            setClub(v);
            setPick(null);
          },
          options: list.map((c) => ({ value: c.id, label: c.clubName }))
        }
      ) }) : /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "ev-send__muted", children: list[0].clubName }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("fieldset", { className: "ev-send__choices", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("legend", { className: "ev-send__legend", children: t("Which event is it there?") }),
        events.slice(0, 6).map((e) => /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "ev-send__choice", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "radio", name: "send-aufpv", checked: current2 === e.id, onChange: () => setPick(e.id) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
            e.title,
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ev-send__muted", children: e.date }),
            e.same ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ev-send__hint", children: [
              " · ",
              t("sent before")
            ] }) : e.suggested ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ev-send__hint", children: [
              " · ",
              t("likely this one")
            ] }) : null
          ] })
        ] }, e.id)),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "ev-send__choice", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "radio", name: "send-aufpv", checked: current2 === 0, onChange: () => setPick(0) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: t("Create it there") })
        ] }),
        current2 === 0 && upcoming ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ev-send__register", "data-testid": "send-aufpv-register", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Checkbox, { checked: openRegistration, onChange: setOpenRegistration, label: t("Pilots can register on the club’s website") }) }) : null
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "primary", loading: send.isPending, disabled: !chosen, onClick: () => send.mutate(current2), children: current2 ? t("Send to this event") : t("Create it and send") })
    ] });
  }
  function SendToPanel() {
    const ctx = usePageContext();
    const context = reactExports.useMemo(() => ({ ...ctx, done: () => bridge().close({ sent: true }) }), [ctx]);
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ev-send frp-embedded", children: /* @__PURE__ */ jsxRuntimeExports.jsx(SendToAufpv, { context }) });
  }
  function ago(iso, now = Date.now()) {
    if (!iso) return t("never");
    const at = Date.parse(iso);
    if (Number.isNaN(at)) return t("never");
    const s = Math.max(0, Math.round((now - at) / 1e3));
    if (s < 5) return t("just now");
    if (s < 60) return t("{s} s ago", { s });
    const m = Math.floor(s / 60);
    if (m < 60) return t("{m} min ago", { m });
    const h = Math.floor(m / 60);
    if (h < 48) return t("{h} h ago", { h });
    return t("{count, plural, one {# day ago} other {# days ago}}", { count: Math.floor(h / 24) });
  }
  function displayUrl(url) {
    return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  }
  function hostOf$1(url) {
    if (!url) return "";
    try {
      return new URL(url).host;
    } catch {
      return displayUrl(url);
    }
  }
  const STATE_TONE = { linked: "success", syncing: "accent", offline: "warning", error: "danger", unlinked: "neutral" };
  function stateTone(state) {
    return STATE_TONE[state] ?? "neutral";
  }
  const STATE_LABEL = {
    linked: msg("Linked"),
    syncing: msg("Sending"),
    offline: msg("Offline"),
    error: msg("Needs sign-in"),
    unlinked: msg("Not linked")
  };
  function stateLabel(state) {
    const label = STATE_LABEL[state];
    return label ? tVar(label) : state;
  }
  function platformLine(p, now = Date.now()) {
    const st = p.status;
    const site = hostOf$1(p.account?.siteUrl);
    switch (st.state) {
      case "unlinked":
        return p.websiteAvailable ? t("Not connected · your club website has AUFPV: press Connect to use it") : t("Not connected · one button to connect your club");
      case "error":
        return t("AUFPV refused this computer’s laptop key · sign in again");
      case "offline":
        return t("{count, plural, one {Offline · # update waits for the connection} other {Offline · # updates wait for the connection}}", { count: st.queueLength });
      case "syncing":
        return t("{count, plural, one {Linked · sending # update} other {Linked · sending # updates}}", { count: st.queueLength });
      default:
        if (!p.enabled) return t("Linked · publishing paused");
        if (p.websitePushes) return t("Sent via your club website: this laptop sends nothing to AUFPV for this meeting");
        if (p.via === "club-website") return st.lastSyncAt ? t("Linked through your club website · live on {site} · synced {ago}", { site, ago: ago(st.lastSyncAt, now) }) : t("Linked through your club website · live on {site}", { site });
        return st.lastSyncAt ? t("Linked · live on {site} · synced {ago}", { site, ago: ago(st.lastSyncAt, now) }) : t("Linked · live on {site}", { site });
    }
  }
  function formatBytes(n) {
    if (!n) return "—";
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10 * 1024 ? 1 : 0)} KB`;
    return `${(n / 1024 / 1024).toFixed(1)} MB`;
  }
  const KIND_LABEL = {
    snapshot: msg("Meeting"),
    partial: msg("Live heat"),
    results: msg("Results"),
    media: msg("Media"),
    clip: msg("Clip"),
    "lap-correction-ack": msg("Lap correction reply"),
    "meeting-setup": msg("Meeting setup"),
    "watch-links": msg("Video links")
  };
  function kindLabel(k) {
    const label = KIND_LABEL[k];
    return label ? tVar(label) : k;
  }
  function queueBadge(it) {
    switch (it.status) {
      case "sent":
        return { label: it.unchanged ? t("Up to date") : t("Sent"), tone: "success" };
      case "sending":
        return { label: t("Sending"), tone: "accent" };
      case "failed":
        return { label: t("Failed"), tone: "danger" };
      default:
        if (it.waiting) return { label: t("Later"), tone: "neutral" };
        return it.lastError ? { label: t("Retrying"), tone: "warning" } : { label: t("Waiting"), tone: "neutral" };
    }
  }
  function summarizeQueue(items) {
    const out = { waiting: 0, failed: 0, sent: 0 };
    for (const it of items) {
      if (it.status === "pending" && it.waiting) continue;
      if (it.status === "pending" || it.status === "sending") {
        out.waiting++;
        if (it.nextAttemptAt && (!out.nextRetryAt || it.nextAttemptAt < out.nextRetryAt)) out.nextRetryAt = it.nextAttemptAt;
      } else if (it.status === "failed") out.failed++;
      else if (it.status === "sent") {
        out.sent++;
        const when = it.sentAt ?? it.updatedAt ?? it.createdAt;
        const last = out.lastSent ? out.lastSent.sentAt ?? out.lastSent.updatedAt ?? out.lastSent.createdAt : "";
        if (!out.lastSent || when > last) out.lastSent = it;
      }
    }
    return out;
  }
  const CORR_TONE = { pending: "warning", applied: "success", rejected: "neutral", failed: "danger" };
  function correctionTone(s) {
    return CORR_TONE[s] ?? "neutral";
  }
  function correctionSummary(c) {
    if (c.summary) return c.summary;
    const remove = c.invalidate.length;
    const add = c.add.length;
    if (remove && add) {
      return t("Remove {remove, plural, one {# false crossing} other {# false crossings}} and add {add, plural, one {# missed lap} other {# missed laps}}", { remove, add });
    }
    if (remove) return t("Remove {count, plural, one {# false crossing} other {# false crossings}}", { count: remove });
    if (add) return t("Add {count, plural, one {# missed lap} other {# missed laps}}", { count: add });
    return t("No change");
  }
  function parsePaste(text) {
    const raw = text.trim();
    if (!raw) return { ok: false, error: t("Paste the round you copied from the AUFPV bracket page.") };
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return { ok: false, error: t("That isn’t the JSON from AUFPV. Use the ⧉ copy button on the bracket round, then paste here.") };
    }
    const races = Array.isArray(data) ? data : isObj(data) && Array.isArray(data.races) ? data.races : null;
    if (!races) return { ok: false, error: t("Expected a list of heats from the AUFPV bracket.") };
    if (races.length === 0) return { ok: false, error: t("That round has no heats yet.") };
    const out = [];
    let pilots = 0;
    for (const [i, r2] of races.entries()) {
      if (!isObj(r2) || !Array.isArray(r2.pilots)) return { ok: false, error: t("Heat {n} has no pilot list.", { n: i + 1 }) };
      const ps = [];
      for (const p of r2.pilots) {
        if (!isObj(p) || typeof p.name !== "string") return { ok: false, error: t("Heat {n} has a seat without a name.", { n: i + 1 }) };
        const seat = { name: p.name };
        if (typeof p.externalPilotId === "number") seat.externalPilotId = p.externalPilotId;
        if (typeof p.channel === "string" && p.channel) seat.channel = p.channel;
        if (p.name.trim()) pilots++;
        ps.push(seat);
      }
      if (!ps.some((p) => p.name.trim())) return { ok: false, error: t("Heat {n} has no pilots yet.", { n: i + 1 }) };
      const race = { pilots: ps };
      if (typeof r2.externalRaceId === "number") race.externalRaceId = r2.externalRaceId;
      out.push(race);
    }
    return { ok: true, races: out, heats: out.length, pilots };
  }
  function isObj(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v);
  }
  const MATCH_LABEL = {
    exact: { label: msg("On file"), tone: "success" },
    alias: { label: msg("On file"), tone: "success" },
    "external-id": { label: msg("Linked to AUFPV"), tone: "success" },
    fuzzy: { label: msg("Close match"), tone: "warning" },
    ambiguous: { label: msg("Check match"), tone: "warning" },
    none: { label: msg("New pilot"), tone: "info" }
  };
  function matchBadge(kind) {
    const m = MATCH_LABEL[kind];
    return m ? { ...m, label: tVar(m.label) } : { label: kind, tone: "neutral" };
  }
  const meetingKeys = {
    list: aufpvKeys.custom("meeting-setups"),
    state: (eventId) => aufpvKeys.custom("meeting-sync", eventId)
  };
  function useMeetingSetups(enabled) {
    return useQuery({
      queryKey: meetingKeys.list,
      queryFn: () => api.get(`${PLATFORM}/meeting-setups`),
      enabled,
      staleTime: 3e4
    });
  }
  function useMeetingSync(eventId) {
    return useQuery({
      queryKey: meetingKeys.state(eventId),
      queryFn: async () => {
        try {
          return await api.get(`/events/${eventId}/meeting-sync`);
        } catch (e) {
          if (ApiError.is(e) && e.status === 404) return null;
          throw e;
        }
      },
      enabled: !!eventId
    });
  }
  function useMeetingSyncLive() {
    const qc = useQueryClient();
    useLive(["sync.meeting-setup"], () => {
      void qc.invalidateQueries({ queryKey: aufpvKeys.custom("meeting-sync") });
      void qc.invalidateQueries({ queryKey: meetingKeys.list });
    });
  }
  function pickMeeting(list, chosen) {
    if (!list) return void 0;
    const by = (id) => id == null ? void 0 : list.meetings.find((m) => m.remoteEventId === id);
    return by(chosen) ?? by(list.suggested) ?? by(list.activeRemoteEventId) ?? list.meetings.find((m) => m.current) ?? (list.meetings.length === 1 ? list.meetings[0] : void 0);
  }
  function needsMeetingChoice(list, picked) {
    return !!list && !!picked && list.activeRemoteEventId != null && list.activeRemoteEventId !== picked.remoteEventId && !picked.eventId;
  }
  function meetingLabel(m) {
    return m.current ? t("{name} (current)", { name: m.name }) : m.name;
  }
  function changesLabel(n) {
    return t("{count, plural, one {# change from AUFPV} other {# changes from AUFPV}}", { count: n });
  }
  function matchLabel(m) {
    switch (m) {
      case "platform-id":
        return { label: t("On file"), tone: "success" };
      case "callsign":
        return { label: t("Same callsign"), tone: "success" };
      case "close":
        return { label: t("Close match"), tone: "warning" };
      case "ambiguous":
        return { label: t("Check"), tone: "warning" };
      default:
        return { label: t("New"), tone: "info" };
    }
  }
  function meetingWhen(m, today) {
    if (!m.date) return "upcoming";
    const end = m.endDate || m.date;
    if (end < today) return "past";
    if (m.date <= today) return "today";
    return "upcoming";
  }
  function todayISO(d = /* @__PURE__ */ new Date()) {
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
  function filterMeetings(list, q) {
    const today = q.today ?? todayISO();
    const words = (q.search ?? "").toLowerCase().split(/\s+/).filter(Boolean);
    const out = list.filter((m) => {
      const hay = `${m.name} ${m.club ?? ""} ${m.venue ?? ""}`.toLowerCase();
      if (words.some((w) => !hay.includes(w))) return false;
      const end = m.endDate || m.date || "";
      if (q.from && end && end < q.from) return false;
      if (q.to && m.date && m.date > q.to) return false;
      const when = meetingWhen(m, today);
      switch (q.filter ?? "upcoming") {
        case "upcoming":
          return when !== "past" || m.current;
        case "past":
          return when === "past";
        case "synced":
          return !!m.eventId;
      }
      return true;
    });
    return out.sort((a, b) => {
      const pa = meetingWhen(a, today) === "past";
      const pb = meetingWhen(b, today) === "past";
      if (pa !== pb) return pa ? 1 : -1;
      const da = a.date ?? "9999";
      const db = b.date ?? "9999";
      return pa ? db.localeCompare(da) : da.localeCompare(db);
    });
  }
  function meetingDates(m) {
    if (!m.date) return t("No date yet");
    const fmt = (s, o) => (/* @__PURE__ */ new Date(`${s}T12:00:00`)).toLocaleDateString("en-AU", o);
    if (!m.endDate || m.endDate === m.date) return fmt(m.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    return `${fmt(m.date, { day: "numeric", month: "short" })} – ${fmt(m.endDate, { day: "numeric", month: "short", year: "numeric" })}`;
  }
  const errorText$1 = (e) => ApiError.is(e) ? e.userMessage : String(e);
  function MeetingSync({ headingLevel = 3 }) {
    useMeetingSyncLive();
    const platform = usePlatform();
    const { eventId } = useCurrentEvent();
    const state = useMeetingSync(eventId);
    const [choosing, setChoosing] = reactExports.useState(false);
    const [ready, setReady] = reactExports.useState(null);
    const linked = !!platform.data?.linked;
    const setups = useMeetingSetups(linked);
    if (linked && setups.data?.unsupported && !state.data && !ready) return null;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { as: "section", id: "meeting-sync", "aria-labelledby": "aufpv-meeting-sync-title", className: "aufpv-card", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        CardHeader,
        {
          id: "aufpv-meeting-sync-title",
          headingLevel,
          title: t("Sync meeting from AUFPV"),
          subtitle: t("Set the meeting up once on AUFPV — pilots, classes and time-trial rounds with seated heats — then sync it here and race.")
        }
      ),
      platform.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { height: 64, announce: t("Loading") }) : !linked ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        EmptyState,
        {
          size: "sm",
          icon: "link",
          title: t("Connect AUFPV first"),
          description: t("Press “Connect AUFPV” under Publish online, then come back to pick your meeting."),
          actions: /* @__PURE__ */ jsxRuntimeExports.jsx(ButtonLink, { to: "/settings/website", variant: "secondary", children: t("Sign in") })
        }
      ) : ready ? /* @__PURE__ */ jsxRuntimeExports.jsx(ReadyView, { state: ready, onClose: () => setReady(null) }) : state.data && !choosing ? /* @__PURE__ */ jsxRuntimeExports.jsx(SyncedView, { state: state.data, onChooseAnother: () => setChoosing(true) }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
        PickView,
        {
          onSynced: (st) => {
            setReady(st);
            setChoosing(false);
          },
          onCancel: state.data ? () => setChoosing(false) : void 0
        }
      )
    ] });
  }
  function PickView({ onSynced, onCancel }) {
    const list = useMeetingSetups(true);
    const qc = useQueryClient();
    const toast = useToast();
    const { setEventId } = useCurrentEvent();
    const [chosen, setChosen] = reactExports.useState(null);
    const [showList, setShowList] = reactExports.useState(!!onCancel);
    const [preview, setPreview] = reactExports.useState(null);
    const picked = pickMeeting(list.data, chosen);
    const ask = needsMeetingChoice(list.data, picked);
    const previewM = useMutation({
      mutationFn: (id) => api.post(`${PLATFORM}/meeting-setups/${id}/preview`, {}),
      onSuccess: setPreview,
      onError: (e) => toast({
        title: t("Couldn’t read that meeting"),
        description: errorText$1(e),
        tone: "danger"
      })
    });
    const sync = useMutation({
      mutationFn: (id) => api.post(`${PLATFORM}/meeting-setups/${id}/apply`, {}, { idempotencyKey: true }),
      onSuccess: (st) => {
        setPreview(null);
        onSynced(st);
        setEventId(st.eventId);
        void qc.invalidateQueries();
      },
      onError: (e) => toast({
        title: t("The sync didn’t finish"),
        description: t("{error} Sync again to carry on from where it stopped.", { error: errorText$1(e) }),
        tone: "danger"
      })
    });
    if (list.isPending) return /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { height: 72, announce: t("Loading AUFPV meetings") });
    if (list.isError)
      return /* @__PURE__ */ jsxRuntimeExports.jsx(
        EmptyState,
        {
          size: "sm",
          tone: "danger",
          icon: "warning",
          title: t("Couldn’t reach AUFPV"),
          description: errorText$1(list.error),
          actions: /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { onClick: () => void list.refetch(), children: t("Try again") })
        }
      );
    if (!picked && !(list.data?.meetings.length ?? 0))
      return /* @__PURE__ */ jsxRuntimeExports.jsx(
        EmptyState,
        {
          size: "sm",
          icon: "calendar",
          title: t("No meetings on AUFPV yet"),
          description: t("Set the meeting up on your club’s AUFPV page (Drone Dashboard → Meeting setup), then come back.")
        }
      );
    const meetings = list.data?.meetings ?? [];
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-sync", children: [
      picked && !showList ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "aufpv-sync__pick", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-muted", children: t("Sync AUFPV meeting:") }),
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: meetingLabel(picked) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-muted", children: [
          " · ",
          meetingDates(picked),
          picked.venue ? ` · ${picked.venue}` : "",
          " · ",
          t("{count, plural, one {# pilot} other {# pilots}}", { count: picked.entrants ?? 0 }),
          " · ",
          t("{count, plural, one {# round} other {# rounds}}", { count: picked.rounds ?? 0 })
        ] }),
        " ",
        meetings.length > 1 ? /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "aufpv-inline-link", onClick: () => setShowList(true), children: t("Choose another meeting") }) : null
      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
        MeetingPicker,
        {
          meetings,
          picked,
          onPick: (id) => {
            setChosen(id);
            setPreview(null);
            setShowList(false);
          }
        }
      ),
      picked && ask ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-sync__note", role: "note", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "info", size: "1em" }),
        " ",
        t("The open event “{event}” is synced with “{remote}”. Syncing “{name}” makes its own event — two meetings are never mixed.", {
          event: list.data?.activeEventName,
          remote: list.data?.activeRemoteName,
          name: picked.name
        }),
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "aufpv-inline-link", onClick: () => setChosen(list.data?.activeRemoteEventId ?? null), children: t("Use “{name}” instead", { name: list.data?.activeRemoteName }) })
      ] }) : null,
      preview ? /* @__PURE__ */ jsxRuntimeExports.jsx(PreviewView$1, { preview }) : null,
      picked ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-sync__actions", children: [
        onCancel ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "plain", onClick: onCancel, children: t("Cancel") }) : null,
        !preview ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "secondary", onClick: () => previewM.mutate(picked.remoteEventId), loading: previewM.isPending, children: t("Preview") }) : null,
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "primary", icon: "download", onClick: () => sync.mutate(picked.remoteEventId), loading: sync.isPending, children: picked.eventId ? t("Sync again") : ask ? t("Sync “{name}” as a new event", { name: picked.name }) : t("Sync") })
      ] }) : null
    ] });
  }
  const filters = () => [
    { value: "upcoming", label: t("Upcoming") },
    { value: "past", label: t("Past") },
    { value: "synced", label: t("Synced") },
    { value: "all", label: t("All") }
  ];
  function MeetingPicker({
    meetings,
    picked,
    onPick
  }) {
    const [search, setSearch] = reactExports.useState("");
    const [from, setFrom] = reactExports.useState("");
    const [to, setTo] = reactExports.useState("");
    const [filter, setFilter] = reactExports.useState("upcoming");
    const today = todayISO();
    const shown = reactExports.useMemo(() => filterMeetings(meetings, { search, from, to, filter, today }), [meetings, search, from, to, filter, today]);
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-picker", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-picker__filters", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Field, { label: t("Find a meeting"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(TextInput, { icon: "search", value: search, onChange: (e) => setSearch(e.target.value), placeholder: t("Name, club or venue"), type: "search" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Field, { label: t("From"), optional: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(TextInput, { type: "date", value: from, onChange: (e) => setFrom(e.target.value) }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Field, { label: t("To"), optional: true, children: /* @__PURE__ */ jsxRuntimeExports.jsx(TextInput, { type: "date", value: to, onChange: (e) => setTo(e.target.value) }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(SegmentedControl, { label: t("Which meetings"), size: "sm", options: filters(), value: filter, onChange: setFilter }),
      shown.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "aufpv-muted aufpv-picker__none", children: [
        t("No meetings match."),
        " ",
        filter !== "all" ? /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "aufpv-inline-link", onClick: () => setFilter("all"), children: t("Show all meetings") }) : null
      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "aufpv-picker__list", role: "radiogroup", "aria-label": t("AUFPV meetings"), children: shown.map((m) => {
        const when = meetingWhen(m, today);
        const sel = picked?.remoteEventId === m.remoteEventId;
        return /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            role: "radio",
            "aria-checked": sel,
            className: `aufpv-picker__item${sel ? " is-selected" : ""}`,
            onClick: () => onPick(m.remoteEventId),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-picker__name", children: [
                m.name,
                m.current ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { size: "sm", tone: "accent", children: t("Current") }) : null,
                when === "today" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { size: "sm", tone: "live", children: t("Today") }) : when === "past" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { size: "sm", tone: "neutral", children: t("Past") }) : null
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-picker__meta", children: [
                meetingDates(m),
                m.club ? ` · ${m.club}` : "",
                m.venue ? ` · ${m.venue}` : ""
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-picker__meta", children: [
                t("{count, plural, one {# pilot} other {# pilots}}", { count: m.entrants ?? 0 }),
                " · ",
                t("{count, plural, one {# round} other {# rounds}}", { count: m.rounds ?? 0 }),
                m.eventId ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-picker__synced", children: [
                  " · ",
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "link", size: "1em" }),
                  " ",
                  m.eventName ? t("synced with {name}", { name: m.eventName }) : t("synced with an event")
                ] }) : null
              ] })
            ]
          }
        ) }, m.remoteEventId);
      }) })
    ] });
  }
  function PreviewView$1({ preview }) {
    const c = preview.counts ?? {};
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-preview", "aria-label": t("What the sync does"), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "aufpv-preview__summary", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "accent", children: preview.linked || preview.eventId ? t("Into “{name}”", { name: preview.eventName }) : t("New event “{name}”", { name: preview.eventName }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "success", children: t("{count, plural, one {# pilot} other {# pilots}}", { count: (c.pilots ?? 0) - (c.scratched ?? 0) }) }),
        c.byPlatformId || c.byCallsign ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "neutral", children: t("{count, plural, one {# already on file} other {# already on file}}", { count: (c.byPlatformId ?? 0) + (c.byCallsign ?? 0) }) }) : null,
        c.new ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "info", children: t("{count, plural, one {# new pilot} other {# new pilots}}", { count: c.new }) }) : null,
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "neutral", children: t("{count, plural, one {# class} other {# classes}}", { count: preview.classes.length }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "neutral", children: t("{count, plural, one {# round} other {# rounds}}", { count: c.rounds ?? 0 }) })
      ] }),
      preview.changes?.length ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChangeList, { changes: preview.changes, label: t("What changes") }) : null,
      preview.warnings?.length ? /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "aufpv-warnings", "aria-label": t("Things to check"), children: preview.warnings.map((w, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "warning", size: "1em" }),
        " ",
        w
      ] }, i)) }) : null,
      /* @__PURE__ */ jsxRuntimeExports.jsx("ol", { className: "aufpv-sync__rounds", "aria-label": t("Rounds"), children: preview.rounds.map((r2, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: r2.name }),
        r2.class ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-muted", children: [
          " · ",
          r2.class
        ] }) : null,
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-muted aufpv-small", children: [
          " — ",
          r2.summary
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-sync__meta", children: [
          t("{count, plural, one {# round} other {# rounds}}", { count: r2.creates > 1 ? r2.creates : 1 }),
          " · ",
          r2.heats
        ] }),
        r2.heatList?.length ? /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "aufpv-sync__heats", "aria-label": t("{name} heats", { name: r2.name }), children: r2.heatList.map((h) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-sync__heat-name", children: h.name }),
          h.seats.map((s, j) => /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-seat", children: [
            s.pilot,
            s.channel ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-muted", children: [
              " · ",
              s.channel
            ] }) : null,
            s.frequencyMHz ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-muted", children: [
              " · ",
              s.frequencyMHz,
              " MHz"
            ] }) : null
          ] }, j))
        ] }, h.name)) }) : null
      ] }, i)) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("details", { className: "aufpv-sync__pilots", open: preview.pilots.length <= 12, children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("summary", { children: t("Pilots ({count})", { count: preview.pilots.length }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("table", { className: "aufpv-pilots", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("thead", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("th", { scope: "col", children: t("Pilot") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("th", { scope: "col", children: t("Class") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("th", { scope: "col", children: t("Video") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("th", { scope: "col", children: t("Channel") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("th", { scope: "col", children: t("Here") })
          ] }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { children: preview.pilots.map((p) => {
            const b = matchLabel(p.match);
            return /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { className: p.scratched ? "is-scratched" : void 0, children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { children: p.callsign }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "aufpv-muted", children: p.class ?? "—" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { children: p.video ?? "—" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { children: p.channel ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                p.channel,
                p.band || p.frequencyMHz ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-muted aufpv-small", children: [
                  " ",
                  [p.band, p.frequencyMHz ? `${p.frequencyMHz} MHz` : ""].filter(Boolean).join(" · ")
                ] }) : null
              ] }) : "—" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { children: p.scratched ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { size: "sm", tone: "neutral", children: t("Scratched") }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { size: "sm", tone: b.tone, children: [
                b.label,
                p.pilotName && p.pilotName !== p.callsign ? ` · ${p.pilotName}` : ""
              ] }) })
            ] }, p.callsign);
          }) })
        ] })
      ] })
    ] });
  }
  function ReadyView({ state, onClose }) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-ready", role: "status", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "check-circle", className: "aufpv-ready__icon" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "aufpv-ready__title", children: state.ready.summary }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "aufpv-muted", children: [
          t("“{name}” is synced", { name: state.remoteName }),
          state.ready.firstRace ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            " · ",
            t("next up: {race}", { race: state.ready.firstRace })
          ] }) : null
        ] }),
        state.skipped?.length ? /* @__PURE__ */ jsxRuntimeExports.jsx(SkippedList, { notes: state.skipped }) : null
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-ready__actions", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(ButtonLink, { to: "/", variant: "primary", iconEnd: "chevron-right", children: t("Go to race day") }),
        onClose ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "plain", onClick: onClose, children: t("Done") }) : null
      ] })
    ] });
  }
  function SkippedList({ notes }) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "aufpv-warnings", "aria-label": t("Left as it is"), children: notes.map((n, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "info", size: "1em" }),
      " ",
      n
    ] }, i)) });
  }
  function ChangeList({ changes, label }) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "aufpv-sync__changes", "aria-label": label, children: changes.map((c, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: c.skipped ? "is-skipped" : void 0, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: c.description }),
      c.skipped ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { size: "sm", tone: "warning", children: t("Stays as it is") }) : null,
      c.reason ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-muted aufpv-small", children: c.reason }) : null
    ] }, i)) });
  }
  function SyncedView({ state, onChooseAnother }) {
    const qc = useQueryClient();
    const toast = useToast();
    const confirm = useConfirm();
    const [review, setReview] = reactExports.useState(false);
    const base = `/events/${state.eventId}/meeting-sync`;
    const refresh = () => void qc.invalidateQueries();
    const fail = (title) => (e) => toast({ title, description: errorText$1(e), tone: "danger" });
    const apply = useMutation({
      mutationFn: () => api.post(`${base}/apply`, {
        version: state.incoming?.version
      }),
      onSuccess: () => {
        setReview(false);
        toast({ title: t("Changes from AUFPV applied"), tone: "success" });
        refresh();
      },
      onError: fail(t("Couldn’t apply the changes"))
    });
    const check = useMutation({
      mutationFn: () => api.post(`${base}/check`, {}),
      onSuccess: refresh,
      onError: fail(t("Couldn’t reach AUFPV"))
    });
    const resync = useMutation({
      mutationFn: () => api.post(`${PLATFORM}/meeting-setups/${state.remoteEventId}/apply`, {}, { idempotencyKey: true }),
      onSuccess: refresh,
      onError: fail(t("The sync didn’t finish"))
    });
    const resolve = useMutation({
      mutationFn: (keep) => api.post(`${base}/resolve`, { keep }),
      onSuccess: refresh,
      onError: fail(t("Couldn’t settle it"))
    });
    const stop = async () => {
      const ok = await confirm({
        title: t("Stop syncing this meeting?"),
        description: t("Nothing here is deleted. Changes no longer go to or come from AUFPV until you sync it again."),
        confirmLabel: t("Stop syncing"),
        destructive: true
      });
      if (!ok) return;
      try {
        await api.del(base);
        refresh();
      } catch (e) {
        fail(t("Couldn’t stop syncing"))(e);
      }
    };
    const incoming = state.incoming;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-sync", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-sync__head", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "aufpv-sync__pick", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "link", size: "1em" }),
            " ",
            tr("Synced with <b>{name}</b>", { b: (c) => /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: c }), name: state.remoteName }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-muted", children: [
              " · ",
              t("AUFPV version {version}", { version: state.version })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "aufpv-muted aufpv-small", children: [
            state.ready.summary,
            state.checkedAt ? ` · ${t("checked {ago}", { ago: ago(state.checkedAt) })}` : ""
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-sync__actions", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "plain", icon: "refresh", onClick: () => check.mutate(), loading: check.isPending, children: t("Check now") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "secondary", onClick: () => resync.mutate(), loading: resync.isPending, children: t("Sync again") })
        ] })
      ] }),
      state.applying ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-sync__note is-warning", role: "alert", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "warning", size: "1em" }),
        " ",
        t("The last sync was cut off part-way. Sync again to finish it — nothing is doubled up.")
      ] }) : null,
      state.conflict ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-sync__conflict", role: "alert", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "warning", size: "1em" }),
          " ",
          state.conflict.message
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-sync__actions", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "secondary", onClick: () => resolve.mutate("aufpv"), loading: resolve.isPending && resolve.variables === "aufpv", children: t("Use AUFPV’s version") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "primary", onClick: () => resolve.mutate("mine"), loading: resolve.isPending && resolve.variables === "mine", children: t("Keep mine") })
        ] })
      ] }) : null,
      incoming && incoming.changes.length ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-sync__incoming", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "accent", children: changesLabel(incoming.changes.length) }),
          incoming.updatedBy ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-muted aufpv-small", children: [
            " ",
            t("by {name}", { name: incoming.updatedBy })
          ] }) : null,
          " ",
          !review ? /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "aufpv-inline-link", onClick: () => setReview(true), children: t("Review & apply") }) : null
        ] }),
        review ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(ChangeList, { changes: incoming.changes, label: t("Changes from AUFPV") }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-sync__actions", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "plain", onClick: () => setReview(false), children: t("Later") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "primary", icon: "check", onClick: () => apply.mutate(), loading: apply.isPending, children: t("{count, plural, one {Apply change} other {Apply changes}}", { count: incoming.changes.length }) })
          ] })
        ] }) : null
      ] }) : null,
      state.pendingChanges.length ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-sync__pending", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "aufpv-muted aufpv-small", children: t("{count, plural, one {# change} other {# changes}} from the field going up to AUFPV (sent when there’s internet)", { count: state.pendingChanges.length }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(ChangeList, { changes: state.pendingChanges, label: t("Changes from the field") })
      ] }) : null,
      state.lastError ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "aufpv-error", role: "alert", children: state.lastError }) : null,
      state.skipped?.length ? /* @__PURE__ */ jsxRuntimeExports.jsx(SkippedList, { notes: state.skipped }) : null,
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "aufpv-sync__footer", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "aufpv-inline-link", onClick: onChooseAnother, children: t("Choose another meeting") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", children: " · " }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "aufpv-inline-link", onClick: () => void stop(), children: t("Stop syncing") })
      ] })
    ] });
  }
  function useNow(ms = 1e3) {
    const [now, setNow] = reactExports.useState(() => Date.now());
    reactExports.useEffect(() => {
      const timer = window.setInterval(() => setNow(Date.now()), ms);
      return () => window.clearInterval(timer);
    }, [ms]);
    return now;
  }
  function ExternalButton({ href, variant, icon, iconEnd, children }) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("a", { className: `ui-button ui-button--${variant} ui-button--md`, href, target: "_blank", rel: "noreferrer", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "ui-button__content", children: [
      icon ? /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: icon, className: "ui-button__icon" }) : null,
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ui-button__label", children }),
      iconEnd ? /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: iconEnd, className: "ui-button__icon" }) : null
    ] }) });
  }
  function PublishOnline() {
    const p = usePlatform();
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "aufpv-section", "aria-labelledby": "aufpv-online-title", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-section__head", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "aufpv-h2", id: "aufpv-online-title", children: t("Publish online") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "aufpv-muted", children: t("Laps, results, brackets and video links queue up offline and send in order when the connection returns.") })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { padding: "none", className: "aufpv-links", children: [
        p.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-link", "aria-busy": "true", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { variant: "circle", width: 10, height: 10 }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-link__text", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { variant: "text", width: "30%" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { variant: "text", width: "60%" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { width: "9rem", height: "2.5rem" })
        ] }) : p.isError ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          EmptyState,
          {
            size: "sm",
            icon: "cloud",
            tone: "danger",
            title: t("Couldn’t load the AUFPV link"),
            description: ApiError.is(p.error) ? p.error.userMessage : void 0,
            actions: /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "secondary", icon: "refresh", onClick: () => void p.refetch(), children: t("Try again") })
          }
        ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(AufpvRow, { platform: p.data }),
          !p.data.linked && !p.data.websiteAvailable ? /* @__PURE__ */ jsxRuntimeExports.jsx(AufpvKeyRow, {}) : null
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(ServerModeRow, {})
      ] }),
      p.data?.linked ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(SyncCard, { platform: p.data }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(MeetingCard, {})
      ] }) : null
    ] });
  }
  function AufpvRow({ platform }) {
    const qc = useQueryClient();
    const toast = useToast();
    const confirm = useConfirm();
    const now = useNow();
    const [started, setStarted] = reactExports.useState(null);
    const [blocked, setBlocked] = reactExports.useState(false);
    const refresh = () => {
      void qc.invalidateQueries({ queryKey: aufpvKeys.all });
    };
    const start2 = useMutation({
      mutationFn: () => api.post(`${PLATFORM}/link`, void 0, { idempotencyKey: true }),
      onSuccess: () => refresh()
    });
    const unlink = useMutation({
      mutationFn: () => api.del(`${PLATFORM}/link`),
      onSuccess: () => {
        setStarted(null);
        toast({ title: t("Unlinked from AUFPV"), description: t("Everything still works here. Your club admin can revoke this computer’s key on AUFPV.") });
        refresh();
      },
      onError: (e) => toast({ title: t("Couldn’t unlink"), description: ApiError.is(e) ? e.userMessage : void 0, tone: "danger" })
    });
    reactExports.useEffect(() => {
      if (platform.linked && started) {
        setStarted(null);
        toast({ title: t("Linked to {club}", { club: platform.account?.clubName ?? "AUFPV" }), description: t("Results now publish to your club page."), tone: "success" });
      }
    }, [platform.linked, platform.account?.clubName, started, toast]);
    const signIn = () => {
      const win = platform.websiteAvailable ? null : window.open("", "_blank");
      setBlocked(false);
      start2.mutate(void 0, {
        onSuccess: (s) => {
          if (s.linked) {
            win?.close();
            toast({ title: t("Connected to AUFPV"), description: t("Through your club website: nothing else to set up on this laptop."), tone: "success" });
            return;
          }
          if (!win) {
            setStarted(s);
            setBlocked(true);
            return;
          }
          setStarted(s);
          if (win && !win.closed) win.location.href = s.authorizeUrl;
          else setBlocked(true);
        },
        onError: (e) => {
          win?.close();
          toast({ title: t("Couldn’t start AUFPV sign-in"), description: ApiError.is(e) ? e.userMessage : void 0, tone: "danger" });
        }
      });
    };
    const st = platform.status;
    const waiting2 = !platform.linked && (started !== null || start2.isPending);
    const name = platform.linked && platform.account?.clubName ? t("AUFPV · {club}", { club: platform.account.clubName }) : "AUFPV";
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-link", "data-testid": "aufpv-row", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `aufpv-status-dot aufpv-status-dot--${st.state}`, "aria-hidden": "true" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-link__text", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-link__name", children: [
          name,
          /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: stateTone(st.state), size: "sm", dot: true, children: stateLabel(st.state) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-muted aufpv-link__sub", "aria-live": "polite", children: waiting2 ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Spinner, { size: 14, label: null }),
          " ",
          t("Finish signing in and choose your club in the other tab…")
        ] }) : platformLine(platform, now) }),
        blocked && started ? /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { className: "aufpv-inline-link", href: started.authorizeUrl, target: "_blank", rel: "noreferrer", children: [
          t("Your browser blocked the new tab — open AUFPV sign-in"),
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "external", size: "0.9em" })
        ] }) : null
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "aufpv-link__actions", children: platform.linked ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        platform.account?.siteUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalButton, { href: platform.account.siteUrl, variant: "plain", icon: "external", children: hostOf$1(platform.account.siteUrl) }) : null,
        /* @__PURE__ */ jsxRuntimeExports.jsx(ButtonLink, { to: "/settings/website#aufpv-clubs", variant: "secondary", children: (platform.clubs ?? 0) > 1 ? t("Your {count} clubs", { count: platform.clubs ?? 0 }) : t("Add a club") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Button,
          {
            variant: "secondary",
            loading: unlink.isPending,
            onClick: () => void confirm({
              title: t("Unlink from AUFPV?"),
              description: platform.via === "club-website" ? t("This laptop stops using your club website’s AUFPV connection. The website keeps it. Press Connect AUFPV to use it again.") : (platform.clubs ?? 0) > 1 ? t("This computer forgets the laptop keys of all {count} clubs and stops publishing. Unsent updates are dropped. Nothing on this computer is deleted. To drop one club, use Your AUFPV clubs.", {
                count: platform.clubs ?? 0
              }) : t("This computer forgets its laptop key and stops publishing. Unsent updates are dropped. Nothing on this computer is deleted."),
              confirmLabel: t("Unlink"),
              destructive: true
            }).then((ok) => ok && unlink.mutate()),
            children: t("Unlink")
          }
        )
      ] }) : waiting2 ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "secondary", onClick: () => setStarted(null), disabled: start2.isPending, children: t("Cancel") }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "primary", icon: "link", onClick: signIn, loading: start2.isPending, children: st.state === "error" ? t("Connect again") : t("Connect AUFPV") }) })
    ] });
  }
  function AufpvKeyRow() {
    const qc = useQueryClient();
    const toast = useToast();
    const [key, setKey] = reactExports.useState("");
    const [site, setSite] = reactExports.useState("");
    const [advanced, setAdvanced] = reactExports.useState(false);
    const save = useMutation({
      mutationFn: () => api.patch(PLATFORM, { settings: { laptopKey: key.trim(), ...site.trim() ? { siteUrl: site.trim() } : {} } }),
      onSuccess: (p) => {
        qc.setQueryData(aufpvKeys.detail("aufpv"), p);
        void qc.invalidateQueries({ queryKey: aufpvKeys.all });
        setKey("");
        toast({
          title: p.account?.clubName ? t("Connected to {club} on AUFPV", { club: p.account.clubName }) : t("Connected to AUFPV"),
          description: "Results will be sent automatically.",
          tone: "success"
        });
      },
      onError: (e) => toast({ title: t("Couldn’t connect to AUFPV"), description: ApiError.is(e) ? e.userMessage : void 0, tone: "danger" })
    });
    const ok = /^ddi_\S{16,}$/.test(key.trim());
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "form",
      {
        className: "aufpv-link aufpv-keyrow",
        onSubmit: (e) => {
          e.preventDefault();
          if (ok) save.mutate();
        },
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-link__text", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "aufpv-link__name", htmlFor: "aufpv-key", children: t("Your AUFPV key") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              TextInput,
              {
                id: "aufpv-key",
                type: "password",
                autoComplete: "off",
                placeholder: "ddi_…",
                value: key,
                onChange: (e) => setKey(e.target.value)
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-muted aufpv-link__sub", children: t("On your club’s AUFPV site go to Live → Live Timing, open the Connect a laptop tab, expand ‘Existing installs / advanced setup’ and click Create key. It starts with ddi_.") }),
            advanced ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "aufpv-muted", htmlFor: "aufpv-site", children: t("AUFPV address (only for testing or another AUFPV)") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(TextInput, { id: "aufpv-site", placeholder: "https://aufpv.org.au", value: site, onChange: (e) => setSite(e.target.value) })
            ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", className: "aufpv-inline-link", onClick: () => setAdvanced(true), children: t("Advanced") })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "aufpv-link__actions", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { type: "submit", variant: "secondary", disabled: !ok, loading: save.isPending, children: t("Connect with key") }) })
        ]
      }
    );
  }
  function ServerModeRow() {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-link", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-status-dot aufpv-status-dot--linked", "aria-hidden": "true" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-link__text", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-link__name", children: t("fpv-race-pits website (server mode)") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-muted aufpv-link__sub", children: t("Your own copy of this app, running as a public website. Preview what visitors see.") })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "aufpv-link__actions", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalButton, { href: "/site", variant: "secondary", iconEnd: "external", children: t("Open") }) })
    ] });
  }
  function SyncCard({ platform }) {
    const q = useQueue(true);
    const qc = useQueryClient();
    const toast = useToast();
    const now = useNow(5e3);
    const { eventId } = useCurrentEvent();
    const items = q.data?.items ?? [];
    const sum = summarizeQueue(items);
    const invalidate = () => void qc.invalidateQueries({ queryKey: aufpvKeys.all });
    const fail = (title) => (e) => toast({ title, description: ApiError.is(e) ? e.userMessage : void 0, tone: "danger" });
    const push = useMutation({
      mutationFn: () => api.post(`${PLATFORM}/push`, eventId ? { eventId, mode: "full" } : { mode: "full" }, { idempotencyKey: true }),
      onSuccess: () => {
        toast({ title: t("Sending to AUFPV"), description: t("The whole meeting goes up now."), tone: "success" });
        invalidate();
      },
      onError: fail(t("Couldn’t send"))
    });
    const retry = useMutation({ mutationFn: (id) => api.post(`${PLATFORM}/queue/${id}/retry`), onSuccess: invalidate, onError: fail(t("Couldn’t retry")) });
    const drop = useMutation({ mutationFn: (id) => api.del(`${PLATFORM}/queue/${id}`), onSuccess: invalidate, onError: fail(t("Couldn’t remove it")) });
    const patch = useMutation({
      mutationFn: (body) => api.patch(PLATFORM, body, { ifMatch: true }),
      onSuccess: (p) => qc.setQueryData(aufpvKeys.detail("aufpv"), p),
      onError: fail(t("Couldn’t save that"))
    });
    const recent = items.slice(0, 8);
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { as: "section", "aria-labelledby": "aufpv-sync-title", className: "aufpv-card", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        CardHeader,
        {
          id: "aufpv-sync-title",
          title: t("Sync"),
          subtitle: platform.status.lastError && platform.status.state !== "linked" ? platform.status.lastError : t("Changes go up a second after they happen."),
          actions: /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "secondary", icon: "upload", loading: push.isPending, onClick: () => push.mutate(), disabled: !platform.enabled, children: t("Send now") })
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(StatGroup, { label: t("Sync queue"), children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Stat, { label: t("Waiting"), value: sum.waiting, size: "sm", emphasis: sum.waiting ? "accent" : "none" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Stat, { label: t("Failed"), value: sum.failed, size: "sm", tone: sum.failed ? "negative" : "neutral" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Stat, { label: t("Last sync"), value: platform.status.lastSyncAt ? ago(platform.status.lastSyncAt, now) : "—", size: "sm" })
      ] }),
      platform.videoLinks?.summary ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "aufpv-muted aufpv-small", children: [
        "▶ ",
        platform.videoLinks.summary
      ] }) : null,
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-toggles", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Switch,
          {
            label: t("Publish automatically"),
            description: t("Off: nothing goes up until you press Send now"),
            checked: platform.settings.autoPush !== false,
            onChange: (v) => patch.mutate({ settings: { autoPush: v } })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Switch, { label: t("Publishing on"), description: t("Pause all uploads without unlinking"), checked: platform.enabled, onChange: (v) => patch.mutate({ enabled: v }) })
      ] }),
      q.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { variant: "text", lines: 3 }) : q.isError ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "aufpv-error", role: "alert", children: [
        t("Couldn’t load the queue."),
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "aufpv-text-button", onClick: () => void q.refetch(), children: t("Try again") })
      ] }) : recent.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "aufpv-muted", children: t("Nothing sent yet — the next change on this computer goes up automatically.") }) : /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "aufpv-queue", "aria-label": t("Recent uploads"), children: recent.map((it) => /* @__PURE__ */ jsxRuntimeExports.jsx(QueueRow, { it, now, onRetry: () => retry.mutate(it.id), onDrop: () => drop.mutate(it.id) }, it.id)) })
    ] });
  }
  function QueueRow({ it, now, onRetry, onDrop }) {
    const b = queueBadge(it);
    const when = it.status === "sent" ? it.sentAt ?? it.updatedAt : it.createdAt;
    const label = it.description ?? kindLabel(it.kind);
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "aufpv-queue__row", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-queue__text", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-queue__title", children: label }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-muted aufpv-small", children: [
          ago(when, now),
          it.sizeBytes ? ` · ${formatBytes(it.sizeBytes)}` : "",
          it.attempts > 1 ? ` · ${t("{count, plural, one {# try} other {# tries}}", { count: it.attempts })}` : "",
          it.lastError && it.status !== "sent" ? ` · ${it.lastError}` : ""
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: b.tone, size: "sm", children: b.label }),
      it.status === "failed" || it.status === "pending" && it.lastError ? /* @__PURE__ */ jsxRuntimeExports.jsx(IconButton, { icon: "refresh", label: t("Retry {label}", { label }), size: "sm", onClick: onRetry }) : null,
      it.status !== "sent" && it.status !== "sending" ? /* @__PURE__ */ jsxRuntimeExports.jsx(IconButton, { icon: "trash", label: t("Remove {label}", { label }), size: "sm", onClick: onDrop }) : null
    ] });
  }
  function MeetingCard() {
    const { eventId, event } = useCurrentEvent();
    const remote = useRemoteEvents(true);
    const links = useEventLinks(eventId);
    const qc = useQueryClient();
    const toast = useToast();
    const link = links.data?.find((l) => l.platformId === "aufpv");
    const save = useMutation({
      mutationFn: (l) => api.put(`/events/${eventId}/platform-links`, l),
      onSuccess: () => void qc.invalidateQueries({ queryKey: aufpvKeys.custom("event-links", eventId) }),
      onError: (e) => toast({ title: t("Couldn’t save the meeting"), description: ApiError.is(e) ? e.userMessage : void 0, tone: "danger" })
    });
    if (!eventId) {
      return /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "aufpv-card", children: /* @__PURE__ */ jsxRuntimeExports.jsx(EmptyState, { size: "sm", icon: "calendar", title: t("No event yet"), description: t("Create an event to choose which AUFPV meeting it publishes to.") }) });
    }
    const options = [
      { value: "", label: t("Its own meeting (named after this event)") },
      ...(remote.data ?? []).map((m) => ({ value: m.remoteEventId, label: m.current ? t("{name} · live", { name: m.name }) : m.name }))
    ];
    const value = link?.remoteEventId ?? "";
    const pick = (id) => {
      const m = remote.data?.find((r2) => r2.remoteEventId === id);
      save.mutate({ platformId: "aufpv", remoteEventId: id || null, remoteName: m?.name ?? "", autoPush: link?.autoPush ?? true, visible: true });
    };
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { as: "section", "aria-labelledby": "aufpv-meeting-title", className: "aufpv-card", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(CardHeader, { id: "aufpv-meeting-title", title: t("Meeting on AUFPV"), subtitle: event ? t("Where “{name}” shows on your club page.", { name: event.name }) : void 0 }),
      remote.isPending || links.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { height: "2.75rem" }) : remote.isError ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "aufpv-error", role: "alert", children: [
        ApiError.is(remote.error) ? remote.error.userMessage : t("Couldn’t reach AUFPV."),
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "aufpv-text-button", onClick: () => void remote.refetch(), children: t("Try again") })
      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-meeting", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "aufpv-field-label", htmlFor: "aufpv-meeting", children: t("AUFPV meeting") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Select, { id: "aufpv-meeting", options, value, onValueChange: pick, disabled: save.isPending }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Switch,
          {
            label: t("Publish this event automatically"),
            checked: link?.autoPush ?? true,
            onChange: (v) => save.mutate({ platformId: "aufpv", remoteEventId: link?.remoteEventId ?? null, remoteName: link?.remoteName ?? "", autoPush: v, visible: true })
          }
        )
      ] })
    ] });
  }
  const hostOf = (u) => u.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const errorText = (e) => ApiError.is(e) ? e.userMessage : void 0;
  function ClubConnectionsCard({ headingLevel = 2 }) {
    const qc = useQueryClient();
    const toast = useToast();
    const confirm = useConfirm();
    const platform = usePlatform();
    const signIn = useAccount().data?.sites.find((s) => s.id === "aufpv");
    const [waiting2, setWaiting] = reactExports.useState(null);
    const clubs = useClubs(!!platform.data, !!waiting2);
    const list = clubs.data?.clubs ?? [];
    const openClub = clubs.data?.openEventClub;
    const openTied = !!openClub && list.some((c) => c.id === openClub);
    const refresh = () => void qc.invalidateQueries({ queryKey: aufpvKeys.all });
    const start2 = useMutation({
      mutationFn: (another) => api.post(`${PLATFORM}/link${another ? "?another=true" : ""}`, void 0, { idempotencyKey: true })
    });
    const activate2 = useMutation({
      mutationFn: (c) => api.post(`${PLATFORM}/clubs/${encodeURIComponent(c.id)}/activate`),
      onSuccess: (_, c) => {
        refresh();
        toast({
          title: t("{club} is live", { club: c.clubName }),
          description: t("Results from this laptop now go to {site}.", {
            site: hostOf(c.siteUrl)
          }),
          tone: "success"
        });
      },
      onError: (e) => toast({
        title: t("Couldn’t switch clubs"),
        description: errorText(e),
        tone: "danger"
      })
    });
    const remove = useMutation({
      mutationFn: (c) => api.del(`${PLATFORM}/clubs/${encodeURIComponent(c.id)}`),
      onSuccess: (_, c) => {
        refresh();
        toast({
          title: t("Disconnected {club}", { club: c.clubName }),
          description: t("Your club’s admin can also remove this laptop’s key on AUFPV.")
        });
      },
      onError: (e) => toast({
        title: t("Couldn’t disconnect"),
        description: errorText(e),
        tone: "danger"
      })
    });
    reactExports.useEffect(() => {
      if (!waiting2 || !clubs.data) return;
      const done = clubs.data.clubs.find((c) => waiting2.before[c.id] === void 0 || (c.linkedAt ?? "") !== waiting2.before[c.id]);
      if (!done) return;
      setWaiting(null);
      refresh();
      toast({
        title: t("Connected to {club}", { club: done.clubName }),
        description: t("Its upcoming events are on Events, under Your clubs."),
        tone: "success"
      });
    }, [clubs.data, waiting2]);
    const connect = () => {
      const another = list.length > 0;
      const win = !another && platform.data?.websiteAvailable ? null : window.open("", "_blank");
      const before = Object.fromEntries(list.map((c) => [c.id, c.linkedAt ?? ""]));
      setWaiting({ start: null, before, blocked: false });
      start2.mutate(another, {
        onSuccess: (s) => {
          if (s.linked) {
            win?.close();
            setWaiting(null);
            refresh();
            toast({
              title: t("Connected to AUFPV"),
              description: t("Through your club website: nothing else to set up on this laptop."),
              tone: "success"
            });
            return;
          }
          const ok = !!win && !win.closed;
          if (ok) win.location.href = s.authorizeUrl;
          setWaiting({ start: s, before, blocked: !ok });
        },
        onError: (e) => {
          win?.close();
          setWaiting(null);
          toast({
            title: t("Couldn’t start AUFPV sign-in"),
            description: errorText(e),
            tone: "danger"
          });
        }
      });
    };
    const disconnect = (c) => {
      const others = list.filter((x) => x.id !== c.id);
      const description = !c.live ? t("This laptop forgets its key for {club}. Events set up from it stay here: connect the club again to carry on sending them.", { club: c.clubName }) : others.length > 0 ? t("Results from this laptop go to {next} instead. Events set up from {club} stay here: connect it again to carry on sending them.", {
        club: c.clubName,
        next: others[0].clubName
      }) : t("This laptop stops sending to AUFPV and drops updates it hasn’t sent. Nothing on this laptop is deleted.");
      void confirm({
        title: t("Disconnect {club}?", { club: c.clubName }),
        description,
        confirmLabel: t("Disconnect"),
        destructive: true
      }).then((ok) => ok && remove.mutate(c));
    };
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { as: "section", id: "aufpv-clubs", "aria-labelledby": "aufpv-clubs-title", className: "aufpv-card aufpv-clubs", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        CardHeader,
        {
          id: "aufpv-clubs-title",
          headingLevel,
          title: t("Your AUFPV clubs"),
          subtitle: t("Connect every club you run events for. The club of the event you have open gets its results, lap corrections and remote control.")
        }
      ),
      signIn && (signIn.available || signIn.signedIn || signIn.pending) ? (
        // Sign in with AUFPV: one sign-in, every club you pick (national and local). Keys stay below.
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "aufpv-clubs__signin", "data-testid": "aufpv-signin", children: /* @__PURE__ */ jsxRuntimeExports.jsx(SiteSignIn, { site: signIn }) })
      ) : null,
      platform.isPending || platform.data && clubs.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { height: 64, announce: t("Loading") }) : list.length === 0 && !waiting2 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        EmptyState,
        {
          size: "sm",
          icon: "link",
          title: t("Connect your AUFPV club"),
          description: t("Sign in to AUFPV and pick a club you’re an admin of. Run events for more than one club? Connect each of them."),
          actions: /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "primary", icon: "link", onClick: connect, loading: start2.isPending, children: t("Connect AUFPV") })
        }
      ) : null,
      list.length === 0 && !waiting2 && !platform.isPending ? (
        // Or with the club's key, made on its AUFPV site: no browser sign-in on this laptop.
        /* @__PURE__ */ jsxRuntimeExports.jsxs("details", { className: "aufpv-clubs__key", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("summary", { children: t("Or connect with your club’s key") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(AufpvKeyRow, {})
        ] })
      ) : null,
      platform.isPending || platform.data && clubs.isPending || list.length === 0 && !waiting2 ? null : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        list.length > 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "aufpv-clubs__list", "aria-label": t("Connected clubs"), children: list.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "aufpv-link", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `aufpv-status-dot aufpv-status-dot--${c.live ? "linked" : "idle"}`, "aria-hidden": "true" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-link__text", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-link__name", children: [
              c.clubName,
              c.live ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "success", size: "sm", dot: true, children: t("Live") }) : null
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-muted aufpv-link__sub", children: [
              hostOf(c.siteUrl),
              c.via === "club-website" ? ` · ${t("through your club website")}` : "",
              c.via === "sign-in" ? ` · ${t("signed in")}` : "",
              openClub === c.id && clubs.data?.openEventName ? ` · ${t("“{event}” is this club’s", { event: clubs.data.openEventName })}` : ""
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-link__actions", children: [
            c.live ? null : openTied ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-muted aufpv-clubs__hint", children: t("Goes live when you open one of its events") }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "secondary", loading: activate2.isPending && activate2.variables?.id === c.id, onClick: () => activate2.mutate(c), children: t("Make live") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "plain", loading: remove.isPending && remove.variables?.id === c.id, onClick: () => disconnect(c), children: t("Disconnect") })
          ] })
        ] }, c.id)) }) : null,
        clubs.data?.openEventClub && !openTied ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "aufpv-muted aufpv-clubs__note", role: "note", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "info", size: "1em" }),
          t("“{event}” belongs to a club that isn’t connected here: it isn’t sent anywhere until you connect that club again.", {
            event: clubs.data.openEventName ?? ""
          })
        ] }) : null,
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "aufpv-clubs__footer", children: waiting2 ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-muted aufpv-link__sub", "aria-live": "polite", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Spinner, { size: 14, label: null }),
            " ",
            t("Finish signing in and choose the club in the other tab…")
          ] }),
          waiting2.blocked && waiting2.start ? /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { className: "aufpv-inline-link", href: waiting2.start.authorizeUrl, target: "_blank", rel: "noreferrer", children: [
            t("Your browser blocked the new tab — open AUFPV sign-in"),
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "external", size: "0.9em" })
          ] }) : null,
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "secondary", onClick: () => setWaiting(null), children: t("Cancel") })
        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "sm", variant: "secondary", icon: "plus", onClick: connect, loading: start2.isPending, children: t("Connect another club") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-muted aufpv-clubs__hint", children: t("AUFPV’s sign-in lists every club you manage: pick a different one each time.") })
        ] }) }),
        waiting2 ? null : (
          // Another club by its key (your national body and your local club each make one for this laptop).
          /* @__PURE__ */ jsxRuntimeExports.jsxs("details", { className: "aufpv-clubs__key", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("summary", { children: t("Add a club with its key") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(AufpvKeyRow, {})
          ] })
        )
      ] })
    ] });
  }
  const STATUS_LABEL = {
    pending: msg("Waiting for you"),
    applied: msg("Applied"),
    rejected: msg("Turned down"),
    failed: msg("Couldn’t apply")
  };
  function Corrections({ linked }) {
    const q = useCorrections();
    const [showAll, setShowAll] = reactExports.useState(false);
    const list = q.data ?? [];
    const pending = list.filter((c) => c.status === "pending");
    const decided = list.filter((c) => c.status !== "pending");
    if (!linked && list.length === 0 && !q.isError) return null;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { as: "section", "aria-labelledby": "aufpv-corr-title", className: "aufpv-card", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        CardHeader,
        {
          id: "aufpv-corr-title",
          title: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            t("Lap corrections from AUFPV"),
            " ",
            pending.length ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "warning", size: "sm", children: t("{count} waiting", { count: pending.length }) }) : null
          ] }),
          subtitle: t("When the lap review on your club page finds a false or missed crossing, the fix comes here for you to approve.")
        }
      ),
      q.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { variant: "text", lines: 3 }) : q.isError ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        EmptyState,
        {
          size: "sm",
          icon: "warning",
          tone: "danger",
          title: t("Couldn’t load corrections"),
          description: ApiError.is(q.error) ? q.error.userMessage : void 0,
          actions: /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "secondary", icon: "refresh", onClick: () => void q.refetch(), children: t("Try again") })
        }
      ) : pending.length === 0 && !showAll ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-corr-empty", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "aufpv-muted", children: t("No corrections waiting. New ones appear here the moment AUFPV approves them.") }),
        decided.length ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "plain", size: "sm", onClick: () => setShowAll(true), children: t("Show {count} earlier", { count: decided.length }) }) : null
      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "aufpv-corr", "aria-label": t("Lap corrections"), children: (showAll ? list : pending).map((c) => /* @__PURE__ */ jsxRuntimeExports.jsx(CorrectionRow, { c }, c.id)) }),
        decided.length ? /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "plain", size: "sm", onClick: () => setShowAll((v) => !v), children: showAll ? t("Show only waiting") : t("Show {count} earlier", { count: decided.length }) }) : null
      ] })
    ] });
  }
  function CorrectionRow({ c }) {
    const qc = useQueryClient();
    const toast = useToast();
    const confirm = useConfirm();
    const [rejecting, setRejecting] = reactExports.useState(false);
    const [reason, setReason] = reactExports.useState("");
    const base = `${PLATFORM}/lap-corrections/${c.id}`;
    const done = () => void qc.invalidateQueries({ queryKey: aufpvKeys.all });
    const apply = useMutation({
      mutationFn: () => api.post(`${base}/apply`, void 0, { idempotencyKey: true }),
      onSuccess: () => {
        toast({
          title: t("Correction applied"),
          description: c.pilot ? t("{pilot}’s laps and the results are updated. AUFPV has been told.", { pilot: c.pilot }) : t("The pilot’s laps and the results are updated. AUFPV has been told."),
          tone: "success"
        });
        done();
      },
      onError: (e) => {
        toast({ title: t("Couldn’t apply it"), description: ApiError.is(e) ? e.userMessage : void 0, tone: "danger" });
        done();
      }
    });
    const reject = useMutation({
      mutationFn: () => api.post(`${base}/reject`, reason.trim() ? { reason: reason.trim() } : {}, { idempotencyKey: true }),
      onSuccess: () => {
        setRejecting(false);
        toast({ title: t("Turned down"), description: t("AUFPV has been told.") });
        done();
      },
      onError: (e) => toast({ title: t("Couldn’t send that"), description: ApiError.is(e) ? e.userMessage : void 0, tone: "danger" })
    });
    const what = correctionSummary(c);
    const who = c.pilot || t("A pilot");
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "aufpv-corr__row", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-corr__text", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-corr__title", children: [
          who,
          c.race ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-muted", children: [
            " · ",
            c.race
          ] }) : null
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: what }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-muted aufpv-small", children: [
          t("Received {ago}", { ago: ago(c.receivedAt) }),
          c.detail && c.status !== "pending" ? ` · ${c.detail}` : ""
        ] })
      ] }),
      c.status === "pending" ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-corr__actions", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "secondary", size: "sm", onClick: () => setRejecting(true), disabled: apply.isPending, children: t("Reject") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          Button,
          {
            variant: "primary",
            size: "sm",
            loading: apply.isPending,
            onClick: () => void confirm({
              title: t("Apply to {who}?", { who }),
              description: c.race ? t("{what} in {race}. Laps and results recalculate straight away.", { what, race: c.race }) : t("{what}. Laps and results recalculate straight away.", { what }),
              confirmLabel: t("Apply")
            }).then((ok) => ok && apply.mutate()),
            children: t("Apply")
          }
        )
      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: correctionTone(c.status), size: "sm", children: tVar(STATUS_LABEL[c.status]) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        Dialog,
        {
          open: rejecting,
          onOpenChange: setRejecting,
          title: t("Turn down {who}’s correction?", { who }),
          description: t("The lap stays as it is here. Your reason goes back to the lap review on AUFPV."),
          actions: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "secondary", onClick: () => setRejecting(false), children: t("Keep it waiting") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "destructive", loading: reject.isPending, onClick: () => reject.mutate(), children: t("Turn down") })
          ] }),
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Field, { label: t("Reason (optional)"), hint: t("e.g. Video shows a clean pass"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Textarea, { value: reason, maxLength: 200, rows: 2, onChange: (e) => setReason(e.target.value) }) })
        }
      )
    ] });
  }
  const EXAMPLE = '[{"externalRaceId":812,"pilots":[{"name":"Nova","externalPilotId":31,"channel":"R1"}, …]}]';
  function PasteRound() {
    const { eventId, event } = useCurrentEvent();
    const qc = useQueryClient();
    const toast = useToast();
    const [text, setText] = reactExports.useState("");
    const [roundName, setRoundName] = reactExports.useState("");
    const [preview, setPreview] = reactExports.useState(null);
    const [done, setDone] = reactExports.useState(null);
    const [over, setOver] = reactExports.useState(false);
    const fileInput = reactExports.useRef(null);
    const hintId = reactExports.useId();
    const parsed2 = reactExports.useMemo(() => parsePaste(text), [text]);
    const showError = text.trim() !== "" && !parsed2.ok;
    const make = useMutation({
      mutationFn: () => {
        if (!parsed2.ok) throw new Error(parsed2.error);
        return api.post(`/events/${eventId}/imports/paste-round`, { races: parsed2.races, ...roundName.trim() ? { roundName: roundName.trim() } : {} });
      },
      onSuccess: (p) => setPreview(p),
      onError: (e) => toast({ title: t("Couldn’t read that round"), description: ApiError.is(e) ? e.userMessage : String(e), tone: "danger" })
    });
    const commit = useMutation({
      mutationFn: (id) => api.post(`/imports/${id}/commit`, { createRound1FromGroups: true, registerForEvent: true, keepExternalIds: true, applyChannels: true, createPilots: true }, { idempotencyKey: true }),
      onSuccess: (p) => {
        setDone(p);
        setPreview(null);
        setText("");
        setRoundName("");
        void qc.invalidateQueries();
      },
      onError: (e) => toast({ title: t("Couldn’t add the round"), description: ApiError.is(e) ? e.userMessage : void 0, tone: "danger" })
    });
    const discard = () => {
      if (preview) void api.del(`/imports/${preview.id}`).catch(() => void 0);
      setPreview(null);
    };
    const readFile = (f) => {
      if (!f) return;
      if (f.size > 1024 * 1024) {
        toast({ title: t("That file is too big"), description: t("A pasted round is a few KB of JSON."), tone: "warning" });
        return;
      }
      void f.text().then(setText);
    };
    const onDrop = (e) => {
      e.preventDefault();
      setOver(false);
      const f = e.dataTransfer.files[0];
      if (f) readFile(f);
      else setText(e.dataTransfer.getData("text"));
    };
    if (!eventId) {
      return /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { id: "paste-round", className: "aufpv-card", children: /* @__PURE__ */ jsxRuntimeExports.jsx(EmptyState, { size: "sm", icon: "bracket", title: t("Paste a round from AUFPV"), description: t("Create or pick an event first — the round is added to it.") }) });
    }
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { as: "section", id: "paste-round", "aria-labelledby": "aufpv-paste-title", className: "aufpv-card", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        CardHeader,
        {
          id: "aufpv-paste-title",
          title: t("Paste a round from AUFPV"),
          subtitle: event ? tr("On the AUFPV bracket, press <kbd>⧉</kbd> on a round, then paste it here. Heats keep their bracket ids, so results go back into the bracket for “{name}”.", {
            kbd: (c) => /* @__PURE__ */ jsxRuntimeExports.jsx("kbd", { className: "aufpv-kbd", children: c }),
            name: event.name
          }) : tr("On the AUFPV bracket, press <kbd>⧉</kbd> on a round, then paste it here. Heats keep their bracket ids, so results go back into the bracket.", {
            kbd: (c) => /* @__PURE__ */ jsxRuntimeExports.jsx("kbd", { className: "aufpv-kbd", children: c })
          })
        }
      ),
      done ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-paste-done", role: "status", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "check-circle", className: "aufpv-paste-done__icon" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "aufpv-paste-done__title", children: t("Round added") }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "aufpv-muted", children: [
            t("{count, plural, one {# heat} other {# heats}}", { count: done.result?.raceIds?.length ?? 0 }),
            " ·",
            " ",
            t("{count, plural, one {# new pilot} other {# new pilots}}", { count: done.result?.createdPilotIds?.length ?? 0 }),
            " ·",
            " ",
            t("{count, plural, one {# pilot registered} other {# pilots registered}}", { count: done.result?.registeredCount ?? 0 })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-paste-done__actions", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(ButtonLink, { to: "/", variant: "secondary", iconEnd: "chevron-right", children: t("See rounds") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "plain", onClick: () => setDone(null), children: t("Paste another") })
        ] })
      ] }) : preview ? /* @__PURE__ */ jsxRuntimeExports.jsx(PreviewView, { preview, onBack: discard, onCommit: () => commit.mutate(preview.id), committing: commit.isPending }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-paste", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: `aufpv-paste__drop${over ? " is-over" : ""}`,
            onDragEnter: (e) => {
              e.preventDefault();
              setOver(true);
            },
            onDragOver: (e) => e.preventDefault(),
            onDragLeave: () => setOver(false),
            onDrop,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "aufpv-field-label", htmlFor: "aufpv-paste-text", children: t("Round from the bracket") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Textarea,
                {
                  id: "aufpv-paste-text",
                  mono: true,
                  autosize: true,
                  maxRows: 12,
                  rows: 4,
                  value: text,
                  placeholder: EXAMPLE,
                  invalid: showError,
                  "aria-describedby": hintId,
                  onChange: (e) => setText(e.target.value),
                  spellCheck: false
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { id: hintId, className: showError ? "aufpv-error" : "aufpv-muted aufpv-small", "aria-live": "polite", children: showError ? parsed2.ok ? "" : parsed2.error : parsed2.ok ? `${t("{count, plural, one {# heat} other {# heats}}", { count: parsed2.heats })} · ${t("{count, plural, one {# pilot} other {# pilots}}", { count: parsed2.pilots })}` : t("Or drop the .json file here.") })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-paste__row", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-paste__name", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "aufpv-field-label", htmlFor: "aufpv-paste-round", children: [
              t("Round name"),
              " ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-muted", children: t("(optional)") })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(TextInput, { id: "aufpv-paste-round", value: roundName, maxLength: 60, placeholder: t("e.g. Winners · Round 2"), onChange: (e) => setRoundName(e.target.value) })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-paste__actions", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("input", { ref: fileInput, type: "file", accept: ".json,application/json,text/plain", hidden: true, onChange: (e) => readFile(e.target.files?.[0]) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "plain", icon: "upload", onClick: () => fileInput.current?.click(), children: t("Open file…") }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "primary", onClick: () => make.mutate(), disabled: !parsed2.ok, loading: make.isPending, children: t("Preview") })
          ] })
        ] })
      ] })
    ] });
  }
  function PreviewView({ preview, onBack, onCommit, committing }) {
    const byName = new Map((preview.pilots ?? []).map((p) => [p.callsign.toLowerCase(), p]));
    const c = preview.counts ?? {};
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-preview", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "aufpv-preview__summary", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "accent", children: t("{count, plural, one {# heat} other {# heats}}", { count: c.groups ?? preview.groups?.length ?? 0 }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "success", children: t("{count, plural, one {# pilot on file} other {# pilots on file}}", { count: c.matched ?? 0 }) }),
        c.new ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "info", children: t("{count, plural, one {# new pilot} other {# new pilots}}", { count: c.new }) }) : null,
        c.fuzzy ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "warning", children: t("{count, plural, one {# close match} other {# close matches}}", { count: c.fuzzy }) }) : null
      ] }),
      preview.warnings?.length ? /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "aufpv-warnings", "aria-label": t("Things to check"), children: preview.warnings.map((w, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "warning", size: "1em" }),
        " ",
        w.message
      ] }, i)) }) : null,
      /* @__PURE__ */ jsxRuntimeExports.jsx("ol", { className: "aufpv-heats", "aria-label": t("Heats"), children: (preview.groups ?? []).map((g, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "aufpv-heat", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "aufpv-heat__title", children: [
          g.name,
          g.externalRaceId ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-muted aufpv-mono", children: [
            " · ",
            t("bracket #{id}", { id: g.externalRaceId })
          ] }) : null
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "aufpv-heat__pilots", children: g.pilots.map((p, j) => {
          if (!p.callsign) {
            return /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "aufpv-heat__pilot is-empty", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-lane", style: { background: `var(--lane-${j % 8 + 1})` }, "aria-hidden": "true" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-muted", children: t("Empty seat") }),
              p.channel ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-mono aufpv-muted", children: p.channel }) : null
            ] }, j);
          }
          const row = byName.get(p.callsign.toLowerCase());
          const b = matchBadge(row?.match.kind ?? "none");
          return /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "aufpv-heat__pilot", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-lane", style: { background: `var(--lane-${j % 8 + 1})` }, "aria-hidden": "true" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-heat__name", children: p.callsign }),
            p.channel ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-mono", children: p.channel }) : null,
            /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: b.tone, size: "sm", children: b.label })
          ] }, j);
        }) })
      ] }, i)) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "aufpv-preview__actions", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "secondary", onClick: onBack, disabled: committing, children: t("Back") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "primary", icon: "check", onClick: onCommit, loading: committing, children: t("Add round") })
      ] })
    ] });
  }
  function websiteBadge(w) {
    switch (w) {
      case "ok":
        return { label: t("Connected"), tone: "success" };
      case "too-old":
        return { label: t("Website not ready"), tone: "warning" };
      case "offline":
        return { label: t("Can’t reach the website"), tone: "danger" };
    }
    return { label: t("Checking…"), tone: "neutral" };
  }
  function remoteSummary(v) {
    if (!v.remoteControl) return t("Switched off: the website shows your heats but can’t run them.");
    if (v.website === "too-old") return t("Your club website doesn’t offer race control yet — everything else keeps syncing.");
    if (v.website === "offline") {
      return v.lastError ? t("The website can’t be reached ({error}). It catches up when the internet is back.", { error: v.lastError }) : t("The website can’t be reached. It catches up when the internet is back.");
    }
    if (v.status.problem) return v.status.problem;
    const ev = v.status.event_name;
    const heat = v.status.current_race?.name;
    if (heat) return ev ? t("The website sees {heat} at {event} and can run it.", { heat, event: ev }) : t("The website sees {heat} and can run it.", { heat });
    return ev ? t("The website can run {event}.", { event: ev }) : t("Ready.");
  }
  const SWITCHES = [
    { key: "remoteControl", label: msg("Let the website run race control"), hint: msg("Cue, start and stop heats and push bracket and time-trial rounds from your club page, a phone or the race-day deck.") },
    { key: "confirmOnStop", label: msg("Confirm results when the website stops a heat"), hint: msg("Results go straight back to the bracket, as they always have. Off: you confirm each heat here first.") },
    { key: "marshalRelay", label: msg("Let the website’s marshal page edit runs"), hint: msg("Its signal traces and lap edits come from this laptop and its timer.") },
    { key: "deckRelay", label: msg("Run Stream Deck keys pressed on the website"), hint: msg("OBS actions, web requests and multi actions from an imported Stream Deck.") }
  ];
  function RemoteControl() {
    const platform = usePlatform();
    const qc = useQueryClient();
    const toast = useToast();
    const linked = !!platform.data?.linked;
    const q = useQuery({
      queryKey: aufpvKeys.custom("remote-control"),
      queryFn: () => api.get(`${PLATFORM}/remote-control`),
      enabled: linked,
      refetchInterval: 5e3
    });
    useLive("sync.status", () => void qc.invalidateQueries({ queryKey: aufpvKeys.custom("remote-control") }));
    if (!linked) return null;
    const v = q.data;
    const set = async (key, on) => {
      try {
        await api.patch(PLATFORM, { settings: { [key]: on } });
        await Promise.all([qc.invalidateQueries({ queryKey: aufpvKeys.custom("remote-control") }), qc.invalidateQueries({ queryKey: aufpvKeys.detail("aufpv") })]);
      } catch (e) {
        toast({ title: t("Couldn’t change that"), description: ApiError.is(e) ? e.userMessage : void 0, tone: "danger" });
      }
    };
    const badge = websiteBadge(v?.website);
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { as: "section", "aria-labelledby": "aufpv-rc-title", className: "aufpv-card", id: "remote-control", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        CardHeader,
        {
          id: "aufpv-rc-title",
          title: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            t("Race day from the club website"),
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: badge.tone, size: "sm", children: badge.label })
          ] }),
          subtitle: t("Your club page can run heats on this laptop, push bracket rounds to it and use its timer for marshalling. The laptop tells the website what it can do every few seconds.")
        }
      ),
      q.isPending ? /* @__PURE__ */ jsxRuntimeExports.jsx(Skeleton, { variant: "text", lines: 3 }) : v ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "aufpv-muted", "data-testid": "remote-summary", children: remoteSummary(v) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "aufpv-rc-switches", children: SWITCHES.map((s) => /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "aufpv-rc-switch", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: tVar(s.label) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "aufpv-muted", children: tVar(s.hint) })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Switch, { checked: v[s.key], "aria-label": tVar(s.label), onChange: (on) => void set(s.key, on) })
        ] }, s.key)) }),
        v.commands.length ? /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "aufpv-rc-log", "aria-label": t("From the website"), children: v.commands.slice(0, 8).map((c) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: c.result.ok ? "success" : "danger", size: "sm", children: c.result.ok ? t("Done") : t("Refused") }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
            c.label,
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-muted", children: [
              " — ",
              c.result.detail || (c.result.ok ? t("done") : t("refused"))
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "aufpv-muted", children: [
            c.site === "cloud" ? "fpv-race-pits Cloud · " : "",
            ago(c.receivedAt)
          ] })
        ] }, `${c.site}-${c.id}`)) }) : null
      ] }) : null
    ] });
  }
  function WebsiteSections() {
    useSyncLive();
    const platform = usePlatform();
    const { hash } = useLocation();
    reactExports.useEffect(() => {
      if (!hash) return;
      const timer = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
      return () => window.clearTimeout(timer);
    }, [hash]);
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(PublishOnline, {}),
      platform.data?.linked ? /* @__PURE__ */ jsxRuntimeExports.jsx(ClubConnectionsCard, { headingLevel: 3 }) : null,
      /* @__PURE__ */ jsxRuntimeExports.jsx(MeetingSync, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(RemoteControl, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Corrections, { linked: !!platform.data?.linked }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(PasteRound, {})
    ] });
  }
  function WebsitePanel() {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "aufpv-page frp-embedded", children: /* @__PURE__ */ jsxRuntimeExports.jsx(WebsiteSections, {}) });
  }
  function SettingsPage() {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "aufpv-page frp-page--padded", children: /* @__PURE__ */ jsxRuntimeExports.jsx(WebsiteSections, {}) });
  }
  function MeetingSyncPage() {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "aufpv-page aufpv-page--narrow frp-page--padded", children: /* @__PURE__ */ jsxRuntimeExports.jsx(MeetingSync, { headingLevel: 2 }) });
  }
  const PAGES = {
    website: { mode: "panel", title: "AUFPV publishing", Component: WebsitePanel },
    settings: { mode: "page", title: "AUFPV", Component: SettingsPage },
    "meeting-sync": { mode: "page", title: "Sync meeting from AUFPV", Component: MeetingSyncPage },
    "club-events": { mode: "panel", title: "AUFPV clubs and their events", Component: ClubEventsPanel },
    "club-event-pilots": { mode: "dialog", title: "From a club event", Component: ClubEventPilotsDialog },
    "import-pack": { mode: "dialog", title: "Import AUFPV pilot pack", Component: ImportPackDialog },
    "send-to": { mode: "panel", title: "Send to AUFPV", Component: SendToPanel }
  };
  function start() {
    const el = document.getElementById("root");
    if (!el) return;
    const name = document.body.dataset.page ?? new URLSearchParams(location.search).get("page") ?? "settings";
    const page = PAGES[name] ?? PAGES.settings;
    clientExports.createRoot(el).render(
      /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.StrictMode, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(PageRoot, { mode: page.mode, children: /* @__PURE__ */ jsxRuntimeExports.jsx(page.Component, {}) }) })
    );
  }
  if (typeof document !== "undefined" && !globalThis.__FRP_TEST__) start();
  exports.PAGES = PAGES;
  Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
  return exports;
})({});
