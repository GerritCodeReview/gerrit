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

import static com.google.common.truth.Truth.assertThat;

import java.lang.reflect.Field;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.junit.runners.JUnit4;

/**
 * Pins the inlined Flogger backend factory copies to the {@link Log4j1LoggingBootstrap} seam value.
 *
 * <p>Two places select the backend without calling the seam: {@code Main} runs before {@code
 * GerritLauncher} sets up the {@code WEB-INF/lib} classpath, and {@code InitLogging} deliberately
 * keeps {@code pgm/init} free of any logging-backend dependency. Both keep an inlined copy; this
 * test fails if either drifts from the seam (e.g. if a backend cutover updates the seam but forgets
 * one).
 */
@RunWith(JUnit4.class)
public class Log4j1LoggingBootstrapTest {
  @Test
  public void mainInlinedBackendMatchesBootstrap() throws Exception {
    assertThat(inlinedBackend("Main", "FLOGGER_LOG4J1"))
        .isEqualTo(new Log4j1LoggingBootstrap().floggerBackendFactory());
  }

  @Test
  public void initLoggingInlinedBackendMatchesBootstrap() throws Exception {
    assertThat(inlinedBackend("com.google.gerrit.pgm.init.InitLogging", "LOG4J1_BACKEND_FACTORY"))
        .isEqualTo(new Log4j1LoggingBootstrap().floggerBackendFactory());
  }

  private static String inlinedBackend(String className, String fieldName) throws Exception {
    Field field = Class.forName(className).getDeclaredField(fieldName);
    field.setAccessible(true);
    return (String) field.get(null);
  }
}
