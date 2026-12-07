var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// ../../../.wrangler/tmp/pages-YfmQhB/bundledWorker-0.6425693184442182.mjs
import { Writable } from "node:stream";
import { EventEmitter } from "node:events";
var __defProp2 = Object.defineProperty;
var __name2 = /* @__PURE__ */ __name((target, value) => __defProp2(target, "name", { value, configurable: true }), "__name");
// @__NO_SIDE_EFFECTS__
function createNotImplementedError(name) {
  return new Error(`[unenv] ${name} is not implemented yet!`);
}
__name(createNotImplementedError, "createNotImplementedError");
__name2(createNotImplementedError, "createNotImplementedError");
// @__NO_SIDE_EFFECTS__
function notImplemented(name) {
  const fn = /* @__PURE__ */ __name2(() => {
    throw /* @__PURE__ */ createNotImplementedError(name);
  }, "fn");
  return Object.assign(fn, { __unenv__: true });
}
__name(notImplemented, "notImplemented");
__name2(notImplemented, "notImplemented");
// @__NO_SIDE_EFFECTS__
function notImplementedClass(name) {
  return class {
    __unenv__ = true;
    constructor() {
      throw new Error(`[unenv] ${name} is not implemented yet!`);
    }
  };
}
__name(notImplementedClass, "notImplementedClass");
__name2(notImplementedClass, "notImplementedClass");
var _timeOrigin = globalThis.performance?.timeOrigin ?? Date.now();
var _performanceNow = globalThis.performance?.now ? globalThis.performance.now.bind(globalThis.performance) : () => Date.now() - _timeOrigin;
var nodeTiming = {
  name: "node",
  entryType: "node",
  startTime: 0,
  duration: 0,
  nodeStart: 0,
  v8Start: 0,
  bootstrapComplete: 0,
  environment: 0,
  loopStart: 0,
  loopExit: 0,
  idleTime: 0,
  uvMetricsInfo: {
    loopCount: 0,
    events: 0,
    eventsWaiting: 0
  },
  detail: void 0,
  toJSON() {
    return this;
  }
};
var PerformanceEntry = class {
  static {
    __name(this, "PerformanceEntry");
  }
  static {
    __name2(this, "PerformanceEntry");
  }
  __unenv__ = true;
  detail;
  entryType = "event";
  name;
  startTime;
  constructor(name, options) {
    this.name = name;
    this.startTime = options?.startTime || _performanceNow();
    this.detail = options?.detail;
  }
  get duration() {
    return _performanceNow() - this.startTime;
  }
  toJSON() {
    return {
      name: this.name,
      entryType: this.entryType,
      startTime: this.startTime,
      duration: this.duration,
      detail: this.detail
    };
  }
};
var PerformanceMark = class PerformanceMark2 extends PerformanceEntry {
  static {
    __name(this, "PerformanceMark2");
  }
  static {
    __name2(this, "PerformanceMark");
  }
  entryType = "mark";
  constructor() {
    super(...arguments);
  }
  get duration() {
    return 0;
  }
};
var PerformanceMeasure = class extends PerformanceEntry {
  static {
    __name(this, "PerformanceMeasure");
  }
  static {
    __name2(this, "PerformanceMeasure");
  }
  entryType = "measure";
};
var PerformanceResourceTiming = class extends PerformanceEntry {
  static {
    __name(this, "PerformanceResourceTiming");
  }
  static {
    __name2(this, "PerformanceResourceTiming");
  }
  entryType = "resource";
  serverTiming = [];
  connectEnd = 0;
  connectStart = 0;
  decodedBodySize = 0;
  domainLookupEnd = 0;
  domainLookupStart = 0;
  encodedBodySize = 0;
  fetchStart = 0;
  initiatorType = "";
  name = "";
  nextHopProtocol = "";
  redirectEnd = 0;
  redirectStart = 0;
  requestStart = 0;
  responseEnd = 0;
  responseStart = 0;
  secureConnectionStart = 0;
  startTime = 0;
  transferSize = 0;
  workerStart = 0;
  responseStatus = 0;
};
var PerformanceObserverEntryList = class {
  static {
    __name(this, "PerformanceObserverEntryList");
  }
  static {
    __name2(this, "PerformanceObserverEntryList");
  }
  __unenv__ = true;
  getEntries() {
    return [];
  }
  getEntriesByName(_name, _type) {
    return [];
  }
  getEntriesByType(type) {
    return [];
  }
};
var Performance = class {
  static {
    __name(this, "Performance");
  }
  static {
    __name2(this, "Performance");
  }
  __unenv__ = true;
  timeOrigin = _timeOrigin;
  eventCounts = /* @__PURE__ */ new Map();
  _entries = [];
  _resourceTimingBufferSize = 0;
  navigation = void 0;
  timing = void 0;
  timerify(_fn, _options) {
    throw /* @__PURE__ */ createNotImplementedError("Performance.timerify");
  }
  get nodeTiming() {
    return nodeTiming;
  }
  eventLoopUtilization() {
    return {};
  }
  markResourceTiming() {
    return new PerformanceResourceTiming("");
  }
  onresourcetimingbufferfull = null;
  now() {
    if (this.timeOrigin === _timeOrigin) {
      return _performanceNow();
    }
    return Date.now() - this.timeOrigin;
  }
  clearMarks(markName) {
    this._entries = markName ? this._entries.filter((e) => e.name !== markName) : this._entries.filter((e) => e.entryType !== "mark");
  }
  clearMeasures(measureName) {
    this._entries = measureName ? this._entries.filter((e) => e.name !== measureName) : this._entries.filter((e) => e.entryType !== "measure");
  }
  clearResourceTimings() {
    this._entries = this._entries.filter((e) => e.entryType !== "resource" || e.entryType !== "navigation");
  }
  getEntries() {
    return this._entries;
  }
  getEntriesByName(name, type) {
    return this._entries.filter((e) => e.name === name && (!type || e.entryType === type));
  }
  getEntriesByType(type) {
    return this._entries.filter((e) => e.entryType === type);
  }
  mark(name, options) {
    const entry = new PerformanceMark(name, options);
    this._entries.push(entry);
    return entry;
  }
  measure(measureName, startOrMeasureOptions, endMark) {
    let start;
    let end;
    if (typeof startOrMeasureOptions === "string") {
      start = this.getEntriesByName(startOrMeasureOptions, "mark")[0]?.startTime;
      end = this.getEntriesByName(endMark, "mark")[0]?.startTime;
    } else {
      start = Number.parseFloat(startOrMeasureOptions?.start) || this.now();
      end = Number.parseFloat(startOrMeasureOptions?.end) || this.now();
    }
    const entry = new PerformanceMeasure(measureName, {
      startTime: start,
      detail: {
        start,
        end
      }
    });
    this._entries.push(entry);
    return entry;
  }
  setResourceTimingBufferSize(maxSize) {
    this._resourceTimingBufferSize = maxSize;
  }
  addEventListener(type, listener, options) {
    throw /* @__PURE__ */ createNotImplementedError("Performance.addEventListener");
  }
  removeEventListener(type, listener, options) {
    throw /* @__PURE__ */ createNotImplementedError("Performance.removeEventListener");
  }
  dispatchEvent(event) {
    throw /* @__PURE__ */ createNotImplementedError("Performance.dispatchEvent");
  }
  toJSON() {
    return this;
  }
};
var PerformanceObserver = class {
  static {
    __name(this, "PerformanceObserver");
  }
  static {
    __name2(this, "PerformanceObserver");
  }
  __unenv__ = true;
  static supportedEntryTypes = [];
  _callback = null;
  constructor(callback) {
    this._callback = callback;
  }
  takeRecords() {
    return [];
  }
  disconnect() {
    throw /* @__PURE__ */ createNotImplementedError("PerformanceObserver.disconnect");
  }
  observe(options) {
    throw /* @__PURE__ */ createNotImplementedError("PerformanceObserver.observe");
  }
  bind(fn) {
    return fn;
  }
  runInAsyncScope(fn, thisArg, ...args) {
    return fn.call(thisArg, ...args);
  }
  asyncId() {
    return 0;
  }
  triggerAsyncId() {
    return 0;
  }
  emitDestroy() {
    return this;
  }
};
var performance = globalThis.performance && "addEventListener" in globalThis.performance ? globalThis.performance : new Performance();
if (!("__unenv__" in performance)) {
  const proto = Performance.prototype;
  for (const key of Object.getOwnPropertyNames(proto)) {
    if (key !== "constructor" && !(key in performance)) {
      const desc = Object.getOwnPropertyDescriptor(proto, key);
      if (desc) {
        Object.defineProperty(performance, key, desc);
      }
    }
  }
}
globalThis.performance = performance;
globalThis.Performance = Performance;
globalThis.PerformanceEntry = PerformanceEntry;
globalThis.PerformanceMark = PerformanceMark;
globalThis.PerformanceMeasure = PerformanceMeasure;
globalThis.PerformanceObserver = PerformanceObserver;
globalThis.PerformanceObserverEntryList = PerformanceObserverEntryList;
globalThis.PerformanceResourceTiming = PerformanceResourceTiming;
var noop_default = Object.assign(() => {
}, { __unenv__: true });
var _console = globalThis.console;
var _ignoreErrors = true;
var _stderr = new Writable();
var _stdout = new Writable();
var log = _console?.log ?? noop_default;
var info = _console?.info ?? log;
var trace = _console?.trace ?? info;
var debug = _console?.debug ?? log;
var table = _console?.table ?? log;
var error = _console?.error ?? log;
var warn = _console?.warn ?? error;
var createTask = _console?.createTask ?? /* @__PURE__ */ notImplemented("console.createTask");
var clear = _console?.clear ?? noop_default;
var count = _console?.count ?? noop_default;
var countReset = _console?.countReset ?? noop_default;
var dir = _console?.dir ?? noop_default;
var dirxml = _console?.dirxml ?? noop_default;
var group = _console?.group ?? noop_default;
var groupEnd = _console?.groupEnd ?? noop_default;
var groupCollapsed = _console?.groupCollapsed ?? noop_default;
var profile = _console?.profile ?? noop_default;
var profileEnd = _console?.profileEnd ?? noop_default;
var time = _console?.time ?? noop_default;
var timeEnd = _console?.timeEnd ?? noop_default;
var timeLog = _console?.timeLog ?? noop_default;
var timeStamp = _console?.timeStamp ?? noop_default;
var Console = _console?.Console ?? /* @__PURE__ */ notImplementedClass("console.Console");
var _times = /* @__PURE__ */ new Map();
var _stdoutErrorHandler = noop_default;
var _stderrErrorHandler = noop_default;
var workerdConsole = globalThis["console"];
var {
  assert,
  clear: clear2,
  // @ts-expect-error undocumented public API
  context,
  count: count2,
  countReset: countReset2,
  // @ts-expect-error undocumented public API
  createTask: createTask2,
  debug: debug2,
  dir: dir2,
  dirxml: dirxml2,
  error: error2,
  group: group2,
  groupCollapsed: groupCollapsed2,
  groupEnd: groupEnd2,
  info: info2,
  log: log2,
  profile: profile2,
  profileEnd: profileEnd2,
  table: table2,
  time: time2,
  timeEnd: timeEnd2,
  timeLog: timeLog2,
  timeStamp: timeStamp2,
  trace: trace2,
  warn: warn2
} = workerdConsole;
Object.assign(workerdConsole, {
  Console,
  _ignoreErrors,
  _stderr,
  _stderrErrorHandler,
  _stdout,
  _stdoutErrorHandler,
  _times
});
var console_default = workerdConsole;
globalThis.console = console_default;
var hrtime = /* @__PURE__ */ Object.assign(/* @__PURE__ */ __name2(/* @__PURE__ */ __name(function hrtime2(startTime) {
  const now = Date.now();
  const seconds = Math.trunc(now / 1e3);
  const nanos = now % 1e3 * 1e6;
  if (startTime) {
    let diffSeconds = seconds - startTime[0];
    let diffNanos = nanos - startTime[0];
    if (diffNanos < 0) {
      diffSeconds = diffSeconds - 1;
      diffNanos = 1e9 + diffNanos;
    }
    return [diffSeconds, diffNanos];
  }
  return [seconds, nanos];
}, "hrtime2"), "hrtime"), { bigint: /* @__PURE__ */ __name2(/* @__PURE__ */ __name(function bigint() {
  return BigInt(Date.now() * 1e6);
}, "bigint"), "bigint") });
var ReadStream = class {
  static {
    __name(this, "ReadStream");
  }
  static {
    __name2(this, "ReadStream");
  }
  fd;
  isRaw = false;
  isTTY = false;
  constructor(fd) {
    this.fd = fd;
  }
  setRawMode(mode) {
    this.isRaw = mode;
    return this;
  }
};
var WriteStream = class {
  static {
    __name(this, "WriteStream");
  }
  static {
    __name2(this, "WriteStream");
  }
  fd;
  columns = 80;
  rows = 24;
  isTTY = false;
  constructor(fd) {
    this.fd = fd;
  }
  clearLine(dir3, callback) {
    callback && callback();
    return false;
  }
  clearScreenDown(callback) {
    callback && callback();
    return false;
  }
  cursorTo(x, y, callback) {
    callback && typeof callback === "function" && callback();
    return false;
  }
  moveCursor(dx, dy, callback) {
    callback && callback();
    return false;
  }
  getColorDepth(env2) {
    return 1;
  }
  hasColors(count3, env2) {
    return false;
  }
  getWindowSize() {
    return [this.columns, this.rows];
  }
  write(str, encoding, cb) {
    if (str instanceof Uint8Array) {
      str = new TextDecoder().decode(str);
    }
    try {
      console.log(str);
    } catch {
    }
    cb && typeof cb === "function" && cb();
    return false;
  }
};
var NODE_VERSION = "22.14.0";
var Process = class _Process extends EventEmitter {
  static {
    __name(this, "_Process");
  }
  static {
    __name2(this, "Process");
  }
  env;
  hrtime;
  nextTick;
  constructor(impl) {
    super();
    this.env = impl.env;
    this.hrtime = impl.hrtime;
    this.nextTick = impl.nextTick;
    for (const prop of [...Object.getOwnPropertyNames(_Process.prototype), ...Object.getOwnPropertyNames(EventEmitter.prototype)]) {
      const value = this[prop];
      if (typeof value === "function") {
        this[prop] = value.bind(this);
      }
    }
  }
  // --- event emitter ---
  emitWarning(warning, type, code) {
    console.warn(`${code ? `[${code}] ` : ""}${type ? `${type}: ` : ""}${warning}`);
  }
  emit(...args) {
    return super.emit(...args);
  }
  listeners(eventName) {
    return super.listeners(eventName);
  }
  // --- stdio (lazy initializers) ---
  #stdin;
  #stdout;
  #stderr;
  get stdin() {
    return this.#stdin ??= new ReadStream(0);
  }
  get stdout() {
    return this.#stdout ??= new WriteStream(1);
  }
  get stderr() {
    return this.#stderr ??= new WriteStream(2);
  }
  // --- cwd ---
  #cwd = "/";
  chdir(cwd2) {
    this.#cwd = cwd2;
  }
  cwd() {
    return this.#cwd;
  }
  // --- dummy props and getters ---
  arch = "";
  platform = "";
  argv = [];
  argv0 = "";
  execArgv = [];
  execPath = "";
  title = "";
  pid = 200;
  ppid = 100;
  get version() {
    return `v${NODE_VERSION}`;
  }
  get versions() {
    return { node: NODE_VERSION };
  }
  get allowedNodeEnvironmentFlags() {
    return /* @__PURE__ */ new Set();
  }
  get sourceMapsEnabled() {
    return false;
  }
  get debugPort() {
    return 0;
  }
  get throwDeprecation() {
    return false;
  }
  get traceDeprecation() {
    return false;
  }
  get features() {
    return {};
  }
  get release() {
    return {};
  }
  get connected() {
    return false;
  }
  get config() {
    return {};
  }
  get moduleLoadList() {
    return [];
  }
  constrainedMemory() {
    return 0;
  }
  availableMemory() {
    return 0;
  }
  uptime() {
    return 0;
  }
  resourceUsage() {
    return {};
  }
  // --- noop methods ---
  ref() {
  }
  unref() {
  }
  // --- unimplemented methods ---
  umask() {
    throw /* @__PURE__ */ createNotImplementedError("process.umask");
  }
  getBuiltinModule() {
    return void 0;
  }
  getActiveResourcesInfo() {
    throw /* @__PURE__ */ createNotImplementedError("process.getActiveResourcesInfo");
  }
  exit() {
    throw /* @__PURE__ */ createNotImplementedError("process.exit");
  }
  reallyExit() {
    throw /* @__PURE__ */ createNotImplementedError("process.reallyExit");
  }
  kill() {
    throw /* @__PURE__ */ createNotImplementedError("process.kill");
  }
  abort() {
    throw /* @__PURE__ */ createNotImplementedError("process.abort");
  }
  dlopen() {
    throw /* @__PURE__ */ createNotImplementedError("process.dlopen");
  }
  setSourceMapsEnabled() {
    throw /* @__PURE__ */ createNotImplementedError("process.setSourceMapsEnabled");
  }
  loadEnvFile() {
    throw /* @__PURE__ */ createNotImplementedError("process.loadEnvFile");
  }
  disconnect() {
    throw /* @__PURE__ */ createNotImplementedError("process.disconnect");
  }
  cpuUsage() {
    throw /* @__PURE__ */ createNotImplementedError("process.cpuUsage");
  }
  setUncaughtExceptionCaptureCallback() {
    throw /* @__PURE__ */ createNotImplementedError("process.setUncaughtExceptionCaptureCallback");
  }
  hasUncaughtExceptionCaptureCallback() {
    throw /* @__PURE__ */ createNotImplementedError("process.hasUncaughtExceptionCaptureCallback");
  }
  initgroups() {
    throw /* @__PURE__ */ createNotImplementedError("process.initgroups");
  }
  openStdin() {
    throw /* @__PURE__ */ createNotImplementedError("process.openStdin");
  }
  assert() {
    throw /* @__PURE__ */ createNotImplementedError("process.assert");
  }
  binding() {
    throw /* @__PURE__ */ createNotImplementedError("process.binding");
  }
  // --- attached interfaces ---
  permission = { has: /* @__PURE__ */ notImplemented("process.permission.has") };
  report = {
    directory: "",
    filename: "",
    signal: "SIGUSR2",
    compact: false,
    reportOnFatalError: false,
    reportOnSignal: false,
    reportOnUncaughtException: false,
    getReport: /* @__PURE__ */ notImplemented("process.report.getReport"),
    writeReport: /* @__PURE__ */ notImplemented("process.report.writeReport")
  };
  finalization = {
    register: /* @__PURE__ */ notImplemented("process.finalization.register"),
    unregister: /* @__PURE__ */ notImplemented("process.finalization.unregister"),
    registerBeforeExit: /* @__PURE__ */ notImplemented("process.finalization.registerBeforeExit")
  };
  memoryUsage = Object.assign(() => ({
    arrayBuffers: 0,
    rss: 0,
    external: 0,
    heapTotal: 0,
    heapUsed: 0
  }), { rss: /* @__PURE__ */ __name2(() => 0, "rss") });
  // --- undefined props ---
  mainModule = void 0;
  domain = void 0;
  // optional
  send = void 0;
  exitCode = void 0;
  channel = void 0;
  getegid = void 0;
  geteuid = void 0;
  getgid = void 0;
  getgroups = void 0;
  getuid = void 0;
  setegid = void 0;
  seteuid = void 0;
  setgid = void 0;
  setgroups = void 0;
  setuid = void 0;
  // internals
  _events = void 0;
  _eventsCount = void 0;
  _exiting = void 0;
  _maxListeners = void 0;
  _debugEnd = void 0;
  _debugProcess = void 0;
  _fatalException = void 0;
  _getActiveHandles = void 0;
  _getActiveRequests = void 0;
  _kill = void 0;
  _preload_modules = void 0;
  _rawDebug = void 0;
  _startProfilerIdleNotifier = void 0;
  _stopProfilerIdleNotifier = void 0;
  _tickCallback = void 0;
  _disconnect = void 0;
  _handleQueue = void 0;
  _pendingMessage = void 0;
  _channel = void 0;
  _send = void 0;
  _linkedBinding = void 0;
};
var globalProcess = globalThis["process"];
var getBuiltinModule = globalProcess.getBuiltinModule;
var workerdProcess = getBuiltinModule("node:process");
var unenvProcess = new Process({
  env: globalProcess.env,
  hrtime,
  // `nextTick` is available from workerd process v1
  nextTick: workerdProcess.nextTick
});
var { exit, features, platform } = workerdProcess;
var {
  _channel,
  _debugEnd,
  _debugProcess,
  _disconnect,
  _events,
  _eventsCount,
  _exiting,
  _fatalException,
  _getActiveHandles,
  _getActiveRequests,
  _handleQueue,
  _kill,
  _linkedBinding,
  _maxListeners,
  _pendingMessage,
  _preload_modules,
  _rawDebug,
  _send,
  _startProfilerIdleNotifier,
  _stopProfilerIdleNotifier,
  _tickCallback,
  abort,
  addListener,
  allowedNodeEnvironmentFlags,
  arch,
  argv,
  argv0,
  assert: assert2,
  availableMemory,
  binding,
  channel,
  chdir,
  config,
  connected,
  constrainedMemory,
  cpuUsage,
  cwd,
  debugPort,
  disconnect,
  dlopen,
  domain,
  emit,
  emitWarning,
  env,
  eventNames,
  execArgv,
  execPath,
  exitCode,
  finalization,
  getActiveResourcesInfo,
  getegid,
  geteuid,
  getgid,
  getgroups,
  getMaxListeners,
  getuid,
  hasUncaughtExceptionCaptureCallback,
  hrtime: hrtime3,
  initgroups,
  kill,
  listenerCount,
  listeners,
  loadEnvFile,
  mainModule,
  memoryUsage,
  moduleLoadList,
  nextTick,
  off,
  on,
  once,
  openStdin,
  permission,
  pid,
  ppid,
  prependListener,
  prependOnceListener,
  rawListeners,
  reallyExit,
  ref,
  release,
  removeAllListeners,
  removeListener,
  report,
  resourceUsage,
  send,
  setegid,
  seteuid,
  setgid,
  setgroups,
  setMaxListeners,
  setSourceMapsEnabled,
  setuid,
  setUncaughtExceptionCaptureCallback,
  sourceMapsEnabled,
  stderr,
  stdin,
  stdout,
  throwDeprecation,
  title,
  traceDeprecation,
  umask,
  unref,
  uptime,
  version,
  versions
} = unenvProcess;
var _process = {
  abort,
  addListener,
  allowedNodeEnvironmentFlags,
  hasUncaughtExceptionCaptureCallback,
  setUncaughtExceptionCaptureCallback,
  loadEnvFile,
  sourceMapsEnabled,
  arch,
  argv,
  argv0,
  chdir,
  config,
  connected,
  constrainedMemory,
  availableMemory,
  cpuUsage,
  cwd,
  debugPort,
  dlopen,
  disconnect,
  emit,
  emitWarning,
  env,
  eventNames,
  execArgv,
  execPath,
  exit,
  finalization,
  features,
  getBuiltinModule,
  getActiveResourcesInfo,
  getMaxListeners,
  hrtime: hrtime3,
  kill,
  listeners,
  listenerCount,
  memoryUsage,
  nextTick,
  on,
  off,
  once,
  pid,
  platform,
  ppid,
  prependListener,
  prependOnceListener,
  rawListeners,
  release,
  removeAllListeners,
  removeListener,
  report,
  resourceUsage,
  setMaxListeners,
  setSourceMapsEnabled,
  stderr,
  stdin,
  stdout,
  title,
  throwDeprecation,
  traceDeprecation,
  umask,
  uptime,
  version,
  versions,
  // @ts-expect-error old API
  domain,
  initgroups,
  moduleLoadList,
  reallyExit,
  openStdin,
  assert: assert2,
  binding,
  send,
  exitCode,
  channel,
  getegid,
  geteuid,
  getgid,
  getgroups,
  getuid,
  setegid,
  seteuid,
  setgid,
  setgroups,
  setuid,
  permission,
  mainModule,
  _events,
  _eventsCount,
  _exiting,
  _maxListeners,
  _debugEnd,
  _debugProcess,
  _fatalException,
  _getActiveHandles,
  _getActiveRequests,
  _kill,
  _preload_modules,
  _rawDebug,
  _startProfilerIdleNotifier,
  _stopProfilerIdleNotifier,
  _tickCallback,
  _disconnect,
  _handleQueue,
  _pendingMessage,
  _channel,
  _send,
  _linkedBinding
};
var process_default = _process;
globalThis.process = process_default;
var SESSION_COOKIE = "wl_session";
var SESSION_MS = 30 * 24 * 3600 * 1e3;
var PEBBLE_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
var json = /* @__PURE__ */ __name2((data, status = 200, extra = {}) => new Response(JSON.stringify(data), { status, headers: { ...PEBBLE_HEADERS, ...extra } }), "json");
var enc = new TextEncoder();
var hex = /* @__PURE__ */ __name2((buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join(""), "hex");
async function sha256hex(text) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}
__name(sha256hex, "sha256hex");
__name2(sha256hex, "sha256hex");
async function hmacHex(secret, text) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
}
__name(hmacHex, "hmacHex");
__name2(hmacHex, "hmacHex");
function timingEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
__name(timingEqual, "timingEqual");
__name2(timingEqual, "timingEqual");
function getCookie(request, name) {
  const raw = request.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i > -1 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return "";
}
__name(getCookie, "getCookie");
__name2(getCookie, "getCookie");
var sleep = /* @__PURE__ */ __name2((ms) => new Promise((r) => setTimeout(r, ms)), "sleep");
function sameOrigin(request, url) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === url.host;
  } catch (e) {
    return false;
  }
}
__name(sameOrigin, "sameOrigin");
__name2(sameOrigin, "sameOrigin");
async function currentUser(request, env2) {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const tokenHash = await sha256hex(token);
  const row = await env2.tspdt_users.prepare("SELECT u.id, u.username, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?").bind(tokenHash).first();
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    await env2.tspdt_users.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
    return null;
  }
  return { id: row.id, username: row.username };
}
__name(currentUser, "currentUser");
__name2(currentUser, "currentUser");
async function createSession(env2, userId, request) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const tokenHash = await sha256hex(token);
  const now = Date.now();
  const ua = (request && request.headers.get("User-Agent") || "").slice(0, 200);
  const ipHash = await sha256hex(clientIp(request || { headers: { get: /* @__PURE__ */ __name2(() => "", "get") } }));
  await env2.tspdt_users.prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at, last_seen_at, ua, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(tokenHash, userId, now, now + SESSION_MS, now, ua, ipHash).run();
  await env2.tspdt_users.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now).run();
  return `${SESSION_COOKIE}=${token}; Path=/; Max-Age=${SESSION_MS / 1e3}; HttpOnly; Secure; SameSite=Lax`;
}
__name(createSession, "createSession");
__name2(createSession, "createSession");
var USER_RE = /^[\p{L}\p{N}_-]{2,20}$/u;
var VERIFIER_RE = /^[A-Za-z0-9+/]{43}=?$/;
var SID_RE = /^\d{1,12}$/;
var UID_RE = /^[A-Za-z0-9._-]{1,40}$/;
var DOUBAN_PAGE_SIZE = 30;
var DOUBAN_MAX_START = 4500;
var IMPORT_MAX_SIDS = 1e3;
var MIN_WATCH_AT = Date.UTC(1980, 0, 1);
var DOUBAN_HEADERS = {
  "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "referer": "https://movie.douban.com/",
  "accept": "text/html,application/xhtml+xml",
  "accept-language": "zh-CN,zh;q=0.9"
};
function clientIp(request) {
  return request.headers.get("CF-Connecting-IP") || "unknown";
}
__name(clientIp, "clientIp");
__name2(clientIp, "clientIp");
function cleanDoubanText(html, max) {
  const text = String(html).replace(/<span class="pl">[\s\S]*?<\/span>/g, " ").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (m, n) => {
    const c = Number(n);
    return Number.isFinite(c) && c > 0 && c < 1114112 ? String.fromCodePoint(c) : m;
  }).replace(/\s+/g, " ").trim();
  return text ? text.slice(0, max) : null;
}
__name(cleanDoubanText, "cleanDoubanText");
__name2(cleanDoubanText, "cleanDoubanText");
async function throttleCheck(env2, key) {
  const row = await env2.tspdt_users.prepare("SELECT fails, window_start FROM auth_throttle WHERE k = ?").bind(key).first();
  if (!row) return 0;
  if (Date.now() - row.window_start > 10 * 60 * 1e3) return 0;
  return row.fails || 0;
}
__name(throttleCheck, "throttleCheck");
__name2(throttleCheck, "throttleCheck");
async function throttleFail(env2, key) {
  const now = Date.now();
  await env2.tspdt_users.prepare(
    "INSERT INTO auth_throttle (k, fails, window_start) VALUES (?, 1, ?) ON CONFLICT(k) DO UPDATE SET fails = CASE WHEN ? - window_start > 600000 THEN 1 ELSE fails + 1 END, window_start = CASE WHEN ? - window_start > 600000 THEN ? ELSE window_start END"
  ).bind(key, now, now, now, now).run();
}
__name(throttleFail, "throttleFail");
__name2(throttleFail, "throttleFail");
async function throttleClear(env2, key) {
  await env2.tspdt_users.prepare("DELETE FROM auth_throttle WHERE k = ?").bind(key).run();
}
__name(throttleClear, "throttleClear");
__name2(throttleClear, "throttleClear");
async function readJson(request) {
  const type = request.headers.get("content-type") || "";
  if (!type.includes("application/json")) return null;
  try {
    return await request.json();
  } catch (e) {
    return null;
  }
}
__name(readJson, "readJson");
__name2(readJson, "readJson");
var worker_default = {
  async fetch(request, env2) {
    const url = new URL(request.url);
    const path = url.pathname;
    const LEGACY_HOST = "tspdt-watchlist.pages.dev";
    if (url.hostname === LEGACY_HOST && request.method === "GET" && !path.startsWith("/api/") && path !== "/sw.js" && (request.headers.get("accept") || "").includes("text/html")) {
      return Response.redirect("https://cinefold.pages.dev" + path + url.search, 301);
    }
    try {
      if (path.startsWith("/api/")) {
        if (request.method !== "GET" && request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
        if (request.method === "POST" && !sameOrigin(request, url)) return json({ error: "bad_origin" }, 403);
        if (path === "/api/health" && request.method === "GET") {
          const row = await env2.tspdt_users.prepare("SELECT 1 AS ok").first();
          return json({ ok: !!(row && row.ok === 1) });
        }
        if (path === "/api/register" && request.method === "POST") {
          if (!env2.AUTH_PEPPER) return json({ error: "server_not_configured" }, 500);
          const body = await readJson(request);
          if (!body) return json({ error: "bad_json" }, 400);
          const username = String(body.username || "").trim();
          const verifier = String(body.verifier || "");
          const iterations = Number(body.iterations || 0);
          if (!USER_RE.test(username)) return json({ error: "\u7528\u6237\u540D\u9700\u4E3A 2\u201320 \u4F4D\u5B57\u6BCD\u3001\u6570\u5B57\u3001\u4E0B\u5212\u7EBF\u3001\u77ED\u6A2A\u7EBF\u6216\u4E2D\u6587" }, 400);
          if (!VERIFIER_RE.test(verifier)) return json({ error: "\u5BA2\u6237\u7AEF\u5BC6\u7801\u6821\u9A8C\u503C\u65E0\u6548" }, 400);
          if (!(iterations >= 1e5 && iterations <= 2e6)) return json({ error: "invalid_iterations" }, 400);
          const lc = username.toLowerCase();
          const verifierHash = await hmacHex(env2.AUTH_PEPPER, "v1:" + verifier);
          const now = Date.now();
          let userId;
          try {
            const res = await env2.tspdt_users.prepare("INSERT INTO users (username, username_lc, verifier_hash, kdf_iterations, display_name, created_at, updated_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(username, lc, verifierHash, Math.round(iterations), username, now, now, now).run();
            userId = res.meta.last_row_id;
          } catch (e) {
            if (String(e.message || e).toLowerCase().includes("unique")) return json({ error: "\u8BE5\u7528\u6237\u540D\u5DF2\u88AB\u6CE8\u518C" }, 409);
            throw e;
          }
          const cookie = await createSession(env2, userId, request);
          return json({ user: { username }, marks: [], markTimes: [], ratings: [] }, 200, { "Set-Cookie": cookie });
        }
        if (path === "/api/login" && request.method === "POST") {
          if (!env2.AUTH_PEPPER) return json({ error: "server_not_configured" }, 500);
          const body = await readJson(request);
          if (!body) return json({ error: "bad_json" }, 400);
          const username = String(body.username || "").trim();
          const verifier = String(body.verifier || "");
          if (!USER_RE.test(username) || !VERIFIER_RE.test(verifier)) return json({ error: "\u7528\u6237\u540D\u6216\u5BC6\u7801\u4E0D\u6B63\u786E" }, 401);
          const lc = username.toLowerCase();
          const throttleKey = clientIp(request) + ":" + lc;
          const fails = await throttleCheck(env2, throttleKey);
          if (fails >= 10) return json({ error: "\u5C1D\u8BD5\u6B21\u6570\u8FC7\u591A\uFF0C\u8BF7 10 \u5206\u949F\u540E\u518D\u8BD5" }, 429);
          const user = await env2.tspdt_users.prepare("SELECT id, username, verifier_hash FROM users WHERE username_lc = ?").bind(lc).first();
          const expected = user ? user.verifier_hash : await hmacHex(env2.AUTH_PEPPER, "v1:missing");
          const given = await hmacHex(env2.AUTH_PEPPER, "v1:" + verifier);
          if (!user || !timingEqual(given, expected)) {
            await throttleFail(env2, throttleKey);
            await sleep(400);
            return json({ error: "\u7528\u6237\u540D\u6216\u5BC6\u7801\u4E0D\u6B63\u786E" }, 401);
          }
          await throttleClear(env2, throttleKey);
          await env2.tspdt_users.prepare("UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?").bind(Date.now(), Date.now(), user.id).run();
          const cookie = await createSession(env2, user.id, request);
          const marks = await env2.tspdt_users.prepare(
            "SELECT m.douban_id AS sid, COALESCE(mk.watched_at, mk.created_at) AS at, mk.rating AS rating FROM marks mk JOIN movies m ON m.id = mk.movie_id WHERE mk.user_id = ? AND mk.status = ?"
          ).bind(user.id, "watched").all();
          const rows = marks.results || [];
          return json({
            user: { username: user.username },
            marks: rows.map((r) => r.sid),
            markTimes: rows.map((r) => [r.sid, r.at]),
            ratings: rows.filter((r) => r.rating != null).map((r) => [r.sid, r.rating])
          }, 200, { "Set-Cookie": cookie });
        }
        if (path === "/api/logout" && request.method === "POST") {
          const token = getCookie(request, SESSION_COOKIE);
          if (token) {
            await env2.tspdt_users.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256hex(token)).run();
          }
          return json({ ok: true }, 200, { "Set-Cookie": `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` });
        }
        if (path === "/api/catalogs" && request.method === "GET") {
          const rows = await env2.tspdt_users.prepare(
            "SELECT c.slug, c.title, c.description, c.source, c.source_id, COUNT(ci.movie_id) AS count FROM catalogs c LEFT JOIN catalog_items ci ON ci.catalog_id = c.id WHERE c.is_public = 1 GROUP BY c.id ORDER BY c.id"
          ).all();
          return json({ catalogs: rows.results || [] });
        }
        if (path === "/api/me" && request.method === "GET") {
          const user = await currentUser(request, env2);
          if (!user) return json({ user: null }, 401);
          const marks = await env2.tspdt_users.prepare(
            "SELECT m.douban_id AS sid, COALESCE(mk.watched_at, mk.created_at) AS at, mk.rating AS rating FROM marks mk JOIN movies m ON m.id = mk.movie_id WHERE mk.user_id = ? AND mk.status = ?"
          ).bind(user.id, "watched").all();
          const rows = marks.results || [];
          return json({
            user: { username: user.username },
            marks: rows.map((r) => r.sid),
            markTimes: rows.map((r) => [r.sid, r.at]),
            ratings: rows.filter((r) => r.rating != null).map((r) => [r.sid, r.rating])
          });
        }
        if (path === "/api/marks" && request.method === "GET") {
          const user = await currentUser(request, env2);
          if (!user) return json({ error: "login_required" }, 401);
          const sid = String(url.searchParams.get("sid") || "");
          if (!SID_RE.test(sid)) return json({ error: "invalid_sid" }, 400);
          const row = await env2.tspdt_users.prepare(
            "SELECT mk.rating, mk.comment, COALESCE(mk.watched_at, mk.created_at) AS at FROM marks mk JOIN movies m ON m.id = mk.movie_id WHERE mk.user_id = ? AND mk.status = ? AND m.douban_id = ?"
          ).bind(user.id, "watched", sid).first();
          return json({
            mark: row ? { watched: true, at: row.at, rating: row.rating, comment: row.comment || null } : null
          });
        }
        if (path === "/api/marks" && request.method === "POST") {
          const user = await currentUser(request, env2);
          if (!user) return json({ error: "login_required" }, 401);
          const body = await readJson(request);
          if (!body) return json({ error: "bad_json" }, 400);
          const sid = String(body.sid || "");
          const watched = !!body.watched;
          const hasRating = Object.prototype.hasOwnProperty.call(body, "rating");
          let rating = null;
          if (hasRating && body.rating != null) {
            rating = Number(body.rating);
            if (!Number.isFinite(rating) || rating < 0 || rating > 10) return json({ error: "invalid_rating" }, 400);
            rating = Math.round(rating * 2) / 2;
          }
          const hasComment = Object.prototype.hasOwnProperty.call(body, "comment");
          let comment = null;
          if (hasComment && body.comment != null) {
            comment = String(body.comment).replace(/\s+/g, " ").trim().slice(0, 1e3) || null;
          }
          if (!SID_RE.test(sid)) return json({ error: "invalid_sid" }, 400);
          const movie = await env2.tspdt_users.prepare("SELECT id FROM movies WHERE douban_id = ?").bind(sid).first();
          if (!movie) return json({ error: "movie_not_found" }, 404);
          const now = Date.now();
          if (watched) {
            await env2.tspdt_users.prepare(
              "INSERT INTO marks (user_id, movie_id, status, watched_at, created_at, updated_at) VALUES (?, ?, 'watched', ?, ?, ?) ON CONFLICT(user_id, movie_id) DO UPDATE SET status = 'watched', watched_at = COALESCE(marks.watched_at, excluded.watched_at), updated_at = excluded.updated_at"
            ).bind(user.id, movie.id, now, now, now).run();
            const sets = [], binds = [];
            if (hasRating) {
              sets.push("rating = ?");
              binds.push(rating);
            }
            if (hasComment) {
              sets.push("comment = ?");
              binds.push(comment);
            }
            if (sets.length) {
              sets.push("updated_at = ?");
              binds.push(now, user.id, movie.id);
              await env2.tspdt_users.prepare("UPDATE marks SET " + sets.join(", ") + " WHERE user_id = ? AND movie_id = ?").bind(...binds).run();
            }
          } else {
            await env2.tspdt_users.prepare("DELETE FROM marks WHERE user_id = ? AND movie_id = ?").bind(user.id, movie.id).run();
          }
          const cnt = await env2.tspdt_users.prepare("SELECT COUNT(*) AS n FROM marks WHERE user_id = ? AND status = 'watched'").bind(user.id).first();
          return json({ ok: true, count: cnt && cnt.n || 0, rating, comment });
        }
        if (path === "/api/marks/import" && request.method === "POST") {
          const user = await currentUser(request, env2);
          if (!user) return json({ error: "login_required" }, 401);
          const body = await readJson(request);
          if (!body) return json({ error: "bad_json" }, 400);
          const raw = Array.isArray(body.items) ? body.items : Array.isArray(body.sids) ? body.sids : [];
          const now = Date.now();
          const bySid = /* @__PURE__ */ new Map();
          for (const it of raw) {
            const rec = typeof it === "object" && it !== null ? it : { sid: it };
            const sid = String(rec.sid || "");
            if (!SID_RE.test(sid)) continue;
            let at = Number(rec.at);
            if (!Number.isFinite(at) || at < MIN_WATCH_AT || at > now + 864e5) at = null;
            let rating = null;
            if (rec.rating != null) {
              rating = Number(rec.rating);
              if (!Number.isFinite(rating) || rating < 0 || rating > 10) rating = null;
              else rating = Math.round(rating * 2) / 2;
            }
            let comment = typeof rec.comment === "string" ? rec.comment.replace(/\s+/g, " ").trim().slice(0, 1e3) || null : null;
            const prev = bySid.get(sid);
            if (!prev) bySid.set(sid, { at, rating, comment });
            else {
              if (prev.at == null && at != null) prev.at = at;
              if (prev.rating == null && rating != null) prev.rating = rating;
              if (!prev.comment && comment) prev.comment = comment;
            }
          }
          const items = [...bySid.entries()].map(([sid, rec]) => ({ sid, at: rec.at, rating: rec.rating, comment: rec.comment }));
          if (!items.length) return json({ error: "\u6CA1\u6709\u53EF\u5BFC\u5165\u7684\u5F71\u7247" }, 400);
          if (items.length > IMPORT_MAX_SIDS) return json({ error: "\u5355\u6B21\u6700\u591A\u5BFC\u5165 " + IMPORT_MAX_SIDS + " \u90E8" }, 400);
          await env2.tspdt_users.prepare(
            "INSERT INTO marks (user_id, movie_id, status, watched_at, rating, comment, created_at, updated_at) SELECT ?, m.id, 'watched', json_extract(j.value, '$.at'), json_extract(j.value, '$.rating'), json_extract(j.value, '$.comment'), ?, ? FROM movies m JOIN json_each(?) j ON json_extract(j.value, '$.sid') = m.douban_id WHERE 1 ON CONFLICT(user_id, movie_id) DO UPDATE SET status = 'watched', watched_at = COALESCE(excluded.watched_at, marks.watched_at, excluded.updated_at), rating = COALESCE(marks.rating, excluded.rating), comment = COALESCE(marks.comment, excluded.comment), updated_at = excluded.updated_at"
          ).bind(user.id, now, now, JSON.stringify(items)).run();
          const cnt = await env2.tspdt_users.prepare("SELECT COUNT(*) AS n FROM marks WHERE user_id = ? AND status = 'watched'").bind(user.id).first();
          return json({ ok: true, count: cnt && cnt.n || 0 });
        }
        if (path === "/api/marks/clear" && request.method === "POST") {
          const user = await currentUser(request, env2);
          if (!user) return json({ error: "login_required" }, 401);
          const res = await env2.tspdt_users.prepare("DELETE FROM marks WHERE user_id = ?").bind(user.id).run();
          return json({ ok: true, count: res.meta && res.meta.changes || 0 });
        }
        if (path === "/api/import/douban" && request.method === "GET") {
          const user = await currentUser(request, env2);
          if (!user) return json({ error: "login_required" }, 401);
          const uid = String(url.searchParams.get("uid") || "").trim();
          const start = Number(url.searchParams.get("start") || 0);
          if (!UID_RE.test(uid)) return json({ error: "\u8C46\u74E3 ID \u683C\u5F0F\u4E0D\u6B63\u786E" }, 400);
          if (!(Number.isInteger(start) && start >= 0 && start <= DOUBAN_MAX_START && start % DOUBAN_PAGE_SIZE === 0)) {
            return json({ error: "invalid_start" }, 400);
          }
          let res;
          try {
            res = await fetch(
              "https://movie.douban.com/people/" + uid + "/collect?start=" + start + "&sort=time&rating=all&filter=all&mode=list",
              { headers: DOUBAN_HEADERS, redirect: "follow" }
            );
          } catch (e) {
            return json({ error: "\u8BFB\u53D6\u8C46\u74DC\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 502);
          }
          if (!String(res.url || "").startsWith("https://movie.douban.com/")) {
            return json({ error: "\u8C46\u74DC\u8981\u6C42\u5B89\u5168\u9A8C\u8BC1\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5" }, 502);
          }
          if (res.status === 404) return json({ error: "\u6CA1\u6709\u627E\u5230\u8FD9\u4E2A\u8C46\u74DC\u7528\u6237" }, 404);
          if (res.status === 403) return json({ error: "\u8BE5\u7528\u6237\u7684\u6536\u85CF\u4E0D\u516C\u5F00\uFF0C\u65E0\u6CD5\u8BFB\u53D6" }, 403);
          if (res.status !== 200) return json({ error: "\u8C46\u74DC\u6682\u65F6\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 502);
          const page = await res.text();
          if (page.includes("\u6CA1\u6709\u6743\u9650") || page.includes("\u4EC5\u81EA\u5DF1\u53EF\u89C1")) {
            return json({ error: "\u8BE5\u7528\u6237\u7684\u6536\u85CF\u4E0D\u516C\u5F00\uFF0C\u65E0\u6CD5\u8BFB\u53D6" }, 403);
          }
          const seen = /* @__PURE__ */ new Map();
          for (const chunk of page.split(/<div class="item(?:[^"]*)?"/).slice(1)) {
            const sidMatch = chunk.match(/subject\/(\d+)/);
            if (!sidMatch) continue;
            const sid = sidMatch[1];
            const dateDiv = chunk.match(/<div class="date"[^>]*>([\s\S]*?)<\/div>/);
            const dateSpan = dateDiv ? null : chunk.match(/<span class="date"[^>]*>([\s\S]*?)<\/span>/);
            const dateScope = dateDiv ? dateDiv[1] : dateSpan ? dateSpan[1] : "";
            let at = null;
            const dateMatch = dateScope.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
            if (dateMatch) {
              const [y, m, d] = [Number(dateMatch[1]), Number(dateMatch[2]), Number(dateMatch[3])];
              const t = Date.UTC(y, m - 1, d, 12);
              if (Number.isFinite(t) && t >= MIN_WATCH_AT && t <= Date.now() + 864e5) at = t;
            }
            const starMatch = chunk.match(/class="rating([1-5])-t"/) || chunk.match(/class="allstar([1-5])0[\s"]/);
            const rating = starMatch ? Number(starMatch[1]) * 2 : null;
            const cm = chunk.match(/<div class="comment">([\s\S]*?)<\/div>/);
            const comment = cm ? cleanDoubanText(cm[1], 1e3) : null;
            const prev = seen.get(sid);
            if (!prev) seen.set(sid, { at, rating, comment });
            else {
              if (prev.at == null && at != null) prev.at = at;
              if (prev.rating == null && rating != null) prev.rating = rating;
              if (!prev.comment && comment) prev.comment = comment;
            }
          }
          const items = [...seen.entries()].map(([sid, rec]) => ({ sid, at: rec.at, rating: rec.rating, comment: rec.comment }));
          const sids = items.map((x) => x.sid);
          const totalMatch = page.match(/看过的影视\((\d+)\)/);
          const total = totalMatch ? Number(totalMatch[1]) : null;
          if (!sids.length && total && start + DOUBAN_PAGE_SIZE <= total) {
            return json({ error: "\u8C46\u74E3\u8FD4\u56DE\u4E86\u5F02\u5E38\u9875\u9762\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5" }, 502);
          }
          let matched = [];
          let matchedItems = [];
          if (sids.length) {
            const rows = await env2.tspdt_users.prepare(
              "SELECT douban_id FROM movies WHERE douban_id IN (" + sids.map(() => "?").join(",") + ")"
            ).bind(...sids).all();
            const libSet = new Set((rows.results || []).map((r) => r.douban_id));
            matched = sids.filter((s) => libSet.has(s));
            matchedItems = items.filter((x) => libSet.has(x.sid));
          }
          return json({
            matched,
            items: matchedItems,
            scanned: sids.length,
            total,
            done: sids.length === 0,
            next: start + DOUBAN_PAGE_SIZE
          });
        }
        return json({ error: "not_found" }, 404);
      }
    } catch (e) {
      return json({ error: "server_error" }, 500);
    }
    return env2.ASSETS.fetch(request);
  }
};
var drainBody = /* @__PURE__ */ __name2(async (request, env2, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env2);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
__name2(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name2(async (request, env2, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env2);
  } catch (e) {
    const error3 = reduceError(e);
    const body = JSON.stringify(error3);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = worker_default;
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
__name2(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env2, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env2, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
__name2(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env2, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env2, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");
__name2(__facade_invoke__, "__facade_invoke__");
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  static {
    __name(this, "___Facade_ScheduledController__");
  }
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name2(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name2(function(request, env2, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env2, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env2, ctx) {
      const dispatcher = /* @__PURE__ */ __name2(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env2, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env2, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
__name2(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name2((request, env2, ctx) => {
      this.env = env2;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name2((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
__name2(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;

// ../../../.npm/_npx/d77349f55c2be1c0/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody2 = /* @__PURE__ */ __name(async (request, env2, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env2);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default2 = drainBody2;

// ../../../.npm/_npx/d77349f55c2be1c0/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError2(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError2(e.cause)
  };
}
__name(reduceError2, "reduceError");
var jsonError2 = /* @__PURE__ */ __name(async (request, env2, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env2);
  } catch (e) {
    const error3 = reduceError2(e);
    const body = JSON.stringify(error3);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default2 = jsonError2;

// .wrangler/tmp/bundle-jXPFx7/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__2 = [
  middleware_ensure_req_body_drained_default2,
  middleware_miniflare3_json_error_default2
];
var middleware_insertion_facade_default2 = middleware_loader_entry_default;

// ../../../.npm/_npx/d77349f55c2be1c0/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__2 = [];
function __facade_register__2(...args) {
  __facade_middleware__2.push(...args.flat());
}
__name(__facade_register__2, "__facade_register__");
function __facade_invokeChain__2(request, env2, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__2(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env2, ctx, middlewareCtx);
}
__name(__facade_invokeChain__2, "__facade_invokeChain__");
function __facade_invoke__2(request, env2, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__2(request, env2, ctx, dispatch, [
    ...__facade_middleware__2,
    finalMiddleware
  ]);
}
__name(__facade_invoke__2, "__facade_invoke__");

// .wrangler/tmp/bundle-jXPFx7/middleware-loader.entry.ts
var __Facade_ScheduledController__2 = class ___Facade_ScheduledController__2 {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__2)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler2(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env2, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env2, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env2, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__2(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env2, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__2(request, env2, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler2, "wrapExportedHandler");
function wrapWorkerEntrypoint2(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env2, ctx) => {
      this.env = env2;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__2(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__2(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint2, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY2;
if (typeof middleware_insertion_facade_default2 === "object") {
  WRAPPED_ENTRY2 = wrapExportedHandler2(middleware_insertion_facade_default2);
} else if (typeof middleware_insertion_facade_default2 === "function") {
  WRAPPED_ENTRY2 = wrapWorkerEntrypoint2(middleware_insertion_facade_default2);
}
var middleware_loader_entry_default2 = WRAPPED_ENTRY2;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__2 as __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default2 as default
};
//# sourceMappingURL=bundledWorker-0.6425693184442182.js.map
