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

package com.google.gerrit.logging.layouts;

import com.google.gerrit.logging.backend.api.GerritLayout;
import com.google.gerrit.logging.backend.api.GerritLogRecord;
import com.google.gerrit.util.logging.LogTimestampFormatter;

/**
 * Backend-neutral layout for the main {@code error_log} (and its console mirror), reproducing the
 * Log4j 1.x pattern {@code [%d{<ISO8601 offset>}] [%t] %-5p %c %x: %m%n}: an ISO-8601 timestamp
 * with offset, the thread name, the level left-justified to width 5, the logger name, the nested
 * diagnostic context, and the message. Like {@code PatternLayout}, the throwable is left for the
 * appender to render ({@link #ignoresThrowable()} is {@code true}).
 */
public final class ErrorLogLayout implements GerritLayout {
  private final LogTimestampFormatter timestampFormatter = new LogTimestampFormatter();

  @Override
  public String format(GerritLogRecord record) {
    StringBuilder buf = new StringBuilder(128);
    buf.append('[');
    buf.append(timestampFormatter.format(record.getTimeMillis()));
    buf.append("] [");
    buf.append(record.getThreadName());
    buf.append("] ");
    buf.append(String.format("%-5s", record.getLevel()));
    buf.append(' ');
    buf.append(record.getLoggerName());
    buf.append(' ');
    String ndc = record.getNdc();
    if (ndc != null) {
      buf.append(ndc);
    }
    buf.append(": ");
    buf.append(record.getMessage());
    // On Log4j2, flogger routes the LoggingContext tags to context data rather than the message;
    // append them here so plain text keeps parity with Log4j 1.x (which carries them in the
    // message, so getContextTags() is null there). JSON layouts render the context data directly.
    String contextTags = record.getContextTags();
    if (contextTags != null && !contextTags.isEmpty()) {
      buf.append(' ');
      buf.append(contextTags);
    }
    buf.append(System.lineSeparator());
    return buf.toString();
  }

  @Override
  public boolean ignoresThrowable() {
    return true;
  }
}
