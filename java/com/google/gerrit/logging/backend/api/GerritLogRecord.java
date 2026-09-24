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

/**
 * Backend-neutral, read-only view of a single log event.
 *
 * <p>This is the single abstraction that absorbs the difference between the Log4j 1.x {@code
 * org.apache.log4j.spi.LoggingEvent} and the Log4j2 {@code org.apache.logging.log4j.core.LogEvent}.
 * {@link GerritLayout} implementations read only through this interface, so the concrete backend
 * event type never leaks into Gerrit's formatting code.
 */
public interface GerritLogRecord {
  /** Returns the event time in milliseconds since the epoch. */
  long getTimeMillis();

  /** Returns the level name, e.g. {@code "INFO"} or {@code "ERROR"}. */
  String getLevel();

  /** Returns the name of the logger that produced the event. */
  String getLoggerName();

  /** Returns the name of the thread that produced the event. */
  String getThreadName();

  /** Returns the rendered log message. */
  String getMessage();

  /** Returns the rendered throwable attached to the event, or {@code null} if there is none. */
  String getThrown();

  /** Returns the nested diagnostic context (NDC) for the event, or {@code null} if none. */
  String getNdc();

  /**
   * Returns the value of a structured field (an MDC / event property) for {@code key}, or {@code
   * null} if the field is absent.
   */
  String getField(String key);
}
