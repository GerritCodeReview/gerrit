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

package com.google.gerrit.logging.backend.api;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;

/**
 * Backend-neutral, structured log event built by a producer (the SSH and HTTP request logs).
 *
 * <p>This is the write-side counterpart of {@link GerritLogRecord}: producers assemble a message
 * plus ordered structured fields here, and a {@link StructuredLogEmitter} converts it into the
 * backend's event type (Log4j 1.x {@code LoggingEvent} properties vs. Log4j2 {@code MapMessage}).
 * Field insertion order is preserved so text layouts render fields deterministically.
 *
 * @param level the level name, e.g. {@code "INFO"}
 * @param timeMillis the event time in milliseconds since the epoch
 * @param threadName the name of the producing thread
 * @param message the log message
 * @param thrown the rendered throwable, or {@code null} if there is none
 * @param fields the structured fields in insertion order (unmodifiable)
 */
public record StructuredLogEntry(
    String loggerName,
    String level,
    long timeMillis,
    String threadName,
    String message,
    String thrown,
    Map<String, String> fields) {
  public StructuredLogEntry {
    Objects.requireNonNull(loggerName, "loggerName");
    Objects.requireNonNull(level, "level");
    Objects.requireNonNull(threadName, "threadName");
    Objects.requireNonNull(message, "message");
    fields = Collections.unmodifiableMap(new LinkedHashMap<>(fields));
  }

  public static Builder builder() {
    return new Builder();
  }

  /** Builder for {@link StructuredLogEntry}. */
  public static final class Builder {
    private String loggerName = "";
    private String level = "INFO";
    private long timeMillis;
    private String threadName = "";
    private String message = "";
    private String thrown;
    private final LinkedHashMap<String, String> fields = new LinkedHashMap<>();

    private Builder() {}

    public Builder setLoggerName(String loggerName) {
      this.loggerName = loggerName;
      return this;
    }

    public Builder setLevel(String level) {
      this.level = level;
      return this;
    }

    public Builder setTimeMillis(long timeMillis) {
      this.timeMillis = timeMillis;
      return this;
    }

    public Builder setThreadName(String threadName) {
      this.threadName = threadName;
      return this;
    }

    public Builder setMessage(String message) {
      this.message = message;
      return this;
    }

    public Builder setThrown(String thrown) {
      this.thrown = thrown;
      return this;
    }

    /** Adds or replaces a structured field. Null values are ignored. */
    public Builder putField(String key, String value) {
      if (value != null) {
        fields.put(key, value);
      }
      return this;
    }

    public StructuredLogEntry build() {
      return new StructuredLogEntry(
          loggerName, level, timeMillis, threadName, message, thrown, fields);
    }
  }
}
