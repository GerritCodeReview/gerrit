// Copyright (C) 2026 The Android Open Source Project
// SPDX-License-Identifier: Apache-2.0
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

import com.google.gerrit.exceptions.InvalidSshKeyException;
import java.util.Optional;

/**
 * A policy for rejecting new SSH keys or overriding their comments, for example based on trade
 * compliance or data security concerns.
 */
@FunctionalInterface
public interface SshKeyPolicy {
  /**
   * Return an empty optional to keep the submitted comment, or a valid replacement string. There
   * should be no control characters. An empty replacement removes the comment. A failure prevents
   * key registration.
   *
   * @param key the validated key in normalized OpenSSH public key format
   * @throws InvalidSshKeyException to reject the submitted key
   */
  Optional<String> inspectPublicKey(AccountSshKey key) throws InvalidSshKeyException;
}
