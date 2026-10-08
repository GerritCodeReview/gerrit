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

package com.google.gerrit.server.account;

import static com.google.gerrit.server.account.AuthTokenExpiryNotifier.DAILY_AT_MIDNIGHT;
import static com.google.gerrit.server.mail.EmailFactories.SSH_KEY_EXPIRED;
import static com.google.gerrit.server.mail.EmailFactories.SSH_KEY_WILL_EXPIRE;

import com.google.common.annotations.VisibleForTesting;
import com.google.common.flogger.FluentLogger;
import com.google.gerrit.extensions.events.LifecycleListener;
import com.google.gerrit.extensions.registration.DynamicItem;
import com.google.gerrit.lifecycle.LifecycleModule;
import com.google.gerrit.server.config.GerritIsReplica;
import com.google.gerrit.server.git.WorkQueue;
import com.google.gerrit.server.mail.EmailFactories;
import com.google.gerrit.server.mail.send.OutgoingEmail.EmailDecorator;
import com.google.gerrit.server.project.CoreLockKeys;
import com.google.gerrit.server.project.LockManager;
import com.google.inject.Inject;
import com.google.inject.Module;
import com.google.inject.Singleton;
import java.io.IOException;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.temporal.ChronoUnit;
import java.util.concurrent.locks.Lock;
import org.eclipse.jgit.errors.ConfigInvalidException;

/**
 * Sends emails to the owner of an SSH key when the key is about to expire and after it expired.
 *
 * <p>Works like {@link AuthTokenExpiryNotifier}: the notifier runs daily at midnight, keys that
 * expired during the last 24 hours get an expiration notification and keys get a reminder on the
 * configured days before they expire, see {@link SshKeyExpiryNotificationConfig}. At most one email
 * is sent per key and run.
 */
@Singleton
public class SshKeyExpiryNotifier implements Runnable {
  private static final FluentLogger logger = FluentLogger.forEnclosingClass();

  private final Accounts accounts;
  private final VersionedAuthorizedKeys.Accessor authorizedKeys;
  private final EmailFactories emailFactories;
  private final SshKeyExpiryNotificationConfig config;
  private final DynamicItem<LockManager> lockManager;

  public static Module module() {
    return new LifecycleModule() {
      @Override
      protected void configure() {
        bind(SshKeyExpiryNotifier.class);
        listener().to(SshKeyExpiryNotifier.Lifecycle.class);
      }
    };
  }

  static class Lifecycle implements LifecycleListener {
    private final WorkQueue queue;
    private final SshKeyExpiryNotifier notifier;
    private final boolean isReplica;

    @Inject
    Lifecycle(WorkQueue queue, SshKeyExpiryNotifier notifier, @GerritIsReplica boolean isReplica) {
      this.queue = queue;
      this.notifier = notifier;
      this.isReplica = isReplica;
    }

    @Override
    public void start() {
      if (!isReplica) {
        queue.scheduleAtFixedRate(notifier, DAILY_AT_MIDNIGHT);
      }
    }

    @Override
    public void stop() {
      // handled by WorkQueue.stop() already
    }
  }

  @Inject
  public SshKeyExpiryNotifier(
      Accounts accounts,
      VersionedAuthorizedKeys.Accessor authorizedKeys,
      EmailFactories emailFactories,
      SshKeyExpiryNotificationConfig config,
      DynamicItem<LockManager> lockManager) {
    this.accounts = accounts;
    this.authorizedKeys = authorizedKeys;
    this.emailFactories = emailFactories;
    this.config = config;
    this.lockManager = lockManager;
  }

  @Override
  public void run() {
    run(scheduledTime(Instant.now(), ZoneId.systemDefault()));
  }

  /**
   * Returns the time at which the run that starts at {@code now} was scheduled, i.e. the closest
   * midnight in {@code zone}, see {@code DAILY_AT_MIDNIGHT}.
   *
   * <p>The notification windows are computed from the scheduled time rather than from the time the
   * run actually starts. Otherwise the delay of a run, or the drift of the daily period, would make
   * the windows of consecutive runs overlap (a key is notified twice) or leave a gap (a key is
   * never notified).
   */
  @VisibleForTesting
  static Instant scheduledTime(Instant now, ZoneId zone) {
    ZonedDateTime time = now.atZone(zone);
    ZonedDateTime previous = time.truncatedTo(ChronoUnit.DAYS);
    ZonedDateTime next = previous.plusDays(1);
    return Duration.between(previous, time).compareTo(Duration.between(time, next)) < 0
        ? previous.toInstant()
        : next.toInstant();
  }

  @VisibleForTesting
  public void run(Instant scheduledTime) {
    if (!config.isEnabled()) {
      logger.atFine().log("SSH key expiry notifications are disabled.");
      return;
    }

    Lock lock = lockManager.get().getLock(CoreLockKeys.SSH_EXPIRY_NOTIFIER);
    if (!lock.tryLock()) {
      logger.atWarning().log("Couldn't acquire ssh-expiry-notifier lock.");
      return;
    }

    try {
      for (AccountState account : accounts.all()) {
        try {
          for (AccountSshKey key : authorizedKeys.getKeys(account.account().id())) {
            if (!key.isValid() || key.expiryTime().isEmpty()) {
              continue;
            }
            Instant expiration = key.expiryTime().get();
            if (AuthTokenExpiryNotifier.shouldNotifyExpired(scheduledTime, expiration)) {
              send(
                  SSH_KEY_EXPIRED,
                  emailFactories.createSshKeyExpiredEmail(account.account(), key),
                  account,
                  key);
            } else if (AuthTokenExpiryNotifier.shouldBeNotified(
                scheduledTime, expiration, config.getNotificationDays())) {
              send(
                  SSH_KEY_WILL_EXPIRE,
                  emailFactories.createSshKeyWillExpireEmail(account.account(), key),
                  account,
                  key);
            }
          }
        } catch (IOException | ConfigInvalidException e) {
          logger.atSevere().withCause(e).log(
              "Failed to read the SSH keys of account %s", account.account().id());
        }
      }
    } catch (IOException e) {
      logger.atSevere().withCause(e).log("Failed to read accounts to notify about SSH keys");
    } finally {
      lock.unlock();
    }
  }

  private void send(
      String messageClass, EmailDecorator decorator, AccountState account, AccountSshKey key) {
    logger.atInfo().log(
        "Sending %s notification for SSH key %d of account %s.",
        messageClass, key.seq(), account.account().id());
    emailFactories.createOutgoingEmail(messageClass, decorator).sendAsync();
  }
}
