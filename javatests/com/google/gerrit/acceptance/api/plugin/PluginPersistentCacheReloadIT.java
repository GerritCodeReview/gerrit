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

package com.google.gerrit.acceptance.api.plugin;

import static com.google.common.truth.Truth.assertThat;

import com.google.common.cache.Cache;
import com.google.common.cache.CacheBuilder;
import com.google.common.cache.CacheLoader;
import com.google.common.cache.LoadingCache;
import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.acceptance.NoHttpd;
import com.google.gerrit.acceptance.config.GerritConfig;
import com.google.gerrit.common.RawInputUtil;
import com.google.gerrit.extensions.annotations.Exports;
import com.google.gerrit.extensions.api.plugins.InstallPluginInput;
import com.google.gerrit.extensions.registration.DynamicMap;
import com.google.gerrit.extensions.restapi.RawInput;
import com.google.gerrit.server.ModuleImpl;
import com.google.gerrit.server.cache.CacheModule;
import com.google.gerrit.server.cache.MemoryCacheFactory;
import com.google.gerrit.server.cache.PersistentCacheDef;
import com.google.gerrit.server.cache.PersistentCacheFactory;
import com.google.inject.AbstractModule;
import com.google.inject.Inject;
import com.google.inject.Provider;
import com.google.inject.Singleton;
import com.google.inject.TypeLiteral;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.jar.Attributes;
import java.util.jar.JarOutputStream;
import java.util.jar.Manifest;
import org.junit.Test;

@NoHttpd
public class PluginPersistentCacheReloadIT extends AbstractDaemonTest {
  private static final String PLUGIN = "persistent-cache-owner";
  private static final String CACHE = "owned_cache";

  @Inject private DynamicMap<Cache<?, ?>> cacheMap;
  @Inject private StopRecordingCacheFactory cacheFactory;

  @ModuleImpl(name = CacheModule.PERSISTENT_MODULE)
  public static class TestModule extends AbstractModule {
    @Override
    protected void configure() {
      bind(PersistentCacheFactory.class).to(StopRecordingCacheFactory.class);
    }
  }

  /** Exports a cache the way {@code CacheModule} does, without needing a cache backend. */
  public static class CacheOwnerModule extends AbstractModule {
    @Override
    protected void configure() {
      bind(new TypeLiteral<Cache<?, ?>>() {})
          .annotatedWith(Exports.named(CACHE))
          .toInstance(CacheBuilder.newBuilder().build());
    }
  }

  /** Builds in-memory caches and records which caches {@code onStop} stops. */
  @Singleton
  public static class StopRecordingCacheFactory implements PersistentCacheFactory {
    private final MemoryCacheFactory memoryCacheFactory;
    private final DynamicMap<Cache<?, ?>> cacheMap;
    final List<Cache<?, ?>> stoppedCaches = new ArrayList<>();

    @Inject
    StopRecordingCacheFactory(
        MemoryCacheFactory memoryCacheFactory, DynamicMap<Cache<?, ?>> cacheMap) {
      this.memoryCacheFactory = memoryCacheFactory;
      this.cacheMap = cacheMap;
    }

    @Override
    public <K, V> Cache<K, V> build(PersistentCacheDef<K, V> def) {
      return memoryCacheFactory.build(def);
    }

    @Override
    public <K, V> LoadingCache<K, V> build(PersistentCacheDef<K, V> def, CacheLoader<K, V> loader) {
      return memoryCacheFactory.build(def, loader);
    }

    @Override
    public void onStop(String plugin) {
      for (Map.Entry<String, Provider<Cache<?, ?>>> entry : cacheMap.byPlugin(plugin).entrySet()) {
        stoppedCaches.add(entry.getValue().get());
      }
    }
  }

  @Override
  public com.google.inject.Module createModule() {
    return new TestModule();
  }

  @Test
  @GerritConfig(name = "plugins.allowRemoteAdmin", value = "true")
  public void reloadStopsPersistentCachesOfReplacedPlugin() throws Exception {
    InstallPluginInput input = new InstallPluginInput();
    input.raw = createPluginJar();
    gApi.plugins().install(PLUGIN + ".jar", input);
    Cache<?, ?> replacedCache = cacheMap.get(PLUGIN, CACHE);

    gApi.plugins().name(PLUGIN).reload();

    Cache<?, ?> reloadedCache = cacheMap.get(PLUGIN, CACHE);
    assertThat(reloadedCache).isNotSameInstanceAs(replacedCache);
    assertThat(cacheFactory.stoppedCaches).containsExactly(replacedCache);
  }

  private static RawInput createPluginJar() throws IOException {
    Manifest manifest = new Manifest();
    Attributes attributes = manifest.getMainAttributes();
    attributes.put(Attributes.Name.MANIFEST_VERSION, "1.0");
    // The plugin class loader finds this test's module through its parent.
    attributes.put(new Attributes.Name("Gerrit-Module"), CacheOwnerModule.class.getName());
    ByteArrayOutputStream jar = new ByteArrayOutputStream();
    try (JarOutputStream unused = new JarOutputStream(jar, manifest)) {}
    return RawInputUtil.create(jar.toByteArray());
  }
}
