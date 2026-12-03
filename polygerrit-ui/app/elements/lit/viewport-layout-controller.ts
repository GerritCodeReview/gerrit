/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {LitElement, ReactiveController} from 'lit';

const layoutQueries = {
  'desktop-layout': 'screen and (width > 53em)',
  'compact-desktop-layout': 'screen and (53em < width <= 70em)',
  'narrow-layout': 'screen and (max-width: 24em)',
  'very-narrow-layout': 'screen and (max-width: 20em)',
};

type LayoutAttribute = keyof typeof layoutQueries;

interface LayoutQuery {
  attribute: LayoutAttribute;
  query: MediaQueryList;
  onChange: (event: MediaQueryListEvent) => void;
}

const hosts = new Set<LitElement>();
let queries: LayoutQuery[] = [];

function updateLayout(event: MediaQueryListEvent, attribute: LayoutAttribute) {
  for (const host of hosts) {
    host.toggleAttribute(attribute, event.matches);
  }
}

/**
 * Share one set of viewport media queries across the application.
 * gr-app-element exposes the layout at the app root. Components that need
 * shadow-DOM CSS selectors mirror the same state on their host, without
 * running their own media queries or depending on :host-context().
 */
export function observeViewportLayout(host: LitElement): () => void {
  if (!hosts.size) {
    queries = (Object.keys(layoutQueries) as LayoutAttribute[]).map(
      attribute => {
        const query = window.matchMedia(layoutQueries[attribute]);
        const onChange = (event: MediaQueryListEvent) =>
          updateLayout(event, attribute);
        query.addEventListener('change', onChange);
        return {attribute, query, onChange};
      }
    );
  }
  hosts.add(host);
  for (const {attribute, query} of queries) {
    host.toggleAttribute(attribute, query.matches);
  }

  return () => {
    if (!hosts.delete(host)) return;
    for (const {attribute} of queries) host.removeAttribute(attribute);
    if (hosts.size) return;
    for (const {query, onChange} of queries) {
      query.removeEventListener('change', onChange);
    }
    queries = [];
  };
}

export class ViewportLayoutController implements ReactiveController {
  private stopObserving?: () => void;

  constructor(private readonly host: LitElement) {
    host.addController(this);
  }

  hostConnected() {
    this.stopObserving = observeViewportLayout(this.host);
  }

  hostDisconnected() {
    this.stopObserving?.();
    this.stopObserving = undefined;
  }
}
