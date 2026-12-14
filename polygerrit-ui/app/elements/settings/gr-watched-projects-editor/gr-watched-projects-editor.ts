/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/button/filled-button';
import '@material/web/iconbutton/outlined-icon-button';
import '@material/web/checkbox/checkbox';
import '@material/web/textfield/outlined-text-field';
import '../../shared/gr-autocomplete/gr-autocomplete';
import '../../shared/gr-icon/gr-icon';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {MdCheckbox} from '@material/web/checkbox/checkbox';
import {css, html, LitElement} from 'lit';
import {customElement, query, state} from 'lit/decorators.js';
import {when} from 'lit/directives/when.js';
import {
  AutocompleteQuery,
  GrAutocomplete,
} from '../../shared/gr-autocomplete/gr-autocomplete';
import {AutocompleteSuggestion} from '../../../utils/autocomplete-util';
import {assertIsDefined} from '../../../utils/common-util';
import {ProjectWatchInfo, RepoName} from '../../../types/common';
import {getAppContext} from '../../../services/app-context';
import {sharedStyles} from '../../../styles/shared-styles';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {fire} from '../../../utils/event-util';
import {PropertiesOfType} from '../../../utils/type-util';
import {throwingErrorCallback} from '../../shared/gr-rest-api-interface/gr-rest-apis/gr-rest-api-helper';

const FILTER_DESCRIPTION =
  'Leave the filter empty to watch all changes in the repository.';

type NotificationKey = PropertiesOfType<Required<ProjectWatchInfo>, boolean>;

interface NotificationType {
  name: string;
  key: NotificationKey;
}

const NOTIFICATION_TYPES: NotificationType[] = [
  {name: 'Changes', key: 'notify_new_changes'},
  {name: 'Patches', key: 'notify_new_patch_sets'},
  {name: 'Comments', key: 'notify_all_comments'},
  {name: 'Submits', key: 'notify_submitted_changes'},
  {name: 'Abandons', key: 'notify_abandoned_changes'},
];

@customElement('gr-watched-projects-editor')
export class GrWatchedProjectsEditor extends LitElement {
  // Private but used in tests.
  @query('#newFilter') newFilter?: MdOutlinedTextField;

  // Private but used in tests.
  @query('#newProject') newProject?: GrAutocomplete;

  @state() originalProjects?: ProjectWatchInfo[];

  @state() projects?: ProjectWatchInfo[];

  @state() projectsToRemove: ProjectWatchInfo[] = [];

  private readonly query: AutocompleteQuery = input =>
    this.getProjectSuggestions(input);

  private readonly restApiService = getAppContext().restApiService;

  static override get styles() {
    return [
      materialStyles,
      sharedStyles,
      grFormStyles,
      css`
        :host {
          display: block;
          min-width: 0;
          container: watched-projects / inline-size;
          --md-sys-color-primary: var(--link-color);
          --md-sys-color-on-primary: var(--primary-button-text-color);
          --md-sys-color-on-surface: var(--primary-text-color);
          --md-sys-color-on-surface-variant: var(--deemphasized-text-color);
          --md-focus-ring-color: var(--link-color);
          --watch-field-height: 40px;
          --watch-table-heading-background: var(
            --table-header-background-color
          );
        }
        @supports (color: color-mix(in srgb, black, white)) {
          :host {
            --watch-table-heading-background: color-mix(
              in srgb,
              var(
                  --settings-card-header-background,
                  var(--table-header-background-color)
                )
                85%,
              var(--background-color-primary)
            );
          }
        }
        .table-container {
          border: 1px solid var(--border-color);
          border-radius: 10px;
          min-width: 0;
        }
        #watchedProjects {
          width: 100%;
          table-layout: fixed;
          border-collapse: separate;
          border-spacing: 0;
        }
        #watchedProjects th,
        #watchedProjects td {
          box-sizing: border-box;
          padding: 8px;
          vertical-align: middle;
          overflow-wrap: anywhere;
        }
        #watchedProjects thead th {
          background: var(--watch-table-heading-background);
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          font-weight: var(--font-weight-bold);
          line-height: 18px;
          padding: 6px 8px;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          white-space: nowrap;
          text-align: center;
          border-bottom: 1px solid var(--border-color);
        }
        #watchedProjects th:first-child {
          padding-inline-start: 12px;
          text-align: start;
          border-top-left-radius: 9px;
        }
        #watchedProjects th.notifType {
          width: 92px;
        }
        #watchedProjects th.actionsCell {
          width: 72px;
          text-align: end;
          padding-inline-end: 12px;
          border-top-right-radius: 9px;
        }
        #watchedProjects tbody tr:not(:last-child) td {
          border-bottom: 1px solid var(--border-color);
        }
        #watchedProjects .projectCell {
          padding-inline-start: 12px;
        }
        .projectName {
          font-weight: var(--font-weight-medium);
        }
        .projectFilter,
        .allChanges {
          margin-top: 4px;
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
        }
        .projectProblem {
          margin-top: 4px;
          color: var(--error-text-color);
        }
        #watchedProjects .notifControl {
          text-align: center;
        }
        .mobileLabel {
          display: none;
        }
        #watchedProjects td.actionsCell {
          text-align: end;
          padding-inline-end: 12px;
        }
        .notificationOption {
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        md-checkbox {
          flex: none;
          background-color: transparent;
          --md-checkbox-container-shape: 4px;
        }
        md-outlined-icon-button {
          --md-outlined-icon-button-container-width: 44px;
          --md-outlined-icon-button-container-height: 34px;
          --md-outlined-icon-button-container-shape: 8px;
          --md-outlined-icon-button-outline-color: var(
            --prominent-border-color,
            var(--border-color)
          );
          --md-outlined-icon-button-icon-size: 20px;
          --md-outlined-icon-button-icon-color: var(--error-text-color);
          --md-outlined-icon-button-hover-icon-color: var(--error-text-color);
          --md-outlined-icon-button-focus-icon-color: var(--error-text-color);
          --md-outlined-icon-button-pressed-icon-color: var(--error-text-color);
          --md-outlined-icon-button-hover-state-layer-color: var(
            --error-text-color
          );
          --md-outlined-icon-button-pressed-state-layer-color: var(
            --error-text-color
          );
        }
        md-outlined-icon-button gr-icon {
          --gr-icon-size: 20px;
          color: inherit;
        }
        .emptyState {
          padding: 20px 12px;
          text-align: center;
          color: var(--deemphasized-text-color);
          border: 1px dashed var(--border-color);
          border-radius: 10px;
        }
        .emptyState p {
          margin: 0;
        }
        .emptyState p:first-child {
          font-weight: var(--font-weight-medium);
          color: var(--primary-text-color);
          margin-bottom: 4px;
        }
        .addForm {
          margin-top: var(--spacing-l);
          padding-top: var(--spacing-l);
          border-top: 1px solid var(--border-color);
        }
        .addTitle {
          font-size: var(--font-size-normal);
          font-weight: var(--font-weight-bold);
          margin: 0 0 12px;
        }
        .addFields {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr) auto;
          gap: 12px;
          align-items: end;
        }
        .addField {
          display: grid;
          gap: 6px;
          min-width: 0;
        }
        .addFieldLabel {
          font-size: var(--font-size-small);
          font-weight: var(--font-weight-medium);
          color: var(--deemphasized-text-color);
        }
        .addFieldLabel span {
          font-weight: normal;
        }
        #newProject,
        #newFilter {
          display: block;
          box-sizing: border-box;
          width: 100%;
          min-width: 0;
          height: var(--watch-field-height);
          --gr-autocomplete-height: var(--watch-field-height);
          --gr-autocomplete-text-field-border-radius: 8px;
          --md-outlined-text-field-container-shape: 8px;
          --md-outlined-field-top-space: 10px;
          --md-outlined-field-bottom-space: 10px;
          --md-outlined-field-leading-space: 12px;
          --md-outlined-field-trailing-space: 12px;
          --md-outlined-text-field-focus-outline-color: var(--link-color);
        }
        md-filled-button {
          --md-filled-button-container-height: var(--watch-field-height);
          --md-filled-button-container-shape: 8px;
          --md-filled-button-container-color: var(
            --primary-button-background-color
          );
          --md-filled-button-label-text-color: var(--primary-button-text-color);
          --md-filled-button-hover-label-text-color: var(
            --primary-button-text-color
          );
          --md-filled-button-focus-label-text-color: var(
            --primary-button-text-color
          );
          --md-filled-button-pressed-label-text-color: var(
            --primary-button-text-color
          );
          --md-filled-button-hover-state-layer-color: var(
            --primary-button-text-color
          );
          --md-filled-button-pressed-state-layer-color: var(
            --primary-button-text-color
          );
          --md-filled-button-hover-container-elevation: 0;
        }
        .addHelp {
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          margin: 8px 0 0;
        }
        .duplicateMessage {
          color: var(--error-text-color);
          margin: 8px 0 0;
        }
        @container watched-projects (max-width: 700px) {
          .table-container {
            border: 0;
          }
          #watchedProjects,
          #watchedProjects tbody {
            display: block;
          }
          #watchedProjects thead {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
          }
          #watchedProjects tbody {
            display: grid;
            gap: 12px;
          }
          #watchedProjects tbody tr {
            display: grid;
            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
            gap: 4px 12px;
            border: 1px solid var(--border-color);
            border-radius: 10px;
            padding: 12px;
            min-width: 0;
          }
          #watchedProjects tbody tr td {
            width: auto;
            border: 0;
            padding: 0;
            min-width: 0;
          }
          #watchedProjects tbody tr .projectCell {
            grid-column: 1 / -1;
            grid-row: 1;
            padding: 0 52px 12px 0;
            border-bottom: 1px solid var(--border-color);
            margin-bottom: 4px;
          }
          #watchedProjects .notifControl {
            text-align: start;
          }
          .notificationOption {
            justify-content: flex-start;
            gap: 8px;
            min-height: 44px;
          }
          .mobileLabel {
            display: block;
            min-width: 0;
          }
          #watchedProjects tbody tr .actionsCell {
            grid-column: 2;
            grid-row: 1;
            justify-self: end;
            align-self: start;
            padding: 0;
          }
          md-outlined-icon-button {
            --md-outlined-icon-button-container-height: 44px;
          }
          .addFields {
            grid-template-columns: minmax(0, 1fr);
          }
          #add {
            justify-self: end;
            --md-filled-button-container-height: 44px;
          }
        }
        @container watched-projects (max-width: 310px) {
          #watchedProjects tbody tr .notifControl {
            grid-column: 1 / -1;
          }
        }
      `,
    ];
  }

  override render() {
    return html`
      ${this.projects?.length
        ? this.renderProjects()
        : html`
            <div class="emptyState">
              <p>No watched repositories</p>
              <p>Add a repository below to receive email notifications.</p>
            </div>
          `}
      ${this.renderAddForm()}
    `;
  }

  private renderProjects() {
    return html`
      <div class="table-container">
        <table
          id="watchedProjects"
          role="table"
          aria-label="Watched repositories"
        >
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">Repository</th>
              ${NOTIFICATION_TYPES.map(
                type => html`
                  <th role="columnheader" scope="col" class="notifType">
                    ${type.name}
                  </th>
                `
              )}
              <th role="columnheader" scope="col" class="actionsCell">
                Actions
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            ${this.projects?.map(project => this.renderProject(project))}
          </tbody>
        </table>
      </div>
    `;
  }

  private renderProject(project: ProjectWatchInfo) {
    const watchName = this.watchName(project);
    return html`
      <tr role="row">
        <td class="projectCell" role="cell">
          <div class="projectName">${project.project}</div>
          ${project.filter
            ? html`<div class="projectFilter">${project.filter}</div>`
            : html`<div class="allChanges">All changes</div>`}
          ${when(
            project.problem,
            () => html`
              <div class="projectProblem" title="Consider removing watch">
                ${project.problem}
              </div>
            `
          )}
        </td>
        ${NOTIFICATION_TYPES.map(type =>
          this.renderNotifyControl(project, type)
        )}
        <td class="actionsCell" role="cell">
          <md-outlined-icon-button
            class="remove-button"
            aria-label=${`Remove watch for ${watchName}`}
            title="Remove watched repository"
            @click=${() => this.handleRemoveProject(project)}
          >
            <gr-icon icon="delete" aria-hidden="true"></gr-icon>
          </md-outlined-icon-button>
        </td>
      </tr>
    `;
  }

  private watchName(project: ProjectWatchInfo) {
    return project.filter
      ? `${project.project} (${project.filter})`
      : project.project;
  }

  private renderNotifyControl(
    project: ProjectWatchInfo,
    type: NotificationType
  ) {
    return html`
      <td class="notifControl" role="cell">
        <label class="notificationOption">
          <md-checkbox
            data-key=${type.key}
            aria-label=${`${type.name} notifications for ${this.watchName(
              project
            )}`}
            ?checked=${!!project[type.key]}
            @change=${(e: Event) =>
              this.handleNotificationChange(project, type.key, e)}
          ></md-checkbox>
          <span class="mobileLabel" aria-hidden="true">${type.name}</span>
        </label>
      </td>
    `;
  }

  private renderAddForm() {
    const name = this.newProject?.text ?? '';
    const filter = this.newFilter?.value ?? '';
    const canAdd = !!this.projects && this.canAddProject(null, name, filter);
    return html`
      <div class="addForm">
        <h3 class="addTitle">Add watched repository</h3>
        <div class="addFields">
          <div class="addField">
            <span class="addFieldLabel">Repository</span>
            <gr-autocomplete
              id="newProject"
              .query=${this.query}
              threshold="1"
              allow-non-suggested-values
              tab-complete
              placeholder="Repository name"
              .showBlueFocusBorder=${true}
              .verticalOffset=${41}
              @text-changed=${() => this.requestUpdate()}
            ></gr-autocomplete>
          </div>
          <div class="addField">
            <label class="addFieldLabel" for="newFilter"
              >Filter <span>(optional)</span></label
            >
            <md-outlined-text-field
              id="newFilter"
              class="showBlueFocusBorder"
              aria-label="Filter (optional)"
              placeholder="branch:name, or other search expression"
              @input=${() => this.requestUpdate()}
            ></md-outlined-text-field>
          </div>
          <md-filled-button
            id="add"
            ?disabled=${!canAdd}
            @click=${this.handleAddProject}
          >
            <gr-icon icon="add" slot="icon" aria-hidden="true"></gr-icon>
            Add
          </md-filled-button>
        </div>
        <p class="addHelp">${FILTER_DESCRIPTION}</p>
        ${when(
          this.projects && name.trim() && !canAdd,
          () => html`
            <p class="duplicateMessage" role="status">
              This repository and filter are already watched.
            </p>
          `
        )}
      </div>
    `;
  }

  loadData() {
    return this.restApiService.getWatchedProjects().then(projects => {
      this.originalProjects = projects ?? [];
      this.projects = this.originalProjects.map(project => {
        return {...project};
      });
      this.projectsToRemove = [];
      this.setHasUnsavedChanges();
    });
  }

  save() {
    let deletePromise: Promise<Response | undefined>;
    if (this.projectsToRemove.length) {
      deletePromise = this.restApiService.deleteWatchedProjects(
        this.projectsToRemove
      );
    } else {
      deletePromise = Promise.resolve(undefined);
    }
    return deletePromise
      .then(() => {
        if (this.projects) {
          return this.restApiService.saveWatchedProjects(this.projects);
        }
        return undefined;
      })
      .then(projects => {
        if (!projects) return;
        this.originalProjects = projects;
        this.projects = projects.map(project => {
          return {...project};
        });
        this.projectsToRemove = [];
        this.setHasUnsavedChanges();
      });
  }

  reset() {
    if (!this.originalProjects) return;
    this.projects = this.originalProjects.map(project => {
      return {...project};
    });
    this.projectsToRemove = [];
    this.clearAddForm();
    this.setHasUnsavedChanges();
  }

  private sameWatch(first: ProjectWatchInfo, second: ProjectWatchInfo) {
    return (
      first.project === second.project &&
      this.areFiltersEqual(first.filter, second.filter)
    );
  }

  areFiltersEqual(
    filter1: string | null | undefined,
    filter2: string | null | undefined
  ) {
    return (filter1 ?? '') === (filter2 ?? '');
  }

  private setHasUnsavedChanges() {
    const original = this.originalProjects ?? [];
    const current = this.projects ?? [];
    // Recalculate removals so removing and re-adding a watch does not delete it.
    this.projectsToRemove = original.filter(
      project => !current.some(item => this.sameWatch(project, item))
    );
    // An omitted notification flag is equivalent to false in the REST API.
    const changed =
      original.length !== current.length ||
      original.some(project => {
        const item = current.find(candidate =>
          this.sameWatch(project, candidate)
        );
        return (
          !item ||
          NOTIFICATION_TYPES.some(
            type => !!project[type.key] !== !!item[type.key]
          )
        );
      });
    fire(this, 'has-unsaved-changes-changed', {value: changed});
  }

  // Private but used in tests.
  getProjectSuggestions(input: string) {
    return this.restApiService
      .getSuggestedRepos(input, /* n=*/ undefined, throwingErrorCallback)
      .then(response => {
        const repos: AutocompleteSuggestion[] = [];
        for (const [name, repo] of Object.entries(response ?? {})) {
          repos.push({name, value: repo.id});
        }
        return repos;
      });
  }

  // Private but used in tests.
  canAddProject(
    project: string | null,
    text: string | null,
    filter: string | null
  ) {
    const name = text?.trim() || project?.trim();
    if (!name) return false;
    return !this.projects?.some(
      item => item.project === name && this.areFiltersEqual(item.filter, filter)
    );
  }

  // Private but used in tests.
  getNewProjectIndex(name: string, filter: string | null) {
    if (!this.projects) return;
    const index = this.projects.findIndex(
      project =>
        project.project > name ||
        (project.project === name && (project.filter ?? '') > (filter ?? ''))
    );
    return index === -1 ? this.projects.length : index;
  }

  // Private but used in tests.
  handleAddProject() {
    assertIsDefined(this.newProject, 'newProject');
    assertIsDefined(this.newFilter, 'newFilter');
    const name = this.newProject.text.trim() as RepoName;
    const filter = this.newFilter.value;
    if (!this.projects || !this.canAddProject(null, name, filter)) return;
    const index = this.getNewProjectIndex(name, filter);
    if (index === undefined) return;
    this.projects = [
      ...this.projects.slice(0, index),
      {project: name, filter, _is_local: true},
      ...this.projects.slice(index),
    ];
    this.clearAddForm();
    this.setHasUnsavedChanges();
  }

  private clearAddForm() {
    this.newProject?.clear();
    if (this.newFilter) this.newFilter.value = '';
    this.requestUpdate();
  }

  private handleRemoveProject(project: ProjectWatchInfo) {
    if (!this.projects) return;
    this.projects = this.projects.filter(item => item !== project);
    this.setHasUnsavedChanges();
  }

  private handleNotificationChange(
    project: ProjectWatchInfo,
    key: NotificationKey,
    event: Event
  ) {
    project[key] = (event.currentTarget as MdCheckbox).checked;
    this.requestUpdate();
    this.setHasUnsavedChanges();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-watched-projects-editor': GrWatchedProjectsEditor;
  }
}
