/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../gr-cursor-manager/gr-cursor-manager';
import '../gr-icon/gr-icon';
import '../gr-avatar/gr-avatar';
import {AutocompleteSuggestion} from '../../../utils/autocomplete-util';
import '../../../styles/shared-styles';
import {GrCursorManager} from '../gr-cursor-manager/gr-cursor-manager';
import {fire} from '../../../utils/event-util';
import {Key} from '../../../utils/dom-util';
import {FitController} from '../../lit/fit-controller';
import {html, LitElement, PropertyValues} from 'lit';
import {customElement, property, query} from 'lit/decorators.js';
import {when} from 'lit/directives/when.js';
import {repeat} from 'lit/directives/repeat.js';
import {sharedStyles} from '../../../styles/shared-styles';
import {ShortcutController} from '../../lit/shortcut-controller';
import {autocompleteDropdownStyles} from './gr-autocomplete-dropdown-styles';

declare global {
  interface HTMLElementTagNameMap {
    'gr-autocomplete-dropdown': GrAutocompleteDropdown;
  }
  interface HTMLElementEventMap {
    'dropdown-closed': CustomEvent<{}>;
  }
}

export interface Item extends AutocompleteSuggestion {
  dataValue?: string;
}

export interface ItemSelectedEventDetail {
  trigger: string;
  selected: HTMLElement | null;
}

export enum AutocompleteQueryStatusType {
  LOADING = 'loading',
  ERROR = 'error',
  EMPTY = 'empty',
}

export interface AutocompleteQueryStatus {
  type: AutocompleteQueryStatusType;
  message: string;
}

@customElement('gr-autocomplete-dropdown')
export class GrAutocompleteDropdown extends LitElement {
  /**
   * Fired when the dropdown is closed.
   *
   * @event dropdown-closed
   */

  /**
   * Fired when item is selected.
   *
   * @event item-selected
   */

  @property({type: Number})
  index: number | null = null;

  @property({type: Boolean, reflect: true, attribute: 'is-hidden'})
  isHidden = true;

  /** If specified a single non-interactable line is shown instead of
   * suggestions.
   */
  @property({type: Object})
  queryStatus?: AutocompleteQueryStatus;

  /** Floating suggestions anchored to the autocomplete field. */
  @property({type: Boolean, attribute: 'floating-layout', reflect: true})
  floatingLayout = false;

  @property({type: String})
  suggestionIcon = '';

  @property({type: String})
  filterText = '';

  @property({type: Number})
  verticalOffset = 0;

  @property({type: Number})
  horizontalOffset = 0;

  @property({type: Array})
  suggestions: Item[] = [];

  @query('#suggestions') suggestionsDiv?: HTMLDivElement;

  private readonly shortcuts = new ShortcutController(this);

  // visible for testing
  cursor = new GrCursorManager();

  // visible for testing
  fitController = new FitController(this);

  private floatingListeners?: AbortController;

  private floatingResizeObserver?: ResizeObserver;

  static override get styles() {
    return [sharedStyles, autocompleteDropdownStyles];
  }

  private isSuggestionListInteractible() {
    return !this.isHidden && !this.queryStatus;
  }

  constructor() {
    super();
    this.cursor.cursorTargetClass = 'selected';
    this.cursor.focusOnMove = true;
    this.shortcuts.addLocal({key: Key.UP, allowRepeat: true}, () =>
      this.cursorUp()
    );
    this.shortcuts.addLocal({key: Key.DOWN, allowRepeat: true}, () =>
      this.cursorDown()
    );
    this.shortcuts.addLocal({key: Key.ENTER}, () => this.handleEnter());
    this.shortcuts.addLocal({key: Key.ESC}, () => this.handleEscape());
    this.shortcuts.addLocal({key: Key.TAB}, () => this.handleTab());
  }

  override disconnectedCallback() {
    this.cursor.unsetCursor();
    this.cleanUpGlobalEventListeners();
    this.cleanUpFloatingListeners();
    super.disconnectedCallback();
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('index')) {
      this.setIndex();
    }
  }

  override updated(changedProperties: PropertyValues) {
    if (
      changedProperties.has('suggestions') ||
      changedProperties.has('isHidden') ||
      changedProperties.has('queryStatus') ||
      changedProperties.has('floatingLayout')
    ) {
      if (this.floatingLayout) {
        this.cleanUpGlobalEventListeners();
        this.fitController.resetStyles();
      } else {
        this.cleanUpFloatingListeners();
      }
      if (!this.isHidden) {
        this.computeCursorStopsAndRefit();
        if (this.floatingLayout) {
          this.setUpFloatingListeners();
        } else {
          this.setUpGlobalEventListeners();
        }
      } else {
        this.cleanUpGlobalEventListeners();
        this.cleanUpFloatingListeners();
      }
    }
  }

  private setUpGlobalEventListeners() {
    const passiveOptions: AddEventListenerOptions = {passive: true};

    window.addEventListener('resize', this.onWindowResize, passiveOptions);
    window.addEventListener('scroll', this.onWindowResize, passiveOptions);
  }

  private cleanUpGlobalEventListeners() {
    const passiveOptions: AddEventListenerOptions = {passive: true};

    window.removeEventListener('resize', this.onWindowResize, passiveOptions);
    window.removeEventListener('scroll', this.onWindowResize, passiveOptions);
  }

  private readonly onWindowResize = () => {
    this.fitController?.refit();
  };

  private setUpFloatingListeners() {
    if (this.floatingListeners || !this.isConnected) return;
    const controller = new AbortController();
    this.floatingListeners = controller;
    const options = {passive: true, signal: controller.signal};
    window.addEventListener('resize', this.refitFloatingDropdown, options);
    window.addEventListener('scroll', this.refitFloatingDropdown, {
      ...options,
      capture: true,
    });
    window.visualViewport?.addEventListener(
      'resize',
      this.refitFloatingDropdown,
      options
    );
    window.visualViewport?.addEventListener(
      'scroll',
      this.refitFloatingDropdown,
      options
    );

    // Scroll events inside shadow roots are not composed. Follow the
    // rendered ancestor chain (including slots) to track dialog scrolling.
    let ancestor: Node | null = this.assignedSlot ?? this.parentNode;
    while (ancestor) {
      if (ancestor instanceof ShadowRoot) {
        ancestor.addEventListener('scroll', this.refitFloatingDropdown, {
          ...options,
          capture: true,
        });
        ancestor = ancestor.host;
      } else {
        ancestor =
          (ancestor instanceof Element ? ancestor.assignedSlot : null) ??
          ancestor.parentNode;
      }
    }
    this.floatingResizeObserver = new ResizeObserver(() =>
      this.refitFloatingDropdown()
    );
    this.floatingResizeObserver.observe(this.fitController.getPositionTarget());
  }

  private cleanUpFloatingListeners() {
    if (!this.floatingListeners) return;
    this.floatingListeners.abort();
    this.floatingListeners = undefined;
    this.floatingResizeObserver?.disconnect();
    this.floatingResizeObserver = undefined;
    for (const property of [
      'top',
      'left',
      'width',
      'available-height',
      'visibility',
    ]) {
      this.style.removeProperty(`--floating-suggestions-${property}`);
    }
  }

  // Only the opt-in popup is aligned to the complete field, rather than
  // using the legacy verticalOffset. Keep its sizing separate from FitController.
  private readonly refitFloatingDropdown = (event?: Event) => {
    if (
      !this.isConnected ||
      this.isHidden ||
      !this.floatingLayout ||
      event?.target === this
    ) {
      return;
    }
    const anchor = this.fitController
      .getPositionTarget()
      .getBoundingClientRect();
    const viewport = window.visualViewport;
    const margin = 8;
    const gap = 5;
    const left = (viewport?.offsetLeft ?? 0) + margin;
    const top = (viewport?.offsetTop ?? 0) + margin;
    const right = left + (viewport?.width ?? window.innerWidth) - 2 * margin;
    const bottom = top + (viewport?.height ?? window.innerHeight) - 2 * margin;
    const visible =
      anchor.width > 0 &&
      anchor.height > 0 &&
      anchor.bottom > top &&
      anchor.top < bottom &&
      anchor.right > left &&
      anchor.left < right;
    this.style.setProperty(
      '--floating-suggestions-visibility',
      visible ? 'visible' : 'hidden'
    );
    if (!visible) return;

    const width = Math.max(0, Math.min(anchor.width, right - left));
    this.style.setProperty('--floating-suggestions-width', `${width}px`);
    this.style.setProperty(
      '--floating-suggestions-left',
      `${Math.max(left, Math.min(anchor.left, right - width))}px`
    );

    // Measure the desired height before applying the available space. Prefer
    // opening below when there is room for a useful list. The taller maximum
    // should not make a centered dialog flip its popup to the other side.
    const scrollTop = this.scrollTop;
    this.style.removeProperty('--floating-suggestions-available-height');
    const preferredHeight = this.getBoundingClientRect().height;
    const spaceBelow = Math.max(0, bottom - anchor.bottom - gap);
    const spaceAbove = Math.max(0, anchor.top - gap - top);
    const above =
      Math.min(preferredHeight, 216) > spaceBelow && spaceAbove > spaceBelow;
    const availableHeight = above ? spaceAbove : spaceBelow;
    this.style.setProperty(
      '--floating-suggestions-available-height',
      `${availableHeight}px`
    );
    const height = this.getBoundingClientRect().height;
    this.style.setProperty(
      '--floating-suggestions-top',
      `${above ? anchor.top - gap - height : anchor.bottom + gap}px`
    );
    this.scrollTop = scrollTop;
  };

  private renderStatus() {
    return html`
      <li
        tabindex="-1"
        aria-label="autocomplete query status"
        class="query-status ${this.queryStatus?.type}"
      >
        <span>${this.queryStatus?.message}</span>
        <span class="label"
          >${this.queryStatus?.type === AutocompleteQueryStatusType.ERROR
            ? 'ERROR'
            : ''}</span
        >
      </li>
    `;
  }

  private renderSuggestionName(text = '') {
    const match = this.filterText
      ? text.toLowerCase().indexOf(this.filterText.toLowerCase())
      : -1;
    if (match < 0) return text;
    const end = match + this.filterText.length;
    return html`${text.slice(0, match)}<mark>${text.slice(
      match,
      end
    )}</mark>${text.slice(end)}`;
  }

  private renderFloatingSuggestion(item: Item) {
    if (item.account) {
      return html`
        <gr-avatar
          generate-avatar
          .account=${item.account}
          .imageSize=${32}
          aria-hidden="true"
        ></gr-avatar>
        <span class="suggestionName accountSuggestion">
          <span
            >${this.renderSuggestionName(item.displayText ?? item.text)}</span
          >
          ${when(
            item.detail,
            () =>
              html`<span class="suggestionDetail"
                >${this.renderSuggestionName(item.detail)}</span
              >`
          )}
        </span>
      `;
    }
    return html`${when(
        this.suggestionIcon,
        () =>
          html`<gr-icon
            icon=${this.suggestionIcon}
            ?data-group-icon=${this.suggestionIcon === 'group'}
            aria-hidden="true"
          ></gr-icon>`
      )}<span class="suggestionName"
        >${this.renderSuggestionName(item.text)}</span
      >`;
  }

  override render() {
    return html`
      <div class="dropdown-content" id="suggestions" role="listbox">
        <ul>
          ${when(
            this.queryStatus,
            () => this.renderStatus(),
            () => html`
              ${repeat(
                this.suggestions,
                (item, index) => html`
                  <li
                    data-index=${index}
                    data-value=${item.dataValue ?? ''}
                    tabindex="-1"
                    aria-label=${item.name ?? ''}
                    class="autocompleteOption"
                    role="option"
                    @click=${this.handleClickItem}
                  >
                    ${this.floatingLayout
                      ? this.renderFloatingSuggestion(item)
                      : html`<span>${item.text}</span>`}
                    <span class="label ${this.computeLabelClass(item)}"
                      >${item.label}</span
                    >
                  </li>
                `
              )}
            `
          )}
        </ul>
      </div>
    `;
  }

  close() {
    this.isHidden = true;
  }

  open() {
    this.isHidden = false;
  }

  getCurrentText() {
    if (!this.queryStatus) {
      return this.getCursorTarget()?.dataset['value'] || '';
    }
    return '';
  }

  setPositionTarget(target: HTMLElement) {
    this.fitController.setPositionTarget(target);
  }

  cursorDown() {
    if (this.isSuggestionListInteractible()) this.cursor.next();
  }

  cursorUp() {
    if (this.isSuggestionListInteractible()) this.cursor.previous();
  }

  // private but used in tests
  handleTab() {
    if (this.isSuggestionListInteractible()) {
      fire(this, 'item-selected', {
        trigger: 'tab',
        selected: this.cursor.target,
      });
    }
  }

  // private but used in tests
  handleEnter() {
    if (this.isSuggestionListInteractible()) {
      fire(this, 'item-selected', {
        trigger: 'enter',
        selected: this.cursor.target,
      });
    }
  }

  private handleEscape() {
    this.fireClose();
    this.close();
  }

  private handleClickItem(e: Event) {
    e.preventDefault();
    e.stopPropagation();
    const selected = e.currentTarget as HTMLElement;
    fire(this, 'item-selected', {
      trigger: 'click',
      selected,
    });
  }

  private fireClose() {
    fire(this, 'dropdown-closed', {});
  }

  getCursorTarget() {
    return this.cursor.target;
  }

  computeCursorStopsAndRefit() {
    if (this.floatingLayout) this.refitFloatingDropdown();
    if (this.suggestions.length > 0) {
      this.cursor.stops = Array.from(
        this.suggestionsDiv?.querySelectorAll('li.autocompleteOption') ?? []
      );
      this.resetCursorIndex();
    } else {
      this.cursor.stops = [];
    }
    if (!this.floatingLayout) this.fitController.refit();
  }

  private setIndex() {
    this.cursor.index = this.index || -1;
  }

  private resetCursorIndex() {
    this.cursor.setCursorAtIndex(0);
  }

  private computeLabelClass(item: Item) {
    return item.label ? '' : 'hide';
  }
}
