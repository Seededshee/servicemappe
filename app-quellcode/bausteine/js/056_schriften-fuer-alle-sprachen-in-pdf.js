/* ⟪Baustein dl⟫ */
/* regenerator-runtime 0.14 (MIT, Meta): fontkit braucht es für indische Schriften */
/**
 * Copyright (c) 2014-present, Facebook, Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

var runtime = (function (exports) {
  "use strict";

  var Op = Object.prototype;
  var hasOwn = Op.hasOwnProperty;
  var defineProperty = Object.defineProperty || function (obj, key, desc) { obj[key] = desc.value; };
  var undefined; // More compressible than void 0.
  var $Symbol = typeof Symbol === "function" ? Symbol : {};
  var iteratorSymbol = $Symbol.iterator || "@@iterator";
  var asyncIteratorSymbol = $Symbol.asyncIterator || "@@asyncIterator";
  var toStringTagSymbol = $Symbol.toStringTag || "@@toStringTag";

  function define(obj, key, value) {
    Object.defineProperty(obj, key, {
      value: value,
      enumerable: true,
      configurable: true,
      writable: true
    });
    return obj[key];
  }
  try {
    // IE 8 has a broken Object.defineProperty that only works on DOM objects.
    define({}, "");
  } catch (err) {
    define = function(obj, key, value) {
      return obj[key] = value;
    };
  }

  function wrap(innerFn, outerFn, self, tryLocsList) {
    // If outerFn provided and outerFn.prototype is a Generator, then outerFn.prototype instanceof Generator.
    var protoGenerator = outerFn && outerFn.prototype instanceof Generator ? outerFn : Generator;
    var generator = Object.create(protoGenerator.prototype);
    var context = new Context(tryLocsList || []);

    // The ._invoke method unifies the implementations of the .next,
    // .throw, and .return methods.
    defineProperty(generator, "_invoke", { value: makeInvokeMethod(innerFn, self, context) });

    return generator;
  }
  exports.wrap = wrap;

  // Try/catch helper to minimize deoptimizations. Returns a completion
  // record like context.tryEntries[i].completion. This interface could
  // have been (and was previously) designed to take a closure to be
  // invoked without arguments, but in all the cases we care about we
  // already have an existing method we want to call, so there's no need
  // to create a new function object. We can even get away with assuming
  // the method takes exactly one argument, since that happens to be true
  // in every case, so we don't have to touch the arguments object. The
  // only additional allocation required is the completion record, which
  // has a stable shape and so hopefully should be cheap to allocate.
  function tryCatch(fn, obj, arg) {
    try {
      return { type: "normal", arg: fn.call(obj, arg) };
    } catch (err) {
      return { type: "throw", arg: err };
    }
  }

  var GenStateSuspendedStart = "suspendedStart";
  var GenStateSuspendedYield = "suspendedYield";
  var GenStateExecuting = "executing";
  var GenStateCompleted = "completed";

  // Returning this object from the innerFn has the same effect as
  // breaking out of the dispatch switch statement.
  var ContinueSentinel = {};

  // Dummy constructor functions that we use as the .constructor and
  // .constructor.prototype properties for functions that return Generator
  // objects. For full spec compliance, you may wish to configure your
  // minifier not to mangle the names of these two functions.
  function Generator() {}
  function GeneratorFunction() {}
  function GeneratorFunctionPrototype() {}

  // This is a polyfill for %IteratorPrototype% for environments that
  // don't natively support it.
  var IteratorPrototype = {};
  define(IteratorPrototype, iteratorSymbol, function () {
    return this;
  });

  var getProto = Object.getPrototypeOf;
  var NativeIteratorPrototype = getProto && getProto(getProto(values([])));
  if (NativeIteratorPrototype &&
      NativeIteratorPrototype !== Op &&
      hasOwn.call(NativeIteratorPrototype, iteratorSymbol)) {
    // This environment has a native %IteratorPrototype%; use it instead
    // of the polyfill.
    IteratorPrototype = NativeIteratorPrototype;
  }

  var Gp = GeneratorFunctionPrototype.prototype =
    Generator.prototype = Object.create(IteratorPrototype);
  GeneratorFunction.prototype = GeneratorFunctionPrototype;
  defineProperty(Gp, "constructor", { value: GeneratorFunctionPrototype, configurable: true });
  defineProperty(
    GeneratorFunctionPrototype,
    "constructor",
    { value: GeneratorFunction, configurable: true }
  );
  GeneratorFunction.displayName = define(
    GeneratorFunctionPrototype,
    toStringTagSymbol,
    "GeneratorFunction"
  );

  // Helper for defining the .next, .throw, and .return methods of the
  // Iterator interface in terms of a single ._invoke method.
  function defineIteratorMethods(prototype) {
    ["next", "throw", "return"].forEach(function(method) {
      define(prototype, method, function(arg) {
        return this._invoke(method, arg);
      });
    });
  }

  exports.isGeneratorFunction = function(genFun) {
    var ctor = typeof genFun === "function" && genFun.constructor;
    return ctor
      ? ctor === GeneratorFunction ||
        // For the native GeneratorFunction constructor, the best we can
        // do is to check its .name property.
        (ctor.displayName || ctor.name) === "GeneratorFunction"
      : false;
  };

  exports.mark = function(genFun) {
    if (Object.setPrototypeOf) {
      Object.setPrototypeOf(genFun, GeneratorFunctionPrototype);
    } else {
      genFun.__proto__ = GeneratorFunctionPrototype;
      define(genFun, toStringTagSymbol, "GeneratorFunction");
    }
    genFun.prototype = Object.create(Gp);
    return genFun;
  };

  // Within the body of any async function, `await x` is transformed to
  // `yield regeneratorRuntime.awrap(x)`, so that the runtime can test
  // `hasOwn.call(value, "__await")` to determine if the yielded value is
  // meant to be awaited.
  exports.awrap = function(arg) {
    return { __await: arg };
  };

  function AsyncIterator(generator, PromiseImpl) {
    function invoke(method, arg, resolve, reject) {
      var record = tryCatch(generator[method], generator, arg);
      if (record.type === "throw") {
        reject(record.arg);
      } else {
        var result = record.arg;
        var value = result.value;
        if (value &&
            typeof value === "object" &&
            hasOwn.call(value, "__await")) {
          return PromiseImpl.resolve(value.__await).then(function(value) {
            invoke("next", value, resolve, reject);
          }, function(err) {
            invoke("throw", err, resolve, reject);
          });
        }

        return PromiseImpl.resolve(value).then(function(unwrapped) {
          // When a yielded Promise is resolved, its final value becomes
          // the .value of the Promise<{value,done}> result for the
          // current iteration.
          result.value = unwrapped;
          resolve(result);
        }, function(error) {
          // If a rejected Promise was yielded, throw the rejection back
          // into the async generator function so it can be handled there.
          return invoke("throw", error, resolve, reject);
        });
      }
    }

    var previousPromise;

    function enqueue(method, arg) {
      function callInvokeWithMethodAndArg() {
        return new PromiseImpl(function(resolve, reject) {
          invoke(method, arg, resolve, reject);
        });
      }

      return previousPromise =
        // If enqueue has been called before, then we want to wait until
        // all previous Promises have been resolved before calling invoke,
        // so that results are always delivered in the correct order. If
        // enqueue has not been called before, then it is important to
        // call invoke immediately, without waiting on a callback to fire,
        // so that the async generator function has the opportunity to do
        // any necessary setup in a predictable way. This predictability
        // is why the Promise constructor synchronously invokes its
        // executor callback, and why async functions synchronously
        // execute code before the first await. Since we implement simple
        // async functions in terms of async generators, it is especially
        // important to get this right, even though it requires care.
        previousPromise ? previousPromise.then(
          callInvokeWithMethodAndArg,
          // Avoid propagating failures to Promises returned by later
          // invocations of the iterator.
          callInvokeWithMethodAndArg
        ) : callInvokeWithMethodAndArg();
    }

    // Define the unified helper method that is used to implement .next,
    // .throw, and .return (see defineIteratorMethods).
    defineProperty(this, "_invoke", { value: enqueue });
  }

  defineIteratorMethods(AsyncIterator.prototype);
  define(AsyncIterator.prototype, asyncIteratorSymbol, function () {
    return this;
  });
  exports.AsyncIterator = AsyncIterator;

  // Note that simple async functions are implemented on top of
  // AsyncIterator objects; they just return a Promise for the value of
  // the final result produced by the iterator.
  exports.async = function(innerFn, outerFn, self, tryLocsList, PromiseImpl) {
    if (PromiseImpl === void 0) PromiseImpl = Promise;

    var iter = new AsyncIterator(
      wrap(innerFn, outerFn, self, tryLocsList),
      PromiseImpl
    );

    return exports.isGeneratorFunction(outerFn)
      ? iter // If outerFn is a generator, return the full iterator.
      : iter.next().then(function(result) {
          return result.done ? result.value : iter.next();
        });
  };

  function makeInvokeMethod(innerFn, self, context) {
    var state = GenStateSuspendedStart;

    return function invoke(method, arg) {
      if (state === GenStateExecuting) {
        throw new Error("Generator is already running");
      }

      if (state === GenStateCompleted) {
        if (method === "throw") {
          throw arg;
        }

        // Be forgiving, per GeneratorResume behavior specified since ES2015:
        // ES2015 spec, step 3: https://262.ecma-international.org/6.0/#sec-generatorresume
        // Latest spec, step 2: https://tc39.es/ecma262/#sec-generatorresume
        return doneResult();
      }

      context.method = method;
      context.arg = arg;

      while (true) {
        var delegate = context.delegate;
        if (delegate) {
          var delegateResult = maybeInvokeDelegate(delegate, context);
          if (delegateResult) {
            if (delegateResult === ContinueSentinel) continue;
            return delegateResult;
          }
        }

        if (context.method === "next") {
          // Setting context._sent for legacy support of Babel's
          // function.sent implementation.
          context.sent = context._sent = context.arg;

        } else if (context.method === "throw") {
          if (state === GenStateSuspendedStart) {
            state = GenStateCompleted;
            throw context.arg;
          }

          context.dispatchException(context.arg);

        } else if (context.method === "return") {
          context.abrupt("return", context.arg);
        }

        state = GenStateExecuting;

        var record = tryCatch(innerFn, self, context);
        if (record.type === "normal") {
          // If an exception is thrown from innerFn, we leave state ===
          // GenStateExecuting and loop back for another invocation.
          state = context.done
            ? GenStateCompleted
            : GenStateSuspendedYield;

          if (record.arg === ContinueSentinel) {
            continue;
          }

          return {
            value: record.arg,
            done: context.done
          };

        } else if (record.type === "throw") {
          state = GenStateCompleted;
          // Dispatch the exception by looping back around to the
          // context.dispatchException(context.arg) call above.
          context.method = "throw";
          context.arg = record.arg;
        }
      }
    };
  }

  // Call delegate.iterator[context.method](context.arg) and handle the
  // result, either by returning a { value, done } result from the
  // delegate iterator, or by modifying context.method and context.arg,
  // setting context.delegate to null, and returning the ContinueSentinel.
  function maybeInvokeDelegate(delegate, context) {
    var methodName = context.method;
    var method = delegate.iterator[methodName];
    if (method === undefined) {
      // A .throw or .return when the delegate iterator has no .throw
      // method, or a missing .next method, always terminate the
      // yield* loop.
      context.delegate = null;

      // Note: ["return"] must be used for ES3 parsing compatibility.
      if (methodName === "throw" && delegate.iterator["return"]) {
        // If the delegate iterator has a return method, give it a
        // chance to clean up.
        context.method = "return";
        context.arg = undefined;
        maybeInvokeDelegate(delegate, context);

        if (context.method === "throw") {
          // If maybeInvokeDelegate(context) changed context.method from
          // "return" to "throw", let that override the TypeError below.
          return ContinueSentinel;
        }
      }
      if (methodName !== "return") {
        context.method = "throw";
        context.arg = new TypeError(
          "The iterator does not provide a '" + methodName + "' method");
      }

      return ContinueSentinel;
    }

    var record = tryCatch(method, delegate.iterator, context.arg);

    if (record.type === "throw") {
      context.method = "throw";
      context.arg = record.arg;
      context.delegate = null;
      return ContinueSentinel;
    }

    var info = record.arg;

    if (! info) {
      context.method = "throw";
      context.arg = new TypeError("iterator result is not an object");
      context.delegate = null;
      return ContinueSentinel;
    }

    if (info.done) {
      // Assign the result of the finished delegate to the temporary
      // variable specified by delegate.resultName (see delegateYield).
      context[delegate.resultName] = info.value;

      // Resume execution at the desired location (see delegateYield).
      context.next = delegate.nextLoc;

      // If context.method was "throw" but the delegate handled the
      // exception, let the outer generator proceed normally. If
      // context.method was "next", forget context.arg since it has been
      // "consumed" by the delegate iterator. If context.method was
      // "return", allow the original .return call to continue in the
      // outer generator.
      if (context.method !== "return") {
        context.method = "next";
        context.arg = undefined;
      }

    } else {
      // Re-yield the result returned by the delegate method.
      return info;
    }

    // The delegate iterator is finished, so forget it and continue with
    // the outer generator.
    context.delegate = null;
    return ContinueSentinel;
  }

  // Define Generator.prototype.{next,throw,return} in terms of the
  // unified ._invoke helper method.
  defineIteratorMethods(Gp);

  define(Gp, toStringTagSymbol, "Generator");

  // A Generator should always return itself as the iterator object when the
  // @@iterator function is called on it. Some browsers' implementations of the
  // iterator prototype chain incorrectly implement this, causing the Generator
  // object to not be returned from this call. This ensures that doesn't happen.
  // See https://github.com/facebook/regenerator/issues/274 for more details.
  define(Gp, iteratorSymbol, function() {
    return this;
  });

  define(Gp, "toString", function() {
    return "[object Generator]";
  });

  function pushTryEntry(locs) {
    var entry = { tryLoc: locs[0] };

    if (1 in locs) {
      entry.catchLoc = locs[1];
    }

    if (2 in locs) {
      entry.finallyLoc = locs[2];
      entry.afterLoc = locs[3];
    }

    this.tryEntries.push(entry);
  }

  function resetTryEntry(entry) {
    var record = entry.completion || {};
    record.type = "normal";
    delete record.arg;
    entry.completion = record;
  }

  function Context(tryLocsList) {
    // The root entry object (effectively a try statement without a catch
    // or a finally block) gives us a place to store values thrown from
    // locations where there is no enclosing try statement.
    this.tryEntries = [{ tryLoc: "root" }];
    tryLocsList.forEach(pushTryEntry, this);
    this.reset(true);
  }

  exports.keys = function(val) {
    var object = Object(val);
    var keys = [];
    for (var key in object) {
      keys.push(key);
    }
    keys.reverse();

    // Rather than returning an object with a next method, we keep
    // things simple and return the next function itself.
    return function next() {
      while (keys.length) {
        var key = keys.pop();
        if (key in object) {
          next.value = key;
          next.done = false;
          return next;
        }
      }

      // To avoid creating an additional object, we just hang the .value
      // and .done properties off the next function object itself. This
      // also ensures that the minifier will not anonymize the function.
      next.done = true;
      return next;
    };
  };

  function values(iterable) {
    if (iterable != null) {
      var iteratorMethod = iterable[iteratorSymbol];
      if (iteratorMethod) {
        return iteratorMethod.call(iterable);
      }

      if (typeof iterable.next === "function") {
        return iterable;
      }

      if (!isNaN(iterable.length)) {
        var i = -1, next = function next() {
          while (++i < iterable.length) {
            if (hasOwn.call(iterable, i)) {
              next.value = iterable[i];
              next.done = false;
              return next;
            }
          }

          next.value = undefined;
          next.done = true;

          return next;
        };

        return next.next = next;
      }
    }

    throw new TypeError(typeof iterable + " is not iterable");
  }
  exports.values = values;

  function doneResult() {
    return { value: undefined, done: true };
  }

  Context.prototype = {
    constructor: Context,

    reset: function(skipTempReset) {
      this.prev = 0;
      this.next = 0;
      // Resetting context._sent for legacy support of Babel's
      // function.sent implementation.
      this.sent = this._sent = undefined;
      this.done = false;
      this.delegate = null;

      this.method = "next";
      this.arg = undefined;

      this.tryEntries.forEach(resetTryEntry);

      if (!skipTempReset) {
        for (var name in this) {
          // Not sure about the optimal order of these conditions:
          if (name.charAt(0) === "t" &&
              hasOwn.call(this, name) &&
              !isNaN(+name.slice(1))) {
            this[name] = undefined;
          }
        }
      }
    },

    stop: function() {
      this.done = true;

      var rootEntry = this.tryEntries[0];
      var rootRecord = rootEntry.completion;
      if (rootRecord.type === "throw") {
        throw rootRecord.arg;
      }

      return this.rval;
    },

    dispatchException: function(exception) {
      if (this.done) {
        throw exception;
      }

      var context = this;
      function handle(loc, caught) {
        record.type = "throw";
        record.arg = exception;
        context.next = loc;

        if (caught) {
          // If the dispatched exception was caught by a catch block,
          // then let that catch block handle the exception normally.
          context.method = "next";
          context.arg = undefined;
        }

        return !! caught;
      }

      for (var i = this.tryEntries.length - 1; i >= 0; --i) {
        var entry = this.tryEntries[i];
        var record = entry.completion;

        if (entry.tryLoc === "root") {
          // Exception thrown outside of any try block that could handle
          // it, so set the completion value of the entire function to
          // throw the exception.
          return handle("end");
        }

        if (entry.tryLoc <= this.prev) {
          var hasCatch = hasOwn.call(entry, "catchLoc");
          var hasFinally = hasOwn.call(entry, "finallyLoc");

          if (hasCatch && hasFinally) {
            if (this.prev < entry.catchLoc) {
              return handle(entry.catchLoc, true);
            } else if (this.prev < entry.finallyLoc) {
              return handle(entry.finallyLoc);
            }

          } else if (hasCatch) {
            if (this.prev < entry.catchLoc) {
              return handle(entry.catchLoc, true);
            }

          } else if (hasFinally) {
            if (this.prev < entry.finallyLoc) {
              return handle(entry.finallyLoc);
            }

          } else {
            throw new Error("try statement without catch or finally");
          }
        }
      }
    },

    abrupt: function(type, arg) {
      for (var i = this.tryEntries.length - 1; i >= 0; --i) {
        var entry = this.tryEntries[i];
        if (entry.tryLoc <= this.prev &&
            hasOwn.call(entry, "finallyLoc") &&
            this.prev < entry.finallyLoc) {
          var finallyEntry = entry;
          break;
        }
      }

      if (finallyEntry &&
          (type === "break" ||
           type === "continue") &&
          finallyEntry.tryLoc <= arg &&
          arg <= finallyEntry.finallyLoc) {
        // Ignore the finally entry if control is not jumping to a
        // location outside the try/catch block.
        finallyEntry = null;
      }

      var record = finallyEntry ? finallyEntry.completion : {};
      record.type = type;
      record.arg = arg;

      if (finallyEntry) {
        this.method = "next";
        this.next = finallyEntry.finallyLoc;
        return ContinueSentinel;
      }

      return this.complete(record);
    },

    complete: function(record, afterLoc) {
      if (record.type === "throw") {
        throw record.arg;
      }

      if (record.type === "break" ||
          record.type === "continue") {
        this.next = record.arg;
      } else if (record.type === "return") {
        this.rval = this.arg = record.arg;
        this.method = "return";
        this.next = "end";
      } else if (record.type === "normal" && afterLoc) {
        this.next = afterLoc;
      }

      return ContinueSentinel;
    },

    finish: function(finallyLoc) {
      for (var i = this.tryEntries.length - 1; i >= 0; --i) {
        var entry = this.tryEntries[i];
        if (entry.finallyLoc === finallyLoc) {
          this.complete(entry.completion, entry.afterLoc);
          resetTryEntry(entry);
          return ContinueSentinel;
        }
      }
    },

    "catch": function(tryLoc) {
      for (var i = this.tryEntries.length - 1; i >= 0; --i) {
        var entry = this.tryEntries[i];
        if (entry.tryLoc === tryLoc) {
          var record = entry.completion;
          if (record.type === "throw") {
            var thrown = record.arg;
            resetTryEntry(entry);
          }
          return thrown;
        }
      }

      // The context.catch method must only be called with a location
      // argument that corresponds to a known catch block.
      throw new Error("illegal catch attempt");
    },

    delegateYield: function(iterable, resultName, nextLoc) {
      this.delegate = {
        iterator: values(iterable),
        resultName: resultName,
        nextLoc: nextLoc
      };

      if (this.method === "next") {
        // Deliberately forget the last sent value so that we don't
        // accidentally pass it on to the delegate.
        this.arg = undefined;
      }

      return ContinueSentinel;
    }
  };

  // Regardless of whether this script is executing as a CommonJS module
  // or not, return the runtime object so that we can declare the variable
  // regeneratorRuntime in the outer scope, which allows this module to be
  // injected easily by `bin/regenerator --include-runtime script.js`.
  return exports;

}(
  // If this script is executing as a CommonJS module, use module.exports
  // as the regeneratorRuntime namespace. Otherwise create a new empty
  // object. Either way, the resulting object will be used to initialize
  // the regeneratorRuntime variable at the top of this file.
  typeof module === "object" ? module.exports : {}
));

try {
  regeneratorRuntime = runtime;
} catch (accidentalStrictMode) {
  // This module should not be running in strict mode, so the above
  // assignment should always work unless something is misconfigured. Just
  // in case runtime.js accidentally runs in strict mode, in modern engines
  // we can explicitly access globalThis. In older engines we can escape
  // strict mode using a global Function call. This could conceivably fail
  // if a Content Security Policy forbids using Function, but in that case
  // the proper solution is to fix the accidental strict mode problem. If
  // you've misconfigured your bundler to force strict mode and applied a
  // CSP to forbid Function, and you're not willing to fix either of those
  // problems, please detail your unique predicament in a GitHub issue.
  if (typeof globalThis === "object") {
    globalThis.regeneratorRuntime = runtime;
  } else {
    Function("r", "regeneratorRuntime = r")(runtime);
  }
}

;/* 2.14: Arabisch in PDFs. pdf-lib/fontkit formt Arabisch nur teilweise und dreht ganze Zeilen um (auch Zahlen und Latein).
   Darum hier selbst: Buchstabenformen (Präsentationsformen U+FE70–FEFF, Lam-Alef) und Reihenfolge nach einer vereinfachten
   Bidi-Regel (Grundrichtung rechts nach links, Zahlen und lateinische Wörter bleiben links nach rechts). */
var AR_F=(function(){
  /* [isoliert, final, initial, medial]; 0 = gibt es nicht (verbindet nur nach rechts) */
  var T={0x621:[0xFE80],0x622:[0xFE81,0xFE82],0x623:[0xFE83,0xFE84],0x624:[0xFE85,0xFE86],0x625:[0xFE87,0xFE88],0x626:[0xFE89,0xFE8A,0xFE8B,0xFE8C],
    0x627:[0xFE8D,0xFE8E],0x628:[0xFE8F,0xFE90,0xFE91,0xFE92],0x629:[0xFE93,0xFE94],0x62A:[0xFE95,0xFE96,0xFE97,0xFE98],0x62B:[0xFE99,0xFE9A,0xFE9B,0xFE9C],
    0x62C:[0xFE9D,0xFE9E,0xFE9F,0xFEA0],0x62D:[0xFEA1,0xFEA2,0xFEA3,0xFEA4],0x62E:[0xFEA5,0xFEA6,0xFEA7,0xFEA8],0x62F:[0xFEA9,0xFEAA],0x630:[0xFEAB,0xFEAC],
    0x631:[0xFEAD,0xFEAE],0x632:[0xFEAF,0xFEB0],0x633:[0xFEB1,0xFEB2,0xFEB3,0xFEB4],0x634:[0xFEB5,0xFEB6,0xFEB7,0xFEB8],0x635:[0xFEB9,0xFEBA,0xFEBB,0xFEBC],
    0x636:[0xFEBD,0xFEBE,0xFEBF,0xFEC0],0x637:[0xFEC1,0xFEC2,0xFEC3,0xFEC4],0x638:[0xFEC5,0xFEC6,0xFEC7,0xFEC8],0x639:[0xFEC9,0xFECA,0xFECB,0xFECC],
    0x63A:[0xFECD,0xFECE,0xFECF,0xFED0],0x641:[0xFED1,0xFED2,0xFED3,0xFED4],0x642:[0xFED5,0xFED6,0xFED7,0xFED8],0x643:[0xFED9,0xFEDA,0xFEDB,0xFEDC],
    0x644:[0xFEDD,0xFEDE,0xFEDF,0xFEE0],0x645:[0xFEE1,0xFEE2,0xFEE3,0xFEE4],0x646:[0xFEE5,0xFEE6,0xFEE7,0xFEE8],0x647:[0xFEE9,0xFEEA,0xFEEB,0xFEEC],
    0x648:[0xFEED,0xFEEE],0x649:[0xFEEF,0xFEF0],0x64A:[0xFEF1,0xFEF2,0xFEF3,0xFEF4],0x67E:[0xFB56,0xFB57,0xFB58,0xFB59],0x686:[0xFB7A,0xFB7B,0xFB7C,0xFB7D],0x698:[0xFB8A,0xFB8B],0x6A9:[0xFB8E,0xFB8F,0xFB90,0xFB91],0x6AF:[0xFB92,0xFB93,0xFB94,0xFB95],0x6CC:[0xFBFC,0xFBFD,0xFBFE,0xFBFF],0x640:[0x640,0x640,0x640,0x640]};
  return T})();
function arIsAr(c){return (c>=0x600&&c<=0x6FF)||(c>=0xFB50&&c<=0xFDFF)||(c>=0xFE70&&c<=0xFEFF)}
function arIsMark(c){return (c>=0x64B&&c<=0x65F)||c===0x670}
function arShape(s){/* logische Reihenfolge rein, logische Reihenfolge mit Präsentationsformen raus */
  var a=Array.from(s).map(function(ch){return ch.codePointAt(0)}),out=[];
  function joinsLeft(c){var f=AR_F[c];return !!(f&&f.length===4)}/* kann mit dem nächsten Buchstaben verbinden */
  function prevC(i){for(var j=i-1;j>=0;j--){if(arIsMark(a[j]))continue;return a[j]}return 0}
  function nextC(i){for(var j=i+1;j<a.length;j++){if(arIsMark(a[j]))continue;return a[j]}return 0}
  for(var i=0;i<a.length;i++){var c=a[i],f=AR_F[c];
    if(!f){out.push(c);continue}
    var p=prevC(i),n=nextC(i);
    /* Lam-Alef */
    if(c===0x644&&(n===0x622||n===0x623||n===0x625||n===0x627)){
      var base={0x622:0xFEF5,0x623:0xFEF7,0x625:0xFEF9,0x627:0xFEFB}[n],joinedR=joinsLeft(p);
      out.push(base+(joinedR?1:0));
      var j=i+1;while(j<a.length&&arIsMark(a[j]))j++;i=j;continue}
    var fromR=joinsLeft(p)&&!!f[1],toL=f.length===4&&!!AR_F[n];
    var form=fromR&&toL?f[3]:fromR?f[1]:toL?f[2]:f[0];
    out.push(form||f[0])}
  return String.fromCodePoint.apply(null,out)}
var AR_MIRROR={'(':')',')':'(','[':']',']':'[','{':'}','}':'{','<':'>','>':'<','«':'»','»':'«','‹':'›','›':'‹'};
function arVisual(s){/* eine Zeile in Anzeige-Reihenfolge (links nach rechts zu zeichnen) */
  s=String(s);if(!/[\u0600-\u06FF]/.test(s))return s;
  /* 2.30: Beginnt die Zeile lateinisch («Muster AG · الأسبوع 51»), bilden arabische Wörter mit ihren Zahlen und Klammern ein eigenes Stück */
  if(!arIsRtlLine(s))return s.replace(/[\u0600-\u06FF](?:[^A-Za-z\u00C0-\u024F\u0370-\u052F]*[\u0600-\u06FF0-9])?\)?/g,function(m){
    if(m.slice(-1)===')'&&(m.match(/\(/g)||[]).length<(m.match(/\)/g)||[]).length)return arVisual(m.slice(0,-1))+')';return arVisual(m)});
  var B=arIsRtlLine(s)?'R':'L',sh=arShape(s),ch=Array.from(sh);
  function typ(c){var k=c.codePointAt(0);if(arIsAr(k))return 'R';if(/[0-9]/.test(c))return 'N';if(/[A-Za-z\u00C0-\u024F\u0370-\u052F]/.test(c))return 'L';return 'O'}
  var t=ch.map(typ);
  /* Zahlen mit Trennzeichen dazwischen (1'234.50, 16.12.2026, 12:30, 8,1) als ein Stück */
  for(var i=1;i<ch.length-1;i++)if(t[i]==='O'&&t[i-1]==='N'&&t[i+1]==='N'&&/[.,:'’\/\-]/.test(ch[i]))t[i]='N';
  /* lateinische Wörter mit Zahlen dazwischen (R-00001-I, CHE-123) zusammenhalten */
  for(i=1;i<ch.length-1;i++)if(t[i]==='O'&&/[\-_.\/@]/.test(ch[i])&&(t[i-1]==='L'||t[i-1]==='N')&&(t[i+1]==='L'||t[i+1]==='N')&&(t[i-1]==='L'||t[i+1]==='L'))t[i]='L';
  for(i=0;i<ch.length;i++)if(t[i]==='N'){var j=i;while(j>0&&t[j-1]!=='R'&&t[j-1]!=='O')j--;var k=i;while(k<ch.length-1&&t[k+1]!=='R'&&t[k+1]!=='O')k++;var hasL=false;for(var q=j;q<=k;q++)if(t[q]==='L')hasL=true;if(hasL)for(q=j;q<=k;q++)if(t[q]==='N')t[q]='L'}
  function zuAr(k){if(k<0||k>=t.length||t[k]!=='N')return false;for(var u=k-1;u>=0;u--)if(t[u]==='R'||t[u]==='L')return t[u]==='R';return true}
  /* Neutrale: zwischen zwei gleichen starken Richtungen diese, sonst rechts nach links */
  var d=t.map(function(x){return x==='R'?'R':(x==='L'||x==='N')?'L':null});
  for(i=0;i<d.length;i++)if(d[i]===null){var a=i;while(i<d.length&&d[i]===null)i++;var L=a>0?d[a-1]:B,Rr=i<d.length?d[i]:B;var v=(L===Rr)?L:B;
    /* 2.30: Punkt oder Klammer zwischen Zahlen, die zu arabischen Wörtern gehören («زيارة الخدمة 1 · 14.12.2026»): von rechts nach links, wie in jedem Browser */
    if(v==='L'&&B==='R'&&/[·()|]/.test(ch.slice(a,i).join(''))&&(zuAr(a-1)||zuAr(i)))v='R';for(var z=a;z<i;z++)d[z]=v;i--}
  /* Läufe bilden, Reihenfolge umkehren, Rechts-nach-links-Läufe in sich umkehren und spiegeln */
  var runs=[],cur=null;for(i=0;i<ch.length;i++){if(!cur||cur.d!==d[i]){cur={d:d[i],c:[]};runs.push(cur)}cur.c.push(ch[i])}
  if(B==='R')runs.reverse();
  return runs.map(function(r){return r.d==='R'?r.c.slice().reverse().map(function(x){return AR_MIRROR[x]||x}).join(''):r.c.join('')}).join('')}
function arIsRtlLine(s){var m=/[A-Za-z\u00C0-\u024F\u0600-\u06FF]/.exec(String(s));return !!m&&/[\u0600-\u06FF]/.test(m[0])}
/* 2.30: AR_ZL = Zeilen des zuletzt umbrochenen arabischen Absatzes: Auch eine Zeile nur aus Zahlen oder Latein steht darin rechts */
var AR_ZL=null;
function arX(l,x,wd,f,sz){try{if(/^(ar|fa)$/.test(DOCLG||'')&&wd>0&&(arIsRtlLine(l)||(AR_ZL&&AR_ZL.indexOf(l)>=0))){var tw=f.widthOfTextAtSize(l,sz);if(tw<wd)return x+wd-tw}}catch(e){}return x}

;/* 2.8.12: PDF-Ansicht mit «Herunterladen» zusätzlich zu «Teilen» */
async function pvDownload(){if(!PV_BYTES){toast('Kein Dokument zum Herunterladen.');return}var name=PV_NAME||'Dokument.pdf';
  try{if(await saveFile(name,PV_BYTES,'application/pdf'))toast('PDF gespeichert: '+name)}catch(e){console.error(e);toast('Die Datei liess sich nicht speichern.')}}
/* 2.9: Schrift für Kundendokumente in Sprachen ausserhalb von Westeuropa (Kyrillisch usw.).
   Helvetica (WinAnsi) kennt diese Zeichen nicht: Statt Helvetica wird dann Liberation Sans eingebettet (gleiche Laufweite). */
var DOC_TTF={r:'Z1:⟦z64 schriften/Liberation-Sans.ttf⟧',b:'Z1:⟦z64 schriften/Liberation-Sans-Bold.ttf⟧',i:'Z1:⟦z64 schriften/Liberation-Sans-Italic.ttf⟧',sr:'Z1:⟦z64 schriften/Liberation-Serif.ttf⟧',sb:'Z1:⟦z64 schriften/Liberation-Serif-Bold.ttf⟧',si:'Z1:⟦z64 schriften/Liberation-Serif-Italic.ttf⟧'};
/* 2.11: Sprachen mit Sonderzeichen (Hausa ɓ ɗ ƙ ƴ, Yoruba ẹ ọ ṣ, Igbo ị ọ ụ ṅ): DejaVu Condensed */
var DOC_TTF_AF={r:'Z1:⟦z64 schriften/DejaVu-Sans-Condensed.ttf⟧',b:'Z1:⟦z64 schriften/DejaVu-Sans-Condensed-Bold.ttf⟧',i:'Z1:⟦z64 schriften/DejaVu-Sans-Condensed-Oblique.ttf⟧',sr:'Z1:⟦z64 schriften/DejaVu-Serif-Condensed.ttf⟧',sb:'Z1:⟦z64 schriften/DejaVu-Serif-Condensed-Bold.ttf⟧',si:'Z1:⟦z64 schriften/DejaVu-Serif-Condensed-Italic.ttf⟧'};
/* 2.14: Arabisch: DejaVu Sans Condensed mit arabischen Präsentationsformen (auch für die Serifenschrift) */
var AR_TTF_R='Z1:⟦z64 schriften/DejaVu-Sans-Condensed_2.ttf⟧',AR_TTF_B='Z1:⟦z64 schriften/DejaVu-Sans-Condensed-Bold_2.ttf⟧',DOC_TTF_AR={r:AR_TTF_R,b:AR_TTF_B,i:AR_TTF_R,sr:AR_TTF_R,sb:AR_TTF_B,si:AR_TTF_R};
/* 2.14: Hindi (Devanagari), seit 2.33 Noto Sans Devanagari statt FreeSans (freie Lizenz OFL): Formen über fontkit (Indic-Shaper, braucht regeneratorRuntime) */
var HI_TTF_R='Z1:⟦z64 schriften/DavidsDevanagari-Regular.ttf⟧',HI_TTF_B='Z1:⟦z64 schriften/DavidsDevanagari-Bold.ttf⟧',DOC_TTF_HI={r:HI_TTF_R,b:HI_TTF_B,i:HI_TTF_R,sr:HI_TTF_R,sb:HI_TTF_B,si:HI_TTF_R};
/* 2.16: Chinesisch (traditionell): Noto Sans CJK TC, Teilmenge Big5 Stufe 1, immer als Teilmenge eingebettet */
var ZH_TTF_R='Z1:⟦z64 schriften/Noto-Sans-CJK-TC.ttf⟧',ZH_TTF_B='Z1:⟦z64 schriften/Noto-Sans-CJK-TC-Bold.ttf⟧',DOC_TTF_ZH={r:ZH_TTF_R,b:ZH_TTF_B,i:ZH_TTF_R,sr:ZH_TTF_R,sb:ZH_TTF_B,si:ZH_TTF_R};
/* 2.24: Japanisch: Noto Sans JP (Teilmenge JIS X 0208 Stufe 1, Kana, Zeichen); Thai: Sarabun (Thai und Latein), beide als Teilmenge eingebettet.
   Schriften liegen gepackt (deflate, Vorsilbe «Z1:») in der App und werden beim ersten Gebrauch einmal entpackt. */
var JA_TTF_R='Z1:⟦z64 schriften/Noto-Sans-JP-Thin.ttf⟧',JA_TTF_B='Z1:⟦z64 schriften/Noto-Sans-JP-Thin_2.ttf⟧',DOC_TTF_JA={r:JA_TTF_R,b:JA_TTF_B,i:JA_TTF_R,sr:JA_TTF_R,sb:JA_TTF_B,si:JA_TTF_R};
var TH_TTF_R='Z1:⟦z64 schriften/Sarabun-Regular.ttf⟧',TH_TTF_B='Z1:⟦z64 schriften/Sarabun-Bold.ttf⟧',DOC_TTF_TH={r:TH_TTF_R,b:TH_TTF_B,i:TH_TTF_R,sr:TH_TTF_R,sb:TH_TTF_B,si:TH_TTF_R};
var TTF_BYTES=new Map();
function ttfBytes(s){var b=TTF_BYTES.get(s);if(b)return b;b=/^Z1:/.test(s)?uiInflate(b64ToBytes(s.slice(3))).slice():b64ToBytes(s);TTF_BYTES.set(s,b);return b}
function docTtfSubset(){return /^(hi|zh|ja|th)$/.test(DOCLG||'')}
function docTtfSet(){return DOCLG==='zh'?DOC_TTF_ZH:DOCLG==='ja'?DOC_TTF_JA:DOCLG==='th'?DOC_TTF_TH:DOCLG==='hi'?DOC_TTF_HI:/^(ar|fa)$/.test(DOCLG||'')?DOC_TTF_AR:/^(ha|yo|ig)$/.test(DOCLG||'')?DOC_TTF_AF:DOC_TTF}
function arPatchFont(pf){try{var F=pf&&pf.embedder&&pf.embedder.font;if(!F||F.__ar)return pf;var ol=F.layout.bind(F);F.layout=function(t,feat){if(!feat&&/f[fijlt]/.test(t))feat={liga:false};   /* 2.30: «ff» als ein Zeichen hat keine Breite im PDF, «Kaffee» bekam eine Lücke */
  return /^(ar|fa)$/.test(DOCLG||'')?ol(arVisual(t),feat,'latn',undefined,'ltr'):ol(t,feat)};F.__ar=1}catch(e){}return pf}
function docBrauchtTTF(){return !!DOCLG&&!/^(de|en|fr|it)$/.test(DOCLG)}
(function(){if(!window.PDFLib||!PDFLib.PDFDocument)return;var P=PDFLib.PDFDocument.prototype,orig=P.embedFont;
  P.embedFont=async function(f,o){if(typeof f==='string'&&/^Helvetica/.test(f)&&docBrauchtTTF()&&window.fontkit){
      var k=/Bold/.test(f)?'b':/Oblique/.test(f)?'i':'r';if(!this.fontkit)this.registerFontkit(window.fontkit);this.__ttf=this.__ttf||{};
      if(!this.__ttf[k])this.__ttf[k]=arPatchFont(await orig.call(this,ttfBytes(docTtfSet()[k]),{subset:docTtfSubset()}));
      if(!this.__ttfS){this.__ttfS={};for(var q of ['r','b','i'])this.__ttfS[q]=arPatchFont(await orig.call(this,ttfBytes(docTtfSet()['s'+q]),{subset:docTtfSubset()}))}
      return this.__ttf[k]}
    return orig.apply(this,arguments)}})();
/* 2.9: Sprache der Kundendokumente: direkt Deutsch, Englisch, Französisch, Italienisch und die Gerätesprache
   (dazu höchstens zwei Sprachen der Firmenwährung). Alle übrigen unter «Weitere …» in einem eigenen Fenster. */
function dlCurLangs(){var c=CUR();return APP_LANGS.filter(function(x){return x[3]===c}).map(function(x){return x[0]})}
function dlShown(sel){var dev=uiLang()||'de',cl=dlCurLangs().filter(function(l){return !/^(de|en|fr|it)$/.test(l)&&l!==dev});
  var want=['de','en','fr','it',dev,sel||''].concat(cl.length<=2?cl:[]);return DOC_LANGS.filter(function(x){return want.indexOf(x[0])>=0})}
function dlMore(sel,attrs){if(dlShown(sel).length>=DOC_LANGS.length)return '';return '<button type="button" data-act="dl-more" data-tpl="'+esc(attrs)+'">Weitere …</button>'}
document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-act="dl-more"]');if(!b)return;e.stopPropagation();e.preventDefault();
  var old=document.getElementById('dlPop');if(old)old.remove();var cl=dlCurLangs(),L=DOC_LANGS.slice().sort(function(a,c){return (cl.indexOf(a[0])<0)-(cl.indexOf(c[0])<0)});
  var s=document.createElement('div');s.className='scrim center';s.id='dlPop';s.style.zIndex='10050';
  s.innerHTML='<div class="dialog center" role="dialog" aria-modal="true"><h2>Sprache der Dokumente</h2><div class="seg" style="flex-wrap:wrap">'+L.map(function(x){return '<button type="button" data-dlv="'+x[0]+'"><span class="notr">'+esc(x[1])+'</span></button>'}).join('')+'</div><div class="foot"><button class="btn" data-dlx>Abbrechen</button></div></div>';
  s.addEventListener('click',function(ev){var t=ev.target;if(t===s||t.closest('[data-dlx]')){s.remove();return}var v=t.closest('[data-dlv]');if(!v)return;ev.stopPropagation();s.remove();
    var seg=b.parentNode,nb=seg.querySelector('[data-v="'+v.dataset.dlv+'"]');
    if(!nb){var tmp=document.createElement('div');tmp.innerHTML='<button type="button" '+b.dataset.tpl+' data-v="'+v.dataset.dlv+'" aria-pressed="false"><span class="notr">'+esc(LANGNAME[v.dataset.dlv]||v.dataset.dlv)+'</span></button>';nb=tmp.firstChild;seg.insertBefore(nb,b)}
    nb.click()});
  document.body.appendChild(s)},true);
/* Serifenschrift der Kundendokumente (Cardo, nur WinAnsi): in diesen Sprachen Liberation Serif */
(function(){if(typeof smEmbedFont!=='function')return;var o=smEmbedFont;smEmbedFont=function(doc,spec){
  if(docBrauchtTTF()&&doc&&doc.__ttfS){var fs=smFontSpecs()||{};return doc.__ttfS[spec===fs.b?'b':spec===fs.i?'i':'r']}
  return o.apply(this,arguments)}})();

/* 2.24: Zeilenumbruch in PDFs für Japanisch und Thai (keine Leerzeichen zwischen den Wörtern).
   Japanisch: Umbruch zwischen allen Schriftzeichen, lateinische Wörter und Zahlen bleiben ganz;
   Thai: Umbruch an Wortgrenzen (Intl.Segmenter), Zeichen über und unter einem Buchstaben bleiben bei ihm.
   Keine Satzzeichen am Zeilenanfang und keine öffnende Klammer am Zeilenende (Kinsoku). */
var WRAP_NO_START=/^[、。，．,.・：:；;？?！!ー〜～」』）)\]】〕〉》〙〗”’ゝゞヽヾぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶ々〻％%ๆฯ]/;
var WRAP_NO_END=/[「『（(\[【〔〈《〘〖“‘]$/;
var WRAP_TH_MARK=/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/,WRAP_TH_LEAD=/[\u0E40-\u0E44]/;
function wrapUnits(para,lg){
  var U=[],seg=null,LAT=/[A-Za-z0-9\u00C0-\u024F\u0370-\u052F]+(?:[.,:'’\-\/@_+&][A-Za-z0-9\u00C0-\u024F\u0370-\u052F]+)*|\s+|[\s\S]/g;
  if(lg==='th'){try{if(window.Intl&&Intl.Segmenter)seg=new Intl.Segmenter('th',{granularity:'word'})}catch(e){}}
  if(seg){for(var s of seg.segment(para))U.push(s.segment)}
  else{(para.match(LAT)||[]).forEach(function(u){U.push(u)})}
  var R=[];
  U.forEach(function(u){var p=R.length?R[R.length-1]:null;
    if(p!=null&&!/^\s+$/.test(u)&&!/^\s+$/.test(p)&&(WRAP_NO_START.test(u)||WRAP_NO_END.test(p)||WRAP_TH_MARK.test(u.charAt(0))||WRAP_TH_LEAD.test(p.charAt(p.length-1))))R[R.length-1]=p+u;
    else R.push(u)});
  return R}
function wrapCut(font,u,size,width){var k=u.length;while(k>1&&font.widthOfTextAtSize(u.slice(0,k),size)>width)k--;
  while(k>1&&(WRAP_TH_MARK.test(u.charAt(k))||/[\uDC00-\uDFFF]/.test(u.charAt(k))||WRAP_TH_LEAD.test(u.charAt(k-1))||WRAP_NO_START.test(u.charAt(k))))k--;
  return Math.max(1,k)}
function pdfWrapSeg(font,text,size,width,lg){
  var lines=[];
  String(text).split('\n').forEach(function(para){
    var line='';
    wrapUnits(para,lg).forEach(function(u){
      var t=line+u;
      if(font.widthOfTextAtSize(t.replace(/\s+$/,''),size)<=width){line=t;return}
      if(line.trim())lines.push(line.replace(/\s+$/,''));
      u=u.replace(/^\s+/,'');
      while(u&&font.widthOfTextAtSize(u,size)>width&&u.length>1){var k=wrapCut(font,u,size,width);lines.push(u.slice(0,k));u=u.slice(k)}
      line=u});
    lines.push(line.replace(/\s+$/,''))});
  return lines}
var pdfWrapV224=pdfWrap;
pdfWrap=function(font,text,size,width){var lg=typeof DOCLG!=='undefined'&&DOCLG||'';
  if((lg==='ja'||lg==='th')&&/[\u0E00-\u0E7F\u3000-\u9FFF\uFF00-\uFFEF]/.test(String(text)))return pdfWrapSeg(font,text,size,width,lg);
  return pdfWrapV224(font,text,size,width)};

