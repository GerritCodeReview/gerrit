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

import com.google.gerrit.logging.backend.api.LogAppenderConfig;
import com.google.gerrit.logging.backend.api.LogAppenderHandle;
import com.google.gerrit.logging.backend.api.LoggerAppenderBinder;
import com.google.inject.Singleton;
import org.apache.log4j.Appender;
import org.apache.log4j.AsyncAppender;
import org.apache.log4j.LogManager;
import org.apache.log4j.Logger;

/** Log4j 1.x implementation of {@link LoggerAppenderBinder}. */
@Singleton
public class Log4j1LoggerAppenderBinder implements LoggerAppenderBinder {
  @Override
  public LogAppenderHandle addIfAbsent(String loggerName, LogAppenderConfig config) {
    Logger logger = LogManager.getLogger(loggerName);
    synchronized (logger) {
      Appender existing = logger.getAppender(config.name());
      if (existing != null) {
        logger.setAdditivity(false);
        return new Log4j1LogAppenderHandle(existing);
      }
      AsyncAppender async = Log4j1Appenders.async(config);
      async.addAppender(Log4j1Appenders.fileAppender(config));
      async.activateOptions();
      logger.addAppender(async);
      logger.setAdditivity(false);
      return new Log4j1LogAppenderHandle(async);
    }
  }

  @Override
  public void detach(String loggerName) {
    LogManager.getLogger(loggerName).removeAllAppenders();
  }
}
