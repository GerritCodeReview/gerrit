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

import com.google.common.flogger.LogContext;
import com.google.gerrit.common.Nullable;
import com.google.gerrit.logging.backend.api.GerritLogRecord;
import java.util.Map;
import java.util.function.Function;
import org.apache.logging.log4j.ThreadContext;
import org.apache.logging.log4j.core.LogEvent;

/** Adapts a Log4j 2.x {@link LogEvent} to the backend-neutral {@link GerritLogRecord}. */
public final class Log4j2LogRecord implements GerritLogRecord {
  private final LogEvent event;

  public Log4j2LogRecord(LogEvent event) {
    this.event = event;
  }

  @Override
  public long getTimeMillis() {
    return event.getTimeMillis();
  }

  @Override
  public String getLevel() {
    return event.getLevel().toString();
  }

  @Override
  public String getLoggerName() {
    return event.getLoggerName();
  }

  @Override
  public String getThreadName() {
    return event.getThreadName();
  }

  @Override
  @Nullable
  public String getMessage() {
    return event.getMessage() == null ? null : event.getMessage().getFormattedMessage();
  }

  @Override
  @Nullable
  public String getThrown() {
    Throwable thrown = event.getThrown();
    return thrown == null ? null : Log4j2StackTraces.render(thrown);
  }

  @Override
  @Nullable
  public Throwable getThrowable() {
    return event.getThrown();
  }

  @Override
  @Nullable
  public String getNdc() {
    ThreadContext.ContextStack stack = event.getContextStack();
    if (stack == null || stack.getDepth() == 0) {
      return null;
    }
    // reproduce Log4j 1.x NDC rendering (the full stack joined by spaces), matching the
    // neutral layouts' expectations for %x.
    return String.join(" ", stack.asList());
  }

  @Override
  @Nullable
  public String getField(String key) {
    return event.getContextData() == null ? null : event.getContextData().getValue(key);
  }

  @Override
  public Map<String, String> getFields() {
    return event.getContextData() == null ? Map.of() : event.getContextData().toMap();
  }

  @Override
  @Nullable
  public String getContextTags() {
    // flogger's Log4j2 backend (Log4j2LogEventUtil) routes the LoggingContext tags to the event's
    // context data under flogger's LogContext.Key.TAGS label instead of the message; re-expose
    // them so the text layout can append them, matching Log4j 1.x (where flogger keeps them in the
    // message). Read the stringified value via toMap() (as the JSON layout does): the raw
    // context-data value is a flogger ValueQueue, not a String, so getField()'s direct getValue()
    // cast throws ClassCastException.
    return getFields().get(LogContext.Key.TAGS.getLabel());
  }

  @Override
  @Nullable
  public String getSourceClassName() {
    return source(StackTraceElement::getClassName);
  }

  @Override
  @Nullable
  public String getSourceMethodName() {
    return source(StackTraceElement::getMethodName);
  }

  @Override
  @Nullable
  public String getSourceFileName() {
    return source(StackTraceElement::getFileName);
  }

  @Override
  @Nullable
  public String getSourceLineNumber() {
    return source(s -> String.valueOf(s.getLineNumber()));
  }

  @Nullable
  private <T> T source(Function<StackTraceElement, T> accessor) {
    StackTraceElement source = event.getSource();
    return source == null ? null : accessor.apply(source);
  }
}
