// Copyright (C) 2014 The Android Open Source Project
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

package com.google.gerrit.sshd.commands;

import static com.google.gerrit.sshd.CommandMetaData.Mode.MASTER_OR_SLAVE;

import com.google.common.base.Strings;
import com.google.common.collect.ImmutableList;
import com.google.common.collect.Iterators;
import com.google.gerrit.common.Nullable;
import com.google.gerrit.common.data.GlobalCapability;
import com.google.gerrit.extensions.annotations.RequiresCapability;
import com.google.gerrit.server.config.ConfigUtil;
import com.google.gerrit.sshd.CommandMetaData;
import com.google.gerrit.sshd.SshCommand;
import com.google.inject.Inject;
import java.net.MalformedURLException;
import java.net.URI;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.TimeUnit;
import org.apache.log4j.Level;
import org.apache.log4j.LogManager;
import org.apache.log4j.Logger;
import org.apache.log4j.PropertyConfigurator;
import org.apache.log4j.helpers.Loader;
import org.kohsuke.args4j.Argument;
import org.kohsuke.args4j.Option;

@RequiresCapability(GlobalCapability.ADMINISTRATE_SERVER)
@CommandMetaData(
    name = "set-level",
    description = "Change the level of loggers",
    runsAt = MASTER_OR_SLAVE)
public class SetLoggingLevelCommand extends SshCommand {
  private static final String LOG_CONFIGURATION = "log4j.properties";
  private static final String JAVA_OPTIONS_LOG_CONFIG = "log4j.configuration";

  private enum LevelOption {
    ALL,
    TRACE,
    DEBUG,
    INFO,
    WARN,
    ERROR,
    FATAL,
    OFF,
    RESET,
  }

  private final LoggerLevelManager manager;

  @Inject
  SetLoggingLevelCommand(LoggerLevelManager manager) {
    this.manager = manager;
  }

  @Argument(index = 0, required = true, metaVar = "LEVEL", usage = "logging level to set to")
  private LevelOption level;

  @Argument(index = 1, required = false, metaVar = "NAME", usage = "used to match loggers")
  private String name;

  @Option(
      name = "--reset-after",
      metaVar = "DURATION",
      usage =
          "automatically reset matched loggers back to their previous level after this duration"
              + " (e.g. 30min, 2h, 1day); has no effect when LEVEL is 'reset'")
  String resetAfter;

  @Override
  protected void run() throws UnloggedFailure, MalformedURLException {
    enableGracefulStop();
    if (level == LevelOption.RESET) {
      reset();
      return;
    }

    List<Logger> matched =
        getCurrentLoggers().stream()
            .filter(l -> name == null || l.getName().contains(name))
            .toList();

    Duration resetDelay = parseResetAfter();
    Level newLevel = Level.toLevel(level.name());

    if (resetDelay != null) {
      try {
        manager.applyTemporarily(matched, newLevel, resetDelay);
      } catch (RejectedExecutionException e) {
        throw die("Cannot schedule --reset-after task; logger levels left unchanged", e);
      }
    } else {
      manager.applyPermanently(matched, newLevel);
    }
  }

  /**
   * Parse and validate the {@code --reset-after} option.
   *
   * @return the reset delay, or {@code null} if the option was not given.
   * @throws UnloggedFailure if the duration is empty, non-positive, or malformed, so the command
   *     fails with a nonzero status before any logger is touched.
   */
  @Nullable
  Duration parseResetAfter() throws UnloggedFailure {
    if (resetAfter == null) {
      return null;
    }
    long ms;
    try {
      ms = ConfigUtil.getTimeUnit(resetAfter, -1, TimeUnit.MILLISECONDS);
    } catch (IllegalArgumentException e) {
      throw die("Invalid duration for --reset-after: " + resetAfter, e);
    }
    if (ms <= 0) {
      throw die("Non-positive duration for --reset-after: " + resetAfter);
    }
    return Duration.ofMillis(ms);
  }

  private void reset() throws MalformedURLException {
    manager.resetAll(getCurrentLoggers());

    String path = System.getProperty(JAVA_OPTIONS_LOG_CONFIG);
    if (Strings.isNullOrEmpty(path)) {
      PropertyConfigurator.configure(Loader.getResource(LOG_CONFIGURATION));
    } else {
      PropertyConfigurator.configure(URI.create(path).toURL());
    }
  }

  @SuppressWarnings({"unchecked", "JdkObsolete"})
  private static ImmutableList<Logger> getCurrentLoggers() {
    return ImmutableList.copyOf(Iterators.forEnumeration(LogManager.getCurrentLoggers()));
  }
}
