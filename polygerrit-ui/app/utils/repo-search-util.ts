/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {RepoState} from '../constants/constants';

export enum RepoSearchErrorCode {
  UNSUPPORTED_HIDDEN_FILTER = 'UNSUPPORTED_HIDDEN_FILTER',
  MISSING_FILTER_VALUE = 'MISSING_FILTER_VALUE',
  MISSING_REGEX = 'MISSING_REGEX',
  MIXED_REGEX_QUERY = 'MIXED_REGEX_QUERY',
}

export class RepoSearchError extends Error {
  constructor(readonly code: RepoSearchErrorCode) {
    super(code);
  }
}

// Query.g recognizes lowercase field names and supports both quoted and
// braced phrases. Skip phrases when looking for state predicates.
const phrase = /"(?:\\[\s\S]|[^"\\])*"|\{(?:\\[\s\S]|[^{}\\])*\}/;
const statePredicate = new RegExp(
  `(?:^|[\\s(])(-?state)\\s*:\\s*(${phrase.source}|[^\\s()]+)?|${phrase.source}`,
  'g'
);

function decodePhrase(value: string): string {
  if (!value.startsWith('"') && !value.startsWith('{')) {
    return value;
  }
  return value.slice(1, -1).replace(/\\([\s\S])/g, (_, char: string) => {
    switch (char) {
      case 't':
        return '\t';
      case 'n':
        return '\n';
      case 'r':
        return '\r';
      default:
        return char;
    }
  });
}

function statePredicates(query: string): RegExpMatchArray[] {
  if (query.trimStart().startsWith('^')) return [];
  return [...query.matchAll(statePredicate)].filter(
    match => match[1] !== undefined
  );
}

export function hasStatePredicate(query: string): boolean {
  return statePredicates(query).length > 0;
}

type NativeFilter = {parameter: 'm' | 'p' | 'r'; value: string};

// Only translate the simple native filters supported by List Projects. The
// indexed query language is validated by Gerrit, not by this helper.
function hiddenFilter(query: string): NativeFilter {
  const match = /^([a-z_-]+)\s*:\s*([\s\S]*)$/.exec(query);
  if (!match) {
    if (
      query.includes(':') ||
      /(?:^|\s)(?:AND|and|OR|or|NOT|not)(?:\s|$)/.test(query)
    ) {
      throw new RepoSearchError(RepoSearchErrorCode.UNSUPPORTED_HIDDEN_FILTER);
    }
    return {parameter: 'm', value: query};
  }
  const [, operator, term] = match;
  if (operator !== 'prefix' && operator !== 'substring') {
    throw new RepoSearchError(RepoSearchErrorCode.UNSUPPORTED_HIDDEN_FILTER);
  }
  if (term && !new RegExp(`^(?:${phrase.source}|[^\\s(){}"]+)$`).test(term)) {
    throw new RepoSearchError(RepoSearchErrorCode.UNSUPPORTED_HIDDEN_FILTER);
  }
  const value = decodePhrase(term);
  if (!value.trim()) {
    throw new RepoSearchError(RepoSearchErrorCode.MISSING_FILTER_VALUE);
  }
  return {parameter: operator === 'prefix' ? 'p' : 'm', value};
}

/**
 * Build the search-specific URL parameters for the redesigned repository list.
 * A leading ^ selects the native regex option, like group search. Use the
 * status selector with regexes, not indexed query clauses.
 */
export function getRepoSearchParams(
  filter: string,
  status: RepoState | null
): [boolean, string] {
  let query = filter.trim();
  const native = (
    parameter: NativeFilter['parameter'],
    value: string
  ): [boolean, string] => [
    false,
    `&d=&${parameter}=${encodeURIComponent(value)}${
      status ? `&state=${status}` : ''
    }`,
  ];
  const indexed = (value: string): [boolean, string] => [
    true,
    `&query=${encodeURIComponent(value)}`,
  ];

  if (query.startsWith('^')) {
    const pattern = query.slice(1);
    if (!pattern.trim()) {
      throw new RepoSearchError(RepoSearchErrorCode.MISSING_REGEX);
    }
    if (/(?:^|[^\\])\s+-?[a-z_-]+\s*:/.test(pattern)) {
      throw new RepoSearchError(RepoSearchErrorCode.MIXED_REGEX_QUERY);
    }
    return native('r', query);
  }
  if (/(?:^|\s)\^\S/.test(query) && hasStatePredicate(query)) {
    throw new RepoSearchError(RepoSearchErrorCode.MIXED_REGEX_QUERY);
  }

  const states = statePredicates(query);
  const hidden = states.find(
    match => decodePhrase(match[2] ?? '').toLowerCase() === 'hidden'
  );
  if (hidden) {
    // Hidden projects are not indexed. A single, positive hidden predicate
    // can be combined with at most one native name filter.
    const before = query.slice(0, hidden.index).trim();
    const after = query.slice((hidden.index ?? 0) + hidden[0].length).trim();
    if (states.length !== 1 || hidden[1] !== 'state' || (before && after)) {
      throw new RepoSearchError(RepoSearchErrorCode.UNSUPPORTED_HIDDEN_FILTER);
    }
    status = RepoState.HIDDEN;
    query = before
      ? before.replace(/\s+(?:AND|and)$/, '')
      : after.replace(/^(?:AND|and)\s+/, '');
    if (
      /^(?:OR|or|AND|and|NOT|not)(?:\s|$)|(?:\s|^)(?:OR|or|AND|and|NOT|not)$/.test(
        query
      ) ||
      query.startsWith('-')
    ) {
      throw new RepoSearchError(RepoSearchErrorCode.UNSUPPORTED_HIDDEN_FILTER);
    }
    const simpleValue = new RegExp(`^(?:${phrase.source}|[^\\s(){}"]*)$`);
    if (
      simpleValue.test(query) &&
      (new RegExp(`^(?:${phrase.source})$`).test(query) || !query.includes(':'))
    ) {
      return native('m', decodePhrase(query));
    }
    if (!query.includes(':')) {
      throw new RepoSearchError(RepoSearchErrorCode.UNSUPPORTED_HIDDEN_FILTER);
    }
  } else if (states.length) {
    // Any explicit state predicate (including negations and disjunctions)
    // takes precedence over the dropdown. Gerrit validates the query.
    return indexed(query);
  }
  if (status === RepoState.HIDDEN) {
    const {parameter, value} = hiddenFilter(query);
    return native(parameter, value);
  }
  if (!query.includes(':')) return native('m', query);

  if (status === RepoState.ACTIVE) query = `(${query}) state:active`;
  if (status === RepoState.READ_ONLY) query = `(${query}) state:read-only`;
  return indexed(query);
}
