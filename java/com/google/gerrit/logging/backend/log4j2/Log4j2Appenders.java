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

import com.google.gerrit.common.Die;
import com.google.gerrit.logging.backend.api.LogAppenderConfig;
import java.io.IOException;
import java.nio.file.Path;
import java.util.ArrayList;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.core.Appender;
import org.apache.logging.log4j.core.LoggerContext;
import org.apache.logging.log4j.core.appender.AsyncAppender;
import org.apache.logging.log4j.core.appender.FileAppender;
import org.apache.logging.log4j.core.appender.RollingFileAppender;
import org.apache.logging.log4j.core.appender.rolling.TimeBasedTriggeringPolicy;
import org.apache.logging.log4j.core.config.AppenderRef;
import org.apache.logging.log4j.core.config.Configuration;
import org.apache.logging.log4j.core.config.LoggerConfig;

/** Shared Log4j 2.x appender construction used by the factory and the binder. */
final class Log4j2Appenders {
  private Log4j2Appenders() {}

  /**
   * Returns the active Log4j2 configuration (appenders must be registered on it to resolve refs).
   */
  static Configuration configuration() {
    return ((LoggerContext) LogManager.getContext(false)).getConfiguration();
  }

  /**
   * Builds a rotating or plain file appender named {@code appenderName}, wrapping the neutral
   * layout, against {@code cfg} and registers it there. Does not start the appender: it is added
   * during {@code doConfigure()}, so the configuration's own lifecycle starts it (and, crucially,
   * stops it cleanly on the next reconfigure). Fails fast if the builder returns null.
   */
  static Appender fileAppender(Configuration cfg, LogAppenderConfig config, String appenderName) {
    Path file = resolve(config.dir()).resolve(config.name());
    Log4j2LayoutAdapter layout = new Log4j2LayoutAdapter(config.layout());

    Appender appender;
    if (config.rotate()) {
      // the file pattern is date-only ("%d", no "%i" counter) and no DefaultRolloverStrategy is set
      // deliberately: DefaultRolloverStrategy's max (default 7) only purges "%i"-indexed files, and
      // getEligibleFiles() short-circuits to empty when the pattern has no "%i". so rolled logs are
      // retained unbounded, matching Log4j 1.x's DailyRollingFileAppender. do not add "%i" or a
      // capped strategy without intending a retention cap.
      appender =
          RollingFileAppender.newBuilder()
              .setFileName(file.toString())
              .setFilePattern(file + ".%d{yyyy-MM-dd}")
              .setName(appenderName)
              .setLayout(layout)
              .setAppend(true)
              .setImmediateFlush(true)
              .setPolicy(TimeBasedTriggeringPolicy.newBuilder().setInterval(1).build())
              .setConfiguration(cfg)
              .build();
    } else {
      appender =
          FileAppender.newBuilder()
              .setFileName(file.toString())
              .setName(appenderName)
              .setLayout(layout)
              .setAppend(true)
              .setImmediateFlush(true)
              .setConfiguration(cfg)
              .build();
    }
    if (appender == null) {
      throw new Die("Log4j2 builder returned null for appender: " + appenderName + " at " + file);
    }
    cfg.addAppender(appender);
    return appender;
  }

  /**
   * Wraps {@code delegate} in an async appender named {@code config.name()} (referencing the
   * delegate by name), against {@code cfg} and registers it there. Does not start the appender; the
   * configuration's lifecycle starts and stops it. Starting the async manually here would leave its
   * dispatcher thread double-managed and hang {@code reconfigure()} on stop.
   */
  static AsyncAppender async(Configuration cfg, LogAppenderConfig config, Appender delegate) {
    AsyncAppender async =
        AsyncAppender.newBuilder()
            .setName(config.name())
            .setBlocking(config.blocking())
            .setBufferSize(config.asyncBufferSize())
            .setConfiguration(cfg)
            .setAppenderRefs(
                new AppenderRef[] {AppenderRef.createAppenderRef(delegate.getName(), null, null)})
            .build();
    cfg.addAppender(async);
    return async;
  }

  private static Path resolve(Path p) {
    try {
      return p.toRealPath().normalize();
    } catch (IOException e) {
      return p.toAbsolutePath().normalize();
    }
  }

  static void removeAllAppenders(LoggerConfig lc) {
    for (String name : new ArrayList<>(lc.getAppenders().keySet())) {
      lc.removeAppender(name);
    }
  }
}
