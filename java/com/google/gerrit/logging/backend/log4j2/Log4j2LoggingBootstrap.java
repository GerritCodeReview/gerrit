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
import com.google.gerrit.logging.backend.api.GerritLayout;
import com.google.gerrit.logging.backend.api.LogAppenderConfig;
import com.google.gerrit.logging.backend.api.LoggingBootstrap;
import java.nio.file.Path;
import java.util.Locale;
import org.apache.logging.log4j.Level;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.core.Appender;
import org.apache.logging.log4j.core.appender.ConsoleAppender;
import org.apache.logging.log4j.core.config.LoggerConfig;
import org.apache.logging.log4j.core.layout.PatternLayout;

/** Log4j 2.x implementation of {@link LoggingBootstrap}. */
public final class Log4j2LoggingBootstrap implements LoggingBootstrap {
  private static final String LOG_NAME = "error_log";
  private static final String JSON_SUFFIX = ".json";
  private static final String LOG4J_CONFIGURATION = "log4j2.configurationFile";
  private static final String BACKEND_FACTORY =
      "com.google.common.flogger.backend.log4j2.Log4j2BackendFactory#getInstance";

  @Override
  public boolean shouldConfigure() {
    String path = System.getProperty(LOG4J_CONFIGURATION);
    if (path == null || path.isEmpty()) {
      return true;
    }
    if (path.contains(",")) {
      // composite config is merged into a stock CompositeConfiguration that never runs our
      // factory, silently dropping the programmatic logs; reject it.
      // TODO(https://github.com/apache/logging-log4j2/issues/4328): support composite configs and
      // drop this fail-fast once the upstream Configuration#postConfigure hook (PR #4329) ships.
      throw new Die(
          """
          Composite log4j2 configuration is unsupported: '%s' lists multiple files, which drops \
          Gerrit's error_log and the dedicated GC/SSH/HTTP and plugin logs. Use a single log4j2 \
          config file. See apache/logging-log4j2#4328.\
          """
              .formatted(path));
    }
    if (!path.toLowerCase(Locale.ROOT).endsWith(".xml")) {
      // our factory handles only .xml; a .json/.yaml/.properties external config is parsed by a
      // stock factory that never runs it, silently dropping the plugin logs.
      throw new Die(
          """
          Non-XML log4j2 configuration is unsupported: '%s' must be an .xml file; other formats \
          drop Gerrit's plugin logs. See apache/logging-log4j2#4328.\
          """
              .formatted(path));
    }
    return false;
  }

  @Override
  public String externalConfigProperty() {
    return LOG4J_CONFIGURATION;
  }

  @Override
  public String floggerBackendFactory() {
    return BACKEND_FACTORY;
  }

  @Override
  public String backendName() {
    return "log4j2";
  }

  @Override
  public void errorOnlyConsole() {
    Log4j2ProgrammaticLogRegistry.get()
        .put(
            LOG_NAME,
            cfg -> {
              LoggerConfig root = cfg.getRootLogger();
              Log4j2Appenders.removeAllAppenders(root);
              root.setLevel(Level.ERROR);
              ConsoleAppender console =
                  ConsoleAppender.newBuilder()
                      .setName("stderr")
                      .setTarget(ConsoleAppender.Target.SYSTEM_ERR)
                      .setLayout(PatternLayout.newBuilder().setPattern("%-5p %c %x: %m%n").build())
                      .setConfiguration(cfg)
                      .build();
              // registered on cfg so the config lifecycle starts it and stops it on the next
              // reconfigure (like the file appenders), instead of leaking a started console.
              cfg.addAppender(console);
              root.addAppender(console, Level.ERROR, null);
            });
  }

  @Override
  public void configureErrorLog(
      Path logDir,
      boolean consoleLog,
      boolean textLogging,
      boolean jsonLogging,
      boolean rotate,
      GerritLayout textLayout,
      GerritLayout jsonLayout) {
    // registered as a programmatic contribution: rebuilt on every (re)configure so the error_log
    // survives reset/monitorInterval. levels come from the config file; this only adds appenders.
    Log4j2ProgrammaticLogRegistry.get()
        .put(
            LOG_NAME,
            cfg -> {
              LoggerConfig root = cfg.getRootLogger();
              Log4j2Appenders.removeAllAppenders(root);
              // log4j2's default root level is ERROR; set INFO so INFO events reach the appenders.
              root.setLevel(Level.INFO);
              if (consoleLog) {
                ConsoleAppender console =
                    ConsoleAppender.newBuilder()
                        .setName("stderr")
                        .setTarget(ConsoleAppender.Target.SYSTEM_ERR)
                        .setLayout(new Log4j2LayoutAdapter(textLayout))
                        .setConfiguration(cfg)
                        .build();
                // registered on cfg so the config lifecycle starts it and stops it on the next
                // reconfigure (like the file appenders), instead of leaking a started console.
                cfg.addAppender(console);
                root.addAppender(console, Level.INFO, null);
              }
              if (textLogging || !consoleLog) {
                Appender text =
                    Log4j2Appenders.fileAppender(
                        cfg, config(logDir, LOG_NAME, textLayout, rotate), LOG_NAME);
                root.addAppender(text, null, null);
              }
              if (jsonLogging) {
                String name = LOG_NAME + JSON_SUFFIX;
                Appender json =
                    Log4j2Appenders.fileAppender(
                        cfg, config(logDir, name, jsonLayout, rotate), name);
                root.addAppender(json, null, null);
              }
            });
  }

  @Override
  public void shutdown() {
    LogManager.shutdown();
  }

  private static LogAppenderConfig config(
      Path logDir, String name, GerritLayout layout, boolean rotate) {
    return LogAppenderConfig.builder()
        .setName(name)
        .setDir(logDir)
        .setLayout(layout)
        .setRotate(rotate)
        .build();
  }
}
