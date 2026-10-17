// Copyright (C) 2008 The Android Open Source Project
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

import com.google.common.base.Splitter;
import com.google.common.collect.ImmutableMap;
import com.google.gerrit.entities.Account;
import com.google.gerrit.server.util.time.TimeUtil;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * An SSH key approved for use by an {@link Account}.
 *
 * @param options login options of {@code authorized_keys}; options that are not interpreted are
 *     kept so that they are not lost when written back
 */
public record AccountSshKey(
    Account.Id accountId, int seq, String sshPublicKey, ImmutableMap<String, String> options) {
  /** Option flagging a key that cannot be used, e.g. because it is unparsable. */
  public static final String OPTION_INVALID = "invalid";

  /** Option flagging a key that was deleted and is retained to prevent adding it again. */
  public static final String DELETED_OPTION = "deleted";

  public AccountSshKey {
    sshPublicKey = stripOffNewLines(sshPublicKey);
  }

  public AccountSshKey(Account.Id accountId, int seq, String sshPublicKey, boolean valid) {
    this(
        accountId,
        seq,
        sshPublicKey,
        valid ? ImmutableMap.of() : ImmutableMap.of(OPTION_INVALID, "true"));
  }

  public AccountSshKey(Account.Id accountId, int seq, String sshPublicKey) {
    this(accountId, seq, sshPublicKey, true);
  }

  public boolean isValid() {
    return seq > 0 && !options.containsKey(OPTION_INVALID);
  }

  public boolean deleted() {
    return options.containsKey(DELETED_OPTION);
  }

  /** Returns a copy of this key that is flagged as invalid. */
  public AccountSshKey asInvalid() {
    return new AccountSshKey(
        accountId, seq, sshPublicKey, copyOnWritePutIfAbsent(options, OPTION_INVALID));
  }

  /** Returns a copy of this key that is flagged as deleted, retained to prevent adding it again. */
  public AccountSshKey asDeleted() {
    return new AccountSshKey(
        accountId, seq, sshPublicKey, copyOnWritePutIfAbsent(options, DELETED_OPTION));
  }

  public boolean isExpired() {
    return expiryTime().map(t -> TimeUtil.now().isAfter(t)).orElse(false);
  }

  /**
   * Returns the time at which this key expires, or empty if it does not expire or the option has an
   * unparsable value.
   */
  public Optional<Instant> expiryTime() {
    return Optional.ofNullable(options.get(AuthorizedKeys.OPTION_EXPIRY_TIME))
        .flatMap(AuthorizedKeys::parseExpiryTime);
  }

  /** Returns a copy of this key with the given expiry time. */
  public AccountSshKey withExpiryTime(Optional<Instant> expiryTime) {
    Map<String, String> newOptions = new LinkedHashMap<>(options);
    expiryTime.ifPresentOrElse(
        t ->
            newOptions.put(
                AuthorizedKeys.OPTION_EXPIRY_TIME, AuthorizedKeys.EXPIRY_TIME_FORMAT.format(t)),
        () -> newOptions.remove(AuthorizedKeys.OPTION_EXPIRY_TIME));
    return new AccountSshKey(accountId, seq, sshPublicKey, ImmutableMap.copyOf(newOptions));
  }

  private static ImmutableMap<String, String> copyOnWritePutIfAbsent(
      ImmutableMap<String, String> options, String name) {
    if (options.containsKey(name)) {
      return options;
    }
    return ImmutableMap.<String, String>builder().putAll(options).put(name, "true").build();
  }

  private static String stripOffNewLines(String s) {
    return s.replace("\n", "").replace("\r", "");
  }

  private String publicKeyPart(int index, String defaultValue) {
    String s = sshPublicKey();
    if (s != null && s.length() > 0) {
      List<String> parts = Splitter.on(' ').splitToList(s);
      if (parts.size() > index) {
        return parts.get(index);
      }
    }
    return defaultValue;
  }

  public String algorithm() {
    return publicKeyPart(0, "none");
  }

  public String encodedKey() {
    return publicKeyPart(1, null);
  }

  public String comment() {
    return publicKeyPart(2, "");
  }
}
