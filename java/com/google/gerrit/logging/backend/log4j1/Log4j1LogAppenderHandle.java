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
import org.apache.log4j.Appender;
import org.apache.log4j.spi.LoggingEvent;

/** Log4j 1.x {@link LogAppenderHandle}: wraps an {@link Appender} for a dedicated log. */
public final class Log4j1LogAppenderHandle implements LogAppenderHandle {
  private final Appender appender;

  Log4j1LogAppenderHandle(Appender appender) {
    this.appender = appender;
  }

  /** Appends an already-built event to the underlying appender (used by the emitter). */
  public void append(LoggingEvent event) {
    appender.doAppend(event);
  }

  @Override
  public void close() {
    appender.close();
  }
}
