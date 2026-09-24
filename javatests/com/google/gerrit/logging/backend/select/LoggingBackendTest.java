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

package com.google.gerrit.logging.backend.select;

import static com.google.common.truth.Truth.assertThat;

import java.nio.file.Files;
import java.nio.file.Path;
import org.eclipse.jgit.lib.Config;
import org.junit.Test;

public class LoggingBackendTest {
  @Test
  public void defaultsToLog4j1WhenUnset() {
    assertThat(LoggingBackend.from(new Config())).isEqualTo(LoggingBackend.LOG4J1);
  }

  @Test
  public void resolvesConfiguredBackend() throws Exception {
    assertThat(LoggingBackend.from(config("log4j2"))).isEqualTo(LoggingBackend.LOG4J2);
    assertThat(LoggingBackend.from(config("log4j1"))).isEqualTo(LoggingBackend.LOG4J1);
    assertThat(LoggingBackend.from(config("LOG4J2"))).isEqualTo(LoggingBackend.LOG4J2);
    assertThat(LoggingBackend.from(config("nonsense"))).isEqualTo(LoggingBackend.LOG4J1);
  }

  @Test
  public void fromSiteMissingFileDefaultsToLog4j1() {
    assertThat(LoggingBackend.fromSite(Path.of("/definitely/not/here/gerrit.config")))
        .isEqualTo(LoggingBackend.LOG4J1);
  }

  @Test
  public void fromSiteReadsBackend() throws Exception {
    Path f = Files.createTempFile("gerrit", ".config");
    try {
      Files.writeString(f, "[log]\n\tbackend = log4j2\n");
      assertThat(LoggingBackend.fromSite(f)).isEqualTo(LoggingBackend.LOG4J2);
    } finally {
      Files.delete(f);
    }
  }

  @Test
  public void wiringDiffersPerBackend() {
    assertThat(LoggingBackend.LOG4J1.newBootstrap().getClass().getName()).contains("Log4j1");
    assertThat(LoggingBackend.LOG4J2.newBootstrap().getClass().getName()).contains("Log4j2");
    assertThat(LoggingBackend.LOG4J1.loggingModule()).isNotNull();
    assertThat(LoggingBackend.LOG4J2.loggingModule()).isNotNull();
  }

  private static Config config(String backend) throws Exception {
    Config cfg = new Config();
    cfg.fromText("[log]\n\tbackend = " + backend + "\n");
    return cfg;
  }
}
