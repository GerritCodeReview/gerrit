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

import com.google.gerrit.logging.backend.api.LogAppenderHandle;
import com.google.gerrit.logging.backend.api.StructuredLogEmitter;
import com.google.gerrit.logging.backend.api.StructuredLogEntry;
import com.google.inject.Singleton;
import java.util.Map;
import org.apache.log4j.Level;
import org.apache.log4j.LogManager;
import org.apache.log4j.Logger;
import org.apache.log4j.spi.LoggingEvent;

/**
 * Log4j 1.x implementation of {@link StructuredLogEmitter}.
 *
 * <p>Converts a neutral {@link StructuredLogEntry} into a Log4j 1.x {@link LoggingEvent}, attaching
 * each structured field as an event property (MDC), and appends it to the target handle. This is
 * the write-side counterpart of {@link Log4j1LogRecord}, which reads those properties back for
 * layouts.
 */
@Singleton
public class Log4j1StructuredLogEmitter implements StructuredLogEmitter {
  @Override
  public void emit(LogAppenderHandle target, StructuredLogEntry entry) {
    ((Log4j1LogAppenderHandle) target).append(toEvent(entry, Logger.getLogger(entry.loggerName())));
  }

  @Override
  public void emit(String loggerName, StructuredLogEntry entry) {
    Logger logger = LogManager.getLogger(loggerName);
    logger.callAppenders(toEvent(entry, logger));
  }

  private static LoggingEvent toEvent(StructuredLogEntry entry, Logger logger) {
    LoggingEvent event =
        new LoggingEvent(
            Logger.class.getName(),
            logger,
            entry.timeMillis(),
            Level.toLevel(entry.level()),
            entry.message(),
            entry.threadName(),
            null, // exception information
            null, // current NDC string
            null, // caller location
            null); // MDC properties
    for (Map.Entry<String, String> field : entry.fields().entrySet()) {
      event.setProperty(field.getKey(), field.getValue());
    }
    return event;
  }
}
