// Copyright (C) 2026 The Android Open Source Project
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

package com.google.gerrit.server.cache.mem;

import com.github.benmanes.caffeine.cache.AsyncCache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.google.common.cache.Cache;
import com.google.common.cache.CacheLoader.InvalidCacheLoadException;
import com.google.common.cache.CacheStats;
import com.google.common.collect.ImmutableMap;
import com.google.common.util.concurrent.ExecutionError;
import com.google.common.util.concurrent.UncheckedExecutionException;
import com.google.common.util.concurrent.Uninterruptibles;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentMap;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Guava {@link Cache} backed by a Caffeine {@link AsyncCache}.
 *
 * <p>Caffeine's synchronous cache runs the loader inside {@code ConcurrentHashMap.compute}, which
 * holds the lock of the hash bin for the duration of the load and so blocks the loads of every
 * other key in that bin. Here {@code compute} only installs an incomplete future. The loader runs
 * afterwards on the calling thread, outside of the lock, while concurrent callers for the same key
 * wait on the same future.
 */
class AsyncBackedCache<K, V> implements Cache<K, V> {
  private final AsyncCache<K, V> async;
  private final com.github.benmanes.caffeine.cache.Cache<K, V> sync;

  static <K, V> AsyncBackedCache<K, V> create(Caffeine<K, V> builder) {
    return new AsyncBackedCache<>(builder.buildAsync());
  }

  AsyncBackedCache(AsyncCache<K, V> async) {
    this.async = async;
    this.sync = async.synchronous();
  }

  @Override
  public V getIfPresent(Object key) {
    return sync.getIfPresent(key);
  }

  @Override
  public V get(K key, Callable<? extends V> loader) throws ExecutionException {
    AtomicReference<CompletableFuture<V>> owned = new AtomicReference<>();
    CompletableFuture<V> future =
        async.get(
            key,
            (k, executor) -> {
              CompletableFuture<V> f = new CompletableFuture<>();
              owned.set(f);
              return f;
            });

    CompletableFuture<V> mine = owned.get();
    if (mine != null) {
      try {
        V value = loader.call();
        if (value == null) {
          mine.completeExceptionally(
              new InvalidCacheLoadException("CacheLoader returned null for key " + key));
        } else {
          mine.complete(value);
        }
      } catch (Exception e) {
        mine.completeExceptionally(e);
      }
    }
    return getFutureValue(future);
  }

  @Override
  @SuppressWarnings("unchecked")
  public ImmutableMap<K, V> getAllPresent(Iterable<?> keys) {
    return ImmutableMap.copyOf(sync.getAllPresent(keys));
  }

  @Override
  public void put(K key, V value) {
    sync.put(key, value);
  }

  @Override
  public void putAll(Map<? extends K, ? extends V> m) {
    sync.putAll(m);
  }

  @Override
  public void invalidate(Object key) {
    sync.invalidate(key);
  }

  @Override
  public void invalidateAll(Iterable<?> keys) {
    sync.invalidateAll(keys);
  }

  @Override
  public void invalidateAll() {
    sync.invalidateAll();
  }

  @Override
  public long size() {
    return sync.estimatedSize();
  }

  @Override
  public CacheStats stats() {
    com.github.benmanes.caffeine.cache.stats.CacheStats s = sync.stats();
    return new CacheStats(
        s.hitCount(),
        s.missCount(),
        s.loadSuccessCount(),
        s.loadFailureCount(),
        s.totalLoadTime(),
        s.evictionCount());
  }

  @Override
  public ConcurrentMap<K, V> asMap() {
    return sync.asMap();
  }

  @Override
  public void cleanUp() {
    sync.cleanUp();
  }

  @Override
  public String toString() {
    return getClass().getSimpleName();
  }

  /** Waits for the future and maps failures to the exceptions Guava caches throw. */
  static <T> T getFutureValue(CompletableFuture<T> future) throws ExecutionException {
    try {
      return Uninterruptibles.getUninterruptibly(future);
    } catch (ExecutionException e) {
      throwTranslatedIfUnchecked(e.getCause());
      throw e;
    }
  }

  /** Throws the exception Guava caches use for an unchecked loader failure, otherwise returns. */
  static void throwTranslatedIfUnchecked(Throwable cause) {
    if (cause instanceof Error) {
      throw new ExecutionError((Error) cause);
    }
    if (cause instanceof RuntimeException) {
      throw new UncheckedExecutionException(cause);
    }
  }
}
