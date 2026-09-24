// Copyright (C) 2009 The Android Open Source Project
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

package com.google.gerrit.pgm.util;

import com.google.common.flogger.FluentLogger;
import com.google.gerrit.common.FileUtil;
import com.google.gerrit.extensions.events.LifecycleListener;
import com.google.gerrit.logging.backend.api.LoggingBootstrap;
import com.google.gerrit.logging.layouts.ErrorLogLayout;
import com.google.gerrit.server.config.LogConfig;
import com.google.gerrit.server.config.SitePaths;
import java.io.IOException;
import java.nio.file.Path;

public class ErrorLogFile {
  private static final FluentLogger logger = FluentLogger.forEnclosingClass();

  // The concrete LoggingBootstrap is supplied by the pgm entry point (the boundary that may name
  // the
  // backend); this class and the rest of pgm/util stay free of any logging-backend dependency.
  public static void errorOnlyConsole(LoggingBootstrap bootstrap) {
    bootstrap.errorOnlyConsole();
  }

  public static LifecycleListener start(
      Path sitePath, LogConfig config, boolean consoleLog, LoggingBootstrap bootstrap)
      throws IOException {
    Path logdir =
        FileUtil.mkdirsOrDie(new SitePaths(sitePath).logs_dir, "Cannot create log directory");
    if (bootstrap.shouldConfigure()) {
      bootstrap.configureErrorLog(
          logdir,
          consoleLog,
          config.isTextLogging(),
          config.isJsonLogging(),
          config.shouldRotate(),
          new ErrorLogLayout(),
          new ErrorLogJsonLayout());
    }

    logger.atInfo().log(
        "Active logging backend: %s [flogger=%s]",
        bootstrap.backendName(), bootstrap.floggerBackendFactory());

    return new LifecycleListener() {
      @Override
      public void start() {}

      @Override
      public void stop() {
        bootstrap.shutdown();
      }
    };
  }
}
