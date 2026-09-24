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

package com.google.gerrit.logging.backend.api;

import java.nio.file.Path;

/**
 * Early logging bootstrap operations that run before the Guice injector exists.
 *
 * <p>Because it runs before Guice, the concrete implementation is wired directly at the
 * launcher/packaging boundary (the {@code pgm} entry points), which may reference the selected
 * backend; application libraries continue to depend only on this interface. Owns the
 * external-config-file system property name, which differs per backend: Log4j 1.x reads {@code
 * log4j.configuration} while Log4j2 reads {@code log4j2.configurationFile}.
 */
public interface LoggingBootstrap {
  /**
   * Returns {@code true} if Gerrit should configure logging itself, i.e. no external configuration
   * file was specified via {@link #externalConfigProperty()}.
   */
  boolean shouldConfigure();

  /** Returns the system property name that points to an external logging configuration file. */
  String externalConfigProperty();

  /**
   * Returns the Flogger backend factory to select for this backend, in the {@code
   * fully.Qualified.Class#getInstance} form expected by {@code -Dflogger.backend_factory}. This is
   * the single source of truth used to configure the backend (e.g. from {@code InitLogging}); the
   * pre-classpath springboard {@code Main} keeps an inlined copy that a test pins to this value.
   */
  String floggerBackendFactory();

  /** Returns the short backend name ({@code log4j1} / {@code log4j2}) for diagnostics. */
  String backendName();

  /** Resets logging to error-only console output, used very early during startup. */
  void errorOnlyConsole();

  /**
   * Configures the root logger's {@code error_log} outputs, replacing any existing appenders.
   *
   * @param logDir directory the {@code error_log} files are written to
   * @param consoleLog whether to also mirror the log to {@code System.err}
   * @param textLogging whether to write the plain-text {@code error_log}
   * @param jsonLogging whether to write the JSON {@code error_log.json}
   * @param rotate whether the files rotate daily rather than growing without bound
   * @param textLayout layout for the text log (and the console mirror)
   * @param jsonLayout layout for the JSON log
   */
  void configureErrorLog(
      Path logDir,
      boolean consoleLog,
      boolean textLogging,
      boolean jsonLogging,
      boolean rotate,
      GerritLayout textLayout,
      GerritLayout jsonLayout);

  /** Flushes and shuts down the logging backend. */
  void shutdown();
}
