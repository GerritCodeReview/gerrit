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

package com.google.gerrit.server.util;

import com.google.errorprone.annotations.CanIgnoreReturnValue;
import com.google.gerrit.logging.backend.api.GerritLayout;
import com.google.gerrit.logging.backend.api.LogAppenderConfig;
import com.google.gerrit.logging.backend.api.LogAppenderHandle;
import com.google.gerrit.logging.backend.api.LogFileAppenderFactory;
import com.google.gerrit.logging.backend.api.LoggerAppenderBinder;
import com.google.gerrit.logging.backend.api.LoggingBootstrap;
import com.google.gerrit.server.config.GerritServerConfig;
import com.google.gerrit.server.config.LogConfig;
import com.google.gerrit.server.config.SitePaths;
import com.google.inject.Inject;
import com.google.inject.Singleton;
import org.eclipse.jgit.lib.Config;

/**
 * Opens Gerrit's dedicated-log appenders behind the neutral {@link LogFileAppenderFactory} seam.
 *
 * <p>Fills in the site-derived values (log directory, async buffer size, rotation) and makes the
 * "fresh appender vs. reuse an operator-configured one" decision (via {@link LoggingBootstrap}), so
 * producers only supply a name and a neutral {@link GerritLayout}.
 */
@Singleton
public class DedicatedLogs {
  private final SitePaths site;
  private final int asyncLoggingBufferSize;
  private final boolean rotateLogs;
  private final LogFileAppenderFactory appenderFactory;
  private final LoggerAppenderBinder binder;
  private final LoggingBootstrap loggingBootstrap;

  @Inject
  DedicatedLogs(
      SitePaths site,
      @GerritServerConfig Config config,
      LogConfig logConfig,
      LogFileAppenderFactory appenderFactory,
      LoggerAppenderBinder binder,
      LoggingBootstrap loggingBootstrap) {
    this.site = site;
    this.asyncLoggingBufferSize = config.getInt("core", "asyncLoggingBufferSize", 64);
    this.rotateLogs = logConfig.shouldRotate();
    this.appenderFactory = appenderFactory;
    this.binder = binder;
    this.loggingBootstrap = loggingBootstrap;
  }

  /**
   * Opens an async file appender for {@code name} using {@code layout}. When logging is configured
   * externally and this is not a plugin log, reuses the operator-configured appender of the same
   * name instead of creating a fresh one.
   */
  public LogAppenderHandle open(String name, GerritLayout layout, boolean forPlugin) {
    LogAppenderConfig config = configFor(name, layout, forPlugin);
    if (forPlugin || loggingBootstrap.shouldConfigure()) {
      return appenderFactory.create(config);
    }
    return appenderFactory.reuseExisting(config);
  }

  /**
   * Attaches a dedicated plugin appender named {@code appenderName} to the logger {@code
   * loggerName} (making it non-additive), reproducing the historical {@code PluginLogFile} behavior
   * of routing a named logger to its own file. Reload-safe: an appender of the same name is not
   * added twice.
   */
  @CanIgnoreReturnValue
  public LogAppenderHandle attachToLogger(
      String loggerName, String appenderName, GerritLayout layout) {
    return binder.addIfAbsent(loggerName, configFor(appenderName, layout, /* forPlugin= */ true));
  }

  /** Removes all appenders previously attached to {@code loggerName}. */
  public void detachLogger(String loggerName) {
    binder.detach(loggerName);
  }

  private LogAppenderConfig configFor(String name, GerritLayout layout, boolean forPlugin) {
    return LogAppenderConfig.builder()
        .setName(name)
        .setDir(site.logs_dir)
        .setLayout(layout)
        // Plugin logs have always rotated unconditionally; core logs follow log.rotate.
        .setRotate(forPlugin || rotateLogs)
        .setAsyncBufferSize(asyncLoggingBufferSize)
        .build();
  }
}
