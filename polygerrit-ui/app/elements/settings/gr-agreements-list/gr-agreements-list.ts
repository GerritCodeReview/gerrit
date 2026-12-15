/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/button/outlined-button';
import '../../shared/gr-icon/gr-icon';
import {getBaseUrl} from '../../../utils/url-util';
import {ContributorAgreementInfo} from '../../../types/common';
import {getAppContext} from '../../../services/app-context';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {css, html, LitElement} from 'lit';
import {customElement, property} from 'lit/decorators.js';

@customElement('gr-agreements-list')
export class GrAgreementsList extends LitElement {
  @property({type: Array})
  _agreements?: ContributorAgreementInfo[];

  private readonly restApiService = getAppContext().restApiService;

  override connectedCallback() {
    super.connectedCallback();
    this.loadData();
  }

  static override get styles() {
    return [
      sharedStyles,
      materialStyles,
      css`
        :host {
          display: block;
          min-width: 0;
        }
        .table-container {
          border: 1px solid var(--border-color);
          border-radius: 8px;
          overflow: hidden;
        }
        #agreements {
          width: 100%;
          table-layout: fixed;
          border-collapse: collapse;
        }
        #agreements th,
        #agreements td {
          padding: var(--spacing-m) var(--spacing-l);
          text-align: start;
          vertical-align: middle;
          overflow-wrap: anywhere;
        }
        #agreements th {
          color: var(--deemphasized-text-color);
          background: var(--table-header-background-color);
          font-weight: var(--font-weight-medium);
        }
        #agreements tbody tr {
          border-top: 1px solid var(--border-color);
        }
        #agreements .nameColumn {
          width: 35%;
        }
        .agreement-link {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--link-color);
          font-weight: var(--font-weight-medium);
          text-decoration: none;
          min-width: 0;
        }
        .agreement-link > span,
        .card-content {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .agreement-link > gr-icon,
        .card-icon {
          color: var(--settings-icon-color, var(--deemphasized-text-color));
          flex: none;
          --gr-icon-size: 20px;
        }
        .agreement-link:hover {
          text-decoration: underline;
        }
        a:focus-visible {
          outline: 2px solid var(--input-focus-border-color);
          outline-offset: 2px;
        }
        .actions {
          display: flex;
          justify-content: flex-start;
          margin-top: var(--spacing-l);
        }
        .emptyState {
          display: flex;
          align-items: center;
          gap: var(--spacing-s);
          padding: var(--spacing-l);
          border: 1px solid var(--border-color);
          border-radius: 8px;
          background: var(--background-color-secondary);
          color: var(--deemphasized-text-color);
        }
        .actions md-outlined-button {
          --md-outlined-button-container-height: 40px;
          --md-outlined-button-container-shape: 6px;
          --md-sys-typescale-label-large-font: var(--font-family);
        }
        .mobile-agreements {
          display: none;
        }
        @media only screen and (max-width: 53em) {
          .desktop-agreements {
            display: none;
          }
          .mobile-agreements {
            display: grid;
            gap: var(--spacing-m);
          }
          .actions md-outlined-button {
            --md-outlined-button-container-height: 44px;
          }
          .agreement-card {
            display: flex;
            align-items: center;
            gap: var(--spacing-l);
            min-width: 0;
            min-height: 44px;
            box-sizing: border-box;
            padding: var(--spacing-l);
            border: 1px solid var(--border-color);
            border-radius: 8px;
            color: var(--link-color);
            text-decoration: none;
          }
          .agreement-card:hover {
            background: var(--hover-background-color);
          }
          .agreement-card:focus-visible {
            outline-offset: -2px;
          }
          .card-icon {
            display: grid;
            place-items: center;
            width: 32px;
            height: 32px;
            border-radius: 8px;
            background: var(--background-color-secondary);
          }
          .card-icon gr-icon {
            color: inherit;
          }
          .card-content {
            flex: 1;
            display: grid;
            gap: var(--spacing-xs);
          }
          .card-name {
            font-weight: var(--font-weight-medium);
          }
          .card-description {
            color: var(--deemphasized-text-color);
          }
          .card-chevron {
            color: var(--deemphasized-text-color);
            flex: none;
          }
        }
        @media (min-width: 53.001em) {
          #agreements tbody tr:nth-child(even) > td {
            background: var(--settings-row-background, transparent);
          }
        }
      `,
    ];
  }

  override render() {
    const agreements = this._agreements ?? [];
    return html`
      ${agreements.length
        ? html`
            <div class="desktop-agreements">
              <div class="table-container">
                <table id="agreements" aria-label="Contributor agreements">
                  <thead>
                    <tr>
                      <th scope="col" class="nameColumn">Name</th>
                      <th scope="col" class="descriptionColumn">Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${agreements.map(agreement =>
                      this.renderAgreement(agreement)
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div class="mobile-agreements">
              ${agreements.map(agreement =>
                this.renderAgreementCard(agreement)
              )}
            </div>
          `
        : html`
            <div class="emptyState" role="status">
              <gr-icon icon="description" aria-hidden="true"></gr-icon>
              No contributor agreements.
            </div>
          `}
      <div class="actions">
        <md-outlined-button href=${this.getUrl()} has-icon>
          <gr-icon icon="add" slot="icon" aria-hidden="true"></gr-icon>
          New contributor agreement
        </md-outlined-button>
      </div>
    `;
  }

  renderAgreement(agreement: ContributorAgreementInfo) {
    if (!agreement) return;
    return html`
      <tr>
        <td class="nameColumn">
          <a
            class="agreement-link"
            href=${this.getUrlBase(agreement.url)}
            rel="external"
          >
            <gr-icon icon="description" aria-hidden="true"></gr-icon>
            <span>${agreement.name}</span>
          </a>
        </td>
        <td class="descriptionColumn">${agreement.description}</td>
      </tr>
    `;
  }

  private renderAgreementCard(agreement: ContributorAgreementInfo) {
    if (!agreement) return;
    return html`
      <a
        class="agreement-card"
        href=${this.getUrlBase(agreement.url)}
        rel="external"
      >
        <span class="card-icon">
          <gr-icon icon="description" aria-hidden="true"></gr-icon>
        </span>
        <span class="card-content">
          <span class="card-name">${agreement.name}</span>
          <span class="card-description">${agreement.description}</span>
        </span>
        <gr-icon
          class="card-chevron"
          icon="chevron_right"
          aria-hidden="true"
        ></gr-icon>
      </a>
    `;
  }

  loadData() {
    return this.restApiService.getAccountAgreements().then(agreements => {
      this._agreements = agreements;
    });
  }

  getUrl() {
    return `${getBaseUrl()}/settings/new-agreement`;
  }

  getUrlBase(item?: string) {
    return item ? `${getBaseUrl()}/${item}` : '';
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-agreements-list': GrAgreementsList;
  }
}
