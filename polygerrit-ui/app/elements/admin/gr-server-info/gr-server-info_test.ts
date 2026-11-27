/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import {fixture, html} from '@open-wc/testing';
import './gr-server-info';
import {GrServerInfo} from './gr-server-info';
import {assert} from '@open-wc/testing';
import {createServerInfo} from '../../../test/test-data-generators';

suite('gr-server-info tests', () => {
  let element: GrServerInfo;

  setup(async () => {
    element = await fixture<GrServerInfo>(html`
      <gr-server-info></gr-server-info>
    `);
    element.serverInfo = {
      ...createServerInfo(),
      metadata: [
        {
          name: 'test.name',
          value: 'test.value',
          description: 'test description',
        },
      ],
    };
    await element.updateComplete;
  });

  test('renders', () => {
    assert.shadowDom.equal(
      element,
      `
       <gr-list-view
         local-filter=""
         modern-layout=""
       >
         <div
           class="pageHeading"
           slot="heading"
         >
           <gr-icon
             aria-hidden="true"
             icon="info"
           >
           </gr-icon>
           <h1>
             Server Info
           </h1>
           <p>
             View server configuration and information.
           </p>
         </div>
         <slot
           name="admin-tabs"
           slot="after-heading"
         >
         </slot>
         <table
           aria-busy="false"
           aria-label="Server information"
           class="genericList"
           id="list"
           role="table"
         >
           <thead role="rowgroup">
             <tr
               class="headerRow"
               role="row"
             >
               <th
                 class="metadataName topHeader"
                 role="columnheader"
                 scope="col"
               >
                 Name
               </th>
               <th
                 class="metadataValue topHeader"
                 role="columnheader"
                 scope="col"
               >
                 Value
               </th>
               <th
                 class="metadataWebLinks topHeader"
                 role="columnheader"
                 scope="col"
               >
                 Links
               </th>
               <th
                 class="metadataDescription topHeader"
                 role="columnheader"
                 scope="col"
               >
                 Description
               </th>
             </tr>
           </thead>
           <tbody role="rowgroup">
             <tr
               class="table"
               role="row"
             >
               <td
                 class="metadataName"
                 role="cell"
               >
                 <span class="settingName">
                   accounts.visibility
                 </span>
               </td>
               <td
                 class="metadataValue"
                 role="cell"
               >
                 <span class="fieldLabel">
                   Value
                 </span>
                 <code class="settingValue">
                   ALL
                 </code>
               </td>
               <td
                 class="metadataWebLinks"
                 data-empty=""
                 role="cell"
               >
                 <span class="placeholder">
                   —
                 </span>
               </td>
               <td
                 class="metadataDescription"
                 role="cell"
               >
                 <div class="descriptionText">
                   Controls visibility of other users' dashboard pages and completion suggestions to web users.
                 </div>
               </td>
             </tr>
             <tr
               class="table"
               role="row"
             >
               <td
                 class="metadataName"
                 role="cell"
               >
                 <span class="settingName">
                   test.name
                 </span>
               </td>
               <td
                 class="metadataValue"
                 role="cell"
               >
                 <span class="fieldLabel">
                   Value
                 </span>
                 <code class="settingValue">
                   test.value
                 </code>
               </td>
               <td
                 class="metadataWebLinks"
                 data-empty=""
                 role="cell"
               >
                 <span class="placeholder">
                   —
                 </span>
               </td>
               <td
                 class="metadataDescription"
                 role="cell"
               >
                 <div class="descriptionText">
                   test description
                 </div>
               </td>
             </tr>
           </tbody>
         </table>
       </gr-list-view>
      `
    );
  });
});
