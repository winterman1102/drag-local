// Mock requestJira function for development - replace with actual implementation
const requestJira = async (endpoint: string, options: any) => {
  console.log('Jira API Call:', endpoint, options);
  // Return mock response for development
  return { data: { values: [] } };
};

export const getBoards = async () =>
  await requestJira('/rest/agile/1.0/board', { method: 'GET' });

export const getEpics = async (boardId: string) =>
  await requestJira(`/rest/agile/1.0/board/${boardId}/epic`, { method: 'GET' });

export const getSprints = async (boardId: string) =>
  await requestJira(`/rest/agile/1.0/board/${boardId}/sprint`, { method: 'GET' });

export const getIssuesInEpic = async (epicId: string) =>
  await requestJira(`/rest/agile/1.0/epic/${epicId}/issue`, { method: 'GET' });

export const getIssuesInSprint = async (sprintId: string) =>
  await requestJira(`/rest/agile/1.0/sprint/${sprintId}/issue`, { method: 'GET' });

export const moveIssueToSprint = async (sprintId: string, issueIds: string[]) =>
  await requestJira(`/rest/agile/1.0/sprint/${sprintId}/issue`, {
    method: 'POST',
    body: JSON.stringify({ issues: issueIds }),
    headers: { 'Content-Type': 'application/json' }
  });

export const updateIssueEpic = async (issueId: string, epicId: string) =>
  await requestJira(`/rest/api/3/issue/${issueId}`, {
    method: 'PUT',
    body: JSON.stringify({ fields: { 'customfield_10011': epicId } }),
    headers: { 'Content-Type': 'application/json' }
  });

export const removeIssueFromSprint = async (sprintId: string, issueIds: string[]) =>
  await requestJira(`/rest/agile/1.0/sprint/${sprintId}/issue`, {
    method: 'DELETE',
    body: JSON.stringify({ issues: issueIds }),
    headers: { 'Content-Type': 'application/json' }
  });

export const rankIssue = async (issueId: string, rankBeforeIssue?: string, rankAfterIssue?: string) =>
  await requestJira('/rest/agile/1.0/issue/rank', {
    method: 'PUT',
    body: JSON.stringify({ 
      issues: [issueId],
      rankBeforeIssue,
      rankAfterIssue
    }),
    headers: { 'Content-Type': 'application/json' }
  });

// ...other API methods as needed
