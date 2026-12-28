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

package com.google.gerrit.acceptance.config;

import static com.google.common.truth.Truth.assertThat;

import com.google.gerrit.acceptance.LightweightPluginDaemonTest;
import com.google.gerrit.acceptance.TestPlugin;
import com.google.gerrit.acceptance.UseLocalDisk;
import com.google.gerrit.server.config.PluginConfigFactory;
import com.google.inject.AbstractModule;
import com.google.inject.Inject;
import com.google.inject.Scopes;
import org.eclipse.jgit.storage.file.FileBasedConfig;
import org.eclipse.jgit.util.FS;
import org.junit.Test;

@UseLocalDisk
@TestPlugin(
    name = "my-plugin",
    sysModule = "com.google.gerrit.acceptance.config.PluginConfigReloadIT$TestModule")
public class PluginConfigReloadIT extends LightweightPluginDaemonTest {
  public static class TestModule extends AbstractModule {
    @Override
    protected void configure() {
      bind(GreetingReader.class).in(Scopes.SINGLETON);
    }
  }

  public static class GreetingReader {
    private final PluginConfigFactory pluginConfigFactory;

    @Inject
    GreetingReader(PluginConfigFactory pluginConfigFactory) {
      this.pluginConfigFactory = pluginConfigFactory;
    }

    String greeting() {
      return pluginConfigFactory.getFromGerritConfig("my-plugin", true).getString("greeting");
    }
  }

  @Test
  @GerritConfig(name = "plugin.my-plugin.greeting", value = "old")
  public void pluginSeesGerritConfigChangeAfterReloadConfig() throws Exception {
    GreetingReader reader = plugin.getSysInjector().getInstance(GreetingReader.class);
    assertThat(reader.greeting()).isEqualTo("old");

    FileBasedConfig cfg = new FileBasedConfig(sitePaths.gerrit_config.toFile(), FS.DETECTED);
    cfg.load();
    cfg.setString("plugin", "my-plugin", "greeting", "new");
    cfg.save();
    adminRestSession.post("/config/server/reload").assertOK();

    assertThat(reader.greeting()).isEqualTo("new");
  }
}
