// Copyright (C) 2015 The Android Open Source Project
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

package com.google.gerrit.server.util;

import com.google.gerrit.common.Nullable;
import com.google.gerrit.extensions.events.LifecycleListener;
import com.google.gerrit.extensions.systemstatus.ServerInformation;
import com.google.gerrit.logging.backend.api.GerritLayout;
import com.google.gerrit.server.config.LogConfig;

/**
 * Base class for a plugin's dedicated log file: routes {@code logName} to its own file(s) through
 * the backend-neutral logging seams. Plugins keep logging through the named logger (e.g. via
 * Flogger); only the appender wiring lives here.
 */
public abstract class PluginLogFile implements LifecycleListener {
  private final DedicatedLogs dedicatedLogs;
  private final ServerInformation serverInfo;
  private final String logName;
  private final GerritLayout layout;
  private final GerritLayout jsonLayout;
  private final boolean textLogging;
  private final boolean jsonLogging;

  public PluginLogFile(
      DedicatedLogs dedicatedLogs,
      ServerInformation serverInfo,
      String logName,
      GerritLayout layout,
      @Nullable GerritLayout jsonLayout,
      LogConfig config) {
    this.dedicatedLogs = dedicatedLogs;
    this.serverInfo = serverInfo;
    this.logName = logName;
    this.layout = layout;
    this.jsonLayout = jsonLayout;
    this.textLogging = config.isTextLogging();
    this.jsonLogging = config.isJsonLogging() && jsonLayout != null;
  }

  @Override
  public void start() {
    if (textLogging) {
      dedicatedLogs.attachToLogger(logName, logName, layout);
    }
    if (jsonLogging) {
      dedicatedLogs.attachToLogger(logName, logName + ".json", jsonLayout);
    }
  }

  @Override
  public void stop() {
    // stop is called when a plugin is unloaded or when the server shuts down. Only clean up on
    // shutdown: on reload Gerrit loads the new plugin before unloading the old one, and because the
    // loggers are static, unloading the old plugin would remove the appenders the new one just
    // attached.
    if (serverInfo.getState() == ServerInformation.State.SHUTDOWN) {
      dedicatedLogs.detachLogger(logName);
    }
  }
}
