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

import static java.nio.charset.StandardCharsets.UTF_8;

import com.google.gerrit.common.Die;
import com.google.gerrit.logging.backend.api.LogAppenderConfig;
import java.io.IOException;
import java.nio.file.Path;
import org.apache.log4j.Appender;
import org.apache.log4j.AsyncAppender;
import org.apache.log4j.DailyRollingFileAppender;
import org.apache.log4j.FileAppender;
import org.apache.log4j.Logger;
import org.apache.log4j.helpers.OnlyOnceErrorHandler;
import org.apache.log4j.spi.ErrorHandler;
import org.apache.log4j.spi.LoggingEvent;

/** Shared Log4j 1.x appender construction used by the factory and the binder. */
final class Log4j1Appenders {
  private Log4j1Appenders() {}

  /** Builds an (unstarted-content) async appender shell configured from {@code config}. */
  static AsyncAppender async(LogAppenderConfig config) {
    AsyncAppender async = new AsyncAppender();
    async.setName(config.name());
    async.setBlocking(config.blocking());
    async.setBufferSize(config.asyncBufferSize());
    async.setLocationInfo(false);
    return async;
  }

  /**
   * Builds a rotating or plain file appender per {@code config}, failing fast if it cannot open.
   */
  static Appender fileAppender(LogAppenderConfig config) {
    FileAppender dst = config.rotate() ? new DailyRollingFileAppender() : new FileAppender();
    dst.setName(config.name());
    dst.setLayout(new Log4j1LayoutAdapter(config.layout()));
    dst.setEncoding(UTF_8.name());
    dst.setFile(resolve(config.dir()).resolve(config.name()).toString());
    dst.setImmediateFlush(true);
    dst.setAppend(true);
    dst.setErrorHandler(new DieErrorHandler());
    dst.activateOptions();
    dst.setErrorHandler(new OnlyOnceErrorHandler());
    return dst;
  }

  private static Path resolve(Path p) {
    try {
      return p.toRealPath().normalize();
    } catch (IOException e) {
      return p.toAbsolutePath().normalize();
    }
  }

  private static final class DieErrorHandler implements ErrorHandler {
    @Override
    public void error(String message, Exception e, int errorCode, LoggingEvent event) {
      error(e != null ? e.getMessage() : message);
    }

    @Override
    public void error(String message, Exception e, int errorCode) {
      error(e != null ? e.getMessage() : message);
    }

    @Override
    public void error(String message) {
      throw new Die("Cannot open log file: " + message);
    }

    @Override
    public void activateOptions() {}

    @Override
    public void setAppender(Appender appender) {}

    @Override
    public void setBackupAppender(Appender appender) {}

    @Override
    public void setLogger(Logger logger) {}
  }
}
