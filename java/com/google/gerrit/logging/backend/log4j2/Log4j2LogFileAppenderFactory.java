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

import com.google.common.flogger.FluentLogger;
import com.google.gerrit.logging.backend.api.LogAppenderConfig;
import com.google.gerrit.logging.backend.api.LogAppenderHandle;
import com.google.gerrit.logging.backend.api.LogFileAppenderFactory;
import com.google.inject.Singleton;
import org.apache.logging.log4j.core.Appender;
import org.apache.logging.log4j.core.config.Configuration;

/**
 * Log4j 2.x implementation of {@link LogFileAppenderFactory}.
 *
 * <p>Builds an async-wrapped file appender (for the SSH/HTTP request logs) as a {@link
 * Log4j2ProgrammaticLogRegistry} contribution, so it is rebuilt on every {@code reconfigure()} and
 * the returned handle keeps writing to the current instance. Stateless; all inputs come from {@link
 * LogAppenderConfig}.
 */
@Singleton
public final class Log4j2LogFileAppenderFactory implements LogFileAppenderFactory {
  private static final FluentLogger logger = FluentLogger.forEnclosingClass();

  @Override
  public LogAppenderHandle create(LogAppenderConfig config) {
    String key = config.name();
    Log4j2ProgrammaticLogRegistry.get()
        .put(
            key,
            cfg -> {
              Appender file = Log4j2Appenders.fileAppender(cfg, config, config.name() + ".file");
              Log4j2Appenders.async(cfg, config, file); // registered on cfg under config.name()
            });
    return new Log4j2LogAppenderHandle(
        config.name(), () -> Log4j2ProgrammaticLogRegistry.get().remove(key));
  }

  @Override
  public LogAppenderHandle reuseExisting(LogAppenderConfig config) {
    Configuration cfg = Log4j2Appenders.configuration();
    Appender existing = cfg.getAppender(config.name());
    if (existing == null) {
      logger.atWarning().log(
          "No externally-configured appender named '%s' found; creating one at the site log dir",
          config.name());
      return create(config);
    }
    // the operator declared this appender in their configuration; resolve it by name, own nothing.
    return new Log4j2LogAppenderHandle(config.name(), () -> {});
  }
}
