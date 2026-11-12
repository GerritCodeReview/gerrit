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

import static com.google.common.truth.Truth.assertThat;
import static org.junit.Assert.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import java.time.Duration;
import java.util.List;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.atomic.AtomicInteger;
import org.apache.log4j.Level;
import org.apache.log4j.LogManager;
import org.apache.log4j.Logger;
import org.junit.Rule;
import org.junit.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.MockitoJUnit;
import org.mockito.junit.MockitoRule;

/** Unit tests for {@link LoggerLevelManager}. */
public class LoggerLevelManagerTest {
  @Rule public final MockitoRule mockito = MockitoJUnit.rule();

  @Mock private ScheduledExecutorService executor;

  private static final Duration ANY_DELAY = Duration.ofHours(1);
  private static final AtomicInteger COUNTER = new AtomicInteger();

  private static Logger uniqueLogger() {
    return LogManager.getLogger("test.manager." + COUNTER.incrementAndGet());
  }

  private static Logger uniqueLogger(Level level) {
    Logger logger = uniqueLogger();
    logger.setLevel(level);
    return logger;
  }

  private static Logger childLogger(Logger parent, Level level) {
    Logger child = LogManager.getLogger(parent.getName() + ".child");
    child.setLevel(level);
    return child;
  }

  private LoggerLevelManager manager() {
    return new LoggerLevelManager(executor);
  }

  private Runnable captureScheduled() {
    ArgumentCaptor<Runnable> captor = ArgumentCaptor.forClass(Runnable.class);
    verify(executor).schedule(captor.capture(), anyLong(), any());
    return captor.getValue();
  }

  private List<Runnable> captureAllScheduled(int count) {
    ArgumentCaptor<Runnable> captor = ArgumentCaptor.forClass(Runnable.class);
    verify(executor, times(count)).schedule(captor.capture(), anyLong(), any());
    return captor.getAllValues();
  }

  @Test
  public void applyTemporarilyInstallsNewLevel() {
    Logger logger = uniqueLogger(Level.WARN);
    manager().applyTemporarily(List.of(logger), Level.DEBUG, ANY_DELAY);
    assertThat(logger.getLevel()).isEqualTo(Level.DEBUG);
  }

  @Test
  public void explicitLevelRestoredNotEffectiveLevel() {
    // Parent is explicitly ERROR; child is explicitly WARN. Temporary DEBUG must revert to WARN,
    // not to the parent's ERROR.
    Logger parent = uniqueLogger(Level.ERROR);
    Logger child = childLogger(parent, Level.WARN);

    manager().applyTemporarily(List.of(child), Level.DEBUG, ANY_DELAY);

    captureScheduled().run();
    assertThat(child.getLevel()).isEqualTo(Level.WARN);
  }

  @Test
  public void inheritedLevelRestoredToInherited() {
    // Logger inherits (explicit level null). Temporary DEBUG must revert back to inheriting (null).
    Logger logger = uniqueLogger();
    assertThat(logger.getLevel()).isNull();

    manager().applyTemporarily(List.of(logger), Level.DEBUG, ANY_DELAY);

    captureScheduled().run();
    assertThat(logger.getLevel()).isNull();
  }

  @Test
  public void eachLoggerRestoredToItsOwnPreviousValue() {
    Logger explicitWarn = uniqueLogger(Level.WARN);
    Logger explicitError = uniqueLogger(Level.ERROR);
    Logger inherited = uniqueLogger();

    manager()
        .applyTemporarily(List.of(explicitWarn, explicitError, inherited), Level.DEBUG, ANY_DELAY);

    captureScheduled().run();
    assertThat(explicitWarn.getLevel()).isEqualTo(Level.WARN);
    assertThat(explicitError.getLevel()).isEqualTo(Level.ERROR);
    assertThat(inherited.getLevel()).isNull();
  }

  @Test
  public void laterPermanentChangeSupersedesPendingReset() {
    LoggerLevelManager mgr = manager();
    Logger logger = uniqueLogger(Level.WARN);

    mgr.applyTemporarily(List.of(logger), Level.DEBUG, ANY_DELAY);
    Runnable reset = captureScheduled();

    mgr.applyPermanently(List.of(logger), Level.ERROR);
    assertThat(logger.getLevel()).isEqualTo(Level.ERROR);

    // Stale reset must not undo the permanent change.
    reset.run();
    assertThat(logger.getLevel()).isEqualTo(Level.ERROR);
  }

  @Test
  public void overlappingTemporaryChangesRevertToOriginalBaseline() {
    LoggerLevelManager mgr = manager();
    Logger logger = uniqueLogger(Level.WARN);

    mgr.applyTemporarily(List.of(logger), Level.DEBUG, ANY_DELAY);
    mgr.applyTemporarily(List.of(logger), Level.TRACE, ANY_DELAY);

    List<Runnable> resets = captureAllScheduled(2);

    // Timer 1 is superseded -> no-op.
    resets.get(0).run();
    assertThat(logger.getLevel()).isEqualTo(Level.TRACE);

    // Timer 2 reverts to the baseline from before any temporary change, i.e. WARN.
    resets.get(1).run();
    assertThat(logger.getLevel()).isEqualTo(Level.WARN);
  }

  @Test
  public void repeatedTemporarySameLevelStillRevertsToBaseline() {
    LoggerLevelManager mgr = manager();
    Logger logger = uniqueLogger(Level.WARN);

    mgr.applyTemporarily(List.of(logger), Level.DEBUG, ANY_DELAY);
    mgr.applyTemporarily(List.of(logger), Level.DEBUG, ANY_DELAY);

    List<Runnable> resets = captureAllScheduled(2);

    // Timer 1 is superseded -> no-op, logger stays at DEBUG.
    resets.get(0).run();
    assertThat(logger.getLevel()).isEqualTo(Level.DEBUG);
    // Timer 2 reverts to the WARN baseline.
    resets.get(1).run();
    assertThat(logger.getLevel()).isEqualTo(Level.WARN);
  }

  @Test
  public void outOfBandChangeIsNotRevertedByPendingReset() {
    Logger logger = uniqueLogger(Level.WARN);
    manager().applyTemporarily(List.of(logger), Level.DEBUG, ANY_DELAY);

    // Out-of-band change bypasses the manager.
    logger.setLevel(Level.ERROR);

    // Pending reset must not revert the out-of-band ERROR to the stale WARN baseline.
    captureScheduled().run();
    assertThat(logger.getLevel()).isEqualTo(Level.ERROR);
  }

  @Test
  public void schedulingFailureLeavesLevelsUnchanged() {
    doThrow(new RejectedExecutionException("Simulated rejection"))
        .when(executor)
        .schedule(any(Runnable.class), anyLong(), any());
    Logger logger = uniqueLogger(Level.WARN);

    assertThrows(
        RejectedExecutionException.class,
        () -> manager().applyTemporarily(List.of(logger), Level.DEBUG, ANY_DELAY));
    assertThat(logger.getLevel()).isEqualTo(Level.WARN);
  }

  @Test
  public void resetAllClearsPendingResetAndSetsNull() {
    LoggerLevelManager mgr = manager();
    Logger logger = uniqueLogger(Level.WARN);

    mgr.applyTemporarily(List.of(logger), Level.DEBUG, ANY_DELAY);
    assertThat(logger.getLevel()).isEqualTo(Level.DEBUG);
    Runnable reset = captureScheduled();

    mgr.resetAll(List.of(logger));
    assertThat(logger.getLevel()).isNull();

    // Stale reset fires but finds no tracked entry -> no-op, level stays null.
    reset.run();
    assertThat(logger.getLevel()).isNull();
  }
}
