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

import com.google.gerrit.server.config.GerritServerConfig;
import com.google.inject.Inject;
import com.google.inject.Singleton;
import org.eclipse.jgit.errors.ConfigInvalidException;
import org.eclipse.jgit.lib.Config;

/**
 * Configuration for SSH key expiry notifications.
 *
 * <p>Defines when and how often to send notification emails to users before their SSH keys expire.
 */
@Singleton
public class SshKeyExpiryNotificationConfig extends ExpiryNotificationConfig {
  static final String SSH_KEY_EXPIRY = "ssh-key-expiry";

  @Inject
  public SshKeyExpiryNotificationConfig(@GerritServerConfig Config config)
      throws ConfigInvalidException {
    super(config, SSH_KEY_EXPIRY);
  }
}
