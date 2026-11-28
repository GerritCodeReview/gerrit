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

package com.google.gerrit.acceptance.api.plugin;

import static com.google.common.net.HttpHeaders.CACHE_CONTROL;
import static com.google.common.net.HttpHeaders.ETAG;
import static com.google.common.net.HttpHeaders.IF_MODIFIED_SINCE;
import static com.google.common.net.HttpHeaders.IF_NONE_MATCH;
import static com.google.common.truth.Truth.assertThat;
import static java.nio.charset.StandardCharsets.UTF_8;

import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.acceptance.RestResponse;
import com.google.gerrit.acceptance.config.GerritConfig;
import com.google.gerrit.common.RawInputUtil;
import com.google.gerrit.extensions.api.plugins.InstallPluginInput;
import java.util.Map;
import org.apache.http.client.fluent.Request;
import org.junit.Test;

public class PluginResourceCachingIT extends AbstractDaemonTest {
  private static final String PLUGIN_URL = "/plugins/js-plugin/static/js-plugin.js";

  @Test
  @GerritConfig(name = "plugins.allowRemoteAdmin", value = "true")
  public void resourceIsRevalidatedByPluginVersion() throws Exception {
    install("Gerrit.install(function(self){});\n");

    RestResponse rsp = get(Map.of());
    rsp.assertOK();
    assertThat(rsp.getHeader(CACHE_CONTROL)).isEqualTo("no-cache");
    String etag = rsp.getHeader(ETAG);
    assertThat(etag).isNotNull();

    get(Map.of(IF_NONE_MATCH, etag)).assertStatus(304);

    install("Gerrit.install(function(self){ console.log('updated'); });\n");

    rsp = get(Map.of(IF_NONE_MATCH, etag, IF_MODIFIED_SINCE, "Sat, 01 Jan 2050 00:00:00 GMT"));
    rsp.assertOK();
    assertThat(rsp.getEntityContent()).contains("updated");
    assertThat(rsp.getHeader(ETAG)).isNotEqualTo(etag);
  }

  private void install(String content) throws Exception {
    InstallPluginInput input = new InstallPluginInput();
    input.raw = RawInputUtil.create(content.getBytes(UTF_8));
    gApi.plugins().install("js-plugin.js", input);
  }

  private RestResponse get(Map<String, String> headers) throws Exception {
    Request req = Request.Get(canonicalWebUrl.get() + PLUGIN_URL);
    headers.forEach(req::setHeader);
    return adminRestSession.execute(req);
  }
}
