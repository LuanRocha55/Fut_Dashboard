/* idb-keyval wrapper with transaction-complete durability and connection recovery */
(function (global, factory) {
  typeof exports === "object" && typeof module !== "undefined"
    ? factory(exports)
    : typeof define === "function" && define.amd
      ? define(["exports"], factory)
      : ((global =
          typeof globalThis !== "undefined" ? globalThis : global || self),
        factory((global.idbKeyval = {})));
})(this, function (exports) {
  "use strict";

  function promisifyRequest(request) {
    return new Promise((resolve, reject) => {
      request.oncomplete = request.onsuccess = () => resolve(request.result);
      request.onabort = request.onerror = () => reject(request.error);
    });
  }

  function createStore(dbName, storeName) {
    let dbPromise = null;

    function openDB() {
      if (dbPromise) return dbPromise;
      const dbp = indexedDB.open(dbName);
      dbp.onupgradeneeded = () => {
        if (!dbp.result.objectStoreNames.contains(storeName)) {
          dbp.result.createObjectStore(storeName);
        }
      };
      dbPromise = promisifyRequest(dbp)
        .then((db) => {
          db.onversionchange = () => {
            db.close();
            dbPromise = null;
          };
          db.onclose = () => {
            dbPromise = null;
          };
          return db;
        })
        .catch((err) => {
          dbPromise = null;
          throw err;
        });
      return dbPromise;
    }

    return (txMode, callback) => {
      if (typeof txMode === "function") {
        callback = txMode;
        txMode = "readwrite";
      }
      return openDB().then((db) => {
        const tx = db.transaction(storeName, txMode);
        return callback(tx.objectStore(storeName), tx);
      });
    };
  }

  let defaultGetStore;
  function getDefaultStore() {
    if (!defaultGetStore) {
      defaultGetStore = createStore("keyval-store", "keyval");
    }
    return defaultGetStore;
  }

  function get(key, store = getDefaultStore()) {
    return store("readonly", (s) => promisifyRequest(s.get(key)));
  }

  function set(key, value, store = getDefaultStore()) {
    return store("readwrite", (s, tx) => {
      s.put(value, key);
      return promisifyRequest(tx);
    });
  }

  function del(key, store = getDefaultStore()) {
    return store("readwrite", (s, tx) => {
      s.delete(key);
      return promisifyRequest(tx);
    });
  }

  function clear(store = getDefaultStore()) {
    return store("readwrite", (s, tx) => {
      s.clear();
      return promisifyRequest(tx);
    });
  }

  function keys(store = getDefaultStore()) {
    return store("readonly", (s) => promisifyRequest(s.getAllKeys()));
  }

  exports.clear = clear;
  exports.createStore = createStore;
  exports.del = del;
  exports.get = get;
  exports.keys = keys;
  exports.promisifyRequest = promisifyRequest;
  exports.set = set;

  Object.defineProperty(exports, "__esModule", { value: true });
});
