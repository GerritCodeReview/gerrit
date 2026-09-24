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

import com.google.gerrit.common.Nullable;
import com.google.gerrit.logging.backend.api.GerritLogRecord;
import java.util.Map;
import java.util.function.Function;
import org.apache.log4j.spi.LocationInfo;
import org.apache.log4j.spi.LoggingEvent;
import org.apache.log4j.spi.ThrowableInformation;

/** Adapts a Log4j 1.x {@link LoggingEvent} to the backend-neutral {@link GerritLogRecord}. */
public final class Log4j1LogRecord implements GerritLogRecord {
  private final LoggingEvent event;

  public Log4j1LogRecord(LoggingEvent event) {
    this.event = event;
  }

  @Override
  public long getTimeMillis() {
    return event.getTimeStamp();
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
    Object message = event.getMessage();
    return message == null ? null : message.toString();
  }

  @Override
  @Nullable
  public String getThrown() {
    String[] rep = event.getThrowableStrRep();
    return rep == null ? null : String.join("\n", rep);
  }

  @Override
  @Nullable
  public Throwable getThrowable() {
    ThrowableInformation info = event.getThrowableInformation();
    return info == null ? null : info.getThrowable();
  }

  @Override
  @Nullable
  public String getNdc() {
    return event.getNDC();
  }

  @Override
  @Nullable
  public String getField(String key) {
    return (String) event.getMDC(key);
  }

  @Override
  @SuppressWarnings("unchecked")
  public Map<String, String> getFields() {
    return event.getProperties();
  }

  @Override
  @Nullable
  public String getSourceClassName() {
    return source(LocationInfo::getClassName);
  }

  @Override
  @Nullable
  public String getSourceMethodName() {
    return source(LocationInfo::getMethodName);
  }

  @Override
  @Nullable
  public String getSourceFileName() {
    return source(LocationInfo::getFileName);
  }

  @Override
  @Nullable
  public String getSourceLineNumber() {
    return source(LocationInfo::getLineNumber);
  }

  @Nullable
  private <T> T source(Function<LocationInfo, T> accessor) {
    LocationInfo info = event.getLocationInformation();
    return info == null ? null : accessor.apply(info);
  }
}
