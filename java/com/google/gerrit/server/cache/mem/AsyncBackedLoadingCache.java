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

import static com.google.common.util.concurrent.MoreExecutors.directExecutor;

import com.github.benmanes.caffeine.cache.AsyncCacheLoader;
import com.github.benmanes.caffeine.cache.AsyncLoadingCache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.google.common.cache.CacheLoader;
import com.google.common.cache.CacheLoader.UnsupportedLoadingOperationException;
import com.google.common.cache.LoadingCache;
import com.google.common.collect.ImmutableMap;
import com.google.common.util.concurrent.ExecutionError;
import com.google.common.util.concurrent.FutureCallback;
import com.google.common.util.concurrent.Futures;
import com.google.common.util.concurrent.ListenableFuture;
import com.google.common.util.concurrent.UncheckedExecutionException;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Executor;

/** Guava {@link LoadingCache} backed by a Caffeine {@link AsyncLoadingCache}. */
class AsyncBackedLoadingCache<K, V> extends AsyncBackedCache<K, V>
    implements LoadingCache<K, V> {
  private final CacheLoader<K, V> loader;
  private final com.github.benmanes.caffeine.cache.LoadingCache<K, V> syncLoading;

  static <K, V> AsyncBackedLoadingCache<K, V> create(
      Caffeine<K, V> builder, CacheLoader<K, V> loader) {
    return new AsyncBackedLoadingCache<>(builder.buildAsync(adapt(loader)), loader);
  }

  private AsyncBackedLoadingCache(AsyncLoadingCache<K, V> async, CacheLoader<K, V> loader) {
    super(async);
    this.loader = loader;
    this.syncLoading = async.synchronous();
  }

  /**
   * Creates the Caffeine loader for a Guava one. Loads run on the calling thread rather than on the
   * cache's executor, so that thread-local state (e.g. the trace context) is preserved as it is
   * with a synchronous cache.
   */
  private static <K, V> AsyncCacheLoader<K, V> adapt(CacheLoader<K, V> loader) {
    return new AsyncCacheLoader<>() {
      @Override
      public CompletableFuture<V> asyncLoad(K key, Executor executor) {
        try {
          return CompletableFuture.completedFuture(loader.load(key));
        } catch (Exception e) {
          return CompletableFuture.failedFuture(e);
        }
      }

      @Override
      public CompletableFuture<Map<K, V>> asyncLoadAll(
          Iterable<? extends K> keys, Executor executor) {
        try {
          Map<K, V> result = new HashMap<>();
          try {
            result.putAll(loader.loadAll(keys));
          } catch (UnsupportedLoadingOperationException e) {
            for (K key : keys) {
              result.put(key, loader.load(key));
            }
          }
          return CompletableFuture.completedFuture(result);
        } catch (Exception e) {
          return CompletableFuture.failedFuture(e);
        }
      }

      @Override
      public CompletableFuture<V> asyncReload(K key, V oldValue, Executor executor) {
        try {
          ListenableFuture<V> reloaded = loader.reload(key, oldValue);
          CompletableFuture<V> result = new CompletableFuture<>();
          Futures.addCallback(
              reloaded,
              new FutureCallback<V>() {
                @Override
                public void onSuccess(V value) {
                  result.complete(value);
                }

                @Override
                public void onFailure(Throwable t) {
                  result.completeExceptionally(t);
                }
              },
              directExecutor());
          return result;
        } catch (Exception e) {
          return CompletableFuture.failedFuture(e);
        }
      }
    };
  }

  @Override
  public V get(K key) throws ExecutionException {
    return get(key, () -> loader.load(key));
  }

  @Override
  public V getUnchecked(K key) {
    try {
      return get(key);
    } catch (ExecutionException e) {
      throw new UncheckedExecutionException(e.getCause());
    }
  }

  @Override
  public ImmutableMap<K, V> getAll(Iterable<? extends K> keys) throws ExecutionException {
    try {
      return ImmutableMap.copyOf(syncLoading.getAll(keys));
    } catch (CompletionException e) {
      Throwable cause = e.getCause() != null ? e.getCause() : e;
      if (cause instanceof Error) {
        throw new ExecutionError((Error) cause);
      }
      if (cause instanceof RuntimeException) {
        throw new UncheckedExecutionException(cause);
      }
      throw new ExecutionException(cause);
    }
  }

  @Override
  public V apply(K key) {
    return getUnchecked(key);
  }

  @Override
  public void refresh(K key) {
    syncLoading.refresh(key);
  }
}
