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

package com.google.gerrit.acceptance.rest.auth;

import static javax.servlet.http.HttpServletResponse.SC_UNAUTHORIZED;

import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.acceptance.RestResponse;
import com.google.gerrit.acceptance.config.GerritConfig;
import org.junit.Test;

public class AnonymousUserFilterIT extends AbstractDaemonTest {

  @Test
  public void featureDisabled_anonymousRestRequest_isAllowed() throws Exception {
    RestResponse r = anonymousRestSession.get("/projects/");
    r.assertOK();
  }

  @Test
  @GerritConfig(name = "auth.blockAnonymousAccess", value = "true")
  public void featureEnabled_anonymousRestRequest_returns401() throws Exception {
    RestResponse r = anonymousRestSession.get("/projects/");
    r.assertStatus(SC_UNAUTHORIZED);
  }

  @Test
  @GerritConfig(name = "auth.blockAnonymousAccess", value = "true")
  public void featureEnabled_authenticatedRestRequest_isAllowed() throws Exception {
    RestResponse r = adminRestSession.get("/projects/");
    r.assertOK();
  }

  @Test
  @GerritConfig(name = "auth.blockAnonymousAccess", value = "true")
  public void featureEnabled_anonymousAuthenticatedRestRequest_returns401() throws Exception {
    RestResponse r = anonymousRestSession.get("/a/projects/");
    r.assertStatus(SC_UNAUTHORIZED);
  }

  @Test
  @GerritConfig(name = "auth.blockAnonymousAccess", value = "true")
  public void featureEnabled_anonymousBrowserRequest_redirectsToLogin() throws Exception {
    RestResponse r = anonymousRestSession.get("/c/");
    r.assertTemporaryRedirect("/login/c/");
  }

  @Test
  @GerritConfig(name = "auth.blockAnonymousAccess", value = "true")
  public void featureEnabled_anonymousBrowserRequest_preservesPath() throws Exception {
    String changeUrl = "/c/" + project.get() + "/+/1";
    RestResponse r = anonymousRestSession.get(changeUrl);
    r.assertTemporaryRedirect("/login" + changeUrl);
  }

  @Test
  @GerritConfig(name = "auth.blockAnonymousAccess", value = "true")
  @GerritConfig(name = "auth.anonAccessPaths", value = "/config/server/version")
  public void featureEnabled_exemptedPath_isReachableAnonymously() throws Exception {
    RestResponse r = anonymousRestSession.get("/config/server/version");
    // The filter passes the request through; the REST servlet applies its own
    // ACL checks and may return 200 or 404, but never the filter-level 401.
    r.assertOK();
  }

  @Test
  @GerritConfig(name = "auth.blockAnonymousAccess", value = "true")
  @GerritConfig(name = "auth.anonAccessPaths", value = "/config/*")
  public void featureEnabled_nonExemptedPath_stillBlocked() throws Exception {
    RestResponse r = anonymousRestSession.get("/projects/");
    r.assertStatus(SC_UNAUTHORIZED);
  }
}
