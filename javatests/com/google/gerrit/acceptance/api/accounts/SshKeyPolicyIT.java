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

package com.google.gerrit.acceptance.api.accounts;

import static com.google.common.base.Charsets.UTF_8;
import static com.google.common.truth.Truth.assertThat;
import static com.google.gerrit.testing.TestActionRefUpdateContext.testRefAction;

import com.google.common.net.InetAddresses;
import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.acceptance.UseSsh;
import com.google.gerrit.acceptance.testsuite.account.TestSshKeys;
import com.google.gerrit.acceptance.testsuite.request.SshSessionFactory;
import com.google.gerrit.common.RawInputUtil;
import com.google.gerrit.entities.RefNames;
import com.google.gerrit.exceptions.InvalidSshKeyException;
import com.google.gerrit.extensions.common.SshKeyInfo;
import com.google.gerrit.extensions.registration.DynamicItem;
import com.google.gerrit.extensions.registration.RegistrationHandle;
import com.google.gerrit.server.CurrentUser;
import com.google.gerrit.server.account.AuthorizedKeys;
import com.google.gerrit.server.account.SshKeyPolicy;
import com.google.gerrit.server.account.VersionedAuthorizedKeys;
import com.google.gerrit.sshd.SshUtil;
import com.google.inject.Inject;
import com.google.inject.Provider;
import java.net.InetSocketAddress;
import java.security.GeneralSecurityException;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPublicKey;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;
import org.eclipse.jgit.junit.TestRepository;
import org.eclipse.jgit.lib.ObjectId;
import org.eclipse.jgit.lib.Repository;
import org.eclipse.jgit.revwalk.RevCommit;
import org.eclipse.jgit.treewalk.TreeWalk;
import org.junit.Test;

@UseSsh
public class SshKeyPolicyIT extends AbstractDaemonTest {
  @Inject private DynamicItem<SshKeyPolicy> policy;
  @Inject private Provider<CurrentUser> currentUser;
  @Inject private VersionedAuthorizedKeys.Accessor authorizedKeys;

  @Test
  public void noPolicyOrEmptyReplacementPreservesComment() throws Exception {
    String first = TestSshKeys.publicKey(SshSessionFactory.genSshKey(), "original comment");
    assertThat(gApi.accounts().self().addSshKey(first).sshPublicKey).isEqualTo(first);

    RegistrationHandle handle = registerPolicy(ignoredKey -> Optional.empty());
    try {
      String second = TestSshKeys.publicKey(SshSessionFactory.genSshKey(), "another comment");
      assertThat(gApi.accounts().self().addSshKey(second).sshPublicKey).isEqualTo(second);
      assertThat(gApi.accounts().self().listSshKeys().stream().map(k -> k.sshPublicKey))
          .containsAtLeast(first, second);
    } finally {
      handle.remove();
    }
  }

  @Test
  public void policyCanApproveFullCommentOrReplaceDisallowedSuffix() throws Exception {
    String approved = "approved comment with spaces";
    RegistrationHandle handle =
        registerPolicy(
            submittedKey ->
                submittedKey.fullComment().equals(approved)
                    ? Optional.empty()
                    : Optional.of("replacement"));
    try {
      String first = TestSshKeys.publicKey(SshSessionFactory.genSshKey(), approved);
      assertThat(gApi.accounts().self().addSshKey(first).sshPublicKey).isEqualTo(first);
      KeyPair secondPair = SshSessionFactory.genSshKey();
      String second = TestSshKeys.publicKey(secondPair, approved + " disallowed suffix");
      assertThat(gApi.accounts().self().addSshKey(second).sshPublicKey)
          .isEqualTo(TestSshKeys.publicKey(secondPair, "replacement"));
    } finally {
      handle.remove();
    }
  }

  @Test
  public void policyRejectsWeakRsaWithoutWritingOrNotifying() throws Exception {
    KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
    generator.initialize(1024);
    String weak = TestSshKeys.publicKey(generator.generateKeyPair(), "weak");
    generator.initialize(2048);
    String strong = TestSshKeys.publicKey(generator.generateKeyPair(), "strong");
    AtomicInteger rejectedBits = new AtomicInteger();
    int initialCount = gApi.accounts().self().listSshKeys().size();
    RegistrationHandle handle =
        registerPolicy(
            submittedKey -> {
              try {
                if (SshUtil.parse(submittedKey) instanceof RSAPublicKey rsa
                    && rsa.getModulus().bitLength() < 2048) {
                  rejectedBits.set(rsa.getModulus().bitLength());
                  throw new InvalidSshKeyException();
                }
                return Optional.empty();
              } catch (GeneralSecurityException e) {
                throw new InvalidSshKeyException(e);
              }
            });
    try {
      sender.clear();
      adminRestSession
          .postRaw("/accounts/self/sshkeys", RawInputUtil.create(weak))
          .assertStatus(400);
      assertThat(rejectedBits.get()).isEqualTo(1024);
      assertThat(gApi.accounts().self().listSshKeys()).hasSize(initialCount);
      assertThat(sender.getMessages()).isEmpty();
      assertThat(gApi.accounts().self().addSshKey(strong).sshPublicKey).isEqualTo(strong);
    } finally {
      handle.remove();
    }
  }

  @Test
  public void replacementIsReturnedPersistedAndUsedForNotification() throws Exception {
    KeyPair pair = SshSessionFactory.genSshKey();
    String input = TestSshKeys.publicKey(pair, "original comment");
    String expected = TestSshKeys.publicKey(pair, "replacement with multiple words");
    RegistrationHandle handle =
        registerPolicy(ignoredKey -> Optional.of("replacement with multiple words"));
    try {
      sender.clear();
      SshKeyInfo added = gApi.accounts().self().addSshKey(input);
      assertThat(added.sshPublicKey).isEqualTo(expected);
      assertThat(gApi.accounts().self().listSshKeys().stream().map(k -> k.sshPublicKey))
          .contains(expected);
      assertThat(sender.getMessages()).hasSize(1);
      assertThat(sender.getMessages().get(0).body()).contains(expected);
      assertThat(sender.getMessages().get(0).body()).doesNotContain("original comment");
      sender.clear();
      gApi.accounts().self().deleteSshKey(added.seq);
      assertThat(sender.getMessages()).hasSize(1);
      assertThat(sender.getMessages().get(0).body()).contains(expected);
      assertThat(sender.getMessages().get(0).body()).doesNotContain("original comment");
    } finally {
      handle.remove();
    }
  }

  @Test
  public void duplicateDoesNotReplaceStoredComment() throws Exception {
    KeyPair pair = SshSessionFactory.genSshKey();
    String original = TestSshKeys.publicKey(pair, "original comment");
    SshKeyInfo added = storedKey(gApi.accounts().self().addSshKey(original, "30d").seq);
    int count = gApi.accounts().self().listSshKeys().size();
    RegistrationHandle handle = registerPolicy(ignoredKey -> Optional.of("new comment"));
    try {
      SshKeyInfo duplicate =
          gApi.accounts().self().addSshKey(TestSshKeys.publicKey(pair, "different comment"), "1d");
      assertThat(duplicate.sshPublicKey).isEqualTo(original);
      assertThat(duplicate.expiration).isEqualTo(added.expiration);
      assertThat(gApi.accounts().self().listSshKeys()).hasSize(count);
      assertThat(gApi.accounts().self().listSshKeys().stream().map(k -> k.sshPublicKey))
          .contains(original);
    } finally {
      handle.remove();
    }
  }

  @Test
  public void initialAccountKeyUsesReplacement() throws Exception {
    KeyPair pair = SshSessionFactory.genSshKey();
    String username = name("ssh-policy");
    String input = TestSshKeys.publicKey(pair, "original");
    RegistrationHandle handle =
        registerPolicy(
            ignoredKey -> {
              var actor = currentUser.get().asIdentifiedUser();
              var peer = (InetSocketAddress) actor.getRemotePeer();
              return Optional.of(
                  actor.getUserName().orElseThrow() + "@" + peer.getAddress().getHostAddress());
            });
    try {
      adminSshSession.exec("gerrit create-account --ssh-key '" + input + "' " + username);
      adminSshSession.assertSuccess();
      SshKeyInfo stored = gApi.accounts().id(username).listSshKeys().get(0);
      assertThat(stored.sshPublicKey).isEqualTo(TestSshKeys.publicKey(pair, stored.comment));
      String prefix = admin.username() + "@";
      assertThat(stored.comment).startsWith(prefix);
      assertThat(
              InetAddresses.forString(stored.comment.substring(prefix.length()))
                  .isLoopbackAddress())
          .isTrue();
    } finally {
      handle.remove();
    }
  }

  @Test
  public void algorithmRepairPreservesKeyDespiteFailingPolicy() throws Exception {
    String original = TestSshKeys.publicKey(SshSessionFactory.genSshKey(), "multi word comment");
    SshKeyInfo added = storedKey(gApi.accounts().self().addSshKey(original, "30d").seq);
    String algorithm = original.substring(0, original.indexOf(' '));
    String ref = RefNames.refsUsers(admin.id());
    try (Repository repo = repoManager.openRepository(allUsers);
        TestRepository<Repository> tr = new TestRepository<>(repo)) {
      RevCommit tip = tr.getRevWalk().parseCommit(repo.exactRef(ref).getObjectId());
      ObjectId blob =
          TreeWalk.forPath(repo, AuthorizedKeys.FILE_NAME, tip.getTree()).getObjectId(0);
      String content = new String(repo.open(blob).getBytes(), UTF_8);
      String malformed = "old-algorithm" + original.substring(original.indexOf(' '));
      tr.update(
          ref,
          tr.commit()
              .parent(tip)
              .add(AuthorizedKeys.FILE_NAME, content.replace(original, malformed)));
    }

    RegistrationHandle handle =
        registerPolicy(
            ignoredKey -> {
              throw new IllegalStateException("policy failed");
            });
    try {
      testRefAction(() -> authorizedKeys.fixKeyAlgorithm(admin.id(), added.seq, algorithm));
      SshKeyInfo repaired = storedKey(added.seq);
      assertThat(repaired.seq).isEqualTo(added.seq);
      assertThat(repaired.sshPublicKey).isEqualTo(original);
      assertThat(repaired.encodedKey).isEqualTo(added.encodedKey);
      assertThat(repaired.comment).isEqualTo(added.comment);
      assertThat(repaired.expiration).isEqualTo(added.expiration);
    } finally {
      handle.remove();
    }
  }

  @Test
  public void invalidReplacementAndPolicyFailureDoNotWriteKey() throws Exception {
    String key = TestSshKeys.publicKey(SshSessionFactory.genSshKey(), "original");
    int initialCount = gApi.accounts().self().listSshKeys().size();
    RegistrationHandle handle = registerPolicy(ignoredKey -> Optional.of("invalid\ncomment"));
    try {
      sender.clear();
      adminRestSession
          .postRaw("/accounts/self/sshkeys", RawInputUtil.create(key))
          .assertStatus(500);
      assertThat(gApi.accounts().self().listSshKeys()).hasSize(initialCount);
      assertThat(sender.getMessages()).isEmpty();
    } finally {
      handle.remove();
    }
    handle =
        registerPolicy(
            ignoredKey -> {
              throw new IllegalStateException("policy failed");
            });
    try {
      adminRestSession
          .postRaw("/accounts/self/sshkeys", RawInputUtil.create(key))
          .assertStatus(500);
      assertThat(gApi.accounts().self().listSshKeys()).hasSize(initialCount);
      assertThat(sender.getMessages()).isEmpty();
    } finally {
      handle.remove();
    }
  }

  private SshKeyInfo storedKey(int seq) throws Exception {
    return gApi.accounts().self().listSshKeys().stream()
        .filter(k -> k.seq == seq)
        .findFirst()
        .orElseThrow();
  }

  private RegistrationHandle registerPolicy(SshKeyPolicy implementation) {
    return policy.set(implementation, "test");
  }
}
