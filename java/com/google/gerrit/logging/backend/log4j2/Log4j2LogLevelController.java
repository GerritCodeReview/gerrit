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

import com.google.gerrit.logging.backend.api.LogLevelController;
import com.google.inject.Singleton;
import java.util.SortedMap;
import java.util.TreeMap;
import org.apache.logging.log4j.Level;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.core.Logger;
import org.apache.logging.log4j.core.LoggerContext;
import org.apache.logging.log4j.core.config.Configurator;

/** Log4j 2.x implementation of {@link LogLevelController}. */
@Singleton
public final class Log4j2LogLevelController implements LogLevelController {

  @Override
  public SortedMap<String, String> listLevels(String nameFilter) {
    SortedMap<String, String> levels = new TreeMap<>();
    for (Logger logger : loggerContext().getLoggers()) {
      if (nameFilter == null || logger.getName().contains(nameFilter)) {
        levels.put(logger.getName(), effectiveLevel(logger));
      }
    }
    return levels;
  }

  @Override
  public void setLevel(String nameFilter, String level) {
    Level newLevel = Level.toLevel(level, Level.INFO);
    for (Logger logger : loggerContext().getLoggers()) {
      if (nameFilter == null || logger.getName().contains(nameFilter)) {
        Configurator.setLevel(logger.getName(), newLevel);
      }
    }
  }

  /**
   * Restores the configured baseline by reloading the logging configuration.
   *
   * <p>{@link LoggerContext#reconfigure()} re-reads the configuration file (the classpath default
   * or an operator's file), restoring every logger's configured level and dropping runtime
   * overrides. Gerrit's programmatically-attached logs (error_log, the dedicated GC/SSH/HTTP logs,
   * plugin logs) are re-applied by {@link GerritLog4j2ConfigurationFactory} during the reconfigure,
   * so no appender is lost. This is why the old Log4j 1.x {@code
   * PropertyConfigurator.configure(log4j.properties)} re-read becomes a plain reconfigure here.
   */
  @Override
  public void reset() {
    ((LoggerContext) LogManager.getContext(false)).reconfigure();
  }

  private static LoggerContext loggerContext() {
    return (LoggerContext) LogManager.getContext(false);
  }

  private static String effectiveLevel(Logger logger) {
    Level level = logger.getLevel();
    if (level != null) {
      return level.name();
    }
    Logger parent = logger.getParent();
    return (parent != null && parent.getLevel() != null) ? parent.getLevel().name() : "UNKNOWN";
  }
}
