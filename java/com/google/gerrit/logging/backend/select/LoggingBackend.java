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

import com.google.gerrit.logging.backend.api.LoggingBootstrap;
import com.google.gerrit.logging.backend.log4j1.Log4j1LoggingBootstrap;
import com.google.gerrit.logging.backend.log4j1.Log4j1LoggingModule;
import com.google.gerrit.logging.backend.log4j2.Log4j2LoggingBootstrap;
import com.google.gerrit.logging.backend.log4j2.Log4j2LoggingModule;
import com.google.inject.Module;
import java.nio.file.Path;
import org.eclipse.jgit.lib.Config;
import org.eclipse.jgit.storage.file.FileBasedConfig;
import org.eclipse.jgit.util.FS;

/**
 * Single-WAR runtime selection of the logging backend from {@code [log] backend} in gerrit.config.
 * Both backends are on the classpath; this picks which one is wired at the pgm boundary. {@link
 * #LOG4J1} is the default.
 */
public enum LoggingBackend {
  LOG4J1,
  LOG4J2;

  /** Reads {@code [log] backend} from a loaded config; defaults to {@link #LOG4J1}. */
  public static LoggingBackend from(Config cfg) {
    return "log4j2".equalsIgnoreCase(cfg.getString("log", null, "backend")) ? LOG4J2 : LOG4J1;
  }

  /**
   * Reads {@code [log] backend} directly from a site's gerrit.config file, for the early
   * pre-injector paths ({@code Init}). Defaults to {@link #LOG4J1} if the file is missing or
   * unreadable.
   */
  public static LoggingBackend fromSite(Path gerritConfig) {
    FileBasedConfig cfg = new FileBasedConfig(gerritConfig.toFile(), FS.DETECTED);
    try {
      cfg.load();
    } catch (Exception e) {
      return LOG4J1;
    }
    return from(cfg);
  }

  /** Returns the Guice module that binds the seams to this backend. */
  public Module loggingModule() {
    return this == LOG4J2 ? new Log4j2LoggingModule() : new Log4j1LoggingModule();
  }

  /** Returns a fresh {@link LoggingBootstrap} for this backend. */
  public LoggingBootstrap newBootstrap() {
    return this == LOG4J2 ? new Log4j2LoggingBootstrap() : new Log4j1LoggingBootstrap();
  }
}
