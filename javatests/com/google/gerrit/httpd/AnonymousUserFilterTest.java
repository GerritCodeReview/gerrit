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

package com.google.gerrit.httpd;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.google.common.collect.ImmutableList;
import com.google.gerrit.server.AnonymousUser;
import com.google.gerrit.server.CurrentUser;
import com.google.gerrit.server.IdentifiedUser;
import com.google.gerrit.server.config.AuthConfig;
import com.google.inject.Provider;
import java.util.List;
import javax.servlet.FilterChain;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.mockito.Mock;
import org.mockito.junit.MockitoJUnitRunner;

@RunWith(MockitoJUnitRunner.class)
public class AnonymousUserFilterTest {

  @Mock private Provider<CurrentUser> currentUserProvider;
  @Mock private AuthConfig authConfig;
  @Mock private AnonymousUser anonymousUser;
  @Mock private IdentifiedUser identifiedUser;
  @Mock private HttpServletRequest req;
  @Mock private HttpServletResponse rsp;
  @Mock private FilterChain chain;

  private AnonymousUserFilter filter;

  @Before
  public void setUp() {
    when(authConfig.getAnonAccessPaths()).thenReturn(ImmutableList.of());
    filter = new AnonymousUserFilter(currentUserProvider, authConfig);
  }

  @Test
  public void anonymousUser_onNonExemptPath_shouldReturn401() throws Exception {
    when(req.getRequestURI()).thenReturn("/projects/");
    when(currentUserProvider.get()).thenReturn(anonymousUser);

    filter.doFilter(req, rsp, chain);

    verify(rsp).sendError(HttpServletResponse.SC_UNAUTHORIZED);
    verify(chain, never()).doFilter(any(), any());
  }

  @Test
  public void identifiedUser_onNonExemptPath_shouldContinueFilterChain() throws Exception {
    when(req.getRequestURI()).thenReturn("/projects/");
    when(currentUserProvider.get()).thenReturn(identifiedUser);

    filter.doFilter(req, rsp, chain);

    verify(chain).doFilter(req, rsp);
    verify(rsp, never()).sendError(anyInt());
  }

  @Test
  public void anonymousUser_defaultExemptPaths_isExempt() throws Exception {
    List<String> exemptPaths =
        List.of("/", "/ping", "/favicon.ico", "/login", "/login/oauth", "/a", "/a/projects/");
    for (String exemptPath : exemptPaths) {
      when(req.getRequestURI()).thenReturn(exemptPath);

      filter.doFilter(req, rsp, chain);

      verify(chain).doFilter(req, rsp);
      verify(rsp, never()).sendError(anyInt());
      reset(chain);
    }
  }

  @Test
  public void exemptPath_doesNotLookUpCurrentUser() throws Exception {
    when(req.getRequestURI()).thenReturn("/login");

    filter.doFilter(req, rsp, chain);

    verify(currentUserProvider, never()).get();
  }

  @Test
  public void anonymousUser_onConfiguredPath_isExempt() throws Exception {
    ImmutableList<String> configuredExemptPaths =
        ImmutableList.of(
            "/config/server/healthcheck~status", "/monitoring/*", "*.health", "*/metrics/*");
    List<String> requestURIs =
        List.of(
            "/config/server/healthcheck~status",
            "/monitoring/health",
            "/monitoring/server.health",
            "/plugins/metrics/cpu");
    when(authConfig.getAnonAccessPaths()).thenReturn(configuredExemptPaths);
    filter = new AnonymousUserFilter(currentUserProvider, authConfig);
    for (String reqURI : requestURIs) {
      when(req.getRequestURI()).thenReturn(reqURI);

      filter.doFilter(req, rsp, chain);

      verify(chain).doFilter(req, rsp);
      verify(rsp, never()).sendError(anyInt());
      reset(chain);
    }
  }

  @Test
  public void anonymousUser_withContextPath_onNonExemptPath_shouldReturn401() throws Exception {
    when(req.getContextPath()).thenReturn("/gerrit");
    when(req.getRequestURI()).thenReturn("/gerrit/projects/");
    when(currentUserProvider.get()).thenReturn(anonymousUser);

    filter.doFilter(req, rsp, chain);

    verify(rsp).sendError(HttpServletResponse.SC_UNAUTHORIZED);
    verify(chain, never()).doFilter(any(), any());
  }

  @Test
  public void anonymousUser_withContextPath_defaultExemptPaths_isExempt() throws Exception {
    when(req.getContextPath()).thenReturn("/gerrit");
    List<String> exemptPaths =
        List.of(
            "/gerrit/",
            "/gerrit/ping",
            "/gerrit/favicon.ico",
            "/gerrit/login",
            "/gerrit/login/oauth",
            "/gerrit/a",
            "/gerrit/a/projects/");
    for (String exemptPath : exemptPaths) {
      when(req.getRequestURI()).thenReturn(exemptPath);

      filter.doFilter(req, rsp, chain);

      verify(chain).doFilter(req, rsp);
      verify(rsp, never()).sendError(anyInt());
      reset(chain);
    }
  }

  @Test
  public void anonymousUser_onNonMatchingConfiguredPath_shouldReturn401() throws Exception {
    when(authConfig.getAnonAccessPaths())
        .thenReturn(ImmutableList.of("/config/server/healthcheck~status"));
    filter = new AnonymousUserFilter(currentUserProvider, authConfig);
    when(req.getRequestURI()).thenReturn("/projects/");
    when(currentUserProvider.get()).thenReturn(anonymousUser);

    filter.doFilter(req, rsp, chain);

    verify(rsp).sendError(HttpServletResponse.SC_UNAUTHORIZED);
    verify(chain, never()).doFilter(any(), any());
  }
}
