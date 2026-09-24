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

import static com.google.common.truth.Truth.assertThat;

import com.google.gerrit.logging.backend.api.GerritLayout;
import com.google.gerrit.logging.backend.api.GerritLogRecord;
import com.google.gerrit.logging.backend.log4j1.Log4j1LogRecord;
import com.google.gerrit.logging.layouts.ErrorLogLayout;
import com.google.gerrit.logging.layouts.GcLogLayout;
import java.util.List;
import org.apache.logging.log4j.message.SimpleMessage;
import org.apache.logging.log4j.spi.MutableThreadContextStack;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.junit.runners.JUnit4;

/**
 * Proves cross-backend byte parity: the neutral layouts produce identical output whether the record
 * wraps a Log4j 1.x {@code LoggingEvent} or a Log4j 2.x {@code LogEvent}. Because the layouts read
 * only {@link GerritLogRecord}, this really verifies that {@link Log4j2LogRecord} and {@code
 * Log4j1LogRecord} extract equivalent field values for equivalent events.
 */
@RunWith(JUnit4.class)
public class Log4j2LayoutParityTest {
  private static final long TS = 1_700_000_000_123L;

  @Test
  public void gcLogLayoutMatchesAcrossBackends() {
    assertParity(new GcLogLayout(), "INFO", "gc", "collecting garbage", null);
    assertParity(new GcLogLayout(), "ERROR", "gc", "gc failed", "ctx");
  }

  @Test
  public void errorLogLayoutMatchesAcrossBackends() {
    assertParity(
        new ErrorLogLayout(), "INFO", "com.google.gerrit.pgm.Daemon", "server ready", null);
    assertParity(new ErrorLogLayout(), "WARN", "com.google.gerrit.server.git.GC", "slow", "ctx");
  }

  private static void assertParity(
      GerritLayout layout, String level, String logger, String message, String ndc) {
    GerritLogRecord log4j1 = new Log4j1LogRecord(log4j1Event(level, logger, message, ndc));
    GerritLogRecord log4j2 = new Log4j2LogRecord(log4j2Event(level, logger, message, ndc));
    assertThat(layout.format(log4j2)).isEqualTo(layout.format(log4j1));
  }

  private static org.apache.log4j.spi.LoggingEvent log4j1Event(
      String level, String logger, String message, String ndc) {
    return new org.apache.log4j.spi.LoggingEvent(
        org.apache.log4j.Logger.class.getName(),
        org.apache.log4j.Logger.getLogger(logger),
        TS,
        org.apache.log4j.Level.toLevel(level),
        message,
        "main",
        null, // throwable
        ndc,
        null, // location
        null); // properties
  }

  private static org.apache.logging.log4j.core.LogEvent log4j2Event(
      String level, String logger, String message, String ndc) {
    org.apache.logging.log4j.core.impl.Log4jLogEvent.Builder b =
        org.apache.logging.log4j.core.impl.Log4jLogEvent.newBuilder()
            .setLoggerName(logger)
            .setLevel(org.apache.logging.log4j.Level.valueOf(level))
            .setMessage(new SimpleMessage(message))
            .setThreadName("main")
            .setTimeMillis(TS);
    if (ndc != null) {
      b.setContextStack(new MutableThreadContextStack(List.of(ndc)));
    }
    return b.build();
  }
}
