// Jira Cloud API integration for Agile Board operations using Forge Bridge
// All endpoints use Jira Cloud REST API v3 and Agile API v1.0 via requestJira
// See: https://developer.atlassian.com/cloud/jira/platform/rest/v3/intro/

import { requestJira } from '@forge/bridge';

// --- Issue Operations ---
export async function getIssues(jql: string) {
  return requestJira(`/rest/api/3/search?jql=${encodeURIComponent(jql)}`);
}

export async function getIssue(issueIdOrKey: string) {
  return requestJira(`/rest/api/3/issue/${issueIdOrKey}`);
}

export async function createIssue(issue: unknown) {
  return requestJira(`/rest/api/3/issue`, {
    method: 'POST',
    body: JSON.stringify(issue),
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

export async function updateIssue(issueIdOrKey: string, fields: unknown) {
  return requestJira(`/rest/api/3/issue/${issueIdOrKey}`, {
    method: 'PUT',
    body: JSON.stringify({ fields }),
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

export async function transitionIssue(issueIdOrKey: string, transition: unknown) {
  return requestJira(`/rest/api/3/issue/${issueIdOrKey}/transitions`, {
    method: 'POST',
    body: JSON.stringify(transition),
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

// --- Sprint Operations ---
export async function getSprints(boardId: string) {
  return requestJira(`/rest/agile/1.0/board/${boardId}/sprint`);
}

export async function createSprint(sprint: unknown) {
  return requestJira(`/rest/agile/1.0/sprint`, {
    method: 'POST',
    body: JSON.stringify(sprint),
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

export async function moveIssuesToSprint(sprintId: string, issueIds: string[]) {
  return requestJira(`/rest/agile/1.0/sprint/${sprintId}/issue`, {
    method: 'POST',
    body: JSON.stringify({ issues: issueIds }),
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

// --- Backlog Operations ---
export async function getBacklog(boardId: string) {
  return requestJira(`/rest/agile/1.0/board/${boardId}/backlog`);
}

// --- Epic (Feature) Operations ---
export async function getEpics(boardId: string) {
  return requestJira(`/rest/agile/1.0/board/${boardId}/epic`);
}

export async function moveIssuesToEpic(epicId: string, issueIds: string[]) {
  return requestJira(`/rest/agile/1.0/epic/${epicId}/issue`, {
    method: 'POST',
    body: JSON.stringify({ issues: issueIds }),
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

export async function changeIssueEpic(issueKey: string, epicKey: string | null) {
  const body = epicKey ? {
    fields: {
      parent: { key: epicKey }
    }
  } : {
    fields: {
      parent: null
    }
  };

  return requestJira(`/rest/api/3/issue/${issueKey}`, {
    method: 'PUT',
    body: JSON.stringify(body),
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

// --- Rank/Reorder Issues ---
export async function rankIssues(issueUpdates: unknown) {
  return requestJira(`/rest/agile/1.0/issue/rank`, {
    method: 'PUT',
    body: JSON.stringify(issueUpdates),
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

// --- Project and Board Operations ---
export async function getProjects() {
  return requestJira(`/rest/api/3/project/search`);
}

export async function getBoards(projectId: string) {
  return requestJira(`/rest/agile/1.0/board?projectKeyOrId=${encodeURIComponent(projectId)}`);
}

export async function getSprintIssues(sprintId: string) {
  return requestJira(`/rest/agile/1.0/sprint/${encodeURIComponent(sprintId)}/issue`);
}

export async function getEpicIssues(epicId: string) {
  return requestJira(`/rest/agile/1.0/epic/${encodeURIComponent(epicId)}/issue`);
}

export async function getBoardBacklog(boardId: string) {
  return requestJira(`/rest/agile/1.0/board/${boardId}/backlog`);
}
