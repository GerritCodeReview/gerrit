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

import static com.google.common.truth.Truth.assertThat;

import org.junit.Test;

/**
 * Guards the external-config seam of {@link Log4j2LoggingBootstrap}: the property name it exposes
 * to the pgm layer must be the one {@link Log4j2LoggingBootstrap#shouldConfigure} actually
 * consults.
 */
public class Log4j2LoggingBootstrapTest {
  private static final String CONFIG_PROPERTY = "log4j2.configurationFile";

  @Test
  public void externalConfigPropertyNamesTheGatingProperty() {
    Log4j2LoggingBootstrap bootstrap = new Log4j2LoggingBootstrap();
    assertThat(bootstrap.externalConfigProperty()).isEqualTo(CONFIG_PROPERTY);
    // the seam names the very property shouldConfigure() consults: a single .xml under it disables
    // programmatic setup.
    withConfigProperty(
        "file:/var/gerrit/etc/log4j2.xml", () -> assertThat(bootstrap.shouldConfigure()).isFalse());
  }

  private static void withConfigProperty(String value, Runnable body) {
    String saved = System.getProperty(CONFIG_PROPERTY);
    if (value == null) {
      System.clearProperty(CONFIG_PROPERTY);
    } else {
      System.setProperty(CONFIG_PROPERTY, value);
    }
    try {
      body.run();
    } finally {
      if (saved == null) {
        System.clearProperty(CONFIG_PROPERTY);
      } else {
        System.setProperty(CONFIG_PROPERTY, saved);
      }
    }
  }
}
