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

package com.google.gerrit.server.git;

import com.google.common.base.Throwables;
import com.google.common.collect.ImmutableList;
import com.google.gerrit.extensions.events.LifecycleListener;
import com.google.gerrit.logging.backend.api.LogAppenderHandle;
import com.google.gerrit.logging.backend.api.StructuredLogEmitter;
import com.google.gerrit.logging.backend.api.StructuredLogEntry;
import com.google.gerrit.logging.layouts.GcLogJsonLayout;
import com.google.gerrit.logging.layouts.GcLogLayout;
import com.google.gerrit.server.config.LogConfig;
import com.google.gerrit.server.logging.TraceContext;
import com.google.gerrit.server.util.DedicatedLogs;
import com.google.gerrit.server.util.time.TimeUtil;
import com.google.inject.Inject;
import com.google.inject.Singleton;
import java.util.ArrayList;
import java.util.List;

/**
 * Structured producer for {@code gc_log}.
 *
 * <p>Like {@code SshLog} / {@code HttpLog}, GC diagnostics are emitted as {@link
 * StructuredLogEntry} records through the backend-neutral {@link StructuredLogEmitter}, carrying
 * the request trace id as a dedicated {@code traceId} field rather than as an ambient context blob
 * that Flogger appends to the message. Both backends therefore render the same structured field.
 */
@Singleton
public class GcLog implements LifecycleListener {
  private static final String LOGGER_NAME = GcLog.class.getName();
  private static final String LOG_NAME = "gc_log";
  private static final String JSON_SUFFIX = ".json";

  private final DedicatedLogs dedicatedLogs;
  private final StructuredLogEmitter emitter;
  private final boolean textLogging;
  private final boolean jsonLogging;
  private volatile ImmutableList<LogAppenderHandle> handles;

  @Inject
  GcLog(DedicatedLogs dedicatedLogs, StructuredLogEmitter emitter, LogConfig logConfig) {
    this.dedicatedLogs = dedicatedLogs;
    this.emitter = emitter;
    this.textLogging = logConfig.isTextLogging();
    this.jsonLogging = logConfig.isJsonLogging();
  }

  @Override
  public void start() {
    List<LogAppenderHandle> opened = new ArrayList<>();
    if (textLogging) {
      opened.add(dedicatedLogs.open(LOG_NAME, new GcLogLayout(), false));
    }
    if (jsonLogging) {
      opened.add(dedicatedLogs.open(LOG_NAME + JSON_SUFFIX, new GcLogJsonLayout(), false));
    }
    handles = ImmutableList.copyOf(opened);
  }

  @Override
  public void stop() {
    ImmutableList<LogAppenderHandle> hs = handles;
    if (hs != null) {
      hs.forEach(LogAppenderHandle::close);
      handles = null;
    }
  }

  void atInfo(String message) {
    emit("INFO", message, null);
  }

  void atError(String message, Throwable cause) {
    emit("ERROR", message, cause);
  }

  private void emit(String level, String message, Throwable cause) {
    ImmutableList<LogAppenderHandle> targets = handles;
    if (targets == null || targets.isEmpty()) {
      return;
    }
    // The structured seam does not carry a throwable (see Log4j1StructuredLogEmitter), so fold the
    // rendered stack trace into the message to preserve the GC error output.
    String msg =
        cause == null
            ? message
            : message + System.lineSeparator() + Throwables.getStackTraceAsString(cause);
    StructuredLogEntry entry =
        StructuredLogEntry.builder()
            .setLoggerName(LOGGER_NAME)
            .setLevel(level)
            .setTimeMillis(TimeUtil.nowMs())
            .setThreadName(Thread.currentThread().getName())
            .setMessage(msg)
            // Sorted for a deterministic pick if a request ever carries more than one trace id;
            // putField ignores null, so a GC that runs without a request trace omits the field.
            .putField(
                GcLogLayout.P_TRACE_ID,
                TraceContext.getTraceIds().stream().sorted().findFirst().orElse(null))
            .build();
    for (LogAppenderHandle target : targets) {
      emitter.emit(target, entry);
    }
  }
}
