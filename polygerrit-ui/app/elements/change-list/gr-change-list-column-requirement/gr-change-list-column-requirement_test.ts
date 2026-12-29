/**
 * @license
 * Copyright 2022 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import {assert, fixture} from '@open-wc/testing';
import {html} from 'lit';
import './gr-change-list-column-requirement';
import {GrChangeListColumnRequirement} from './gr-change-list-column-requirement';
import {GrVoteChip} from '../../shared/gr-vote-chip/gr-vote-chip';
import {
  createChange,
  createNonApplicableSubmitRequirementResultInfo,
  createSubmitRequirementExpressionInfo,
  createSubmitRequirementResultInfo,
} from '../../../test/test-data-generators';
import {
  AccountId,
  ChangeInfo,
  DetailedLabelInfo,
  SubmitRequirementResultInfo,
  SubmitRequirementStatus,
} from '../../../api/rest-api';
import {StandardLabels} from '../../../utils/label-util';
import {queryAndAssert, stubFlags} from '../../../test/test-utils';

suite('gr-change-list-column-requirement tests', () => {
  let element: GrChangeListColumnRequirement;
  let change: ChangeInfo;
  setup(() => {
    stubFlags('isEnabled').returns(true);
    const submitRequirement: SubmitRequirementResultInfo = {
      ...createSubmitRequirementResultInfo(),
      name: StandardLabels.CODE_REVIEW,
      submittability_expression_result: {
        ...createSubmitRequirementExpressionInfo(),
      },
    };
    change = {
      ...createChange(),
      submit_requirements: [
        submitRequirement,
        createNonApplicableSubmitRequirementResultInfo(),
      ],
      unresolved_comment_count: 1,
    };
  });

  test('renders', async () => {
    element = await fixture<GrChangeListColumnRequirement>(
      html`<gr-change-list-column-requirement
        .change=${change}
        .labelName=${StandardLabels.CODE_REVIEW}
      >
      </gr-change-list-column-requirement>`
    );
    assert.shadowDom.equal(
      element,
      /* HTML */
      ` <div class="container" title="Satisfied">
        <gr-icon class="check_circle" filled icon="check_circle"></gr-icon>
      </div>`
    );
  });

  test('compact status badge includes the label and full tooltip', async () => {
    element =
      await fixture<GrChangeListColumnRequirement>(html`<gr-change-list-column-requirement
        .change=${change}
        labelName="Code-Review"
        compact
      ></gr-change-list-column-requirement>`);
    assert.equal(
      element.shadowRoot!.querySelector('.badge')!.textContent?.trim(),
      'CR'
    );
    assert.equal(
      element.shadowRoot!.querySelector('gr-icon')!.getAttribute('icon'),
      'check_circle'
    );
    assert.equal(
      element.shadowRoot!.querySelector('.container')!.getAttribute('title'),
      'Code-Review: Satisfied'
    );
    element.labelName = 'Missing';
    await element.updateComplete;
    assert.isNull(element.shadowRoot!.querySelector('.badge'));
    assert.isNull(element.shadowRoot!.querySelector('.container'));
  });

  test('show worst vote when state is not satisfied', async () => {
    const VALUES_2 = {
      '-2': 'blocking',
      '-1': 'bad',
      '0': 'neutral',
      '+1': 'good',
      '+2': 'perfect',
    };
    const label: DetailedLabelInfo = {
      values: VALUES_2,
      all: [
        {value: -1, _account_id: 777 as AccountId, name: 'Reviewer'},
        {value: 1, _account_id: 324 as AccountId, name: 'Reviewer 2'},
      ],
    };
    const submitRequirement: SubmitRequirementResultInfo = {
      ...createSubmitRequirementResultInfo(),
      name: StandardLabels.CODE_REVIEW,
      status: SubmitRequirementStatus.UNSATISFIED,
      submittability_expression_result: createSubmitRequirementExpressionInfo(),
    };
    change = {
      ...change,
      submit_requirements: [submitRequirement],
      labels: {
        Verified: label,
      },
    };
    element = await fixture<GrChangeListColumnRequirement>(
      html`<gr-change-list-column-requirement
        .change=${change}
        .labelName=${StandardLabels.CODE_REVIEW}
      >
      </gr-change-list-column-requirement>`
    );
    assert.shadowDom.equal(
      element,
      /* HTML */
      ` <div class="container">
        <gr-vote-chip tooltip-with-who-voted=""></gr-vote-chip>
      </div>`
    );
    const voteChip = queryAndAssert<GrVoteChip>(element, 'gr-vote-chip');
    assert.shadowDom.equal(
      voteChip,
      /* HTML */
      ` <gr-tooltip-content
        class="container"
        has-tooltip=""
        title="Reviewer: bad"
      >
        <div class="negative vote-chip">-1</div>
      </gr-tooltip-content>`
    );
  });

  test('show trigger vote', async () => {
    const VALUES_2 = {
      '-2': 'blocking',
      '-1': 'bad',
      '0': 'neutral',
      '+1': 'good',
      '+2': 'perfect',
    };
    change = {
      ...change,
      submit_requirements: [],
      labels: {
        'Commit-Queue': {
          values: VALUES_2,
          all: [
            {value: -1, _account_id: 777 as AccountId, name: 'Reviewer'},
            {value: 1, _account_id: 324 as AccountId, name: 'Reviewer 2'},
          ],
        },
      },
    };
    element = await fixture<GrChangeListColumnRequirement>(
      html`<gr-change-list-column-requirement
        .change=${change}
        .labelName=${'Commit-Queue'}
      >
      </gr-change-list-column-requirement>`
    );
    assert.shadowDom.equal(
      element,
      /* HTML */
      ` <div class="container">
        <gr-vote-chip tooltip-with-who-voted=""></gr-vote-chip>
      </div>`
    );
    const voteChip = queryAndAssert<GrVoteChip>(element, 'gr-vote-chip');
    assert.shadowDom.equal(
      voteChip,
      /* HTML */
      ` <gr-tooltip-content
        class="container"
        has-tooltip=""
        title="Reviewer 2: good"
      >
        <div class="positive vote-chip">+1</div>
      </gr-tooltip-content>`
    );
    element.compact = true;
    await element.updateComplete;
    await voteChip.updateComplete;
    assert.equal(voteChip.labelName, 'CQ');
    assert.equal(
      voteChip.shadowRoot!.querySelector('.vote-chip')!.textContent?.trim(),
      'CQ+1'
    );
    element.change = {
      ...change,
      labels: {'Commit-Queue': {values: VALUES_2, all: []}},
    };
    await element.updateComplete;
    assert.equal(
      element.shadowRoot!.querySelector('.badge')!.textContent?.trim(),
      'CQ—'
    );
    assert.equal(
      element.shadowRoot!.querySelector('.container')!.getAttribute('title'),
      'Commit-Queue: No votes'
    );
  });

  test('renders not-applicable when disabled requirement omits label atom', async () => {
    change = {
      ...change,
      submit_requirements: [
        {
          ...createNonApplicableSubmitRequirementResultInfo(),
          name: 'Verified',
          submittability_expression_result: {
            ...createSubmitRequirementExpressionInfo('is:true'),
          },
        },
      ],
      labels: {
        Verified: {
          values: {'-1': 'Fails', '0': 'No score', '+1': 'Verified'},
          all: [],
        },
      },
    };
    element = await fixture<GrChangeListColumnRequirement>(
      html`<gr-change-list-column-requirement
        .change=${change}
        .labelName=${'Verified'}
      >
      </gr-change-list-column-requirement>`
    );
    assert.shadowDom.equal(
      element,
      /* HTML */
      ` <div
        class="container not-applicable"
        title="Requirement not applicable"
      ></div>`
    );
    element.compact = true;
    await element.updateComplete;
    assert.isNull(element.shadowRoot!.querySelector('.container'));
  });
});
