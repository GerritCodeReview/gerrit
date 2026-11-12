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

package com.google.gerrit.sshd.commands;

import com.google.gerrit.common.Nullable;
import com.google.inject.Inject;
import com.google.inject.Singleton;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import org.apache.log4j.Level;
import org.apache.log4j.Logger;

/**
 * Manages temporary and permanent logger-level changes for {@link SetLoggingLevelCommand}.
 *
 * <p>For every logger a command touches, this tracks the <em>generation</em> that last touched it
 * and the <em>baseline level</em> to restore when a temporary {@code --reset-after} change expires.
 * The generation lets a scheduled reset self-invalidate if a newer command has since touched the
 * same logger. The baseline is captured before the first temporary change, so overlapping temporary
 * windows all revert to the real baseline rather than to a transient intermediate value.
 *
 * <p>All state mutations and logger-level updates are performed atomically under an internal lock,
 * so concurrent commands and firing resets cannot interleave.
 */
@Singleton
class LoggerLevelManager {
  private static class Tracked {
    long generation;
    @Nullable Level baselineLevel;

    Tracked(long generation, @Nullable Level baselineLevel) {
      this.generation = generation;
      this.baselineLevel = baselineLevel;
    }
  }

  private final ScheduledExecutorService executor;
  private long generation;
  private final Map<Logger, Tracked> tracked = new HashMap<>();

  @Inject
  LoggerLevelManager(@LogLevelResetExecutor ScheduledExecutorService executor) {
    this.executor = executor;
  }

  /**
   * Permanently sets {@code newLevel} on each logger. Stamps a fresh generation to supersede any
   * pending reset, and records {@code newLevel} as the baseline for later temporary changes.
   */
  synchronized void applyPermanently(List<Logger> loggers, Level newLevel) {
    long gen = ++generation;
    for (Logger logger : loggers) {
      logger.setLevel(newLevel);
      tracked.put(logger, new Tracked(gen, logger.getLevel()));
    }
  }

  /**
   * Temporarily sets {@code newLevel} on each logger and schedules a reset after {@code
   * resetDelay}. The reset is scheduled before any level is changed, so a {@link
   * RejectedExecutionException} from the executor leaves every logger untouched. When the reset
   * fires it restores a logger only if it still carries this command's generation and is still at
   * the level set here, so a superseding command or an out-of-band log4j change is left in place.
   *
   * @throws RejectedExecutionException if the executor refuses the task
   */
  synchronized void applyTemporarily(List<Logger> loggers, Level newLevel, Duration resetDelay) {
    long gen = ++generation;

    Runnable reset =
        () -> {
          synchronized (this) {
            for (Logger logger : loggers) {
              Tracked t = tracked.get(logger);
              if (t != null && t.generation == gen && newLevel.equals(logger.getLevel())) {
                logger.setLevel(t.baselineLevel);
                tracked.remove(logger);
              }
            }
          }
        };

    // Schedule first: if this throws, nothing below runs and no level has changed yet.
    var unused = executor.schedule(reset, resetDelay.toMillis(), TimeUnit.MILLISECONDS);

    for (Logger logger : loggers) {
      Tracked t = tracked.get(logger);
      if (t == null) {
        tracked.put(logger, new Tracked(gen, logger.getLevel()));
      } else {
        t.generation = gen;
      }
      logger.setLevel(newLevel);
    }
  }

  /**
   * Clears all bookkeeping for each logger and sets its level to {@code null} (inherit). Any
   * pending reset for a cleared logger becomes a no-op because the generation entry is gone.
   */
  synchronized void resetAll(List<Logger> loggers) {
    for (Logger logger : loggers) {
      tracked.remove(logger);
      logger.setLevel(null);
    }
  }
}
