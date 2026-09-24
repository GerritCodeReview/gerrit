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

package com.google.gerrit.logging.backend.log4j1;

import com.google.common.flogger.FluentLogger;
import com.google.gerrit.logging.backend.api.LogAppenderConfig;
import com.google.gerrit.logging.backend.api.LogAppenderHandle;
import com.google.gerrit.logging.backend.api.LogFileAppenderFactory;
import com.google.inject.Singleton;
import org.apache.log4j.Appender;
import org.apache.log4j.AsyncAppender;
import org.apache.log4j.LogManager;

/**
 * Log4j 1.x implementation of {@link LogFileAppenderFactory}.
 *
 * <p>Encapsulates the (async) rotating file appender construction and the fail-fast error handling
 * that previously lived in {@code SystemLog}, so producers can obtain a dedicated-log appender from
 * neutral configuration values. Stateless; all inputs come from {@link LogAppenderConfig}.
 */
@Singleton
public class Log4j1LogFileAppenderFactory implements LogFileAppenderFactory {
  private static final FluentLogger logger = FluentLogger.forEnclosingClass();

  @Override
  public LogAppenderHandle create(LogAppenderConfig config) {
    AsyncAppender async = Log4j1Appenders.async(config);
    async.addAppender(Log4j1Appenders.fileAppender(config));
    async.activateOptions();
    return new Log4j1LogAppenderHandle(async);
  }

  @Override
  public LogAppenderHandle reuseExisting(LogAppenderConfig config) {
    AsyncAppender async = Log4j1Appenders.async(config);
    Appender existing = LogManager.getLogger(config.name()).getAppender(config.name());
    if (existing != null) {
      async.addAppender(existing);
    } else {
      logger.atWarning().log(
          "No appender with the name: %s was found. %s logging is disabled",
          config.name(), config.name());
    }
    async.activateOptions();
    return new Log4j1LogAppenderHandle(async);
  }
}
