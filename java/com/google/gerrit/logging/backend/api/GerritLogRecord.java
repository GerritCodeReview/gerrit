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

import java.util.Map;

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

  /**
   * Returns the raw throwable attached to the event, or {@code null} if there is none. Layouts that
   * render structured exception details (class, message, stack trace) read this; text layouts that
   * only need the pre-rendered form use {@link #getThrown()}.
   */
  Throwable getThrowable();

  /** Returns the nested diagnostic context (NDC) for the event, or {@code null} if none. */
  String getNdc();

  /**
   * Returns the value of a structured field (an MDC / event property) for {@code key}, or {@code
   * null} if the field is absent.
   */
  String getField(String key);

  /** Returns all structured fields (the MDC / event property map); never null. */
  Map<String, String> getFields();

  /** Returns the name of the class that emitted the event, or {@code null} if unavailable. */
  String getSourceClassName();

  /** Returns the name of the method that emitted the event, or {@code null} if unavailable. */
  String getSourceMethodName();

  /** Returns the source file that emitted the event, or {@code null} if unavailable. */
  String getSourceFileName();

  /** Returns the source line number that emitted the event, or {@code null} if unavailable. */
  String getSourceLineNumber();

  /**
   * Returns the flogger {@code LoggingContext} tags to append to a text message (e.g. {@code
   * "[TRACE_ID=..., request=...]"}), or {@code null} if none.
   *
   * <p>Backend-specific. On Log4j 1.x flogger appends the context to the message itself, so this is
   * {@code null} (the default) to avoid double-rendering. On Log4j2 flogger routes the context to
   * the event's structured context data instead of the message, so the Log4j2 record re-exposes it
   * here for text layouts to append, keeping plain-text parity with Log4j 1.x (JSON layouts already
   * render the context data).
   */
  default String getContextTags() {
    return null;
  }
}
