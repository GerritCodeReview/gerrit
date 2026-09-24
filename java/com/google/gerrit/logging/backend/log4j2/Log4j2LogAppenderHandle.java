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

import com.google.gerrit.common.Nullable;
import com.google.gerrit.logging.backend.api.LogAppenderHandle;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.core.Appender;
import org.apache.logging.log4j.core.LogEvent;
import org.apache.logging.log4j.core.LoggerContext;

/**
 * Log4j 2.x {@link LogAppenderHandle}. Resolves its appender by name from the <em>live</em>
 * configuration on every {@link #append}, so it keeps working after a {@code reconfigure()}
 * rebuilds the configuration (the appender is re-created by its registered contribution). {@link
 * #close} runs the supplied de-registration, which drops the contribution and reconfigures.
 */
public final class Log4j2LogAppenderHandle implements LogAppenderHandle {
  @Nullable private final String appenderName;
  private final Runnable onClose;

  Log4j2LogAppenderHandle(@Nullable String appenderName, Runnable onClose) {
    this.appenderName = appenderName;
    this.onClose = onClose;
  }

  /**
   * Appends an already-built event to the current appender of {@link #appenderName}, if present.
   */
  public void append(LogEvent event) {
    if (appenderName == null) {
      return;
    }
    Appender appender =
        ((LoggerContext) LogManager.getContext(false)).getConfiguration().getAppender(appenderName);
    if (appender != null) {
      appender.append(event);
    }
  }

  @Override
  public void close() {
    onClose.run();
  }
}
