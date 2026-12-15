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

import com.google.common.collect.ImmutableSet;
import com.google.common.flogger.FluentLogger;
import com.google.gerrit.server.AnonymousUser;
import com.google.gerrit.server.CurrentUser;
import com.google.gerrit.server.config.AuthConfig;
import com.google.inject.Inject;
import com.google.inject.Provider;
import com.google.inject.Singleton;
import com.google.inject.servlet.ServletModule;
import java.io.IOException;
import java.util.List;
import javax.servlet.Filter;
import javax.servlet.FilterChain;
import javax.servlet.FilterConfig;
import javax.servlet.ServletException;
import javax.servlet.ServletRequest;
import javax.servlet.ServletResponse;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

/** Rejects unauthenticated REST and Git requests with {@code 401 Unauthorized}. */
@Singleton
public class AnonymousUserFilter implements Filter {
  private static final FluentLogger logger = FluentLogger.forEnclosingClass();

  public static final List<String> DEFAULT_ANON_ACCESS_PATHS =
      List.of(
          "/",
          "/a",
          "/a/*",
          "/login",
          "/login/*",
          "/ping",
          "/favicon.ico",
          "/manifest.webmanifest",
          "/tools/hooks/commit-msg");

  public static ServletModule module() {
    return new ServletModule() {
      @Override
      protected void configureServlets() {
        filter("/*").through(AnonymousUserFilter.class);
      }
    };
  }

  private final Provider<CurrentUser> currentUserProvider;
  private final ImmutableSet<String> exemptionPaths;

  @Inject
  AnonymousUserFilter(Provider<CurrentUser> currentUserProvider, AuthConfig authConfig) {
    this.currentUserProvider = currentUserProvider;

    ImmutableSet.Builder<String> builder = ImmutableSet.builder();
    this.exemptionPaths =
        builder.addAll(DEFAULT_ANON_ACCESS_PATHS).addAll(authConfig.getAnonAccessPaths()).build();
  }

  @Override
  public void init(FilterConfig config) {}

  @Override
  public void destroy() {}

  @Override
  public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
      throws IOException, ServletException {
    HttpServletRequest req = (HttpServletRequest) request;
    String contextPath = req.getContextPath();
    if (contextPath == null) {
      contextPath = "";
    }
    String pathWithoutContext = req.getRequestURI().substring(contextPath.strip().length());
    if (isExempt(pathWithoutContext)) {
      chain.doFilter(request, response);
      return;
    }
    CurrentUser currentUser = currentUserProvider.get();

    if (currentUser instanceof AnonymousUser) {
      logger.atFine().log("Current user is an AnonymousUser: Returning 401");
      ((HttpServletResponse) response).sendError(HttpServletResponse.SC_UNAUTHORIZED);
      return;
    }

    chain.doFilter(request, response);
  }

  private boolean isExempt(String uri) {
    for (String pattern : exemptionPaths) {
      if (matchesUriPattern(uri, pattern)) {
        return true;
      }
    }
    return false;
  }

  private boolean matchesUriPattern(String uri, String pattern) {
    if (pattern.startsWith("*") && pattern.endsWith("*")) {
      return uri.contains(pattern.substring(1, pattern.length() - 1));
    } else if (pattern.startsWith("*")) {
      return uri.endsWith(pattern.substring(1));
    } else if (pattern.endsWith("*")) {
      return uri.startsWith(pattern.substring(0, pattern.length() - 1));
    }
    return uri.equals(pattern);
  }
}
