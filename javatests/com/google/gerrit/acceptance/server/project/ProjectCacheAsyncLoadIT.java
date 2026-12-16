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

package com.google.gerrit.acceptance.server.project;

import static com.google.common.truth.Truth.assertThat;

import com.google.common.cache.LoadingCache;
import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.entities.CachedProjectConfig;
import com.google.gerrit.entities.Project;
import com.google.gerrit.server.project.ProjectCacheImpl;
import com.google.gerrit.testing.ConfigSuite;
import com.google.inject.Inject;
import com.google.inject.name.Named;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.eclipse.jgit.lib.Config;
import org.junit.Test;

/** Runs the project cache on a daemon with {@code cache.asyncLoad} enabled. */
public class ProjectCacheAsyncLoadIT extends AbstractDaemonTest {
  @ConfigSuite.Default
  public static Config asyncLoadConfig() {
    Config cfg = new Config();
    cfg.setBoolean("cache", null, "asyncLoad", true);
    return cfg;
  }

  @Inject
  @Named(ProjectCacheImpl.CACHE_NAME)
  private LoadingCache<Project.NameKey, Optional<CachedProjectConfig>> inMemoryProjectCache;

  @Test
  public void cacheLoadsOutsideOfTheHashBinLock() {
    // The cache is wrapped, and the wrapper forwards toString() to the cache it wraps.
    assertThat(inMemoryProjectCache.toString()).isEqualTo("AsyncBackedLoadingCache");
  }

  @Test
  public void cachesNegativeLookup() throws Exception {
    long initialNumMisses = inMemoryProjectCache.stats().missCount();
    assertThat(inMemoryProjectCache.get(Project.nameKey("foo"))).isEmpty();
    assertThat(inMemoryProjectCache.stats().missCount()).isEqualTo(initialNumMisses + 1);
    inMemoryProjectCache.get(Project.nameKey("foo")); // Another invocation
    assertThat(inMemoryProjectCache.stats().missCount()).isEqualTo(initialNumMisses + 1);
  }

  @Test
  public void invalidatesNegativeCachingAfterProjectCreation() throws Exception {
    assertThat(inMemoryProjectCache.get(Project.nameKey(name("foo")))).isEmpty();

    Project.NameKey newProjectName =
        createProjectOverAPI("foo", allProjects, true, /* submitType= */ null);

    assertThat(inMemoryProjectCache.get(newProjectName)).isPresent();
    long misses = inMemoryProjectCache.stats().missCount();
    assertThat(inMemoryProjectCache.get(newProjectName)).isPresent();
    assertThat(inMemoryProjectCache.stats().missCount()).isEqualTo(misses);
  }

  @Test
  public void concurrentLoadsOfManyProjects() throws Exception {
    List<Project.NameKey> projects = new ArrayList<>();
    for (int i = 0; i < 20; i++) {
      projects.add(createProjectOverAPI("project-" + i, allProjects, true, /* submitType= */ null));
    }
    projects.forEach(inMemoryProjectCache::invalidate);

    ExecutorService pool = Executors.newFixedThreadPool(8);
    try {
      List<Future<Boolean>> results = new ArrayList<>();
      // Every project is requested by several threads at once.
      for (int round = 0; round < 4; round++) {
        for (Project.NameKey p : projects) {
          results.add(pool.submit(() -> inMemoryProjectCache.get(p).isPresent()));
        }
      }
      for (Future<Boolean> result : results) {
        assertThat(result.get(30, TimeUnit.SECONDS)).isTrue();
      }
    } finally {
      pool.shutdownNow();
    }
  }
}
