// Copyright (C) 2018 The Android Open Source Project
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

package com.google.gerrit.pgm.init;

import com.google.common.annotations.VisibleForTesting;
import com.google.gerrit.pgm.init.api.InitStep;
import com.google.gerrit.pgm.init.api.Section;
import com.google.inject.Inject;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class InitLogging implements InitStep {
  private static final String CONTAINER = "container";
  private static final String JAVA_OPTIONS = "javaOptions";
  private static final String FLOGGER_BACKEND_PROPERTY = "flogger.backend_factory";
  private static final String FLOGGER_LOGGING_CONTEXT = "flogger.logging_context";
  // Gerrit-managed flogger backend factory values. Main pins the Log4j2 factory at launch only when
  // flogger.backend_factory is unset, so a stale Gerrit-written value in container.javaOptions
  // would
  // override it. init therefore *clears* either managed value (see clearManagedBackend), leaving
  // only a genuine custom backend for the operator to own. The Log4j1 value is still cleared even
  // though that backend is gone: a site upgrading straight from a pre-Log4j2 release (skipping the
  // dual-backend step that used to strip it) would otherwise keep a dead
  // flogger.backend_factory entry pointing at a class no longer on the classpath.
  private static final String LOG4J2_BACKEND_FACTORY =
      "com.google.common.flogger.backend.log4j2.Log4j2BackendFactory#getInstance";
  private static final String LOG4J1_BACKEND_FACTORY =
      "com.google.common.flogger.backend.log4j.Log4jBackendFactory#getInstance";

  private final Section container;

  @Inject
  public InitLogging(Section.Factory sections) {
    this.container = sections.get(CONTAINER, null);
  }

  @Override
  public void run() throws Exception {
    List<String> javaOptions = new ArrayList<>(Arrays.asList(container.getList(JAVA_OPTIONS)));
    clearManagedBackend(javaOptions);
    if (!isSet(javaOptions, FLOGGER_LOGGING_CONTEXT)) {
      javaOptions.add(
          getJavaOption(
              FLOGGER_LOGGING_CONTEXT,
              "com.google.gerrit.server.logging.LoggingContext#getInstance"));
    }
    container.setList(JAVA_OPTIONS, javaOptions);
  }

  /**
   * Removes any Gerrit-managed {@code flogger.backend_factory} option (either backend's factory) so
   * that {@code Main} applies its single Log4j2 default at launch. A custom (non-Gerrit) backend
   * value is left untouched, and {@code Main} honours it because it only sets the property when
   * unset.
   */
  @VisibleForTesting
  static void clearManagedBackend(List<String> javaOptions) {
    String prefix = "-D" + FLOGGER_BACKEND_PROPERTY + "=";
    javaOptions.removeIf(
        o -> {
          String option = o.trim();
          if (option.startsWith("\"") && option.endsWith("\"")) {
            option = option.substring(1, option.length() - 1);
          }
          if (!option.startsWith(prefix)) {
            return false;
          }
          String value = option.substring(prefix.length());
          return LOG4J2_BACKEND_FACTORY.equals(value) || LOG4J1_BACKEND_FACTORY.equals(value);
        });
  }

  private static boolean isSet(List<String> javaOptions, String javaOptionName) {
    return javaOptions.stream()
        .anyMatch(
            o ->
                o.startsWith("-D" + javaOptionName + "=")
                    || o.startsWith("\"-D" + javaOptionName + "="));
  }

  private static String getJavaOption(String javaOptionName, String value) {
    return String.format("-D%s=%s", javaOptionName, value);
  }
}
