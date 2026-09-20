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

package com.google.gerrit.logging.backend.log4j2;

import com.google.gerrit.common.Nullable;
import java.io.IOException;
import org.apache.logging.log4j.core.LoggerContext;
import org.apache.logging.log4j.core.config.Configuration;
import org.apache.logging.log4j.core.config.ConfigurationFactory;
import org.apache.logging.log4j.core.config.ConfigurationSource;
import org.apache.logging.log4j.core.config.xml.XmlConfiguration;

/**
 * Log4j2 {@link ConfigurationFactory} that re-applies Gerrit's programmatic logs on every
 * (re)configure, using Log4j2's own recommended idiom (see the upstream {@code customconfig}
 * examples): a {@link Configuration} whose {@code doConfigure()} parses the operator's XML ({@code
 * super.doConfigure()}, which also handles the classpath default) and then applies {@link
 * Log4j2ProgrammaticLogRegistry}.
 *
 * <p>Registered via {@code log4j.configurationFactory} in the classpath resource {@code
 * log4j2.component.properties} (in {@code log4j-config.jar}), which Log4j2 reads before any config
 * init in every deployment (the daemon, a WAR in a servlet container, and tests), so no entry point
 * (Main / WebAppInitializer) needs to know about it. Must be {@code public} with a public no-arg
 * constructor so Log4j2 can instantiate it reflectively.
 *
 * <p>Handles only {@code .xml} (Gerrit's config format); other formats fall through to the built-in
 * factories. Composite configs ({@code a.xml,b.xml}) are unsupported and rejected up front in
 * {@code Log4j2LoggingBootstrap#shouldConfigure} (the merged {@code CompositeConfiguration} never
 * runs this factory, so the programmatic logs would be dropped; see apache/logging-log4j2#4328).
 *
 * <p>Since registration is property-based, Log4j2 puts this factory at the head of its list and
 * never consults {@code @Order}/{@code @Plugin}; those annotations are deliberately absent.
 */
public final class GerritLog4j2ConfigurationFactory extends ConfigurationFactory {
  @Override
  public Configuration getConfiguration(LoggerContext loggerContext, ConfigurationSource source) {
    return new GerritConfiguration(loggerContext, source);
  }

  @Override
  protected String[] getSupportedTypes() {
    return new String[] {".xml"};
  }

  private static final class GerritConfiguration extends XmlConfiguration {
    GerritConfiguration(LoggerContext loggerContext, ConfigurationSource source) {
      super(loggerContext, source);
    }

    @Override
    protected void doConfigure() {
      super.doConfigure();
      Log4j2ProgrammaticLogRegistry.get().applyAll(this);
    }

    /**
     * The {@code monitorInterval} file-watcher reloads via this {@code Reconfigurable} method (not
     * the factory), and {@code XmlConfiguration.reconfigure()} would build a plain {@code
     * XmlConfiguration} that skips {@link #doConfigure} — dropping the programmatic logs. Return a
     * {@code GerritConfiguration} so a watcher reload re-applies them too.
     */
    @Override
    @Nullable
    public Configuration reconfigure() {
      // XmlConfiguration.reconfigure() returns null when the reloaded file is corrupt (null
      // rootElement), so the running config is kept; reuse that guard, then build a
      // GerritConfiguration so a good reload also re-applies our programmatic logs.
      if (super.reconfigure() == null) {
        return null;
      }
      try {
        ConfigurationSource source = getConfigurationSource().resetInputStream();
        return source == null ? null : new GerritConfiguration(getLoggerContext(), source);
      } catch (IOException e) {
        return null;
      }
    }
  }
}
