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

import com.google.gerrit.logging.backend.api.GerritLayout;
import com.google.gerrit.logging.backend.api.LogAppenderConfig;
import com.google.gerrit.logging.backend.api.LoggingBootstrap;
import java.nio.file.Path;
import org.apache.log4j.ConsoleAppender;
import org.apache.log4j.Level;
import org.apache.log4j.LogManager;
import org.apache.log4j.Logger;
import org.apache.log4j.PatternLayout;

/** Log4j 1.x implementation of {@link LoggingBootstrap}. */
public class Log4j1LoggingBootstrap implements LoggingBootstrap {
  private static final String LOG_NAME = "error_log";
  private static final String JSON_SUFFIX = ".json";
  private static final String LOG4J_CONFIGURATION = "log4j.configuration";
  private static final String BACKEND_FACTORY =
      "com.google.common.flogger.backend.log4j.Log4jBackendFactory#getInstance";

  @Override
  public boolean shouldConfigure() {
    String path = System.getProperty(LOG4J_CONFIGURATION);
    return path == null || path.isEmpty();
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
    return "log4j1";
  }

  @Override
  public void errorOnlyConsole() {
    LogManager.resetConfiguration();

    PatternLayout layout = new PatternLayout();
    layout.setConversionPattern("%-5p %c %x: %m%n");

    ConsoleAppender dst = new ConsoleAppender();
    dst.setLayout(layout);
    dst.setTarget("System.err");
    dst.setThreshold(Level.ERROR);
    dst.activateOptions();

    Logger root = LogManager.getRootLogger();
    root.removeAllAppenders();
    root.addAppender(dst);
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
    Logger root = LogManager.getRootLogger();
    root.removeAllAppenders();

    if (consoleLog) {
      ConsoleAppender dst = new ConsoleAppender();
      dst.setLayout(new Log4j1LayoutAdapter(textLayout));
      dst.setTarget("System.err");
      dst.setThreshold(Level.INFO);
      dst.activateOptions();
      root.addAppender(dst);
    }

    if (textLogging || !consoleLog) {
      root.addAppender(
          Log4j1Appenders.fileAppender(appenderConfig(logDir, LOG_NAME, textLayout, rotate)));
    }

    if (jsonLogging) {
      root.addAppender(
          Log4j1Appenders.fileAppender(
              appenderConfig(logDir, LOG_NAME + JSON_SUFFIX, jsonLayout, rotate)));
    }
  }

  @Override
  public void shutdown() {
    LogManager.shutdown();
  }

  private static LogAppenderConfig appenderConfig(
      Path logDir, String name, GerritLayout layout, boolean rotate) {
    return LogAppenderConfig.builder()
        .setName(name)
        .setDir(logDir)
        .setLayout(layout)
        .setRotate(rotate)
        .build();
  }
}
