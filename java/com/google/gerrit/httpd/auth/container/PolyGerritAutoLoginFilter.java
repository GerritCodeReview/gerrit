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

import static com.google.gerrit.httpd.raw.StaticModuleConstants.POLYGERRIT_INDEX_PATHS;

import com.google.gerrit.extensions.registration.DynamicItem;
import com.google.gerrit.httpd.WebSession;
import com.google.inject.Inject;
import com.google.inject.Singleton;
import com.google.inject.servlet.ServletModule;
import java.io.IOException;
import javax.servlet.Filter;
import javax.servlet.FilterChain;
import javax.servlet.FilterConfig;
import javax.servlet.ServletException;
import javax.servlet.ServletRequest;
import javax.servlet.ServletResponse;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

/** Automatically redirects anonymous requests to PolyGerrit UI paths to {@code /login}. */
@Singleton
public class PolyGerritAutoLoginFilter implements Filter {

  public static ServletModule module() {
    return new ServletModule() {
      @Override
      protected void configureServlets() {
        for (String p : POLYGERRIT_INDEX_PATHS) {
          filter(p).through(PolyGerritAutoLoginFilter.class);
        }
        bind(PolyGerritAutoLoginFilter.class);
      }
    };
  }

  private final DynamicItem<WebSession> webSession;

  @Inject
  PolyGerritAutoLoginFilter(DynamicItem<WebSession> webSession) {
    this.webSession = webSession;
  }

  @Override
  public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
      throws IOException, ServletException {
    if (webSession.get().isSignedIn()) {
      chain.doFilter(request, response);
    } else {
      HttpServletRequest req = (HttpServletRequest) request;
      HttpServletResponse rsp = (HttpServletResponse) response;
      String contextPath = req.getContextPath();
      if (contextPath == null) {
        contextPath = "";
      }
      String pathWithoutContext = req.getRequestURI().substring(contextPath.strip().length());
      String queryString = req.getQueryString();
      String redirectUrl = contextPath + "/login" + pathWithoutContext;
      if (queryString != null && !queryString.isEmpty()) {
        redirectUrl += "?" + queryString;
      }
      rsp.sendRedirect(redirectUrl);
    }
  }

  @Override
  public void init(FilterConfig filterConfig) throws ServletException {}

  @Override
  public void destroy() {}
}
