/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  ChangeInfo,
  isQuickLabelInfo,
  LabelNameToValuesMap,
  LabelValueToDescriptionMap,
  SubmitRequirementExpressionInfo,
  SubmitRequirementResultInfo,
  SubmitRequirementStatus,
} from '../api/rest-api';
import {
  AccountInfo,
  ApprovalInfo,
  DetailedLabelInfo,
  isDetailedLabelInfo,
  LabelInfo,
  LabelNameToInfoMap,
  VotingRangeInfo,
} from '../types/common';
import {ParsedChangeInfo} from '../types/types';
import {assertNever, hasOwnProperty, unique} from './common-util';
import {
  atomizeExpression,
  SubmitRequirementExpressionAtomStatus,
} from './submit-requirement-util';

export interface Label {
  name: string;
  value: string | null;
}

// Name of the standard Code-Review label.
export enum StandardLabels {
  CODE_REVIEW = 'Code-Review',
  CODE_OWNERS = 'Code Owners',
  PRESUBMIT_VERIFIED = 'Presubmit-Verified',
}

export enum LabelStatus {
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  RECOMMENDED = 'RECOMMENDED',
  DISLIKED = 'DISLIKED',
  NEUTRAL = 'NEUTRAL',
}

export function getMinMaxValue(labelValues: LabelValueToDescriptionMap) {
  const values = Object.keys(labelValues).map(v => Number(v));
  values.sort((a, b) => a - b);
  if (!values.length) return undefined;
  return {min: values[0], max: values[values.length - 1]};
}

export function getVotingRange(label?: LabelInfo): VotingRangeInfo | undefined {
  if (!label || !isDetailedLabelInfo(label) || !label.values) return undefined;
  return getMinMaxValue(label.values);
}

export function getVotingRangeOrDefault(label?: LabelInfo): VotingRangeInfo {
  const range = getVotingRange(label);
  return range ? range : {min: 0, max: 0};
}

/**
 * If we don't know the label config, then we still need some way to decide
 * which vote value is the most important one, so we apply the standard rule
 * of a Code-Review label, where -2 blocks. So the most negative vote is
 * regarded as representative, if its absolute value is greater than or equal
 * to the most positive vote.
 */
export function getRepresentativeValue(label?: DetailedLabelInfo): number {
  if (!label?.all) return 0;
  const allValues = label.all.map(approvalInfo => approvalInfo.value ?? 0);
  if (allValues.length === 0) return 0;
  const max = Math.max(...allValues);
  const min = Math.min(...allValues);
  return max > -min ? max : min;
}

export function getLabelStatus(label?: LabelInfo, vote?: number): LabelStatus {
  if (!label) return LabelStatus.NEUTRAL;
  if (isDetailedLabelInfo(label)) {
    const value = vote ?? getRepresentativeValue(label);
    const range = getVotingRangeOrDefault(label);
    if (value < 0) {
      return value === range.min ? LabelStatus.REJECTED : LabelStatus.DISLIKED;
    }
    if (value > 0) {
      return value === range.max
        ? LabelStatus.APPROVED
        : LabelStatus.RECOMMENDED;
    }
  } else if (isQuickLabelInfo(label)) {
    if (label.approved) return LabelStatus.APPROVED;
    if (label.rejected) return LabelStatus.REJECTED;
    if (label.disliked) return LabelStatus.DISLIKED;
    if (label.recommended) return LabelStatus.RECOMMENDED;
  }
  return LabelStatus.NEUTRAL;
}

export function hasNeutralStatus(
  label: DetailedLabelInfo,
  approvalInfo?: ApprovalInfo
) {
  if (approvalInfo?.value === undefined) return true;
  return getLabelStatus(label, approvalInfo.value) === LabelStatus.NEUTRAL;
}

export function hasApprovedVote(labelInfo: LabelInfo) {
  if (isDetailedLabelInfo(labelInfo)) {
    return getAllUniqueApprovals(labelInfo).some(
      approval =>
        getLabelStatus(labelInfo, approval.value) === LabelStatus.APPROVED
    );
  } else if (isQuickLabelInfo(labelInfo)) {
    return getLabelStatus(labelInfo) === LabelStatus.APPROVED;
  } else {
    return false;
  }
}

export function hasRejectedVote(labelInfo: LabelInfo) {
  if (isDetailedLabelInfo(labelInfo)) {
    return getAllUniqueApprovals(labelInfo).some(
      approval =>
        getLabelStatus(labelInfo, approval.value) === LabelStatus.REJECTED
    );
  } else if (isQuickLabelInfo(labelInfo)) {
    return getLabelStatus(labelInfo) === LabelStatus.REJECTED;
  } else {
    return false;
  }
}

export function classForLabelStatus(status: LabelStatus) {
  switch (status) {
    case LabelStatus.APPROVED:
      return 'max';
    case LabelStatus.RECOMMENDED:
      return 'positive';
    case LabelStatus.DISLIKED:
      return 'negative';
    case LabelStatus.REJECTED:
      return 'min';
    case LabelStatus.NEUTRAL:
      return 'neutral';
    default:
      assertNever(status, `Unsupported status: ${status}`);
  }
}

/**
 * Returns string representation of QuickLabelInfo value or ApprovalInfo value
 */
export function valueString(value?: number): string {
  if (!value) return ' 0';
  let s = `${value}`;
  if (value > 0) s = `+${s}`;
  return s;
}

export function getMaxAccounts(label?: LabelInfo): ApprovalInfo[] {
  if (!label || !isDetailedLabelInfo(label) || !label.all) return [];
  const votingRange = getVotingRangeOrDefault(label);
  return label.all.filter(account => account.value === votingRange.max);
}

export function getApprovalInfo(
  label: DetailedLabelInfo,
  account: AccountInfo
): ApprovalInfo | undefined {
  return label.all?.filter(x => x._account_id === account._account_id)[0];
}

export function hasVoted(label: LabelInfo, account: AccountInfo) {
  if (isDetailedLabelInfo(label)) {
    return !hasNeutralStatus(label, getApprovalInfo(label, account));
  } else if (isQuickLabelInfo(label)) {
    return (
      label.approved?._account_id === account._account_id ||
      label.rejected?._account_id === account._account_id
    );
  }
  return false;
}

// This method is checking labels.all from change detail,
// that shows only permitted voting for reviewers or CC.
// It doesn't have permitted votes for owner. You
// can see permitted labels for logged in user in change.permitted_labels
export function canReviewerVote(
  label: DetailedLabelInfo,
  account: AccountInfo
) {
  const approvalInfo = getApprovalInfo(label, account);
  if (!approvalInfo) return false;
  if (approvalInfo.permitted_voting_range) {
    return approvalInfo.permitted_voting_range.max > 0;
  }
  // If value present, user can vote on the label.
  return approvalInfo.value !== undefined;
}

export function getAllUniqueApprovals(labelInfo?: LabelInfo) {
  if (!labelInfo || !isDetailedLabelInfo(labelInfo)) return [];
  const uniqueApprovals = (labelInfo.all ?? [])
    .filter(
      (approvalInfo, index, array) =>
        index === array.findIndex(other => other.value === approvalInfo.value)
    )
    .sort((a, b) => -(a.value ?? 0) + (b.value ?? 0));
  return uniqueApprovals;
}

export function hasVotes(labelInfo: LabelInfo): boolean {
  if (isDetailedLabelInfo(labelInfo)) {
    return (labelInfo.all ?? []).some(
      approval => !hasNeutralStatus(labelInfo, approval)
    );
  }
  if (isQuickLabelInfo(labelInfo)) {
    return (
      !!labelInfo.rejected ||
      !!labelInfo.approved ||
      !!labelInfo.recommended ||
      !!labelInfo.disliked
    );
  }
  return false;
}

export function isAiVote(approvalInfo?: ApprovalInfo): boolean {
  return !!approvalInfo?.is_ai;
}

export function hasOnlyAiVotes(
  labelInfo?: LabelInfo,
  approvalInfo?: ApprovalInfo
): boolean {
  if (
    !labelInfo ||
    !isDetailedLabelInfo(labelInfo) ||
    !approvalInfo ||
    !isAiVote(approvalInfo) ||
    hasNeutralStatus(labelInfo, approvalInfo)
  ) {
    return false;
  }
  const sameValueApprovals = (labelInfo.all ?? []).filter(
    other => other.value === approvalInfo.value
  );
  return sameValueApprovals.length > 0 && sameValueApprovals.every(isAiVote);
}

export function labelCompare(labelName1: string, labelName2: string) {
  if (
    labelName1 === StandardLabels.CODE_REVIEW &&
    labelName2 === StandardLabels.CODE_REVIEW
  )
    return 0;
  if (labelName1 === StandardLabels.CODE_REVIEW) return -1;
  if (labelName2 === StandardLabels.CODE_REVIEW) return 1;

  return labelName1.localeCompare(labelName2);
}

export function getCodeReviewLabel(
  labels: LabelNameToInfoMap
): LabelInfo | undefined {
  for (const label of Object.keys(labels)) {
    if (label === StandardLabels.CODE_REVIEW) {
      return labels[label];
    }
  }
  return;
}

export function extractLabelsWithCountFrom(expression: string) {
  const pattern = new RegExp(
    'label[0-9]*:([\\w-]+)[^,]*,count>?=?([0-9])',
    'g'
  );
  const labels = [];
  let match;
  while ((match = pattern.exec(expression)) !== null) {
    if (match[2] && !isNaN(Number(match[2]))) {
      labels.push({label: match[1], count: Number(match[2])});
    }
  }
  return labels;
}

function extractLabelsFrom(expression: string) {
  const pattern = new RegExp('label[0-9]*:([\\w-]+)', 'g');
  const labels = [];
  let match;
  while ((match = pattern.exec(expression)) !== null) {
    labels.push(match[1]);
  }
  return labels;
}

export interface ExtractLabelsOptions {
  extractFromSubmittability: boolean;
  extractFromOverride: boolean | 'onlyIfOverridden';
}

export function extractAssociatedLabels(
  requirement: SubmitRequirementResultInfo,
  options: ExtractLabelsOptions = {
    extractFromSubmittability: true,
    extractFromOverride: true,
  }
): string[] {
  let labels: string[] = [];
  if (
    requirement.submittability_expression_result &&
    options.extractFromSubmittability
  ) {
    labels = labels.concat(
      extractLabelsFrom(requirement.submittability_expression_result.expression)
    );
  }
  const overridden = !!requirement.override_expression_result?.fulfilled;
  const extractFromOverride =
    options.extractFromOverride === true ||
    (overridden && options.extractFromOverride === 'onlyIfOverridden');
  if (requirement.override_expression_result && extractFromOverride) {
    labels = labels.concat(
      extractLabelsFrom(requirement.override_expression_result.expression)
    );
  }
  return labels.filter(unique);
}

export interface SubmitRequirementsIcon {
  // The material icon name.
  icon: string;
  // Whether the gr-icon need to be filled.
  filled?: boolean;
}

export function iconForRequirement(
  requirement: SubmitRequirementResultInfo
): SubmitRequirementsIcon {
  if (isBlockingCondition(requirement)) {
    return {icon: 'cancel', filled: true};
  }
  return iconForStatus(requirement.status);
}

export function iconForStatus(
  status: SubmitRequirementStatus
): SubmitRequirementsIcon {
  switch (status) {
    case SubmitRequirementStatus.SATISFIED:
      return {icon: 'check_circle', filled: true};
    case SubmitRequirementStatus.UNSATISFIED:
      return {icon: 'block'};
    case SubmitRequirementStatus.OVERRIDDEN:
      return {icon: 'published_with_changes'};
    case SubmitRequirementStatus.NOT_APPLICABLE:
      return {icon: 'info', filled: true};
    case SubmitRequirementStatus.ERROR:
      return {icon: 'error', filled: true};
    case SubmitRequirementStatus.FORCED:
      return {icon: 'check_circle', filled: true};
    case SubmitRequirementStatus.TIMEOUT:
      return {icon: 'block'};
    default:
      assertNever(status, `Unsupported status: ${status}`);
  }
}

/**
 * Show only applicable.
 */
export function getRequirements(change?: ParsedChangeInfo | ChangeInfo) {
  return getApplicableRequirements(change?.submit_requirements);
}

/**
 * Get applicable requirements.
 */
export function getApplicableRequirements(
  requirements?: SubmitRequirementResultInfo[]
) {
  return (requirements ?? []).filter(
    req => req.status !== SubmitRequirementStatus.NOT_APPLICABLE
  );
}

// Gerrit is overriding order for standard requirements on change view.
// Other requirements are ordered as defined in project configuration.
export const PRIORITY_REQUIREMENTS_ORDER: string[] = [
  StandardLabels.CODE_REVIEW,
  StandardLabels.CODE_OWNERS,
  StandardLabels.PRESUBMIT_VERIFIED,
];
export function orderSubmitRequirements(
  requirements: SubmitRequirementResultInfo[]
) {
  let priorityRequirementList: SubmitRequirementResultInfo[] = [];
  for (const label of PRIORITY_REQUIREMENTS_ORDER) {
    const priorityRequirement = requirements.filter(r => r.name === label);
    priorityRequirementList =
      priorityRequirementList.concat(priorityRequirement);
  }
  const nonPriorityRequirements = requirements.filter(
    r => !PRIORITY_REQUIREMENTS_ORDER.includes(r.name)
  );
  return priorityRequirementList.concat(nonPriorityRequirements);
}

export function orderSubmitRequirementNames(names: string[]) {
  const result = PRIORITY_REQUIREMENTS_ORDER.filter(label =>
    names.includes(label)
  );
  const nonPriorityRequirements = names
    .filter(name => !PRIORITY_REQUIREMENTS_ORDER.includes(name))
    .sort();
  return result.concat(nonPriorityRequirements);
}

function getStringLabelValue(
  labels: LabelNameToInfoMap,
  labelName: string,
  numberValue?: number
): string {
  const detailedInfo = labels[labelName] as DetailedLabelInfo;
  if (detailedInfo.values) {
    for (const labelValue of Object.keys(detailedInfo.values)) {
      if (Number(labelValue) === numberValue) {
        return labelValue;
      }
    }
  }
  // TODO: This code is sometimes executed with numberValue taking the
  // values 0 and undefined.
  // For now it is unclear how this is happening, ideally this code should
  // never be executed.
  return `${numberValue}`;
}

export function getDefaultValue(
  labels?: LabelNameToInfoMap,
  labelName?: string
) {
  if (!labelName || !labels?.[labelName]) return undefined;
  const labelInfo = labels[labelName] as DetailedLabelInfo;
  return labelInfo.default_value;
}

export function getVoteForAccount(
  labelName: string,
  account?: AccountInfo,
  change?: ParsedChangeInfo | ChangeInfo
): string | null {
  const labels = change?.labels;
  if (!account || !labels) return null;
  const votes = labels[labelName] as DetailedLabelInfo;
  if (!votes.all?.length) return null;
  for (let i = 0; i < votes.all.length; i++) {
    if (votes.all[i]._account_id === account._account_id) {
      return getStringLabelValue(labels, labelName, votes.all[i].value);
    }
  }
  return null;
}

export function computeOrderedLabelValues(
  permittedLabels?: LabelNameToValuesMap
) {
  if (!permittedLabels) return [];
  const labels = Object.keys(permittedLabels);
  const values: Set<number> = new Set();
  for (const label of labels) {
    for (const value of permittedLabels[label]) {
      values.add(Number(value));
    }
  }

  return Array.from(values.values()).sort((a, b) => a - b);
}

export function mergeLabelInfoMaps(
  a?: LabelNameToInfoMap,
  b?: LabelNameToInfoMap
): LabelNameToInfoMap {
  if (!a || !b) return {};
  const mergedMap: LabelNameToInfoMap = {};
  for (const key of Object.keys(a)) {
    if (!hasOwnProperty(b, key)) continue;
    mergedMap[key] = a[key];
  }
  return mergedMap;
}

export function mergeLabelMaps(
  a?: LabelNameToValuesMap,
  b?: LabelNameToValuesMap
): LabelNameToValuesMap {
  if (!a || !b) return {};
  const mergedMap: LabelNameToValuesMap = {};
  for (const key of Object.keys(a)) {
    if (!hasOwnProperty(b, key)) continue;
    mergedMap[key] = mergeLabelValues(a[key], b[key]);
  }
  return mergedMap;
}

export function mergeLabelValues(a: string[], b: string[]) {
  return a.filter(value => b.includes(value));
}

export function computeLabels(
  account?: AccountInfo,
  change?: ParsedChangeInfo | ChangeInfo
): Label[] {
  if (!account) return [];
  const labelsObj = change?.labels;
  if (!labelsObj) return [];
  return Object.keys(labelsObj)
    .sort(labelCompare)
    .map(key => {
      return {
        name: key,
        value: getVoteForAccount(key, account, change),
      };
    });
}

/** Names of applicable requirements and trigger votes shown in a change list. */
export function getChangeListLabels(change?: ParsedChangeInfo | ChangeInfo) {
  return [
    ...getRequirements(change).map(requirement => requirement.name),
    ...getTriggerVotes(change),
  ].filter(unique);
}

export function getTriggerVotes(change?: ParsedChangeInfo | ChangeInfo) {
  const allLabels = Object.keys(change?.labels ?? {});
  // Normally there is utility method getRequirements, which filter out
  // not_applicable requirements. In this case we don't want to filter out them,
  // because trigger votes are labels not associated with any requirement.
  // Also include each submit requirement's name so labels whose inherited
  // requirement was disabled (e.g. applicableIf=is:false, submittableIf=is:true)
  // are not misclassified as trigger votes.
  const submitReqs = change?.submit_requirements ?? [];
  const labelAssociatedWithSubmitReqs = submitReqs
    .flatMap(req => [req.name, ...extractAssociatedLabels(req)])
    .filter(unique);
  return allLabels.filter(
    label => !labelAssociatedWithSubmitReqs.includes(label)
  );
}

export function getApplicableLabels(change?: ParsedChangeInfo | ChangeInfo) {
  const submitReqs = change?.submit_requirements ?? [];
  const notApplicableLabels = submitReqs
    .filter(sr => sr.status === SubmitRequirementStatus.NOT_APPLICABLE)
    .flatMap(req => extractAssociatedLabels(req))
    .filter(unique);

  const applicableLabels = submitReqs
    .filter(sr => sr.status !== SubmitRequirementStatus.NOT_APPLICABLE)
    .flatMap(req => extractAssociatedLabels(req))
    .filter(unique);

  const onlyInNotApplicableLabels = notApplicableLabels.filter(
    label => !applicableLabels.includes(label)
  );

  return applicableLabels.filter(
    label => !onlyInNotApplicableLabels.includes(label)
  );
}

/**
 * Returns true if the requirement is unsatisfied because something is present
 * that must be absent, e.g. a veto vote (`-label:Code-Review=MIN`) or a
 * forbidden commit subject (`-subject:WIP`), and the expression cannot become
 * satisfied while those blocking atoms remain true.
 */
export function isBlockingCondition(
  requirement: SubmitRequirementResultInfo
): boolean {
  if (requirement.status !== SubmitRequirementStatus.UNSATISFIED) return false;
  return isBlockedByNegatedAtom(requirement.submittability_expression_result);
}

type ExprToken =
  | {type: 'or' | 'and' | 'not' | 'lparen' | 'rparen'}
  | {type: 'atom'; hasUnaryMinus: boolean; isPassing: boolean};

function tokenizeExpression(
  expression: SubmitRequirementExpressionInfo
): ExprToken[] {
  const tokens: ExprToken[] = [];
  for (const part of atomizeExpression(expression)) {
    if (part.isAtom) {
      tokens.push({
        type: 'atom',
        hasUnaryMinus: part.value.startsWith('-'),
        isPassing:
          part.atomStatus === SubmitRequirementExpressionAtomStatus.PASSING,
      });
      continue;
    }
    const matches =
      part.value.match(
        /[^\s()"]*"(?:\\.|[^"\\])*"|[^\s(){]*\{(?:\\.|[^}\\])*\}|[()]|-(?=\s*\()|[^\s()]+/g
      ) ?? [];
    for (const raw of matches) {
      if (raw === '(') {
        tokens.push({type: 'lparen'});
      } else if (raw === ')') {
        tokens.push({type: 'rparen'});
      } else if (raw === 'OR' || raw === 'or') {
        tokens.push({type: 'or'});
      } else if (raw === 'AND' || raw === 'and') {
        tokens.push({type: 'and'});
      } else if (raw === 'NOT' || raw === 'not' || raw === '-') {
        tokens.push({type: 'not'});
      } else {
        // Unevaluated/unmatched atom: treat as non-blocking.
        tokens.push({type: 'atom', hasUnaryMinus: false, isPassing: false});
      }
    }
  }
  return tokens;
}

/**
 * Evaluates the boolean structure of `expression` (matching Gerrit's Query.g:
 * OR < explicit/implicit AND < NOT/- < parentheses) while pinning currently
 * failing negated atoms to false and assuming all other atoms can become true.
 * Returns true iff the expression still evaluates to false.
 */
function isBlockedByNegatedAtom(
  expression: SubmitRequirementExpressionInfo
): boolean {
  if (!expression.passing_atoms?.length) return false;
  const tokens = tokenizeExpression(expression);
  if (!tokens.length) return false;

  let pos = 0;
  let invalid = false;

  const parseOr = (negated: boolean): boolean => {
    let acc = parseAnd(negated);
    while (pos < tokens.length && tokens[pos].type === 'or') {
      pos++;
      const rhs = parseAnd(negated);
      acc = negated ? acc && rhs : acc || rhs;
    }
    return acc;
  };

  const parseAnd = (negated: boolean): boolean => {
    let acc = parseNot(negated);
    while (
      pos < tokens.length &&
      tokens[pos].type !== 'or' &&
      tokens[pos].type !== 'rparen'
    ) {
      if (tokens[pos].type === 'and') pos++;
      const rhs = parseNot(negated);
      acc = negated ? acc || rhs : acc && rhs;
    }
    return acc;
  };

  const parseNot = (negated: boolean): boolean => {
    if (pos < tokens.length && tokens[pos].type === 'not') {
      pos++;
      return parseNot(!negated);
    }
    return parseBase(negated);
  };

  const parseBase = (negated: boolean): boolean => {
    if (pos >= tokens.length) {
      invalid = true;
      return true;
    }
    const tok = tokens[pos++];
    if (tok.type === 'lparen') {
      const val = parseOr(negated);
      if (pos < tokens.length && tokens[pos].type === 'rparen') {
        pos++;
      } else {
        invalid = true;
      }
      return val;
    }
    if (tok.type === 'atom') {
      const isNegatedLeaf = negated !== tok.hasUnaryMinus;
      const isCurrentlySatisfied = tok.isPassing !== negated;
      return !(isNegatedLeaf && !isCurrentlySatisfied);
    }
    invalid = true;
    return true;
  };

  const canBeSatisfied = parseOr(false);
  if (invalid || pos !== tokens.length) return false;
  return !canBeSatisfied;
}

const LABEL_PREFIX_INVALID_PROLOG = 'Invalid-Prolog-Rules-Label-Name--';
const MAX_SHORTCUT_CHARS = 5;

export function computeLabelShortcut(labelName: string) {
  if (labelName.startsWith(LABEL_PREFIX_INVALID_PROLOG)) {
    labelName = labelName.slice(LABEL_PREFIX_INVALID_PROLOG.length);
  }
  // Compute label shortcut by splitting token by - and capitalizing first
  // letter of each token.
  return labelName
    .split('-')
    .reduce((previousValue, currentValue) => {
      if (!currentValue) {
        return previousValue;
      }
      return previousValue + currentValue[0].toUpperCase();
    }, '')
    .slice(0, MAX_SHORTCUT_CHARS);
}
