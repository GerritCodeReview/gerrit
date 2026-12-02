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

package com.google.gerrit.server.restapi.change;

import com.google.gerrit.extensions.restapi.BinaryResult;
import com.google.gerrit.extensions.restapi.ResourceNotFoundException;
import com.google.gerrit.extensions.restapi.Response;
import com.google.gerrit.extensions.restapi.RestReadView;
import com.google.inject.Inject;
import java.io.IOException;

public class GetAttachment implements RestReadView<Attachments.AttachmentResource> {
  private final AttachmentStore store;

  @Inject
  GetAttachment(AttachmentStore store) {
    this.store = store;
  }

  @Override
  public Response<?> apply(Attachments.AttachmentResource attachment)
      throws IOException, ResourceNotFoundException {
    var directUrl = store.directReadUrl(attachment.change, attachment.id);
    if (directUrl.isPresent()) {
      return Response.redirect(directUrl.get());
    }
    AttachmentStore.Download download = store.read(attachment.change, attachment.id);
    BinaryResult result =
        BinaryResult.create(download.bytes()).setContentType(download.contentType());
    if (AttachmentStore.imageType(download.bytes()) == null) {
      result.setAttachmentName(attachment.id);
    }
    return Response.ok(result);
  }
}
