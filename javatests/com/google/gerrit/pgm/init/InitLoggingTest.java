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

package com.google.gerrit.pgm.init;

import static com.google.common.truth.Truth.assertThat;

import java.util.ArrayList;
import java.util.List;
import org.junit.Test;

/**
 * Tests that {@code init} clears the Gerrit-managed Flogger backend from {@code
 * container.javaOptions} so {@code Main} applies its single Log4j2 default, while preserving a
 * custom backend.
 */
public class InitLoggingTest {
  private static final String KEY = "-Dflogger.backend_factory=";
  private static final String LOG4J2 =
      KEY + "com.google.common.flogger.backend.log4j2.Log4j2BackendFactory#getInstance";
  private static final String LOG4J1 =
      KEY + "com.google.common.flogger.backend.log4j.Log4jBackendFactory#getInstance";

  @Test
  public void clearsManagedLog4j2Backend() {
    List<String> opts = new ArrayList<>(List.of(LOG4J2, "-Xmx1g"));
    InitLogging.clearManagedBackend(opts);
    assertThat(opts).containsExactly("-Xmx1g");
  }

  @Test
  public void clearsManagedLog4j1BackendOnSkippedUpgrade() {
    // A site upgrading straight from a pre-Log4j2 release still carries the dead Log4j1 factory.
    List<String> opts = new ArrayList<>(List.of(LOG4J1, "-Xmx1g"));
    InitLogging.clearManagedBackend(opts);
    assertThat(opts).containsExactly("-Xmx1g");
  }

  @Test
  public void leavesAbsentBackendAbsent() {
    List<String> opts = new ArrayList<>(List.of("-Xmx1g"));
    InitLogging.clearManagedBackend(opts);
    assertThat(opts).containsExactly("-Xmx1g");
  }

  @Test
  public void doesNotClobberCustomBackend() {
    String custom = KEY + "com.example.MyBackendFactory#getInstance";
    List<String> opts = new ArrayList<>(List.of(custom));
    InitLogging.clearManagedBackend(opts);
    assertThat(opts).containsExactly(custom);
  }
}
