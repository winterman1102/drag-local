## Jira Cloud API Integration Plan (Epics as Groups, Sprints as Swimlanes)

### 1. **Authentication**
- Use [OAuth 2.0](https://developer.atlassian.com/cloud/jira/software/scopes-for-oauth-2-3LO-and-forge-apps/) or API tokens.
- Never store credentials in frontend; use a backend proxy if needed.

### 2. **Data Mapping**
- **Group (Epic):** Each horizontal box = Jira Epic (`issueType: Epic`).
- **Swimlane (Sprint):** Each swimlane = Jira Sprint.
- **Box (Issue):** Each draggable box = Jira Issue (linked to Epic & Sprint).

### 3. **Fetching Data**
- **Boards:**  
  `GET /rest/agile/1.0/board`  
  List all boards to get `boardId`.
- **Epics:**  
  `GET /rest/agile/1.0/board/{boardId}/epic`  
  Get all epics for a board.
- **Sprints:**  
  `GET /rest/agile/1.0/board/{boardId}/sprint`  
  Get all sprints for a board.
- **Issues in Epic:**  
  `GET /rest/agile/1.0/epic/{epicId}/issue`  
  Get all issues for an epic.
- **Issues in Sprint:**  
  `GET /rest/agile/1.0/sprint/{sprintId}/issue`  
  Get all issues for a sprint.
- **Issue Search (JQL):**  
  `GET /rest/api/3/search?jql=Epic Link={epicId} AND Sprint={sprintId}`

### 4. **Rendering**
- Use KendoReact Grid, ListView, and Drag & Drop components to display Epics, Sprints, and Issues.
- Re-use components for similar structures (Epics, Sprints, Issues).

### 5. **Drag & Drop Actions**
- **Move Issue between Epics:**  
  `PUT /rest/api/3/issue/{issueId}`  
  Update Epic Link custom field.
- **Move Issue between Sprints:**  
  `POST /rest/agile/1.0/sprint/{sprintId}/issue`  
  Add issue to sprint.
- **Reorder Issues:**  
  `POST /rest/agile/1.0/issue/rank`  
  Update issue rank.

### 6. **Create/Update/Delete**
- **Create Issue:**  
  `POST /rest/api/3/issue`
- **Update Issue:**  
  `PUT /rest/api/3/issue/{issueId}`
- **Delete Issue:**  
  `DELETE /rest/api/3/issue/{issueId}`

### 7. **Error Handling & Feedback**
- Use KendoReact Notification for success/error.
- Handle API errors and rate limits gracefully.

### 8. **Security**
- Do not expose secrets in frontend.
- Use backend proxy for authentication if needed.

### 9. **Testing**
- Test with Jira sandbox or test project.

---

**References:**
- [Jira Software Cloud REST API](https://developer.atlassian.com/cloud/jira/software/rest/)
- [Jira Cloud platform REST API](https://developer.atlassian.com/cloud/jira/platform/rest/)