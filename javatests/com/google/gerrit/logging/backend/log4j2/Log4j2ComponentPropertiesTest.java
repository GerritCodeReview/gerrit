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

import java.io.InputStream;
import java.util.Properties;
import org.apache.logging.log4j.core.config.ConfigurationFactory;
import org.junit.Test;

/**
 * Pins production registration: the factory FQN in the classpath resource {@code
 * log4j2.component.properties} (packaged into {@code log4j-config.jar}) must resolve to the real
 * {@link GerritLog4j2ConfigurationFactory}. Without this, a rename or repackage would compile and
 * pass every other test while production silently falls back to the stock XML factory, dropping all
 * programmatic logs (error_log, the dedicated GC/SSH/HTTP logs, plugin logs). Lives in its own
 * target so the packaged resource is on the classpath without pulling {@code log4j2.xml} into the
 * other tests.
 */
public class Log4j2ComponentPropertiesTest {
  @Test
  public void configurationFactoryPropertyResolvesToGerritFactory() throws Exception {
    Properties props = new Properties();
    try (InputStream in =
        getClass().getClassLoader().getResourceAsStream("log4j2.component.properties")) {
      assertThat(in).isNotNull();
      props.load(in);
    }
    String fqn = props.getProperty(ConfigurationFactory.CONFIGURATION_FACTORY_PROPERTY);
    assertThat(fqn).isEqualTo(GerritLog4j2ConfigurationFactory.class.getName());
    assertThat(ConfigurationFactory.class.isAssignableFrom(Class.forName(fqn))).isTrue();
  }
}
