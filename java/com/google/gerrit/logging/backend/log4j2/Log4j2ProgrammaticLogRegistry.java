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

import com.google.common.annotations.VisibleForTesting;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.core.LoggerContext;
import org.apache.logging.log4j.core.config.AbstractConfiguration;

/**
 * Process-global registry of Gerrit's programmatically-attached logs (error_log on the root, the
 * dedicated GC/SSH/HTTP logs, and plugin logs).
 *
 * <p>The registry is process-global because the producers span the pre-Guice bootstrap, Guice
 * singletons, and a {@link GerritLog4j2ConfigurationFactory} that Log4j2 instantiates reflectively
 * — all of which must share one set of contributions, exactly as {@code LogManager}/{@code
 * LoggerContext} are process-global.
 *
 * <p>{@link GerritLog4j2ConfigurationFactory} (installed via {@code log4j.configurationFactory} in
 * the classpath resource {@code log4j2.component.properties}) calls {@link #applyAll} from its
 * configuration's {@code doConfigure()}, so every registered {@link Contribution} is rebuilt on
 * every (re)configure: the initial load, an SSH {@code reset}, a {@code monitorInterval}
 * file-watch, or a remote reload. Levels come from the configuration file; contributions only add
 * appenders.
 */
final class Log4j2ProgrammaticLogRegistry {
  private static final Log4j2ProgrammaticLogRegistry INSTANCE = new Log4j2ProgrammaticLogRegistry();

  static Log4j2ProgrammaticLogRegistry get() {
    return INSTANCE;
  }

  /**
   * Re-applies one programmatic log onto {@code cfg}, building a <em>fresh</em> appender instance
   * and attaching it (the previous configuration's instances are being stopped). Invoked on every
   * (re)build via {@code doConfigure()}.
   */
  @FunctionalInterface
  interface Contribution {
    void applyTo(AbstractConfiguration cfg);
  }

  private final ConcurrentMap<String, Contribution> contributions = new ConcurrentHashMap<>();

  /**
   * Registers (or replaces) the contribution under {@code key} and reconfigures to apply it now.
   */
  void put(String key, Contribution contribution) {
    contributions.put(key, contribution);
    reconfigure();
  }

  /** Removes the contribution under {@code key} (if any) and reconfigures. */
  void remove(String key) {
    if (contributions.remove(key) != null) {
      reconfigure();
    }
  }

  /** Re-applies every registered contribution onto a freshly-built configuration. */
  void applyAll(AbstractConfiguration configuration) {
    for (Contribution contribution : contributions.values()) {
      contribution.applyTo(configuration);
    }
  }

  static void reconfigure() {
    ((LoggerContext) LogManager.getContext(false)).reconfigure();
  }

  @VisibleForTesting
  void clear() {
    contributions.clear();
  }
}
