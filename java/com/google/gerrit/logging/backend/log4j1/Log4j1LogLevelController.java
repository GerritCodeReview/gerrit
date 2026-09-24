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

import com.google.gerrit.logging.backend.api.LogLevelController;
import com.google.inject.Singleton;
import java.net.MalformedURLException;
import java.net.URI;
import java.util.Collections;
import java.util.Enumeration;
import java.util.List;
import java.util.SortedMap;
import java.util.TreeMap;
import org.apache.log4j.Level;
import org.apache.log4j.LogManager;
import org.apache.log4j.Logger;
import org.apache.log4j.PropertyConfigurator;
import org.apache.log4j.helpers.Loader;

/** Log4j 1.x implementation of {@link LogLevelController}. */
@Singleton
public class Log4j1LogLevelController implements LogLevelController {
  private static final String LOG_CONFIGURATION = "log4j.properties";
  private static final String JAVA_OPTIONS_LOG_CONFIG = "log4j.configuration";

  @Override
  public SortedMap<String, String> listLevels(String nameFilter) {
    SortedMap<String, String> levels = new TreeMap<>();
    for (Logger logger : getCurrentLoggers()) {
      if (nameFilter == null || logger.getName().contains(nameFilter)) {
        levels.put(logger.getName(), logger.getEffectiveLevel().toString());
      }
    }
    return levels;
  }

  @Override
  public void setLevel(String nameFilter, String level) {
    for (Logger logger : getCurrentLoggers()) {
      if (nameFilter == null || logger.getName().contains(nameFilter)) {
        logger.setLevel(Level.toLevel(level));
      }
    }
  }

  @Override
  public void reset() {
    for (Logger logger : getCurrentLoggers()) {
      logger.setLevel(null);
    }

    String path = System.getProperty(JAVA_OPTIONS_LOG_CONFIG);
    try {
      if (path == null || path.isEmpty()) {
        PropertyConfigurator.configure(Loader.getResource(LOG_CONFIGURATION));
      } else {
        PropertyConfigurator.configure(URI.create(path).toURL());
      }
    } catch (MalformedURLException e) {
      throw new IllegalStateException("Invalid " + JAVA_OPTIONS_LOG_CONFIG + " URL: " + path, e);
    }
  }

  @SuppressWarnings({"unchecked", "JdkObsolete"})
  private static List<Logger> getCurrentLoggers() {
    return Collections.list((Enumeration<Logger>) LogManager.getCurrentLoggers());
  }
}
