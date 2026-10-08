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

import static com.google.common.truth.Truth.assertThat;
import static com.google.gerrit.server.account.ExpiryNotificationConfig.AUTH;
import static com.google.gerrit.server.account.ExpiryNotificationConfig.NOTIFY;
import static com.google.gerrit.server.account.ExpiryNotificationConfig.NOTIFY_DAYS_BEFORE;
import static com.google.gerrit.server.account.SshKeyExpiryNotificationConfig.SSH_KEY_EXPIRY;
import static org.junit.Assert.assertThrows;

import java.util.List;
import org.eclipse.jgit.errors.ConfigInvalidException;
import org.eclipse.jgit.lib.Config;
import org.junit.Test;

public class SshKeyExpiryNotificationConfigTest {
  @Test
  public void defaults() throws Exception {
    SshKeyExpiryNotificationConfig config = new SshKeyExpiryNotificationConfig(new Config());
    assertThat(config.isEnabled()).isTrue();
    assertThat(config.getNotificationDays()).containsExactly(0, 7, 14, 21).inOrder();
  }

  @Test
  public void customNotificationDays() throws Exception {
    Config cfg = new Config();
    cfg.setStringList(AUTH, SSH_KEY_EXPIRY, NOTIFY_DAYS_BEFORE, List.of("-5", "5", "10"));
    assertThat(new SshKeyExpiryNotificationConfig(cfg).getNotificationDays())
        .containsExactly(5, 10)
        .inOrder();
  }

  @Test
  public void notificationsCanBeDisabled() throws Exception {
    Config cfg = new Config();
    cfg.setBoolean(AUTH, SSH_KEY_EXPIRY, NOTIFY, false);
    assertThat(new SshKeyExpiryNotificationConfig(cfg).isEnabled()).isFalse();
  }

  @Test
  public void nonNumericNotificationDaysAreRejected() {
    Config cfg = new Config();
    cfg.setStringList(AUTH, SSH_KEY_EXPIRY, NOTIFY_DAYS_BEFORE, List.of("1", "b"));
    assertThrows(ConfigInvalidException.class, () -> new SshKeyExpiryNotificationConfig(cfg));
  }
}
