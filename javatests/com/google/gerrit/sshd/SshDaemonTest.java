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

package com.google.gerrit.sshd;

import static com.google.common.truth.Truth.assertThat;
import static jdk.net.ExtendedSocketOptions.TCP_KEEPIDLE;
import static org.mockito.Mockito.mock;

import com.google.gerrit.metrics.DisabledMetricMaker;
import com.google.gerrit.server.util.IdGenerator;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.StandardSocketOptions;
import java.nio.channels.AsynchronousSocketChannel;
import java.security.KeyPairGenerator;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import org.apache.sshd.common.io.nio2.Nio2Session;
import org.apache.sshd.common.keyprovider.KeyPairProvider;
import org.apache.sshd.common.session.Session;
import org.apache.sshd.common.session.SessionListener;
import org.apache.sshd.server.auth.pubkey.PublickeyAuthenticator;
import org.apache.sshd.server.command.CommandFactory;
import org.eclipse.jgit.lib.Config;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.junit.runners.Parameterized;
import org.junit.runners.Parameterized.Parameter;
import org.junit.runners.Parameterized.Parameters;

@RunWith(Parameterized.class)
public class SshDaemonTest {
  @Parameters(name = "idle={0}, enabled={1}")
  public static List<Object[]> parameters() {
    return Arrays.asList(
        new Object[][] {
          {null, true, 120}, {"3m", true, 180}, {"45s", true, 45}, {"0", true, 0}, {"45s", false, 0}
        });
  }

  @Parameter public String idle;

  @Parameter(1)
  public boolean enabled;

  @Parameter(2)
  public int expectedIdle;

  @Test
  public void configuresKeepAliveOnAcceptedSocket() throws Exception {
    Config cfg = new Config();
    cfg.setBoolean("sshd", null, "tcpKeepAlive", enabled);
    if (idle != null) {
      cfg.setString("sshd", null, "tcpKeepAliveIdle", idle);
    }
    SshDaemon daemon =
        new SshDaemon(
            mock(CommandFactory.class),
            mock(NoShell.class),
            mock(PublickeyAuthenticator.class),
            mock(GerritGSSAuthenticator.class),
            KeyPairProvider.wrap(KeyPairGenerator.getInstance("RSA").generateKeyPair()),
            mock(IdGenerator.class),
            cfg,
            mock(SshLog.class),
            List.of(new InetSocketAddress("127.0.0.1", 0)),
            List.of(),
            new DisabledMetricMaker(),
            new LogMaxConnectionsPerUserExceeded());
    CompletableFuture<Nio2Session> accepted = new CompletableFuture<>();
    daemon.addSessionListener(
        new SessionListener() {
          @Override
          public void sessionCreated(Session session) {
            accepted.complete((Nio2Session) session.getIoSession());
          }
        });
    try (AsynchronousSocketChannel baseline = AsynchronousSocketChannel.open()) {
      daemon.start();
      InetSocketAddress address =
          (InetSocketAddress) daemon.getIoAcceptor().getBoundAddresses().iterator().next();
      try (Socket client = new Socket(address.getAddress(), address.getPort())) {
        Nio2Session session = accepted.get(5, TimeUnit.SECONDS);
        assertThat(session.getSocket().getOption(StandardSocketOptions.SO_KEEPALIVE))
            .isEqualTo(enabled);
        if (baseline.supportedOptions().contains(TCP_KEEPIDLE)) {
          assertThat(session.getSocket().getOption(TCP_KEEPIDLE))
              .isEqualTo(expectedIdle > 0 ? expectedIdle : baseline.getOption(TCP_KEEPIDLE));
        }
      }
    } finally {
      daemon.stop();
    }
  }
}
