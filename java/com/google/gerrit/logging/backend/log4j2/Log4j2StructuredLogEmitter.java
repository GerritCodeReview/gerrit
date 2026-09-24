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

import com.google.gerrit.logging.backend.api.LogAppenderHandle;
import com.google.gerrit.logging.backend.api.StructuredLogEmitter;
import com.google.gerrit.logging.backend.api.StructuredLogEntry;
import com.google.inject.Singleton;
import java.util.Map;
import org.apache.logging.log4j.Level;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.core.Appender;
import org.apache.logging.log4j.core.LogEvent;
import org.apache.logging.log4j.core.LoggerContext;
import org.apache.logging.log4j.core.impl.Log4jLogEvent;
import org.apache.logging.log4j.message.SimpleMessage;
import org.apache.logging.log4j.util.SortedArrayStringMap;
import org.apache.logging.log4j.util.StringMap;

/**
 * Log4j 2.x implementation of {@link StructuredLogEmitter}.
 *
 * <p>Converts a neutral {@link StructuredLogEntry} into a Log4j2 {@link LogEvent}, attaching each
 * structured field as context (MDC) data, and appends it either directly to a handle or to the
 * appenders of a named logger. The write-side counterpart of {@link Log4j2LogRecord}.
 */
@Singleton
public final class Log4j2StructuredLogEmitter implements StructuredLogEmitter {
  @Override
  public void emit(LogAppenderHandle target, StructuredLogEntry entry) {
    ((Log4j2LogAppenderHandle) target).append(toEvent(entry));
  }

  @Override
  public void emit(String loggerName, StructuredLogEntry entry) {
    LoggerContext ctx = (LoggerContext) LogManager.getContext(false);
    LogEvent event = toEvent(entry);
    for (Appender appender :
        ctx.getConfiguration().getLoggerConfig(loggerName).getAppenders().values()) {
      appender.append(event);
    }
  }

  private static LogEvent toEvent(StructuredLogEntry entry) {
    return Log4jLogEvent.newBuilder()
        .setLoggerName(entry.loggerName())
        .setLevel(Level.toLevel(entry.level(), Level.INFO))
        .setMessage(new SimpleMessage(entry.message()))
        .setThreadName(entry.threadName())
        .setTimeMillis(entry.timeMillis())
        .setContextData(contextData(entry.fields()))
        .build();
  }

  private static StringMap contextData(Map<String, String> fields) {
    StringMap map = new SortedArrayStringMap(fields.size());
    fields.forEach(map::putValue);
    return map;
  }
}
