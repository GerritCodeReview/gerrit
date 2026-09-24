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
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

/**
 * Backend-neutral layout for the GC log, reproducing the Log4j 1.x pattern {@code [%d] %-5p %x:
 * %m%n}: the default ISO8601 date, the level left-justified to width 5, the nested diagnostic
 * context, and the message, followed by the structured {@code traceId} field when present. Like
 * {@code PatternLayout}, the throwable is left for the appender to render ({@link
 * #ignoresThrowable()} is {@code true}).
 */
public final class GcLogLayout implements GerritLayout {
  /**
   * Structured field key for the request trace id. {@code GcLog} attaches it with {@code putField};
   * this layout renders it, so both backends carry the trace id as a field rather than an ambient
   * context blob appended to the message.
   */
  public static final String P_TRACE_ID = "traceId";

  // Matches Log4j 1.x's default "%d" (ISO8601DateFormat: "yyyy-MM-dd HH:mm:ss,SSS", local zone).
  private final DateTimeFormatter dateFormat =
      DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss,SSS").withZone(ZoneId.systemDefault());

  @Override
  public String format(GerritLogRecord record) {
    StringBuilder buf = new StringBuilder(64);
    buf.append('[');
    buf.append(dateFormat.format(Instant.ofEpochMilli(record.getTimeMillis())));
    buf.append("] ");
    buf.append(String.format("%-5s", record.getLevel()));
    buf.append(' ');
    String ndc = record.getNdc();
    if (ndc != null) {
      buf.append(ndc);
    }
    buf.append(": ");
    buf.append(record.getMessage());
    String traceId = record.getField(P_TRACE_ID);
    if (traceId != null) {
      buf.append(" traceId=");
      buf.append(traceId);
    }
    buf.append(System.lineSeparator());
    return buf.toString();
  }

  @Override
  public boolean ignoresThrowable() {
    return true;
  }
}
