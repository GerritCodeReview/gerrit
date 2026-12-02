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

package com.google.gerrit.httpd.auth.container;

import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.google.gerrit.extensions.registration.DynamicItem;
import com.google.gerrit.httpd.WebSession;
import javax.servlet.FilterChain;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.mockito.Mock;
import org.mockito.junit.MockitoJUnitRunner;

@RunWith(MockitoJUnitRunner.class)
public class PolyGerritAutoLoginFilterTest {

  @Mock private DynamicItem<WebSession> webSession;
  @Mock private WebSession session;
  @Mock private HttpServletRequest req;
  @Mock private HttpServletResponse rsp;
  @Mock private FilterChain chain;

  private PolyGerritAutoLoginFilter filter;

  @Before
  public void setUp() {
    when(webSession.get()).thenReturn(session);
    filter = new PolyGerritAutoLoginFilter(webSession);
  }

  @Test
  public void signedInUser_continuesFilterChain() throws Exception {
    when(session.isSignedIn()).thenReturn(true);

    filter.doFilter(req, rsp, chain);

    verify(chain).doFilter(req, rsp);
    verify(rsp, never()).sendRedirect(org.mockito.ArgumentMatchers.anyString());
  }

  @Test
  public void anonymousUser_noContextPath_redirectsToLogin() throws Exception {
    when(session.isSignedIn()).thenReturn(false);
    when(req.getContextPath()).thenReturn("");
    when(req.getRequestURI()).thenReturn("/c/42");

    filter.doFilter(req, rsp, chain);

    verify(rsp).sendRedirect("/login/c/42");
    verify(chain, never()).doFilter(req, rsp);
  }

  @Test
  public void anonymousUser_withContextPath_redirectIncludesContextPath() throws Exception {
    when(session.isSignedIn()).thenReturn(false);
    when(req.getContextPath()).thenReturn("/gerrit");
    when(req.getRequestURI()).thenReturn("/gerrit/c/42");

    filter.doFilter(req, rsp, chain);

    verify(rsp).sendRedirect("/gerrit/login/c/42");
    verify(chain, never()).doFilter(req, rsp);
  }

  @Test
  public void anonymousUser_withContextPath_rootPath_redirectIncludesContextPath()
      throws Exception {
    when(session.isSignedIn()).thenReturn(false);
    when(req.getContextPath()).thenReturn("/gerrit");
    when(req.getRequestURI()).thenReturn("/gerrit/");

    filter.doFilter(req, rsp, chain);

    verify(rsp).sendRedirect("/gerrit/login/");
    verify(chain, never()).doFilter(req, rsp);
  }

  @Test
  public void anonymousUser_withQueryParams_redirectPreservesParams() throws Exception {
    when(session.isSignedIn()).thenReturn(false);
    when(req.getContextPath()).thenReturn("");
    when(req.getRequestURI()).thenReturn("/c/42");
    when(req.getQueryString()).thenReturn("tab=comments&sort=date");

    filter.doFilter(req, rsp, chain);

    verify(rsp).sendRedirect("/login/c/42?tab=comments&sort=date");
    verify(chain, never()).doFilter(req, rsp);
  }

  @Test
  public void anonymousUser_withContextPathAndQueryParams_redirectPreservesParams()
      throws Exception {
    when(session.isSignedIn()).thenReturn(false);
    when(req.getContextPath()).thenReturn("/gerrit");
    when(req.getRequestURI()).thenReturn("/gerrit/c/42");
    when(req.getQueryString()).thenReturn("usp=share");

    filter.doFilter(req, rsp, chain);

    verify(rsp).sendRedirect("/gerrit/login/c/42?usp=share");
    verify(chain, never()).doFilter(req, rsp);
  }

  @Test
  public void anonymousUser_noQueryParams_redirectHasNoQuestionMark() throws Exception {
    when(session.isSignedIn()).thenReturn(false);
    when(req.getContextPath()).thenReturn("");
    when(req.getRequestURI()).thenReturn("/c/42");
    when(req.getQueryString()).thenReturn(null);

    filter.doFilter(req, rsp, chain);

    verify(rsp).sendRedirect("/login/c/42");
    verify(chain, never()).doFilter(req, rsp);
  }
}
