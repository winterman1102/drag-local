import React, { useState, useEffect, useCallback } from 'react';
import type { BoardData, Feature, Story, Sprint, WorkItemStatus, Priority } from '../types/agile';
import WorkItemCard from './WorkItemCard';
import SprintSwimlane from './SprintSwimlane';
// ...existing code...
import { generateId } from '../utils/helpers';
import { 
  createIssue, 
  createSprint, 
  moveIssuesToSprint, 
  changeIssueEpic,
  updateIssue, 
  getProjects, 
  getBoards,
  getSprints,
  getEpics,
  getSprintIssues,
  getBoardBacklog
} from '../api/jira';
import './AgileBoard.css';

interface AgileBoardProps {
  initialData?: BoardData;
}

interface JiraProject {
  id: string;
  name: string;
}

interface JiraBoard {
  id: string;
  name: string;
}

// Types for Jira API responses
interface JiraIssue {
  id: string;
  key: string;
  fields: {
    summary: string;
    description?: string;
    labels?: string[];
    issuetype: {
      name: string;
      iconUrl: string;
    };
    status: {
      name: string;
      statusCategory: {
        key: string;
      };
    };
    assignee?: {
      displayName: string;
      avatarUrls: {
        '24x24': string;
      };
    };
    priority?: {
      name: string;
      iconUrl: string;
    };
    customfield_10020?: number; // Story Points
    parent?: {
      key: string;
      fields: {
        summary: string;
      };
    };
  };
}

interface JiraSprint {
  id: string;
  name: string;
  state: string;
  goal?: string;
  startDate?: string;
  endDate?: string;
  issues?: JiraIssue[];
}

interface JiraEpic {
  id: string;
  key: string;
  self: string;
  name: string;
  summary: string;
  color?: {
    key: string;
  };
  issueColor?: {
    key: string;
  };
  done: boolean;
}

interface JiraBoard {
  id: string;
  name: string;
}

const AgileBoard: React.FC<AgileBoardProps> = ({ initialData }) => {
  const [boardData, setBoardData] = useState<BoardData>(
    initialData || {
      features: [],
      sprints: [],
      backlogStories: []
    }
  );
  const [backlogDragOver, setBacklogDragOver] = useState(false);
  const [featureDragOver, setFeatureDragOver] = useState<string | null>(null);
  const [featureDropIndex, setFeatureDropIndex] = useState<number | null>(null);
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [selectedBoard, setSelectedBoard] = useState<string>('');
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([]);
  const [boards, setBoards] = useState<{ id: string; name: string }[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [pendingApiCalls, setPendingApiCalls] = useState<Set<string>>(new Set());

  const transformJiraDataToBoardData = useCallback((epics: JiraEpic[], sprints: JiraSprint[], backlogIssues: JiraIssue[]): BoardData => {
    console.log('Transforming data - epics:', epics, 'sprints:', sprints, 'backlogIssues:', backlogIssues);
    
    // Helper functions for data transformation
    const mapJiraStatusToAppStatus = (jiraStatus: string): WorkItemStatus => {
      const statusMap: Record<string, WorkItemStatus> = {
        'To Do': 'todo',
        'In Progress': 'in-progress',
        'In Review': 'review',
        'Done': 'done'
      };
      return statusMap[jiraStatus] || 'todo';
    };

    const mapJiraPriorityToAppPriority = (jiraPriority?: string): Priority => {
      const priorityMap: Record<string, Priority> = {
        'Lowest': 'low',
        'Low': 'low',
        'Medium': 'medium',
        'High': 'high',
        'Highest': 'critical'
      };
      return priorityMap[jiraPriority || ''] || 'medium';
    };

    // Transform epics to features
    const features: Feature[] = (epics || []).map(epic => ({
      id: epic.key,
      title: epic.summary, // Epic API returns summary directly, not in fields
      description: undefined, // Epic API doesn't return description in this format
      status: 'todo' as WorkItemStatus, // Epic API doesn't return detailed status
      type: 'feature' as const,
      priority: 'medium' as Priority, // Epic API doesn't return priority in this format
      assignee: undefined, // Epic API doesn't return assignee in this format
      tags: [], // Epic API doesn't return labels in this format
      stories: [] // Will be populated from sprint issues
    }));

    // Transform sprints with their issues (filter out closed sprints)
    const transformedSprints: Sprint[] = (sprints || [])
      .filter((sprint: JiraSprint) => sprint.state !== 'closed' && sprint.state !== 'CLOSED')
      .map(sprint => {
      const sprintIssues: Story[] = (sprint.issues || [])
        .filter((issue: JiraIssue) => issue.fields.issuetype.name !== 'Epic')
        .filter((issue: JiraIssue) => issue.fields.parent?.key) // Only include stories that have an epic
        .map((issue: JiraIssue) => {
          // Log issue fields to help identify story points field
          console.log('Issue fields for', issue.key, ':', Object.keys(issue.fields));
          
          return {
            id: issue.key,
            title: issue.fields.summary,
            description: issue.fields.description,
            status: mapJiraStatusToAppStatus(issue.fields.status.name),
            type: 'story' as const,
            priority: mapJiraPriorityToAppPriority(issue.fields.priority?.name),
            assignee: issue.fields.assignee?.displayName,
            tags: issue.fields.labels || [],
            storyPoints: typeof issue.fields.customfield_10020 === 'number' ? issue.fields.customfield_10020 : undefined, // Story Points field
            featureId: issue.fields.parent?.key,
            sprintId: sprint.id.toString()
          };
        });

      return {
        id: sprint.id.toString(),
        name: sprint.name,
        goal: sprint.goal,
        stories: sprintIssues,
        startDate: sprint.startDate ? new Date(sprint.startDate) : undefined,
        endDate: sprint.endDate ? new Date(sprint.endDate) : undefined
      };
    });

    // Transform backlog issues to stories
    const backlogStories: Story[] = (backlogIssues || [])
      .filter((issue: JiraIssue) => issue.fields.issuetype.name !== 'Epic')
      .map((issue: JiraIssue) => ({
        id: issue.key,
        title: issue.fields.summary,
        description: issue.fields.description,
        status: mapJiraStatusToAppStatus(issue.fields.status.name),
        type: 'story' as const,
        priority: mapJiraPriorityToAppPriority(issue.fields.priority?.name),
        assignee: issue.fields.assignee?.displayName,
        tags: issue.fields.labels || [],
        storyPoints: typeof issue.fields.customfield_10020 === 'number' ? issue.fields.customfield_10020 : undefined,
        featureId: issue.fields.parent?.key
      }));

    const result = {
      features,
      sprints: transformedSprints,
      backlogStories
    };
    
    console.log('Transformation result:', result);
    return result;
  }, []);

  const loadBoardData = useCallback(async (boardId: string) => {
    console.log('Loading board data for board:', boardId);
    setIsLoadingData(true);
    try {
      // 1. Get sprints for the board
      const sprintsResponse = await getSprints(boardId);
      const sprintsData = await sprintsResponse.json();
      const sprints = sprintsData.values || [];
      console.log('Sprints loaded:', sprints);

      // 2. Get epics (features) for the board  
      const epicsResponse = await getEpics(boardId);
      const epicsData = await epicsResponse.json();
      const epics = epicsData.values || [];
      console.log('Epics loaded:', epics);

      // 3. Get backlog issues
      const backlogResponse = await getBoardBacklog(boardId);
      const backlogData = await backlogResponse.json();
      const backlogIssues = backlogData.issues || [];
      console.log('Backlog issues loaded:', backlogIssues);

      // 4. Get issues for each sprint
      const sprintIssuesPromises = sprints.map(async (sprint: JiraSprint) => {
        const issuesResponse = await getSprintIssues(sprint.id);
        const issuesData = await issuesResponse.json();
        return {
          ...sprint,
          issues: issuesData.issues || []
        };
      });

      const sprintsWithIssues = await Promise.all(sprintIssuesPromises);
      console.log('Sprints with issues:', sprintsWithIssues);

      // 5. Transform Jira data to your app's format
      const transformedData = transformJiraDataToBoardData(epics, sprintsWithIssues, backlogIssues);
      console.log('Transformed data:', transformedData);
      
      setBoardData(transformedData);
      console.log('Board data updated');
    } catch (error) {
      console.error('Error loading board data:', error);
    } finally {
      setIsLoadingData(false);
    }
  }, [transformJiraDataToBoardData]);

  // Fetch projects on mount
  useEffect(() => {
    getProjects().then(async (res) => {
      const data = await res.json();
      const items = data.values || data.projects || data;
      setProjects(
        (items || []).map((p: JiraProject) => ({ id: p.id, name: p.name }))
      );
    }).catch(err => {
      console.error('Error fetching projects:', err);
    });
  }, []);

  // Fetch boards when project changes
  useEffect(() => {
    if (selectedProject) {
      getBoards(selectedProject).then(async (res) => {
        const data = await res.json();
        const items = data.values || data.boards || data;
        setBoards(
          (items || []).map((b: JiraBoard) => ({ id: b.id, name: b.name }))
        );
      }).catch(err => {
        console.error('Error fetching boards:', err);
      });
    } else {
      setBoards([]);
    }
  }, [selectedProject]);

  // Fetch board data when board changes
  useEffect(() => {
    if (selectedBoard) {
      loadBoardData(selectedBoard);
    } else {
      // Reset to initial data when no board is selected
      setBoardData(initialData || { features: [], sprints: [], backlogStories: [] });
    }
  }, [selectedBoard, initialData, loadBoardData]);

  const handleFeatureClick = (feature: Feature) => {
    console.log('Feature clicked:', feature);
    // Here you would open a modal or detail view
  };

  const handleStoryClick = (story: Story) => {
    console.log('Story clicked:', story);
    // Here you would open a modal or detail view
  };

  const handleStoryDrop = async (storyId: string, targetSprintId: string, targetFeatureId?: string, insertIndex?: number) => {
    console.log('handleStoryDrop called:', { storyId, targetSprintId, targetFeatureId, insertIndex });
    
    // Create a unique key for this operation to prevent duplicate calls
    const operationKey = `${storyId}-${targetSprintId}-${targetFeatureId || 'none'}`;
    
    if (pendingApiCalls.has(operationKey)) {
      console.log('Ignoring duplicate API call for:', operationKey);
      return; // Ignore duplicate calls
    }
    
    // Add to pending calls
    setPendingApiCalls(prev => new Set(prev).add(operationKey));
    
    setBoardData(prev => {
      const newData = { ...prev };
      // ...existing code...
      let storyToMove: Story | undefined;
      const backlogIndex = newData.backlogStories.findIndex(s => s.id === storyId);
      if (backlogIndex !== -1) {
        storyToMove = newData.backlogStories[backlogIndex];
        newData.backlogStories.splice(backlogIndex, 1);
      }
      if (!storyToMove) {
        for (let i = 0; i < newData.sprints.length; i++) {
          const sprintStoryIndex = newData.sprints[i].stories.findIndex(s => s.id === storyId);
          if (sprintStoryIndex !== -1) {
            storyToMove = newData.sprints[i].stories[sprintStoryIndex];
            newData.sprints[i].stories.splice(sprintStoryIndex, 1);
            break;
          }
        }
      }
      if (storyToMove) {
        storyToMove.sprintId = targetSprintId;
        if (targetFeatureId !== undefined) {
          storyToMove.featureId = targetFeatureId;
        }
        const targetSprint = newData.sprints.find(s => s.id === targetSprintId);
        if (targetSprint) {
          if (insertIndex !== undefined) {
            const featureStories = targetSprint.stories.filter(s => s.featureId === targetFeatureId);
            const otherStories = targetSprint.stories.filter(s => s.featureId !== targetFeatureId);
            featureStories.splice(insertIndex, 0, storyToMove);
            targetSprint.stories = [...otherStories, ...featureStories];
          } else {
            targetSprint.stories.push(storyToMove);
          }
        }
        // --- JIRA API: Single call to update issue with sprint and epic ---
        Promise.all([
          moveIssuesToSprint(targetSprintId, [storyId]).then(() => console.log('moveIssuesToSprint completed for:', storyId)),
          targetFeatureId ? changeIssueEpic(storyId, targetFeatureId).then(() => console.log('changeIssueEpic completed for:', storyId)) : Promise.resolve()
        ]).catch(error => {
          console.error('Error updating story:', error);
        }).finally(() => {
          // Remove from pending calls after completion
          setPendingApiCalls(prev => {
            const newSet = new Set(prev);
            newSet.delete(operationKey);
            return newSet;
          });
        });
      } else {
        // Remove from pending calls if story not found
        setPendingApiCalls(prev => {
          const newSet = new Set(prev);
          newSet.delete(operationKey);
          return newSet;
        });
      }
      return newData;
    });
  };

  const handleBacklogDrop = async (storyId: string, targetFeatureId?: string) => {
    setBoardData(prev => {
      const newData = { ...prev };
      // ...existing code...
      let storyToMove: Story | undefined;
      for (let i = 0; i < newData.sprints.length; i++) {
        const sprintStoryIndex = newData.sprints[i].stories.findIndex(s => s.id === storyId);
        if (sprintStoryIndex !== -1) {
          storyToMove = newData.sprints[i].stories[sprintStoryIndex];
          newData.sprints[i].stories.splice(sprintStoryIndex, 1);
          break;
        }
      }
      if (storyToMove) {
        storyToMove.sprintId = undefined;
        if (targetFeatureId !== undefined) {
          storyToMove.featureId = targetFeatureId;
        }
        newData.backlogStories.push(storyToMove);
        // --- JIRA API: Update issue to remove from sprint and optionally change epic ---
        Promise.all([
          updateIssue(storyId, { customfield_10020: null }),
          targetFeatureId 
            ? changeIssueEpic(storyId, targetFeatureId)
            : changeIssueEpic(storyId, null) // Remove from epic if no target feature
        ]).catch(error => {
          console.error('Error updating backlog story:', error);
        });
      }
      return newData;
    });
  };

  // Feature Drag & Drop Handlers
  // 1. handleFeatureSwap: Swaps two features when one is dropped on another
  // 2. handleStoryToFeatureDrop: Assigns a story to a feature when dropped on it
  // 3. handleFeatureReorder: Reorders features when dropped in drop zones between features

  const handleFeatureSwap = async (draggedFeatureId: string, targetFeatureId: string) => {
    if (draggedFeatureId === targetFeatureId) return; // Can't swap with itself

    setBoardData(prev => {
      const newData = { ...prev };
      const features = [...newData.features];
      
      // Find indices of both features
      const draggedIndex = features.findIndex(f => f.id === draggedFeatureId);
      const targetIndex = features.findIndex(f => f.id === targetFeatureId);
      
      if (draggedIndex === -1 || targetIndex === -1) return prev;
      
      // Swap the features in the array
      [features[draggedIndex], features[targetIndex]] = [features[targetIndex], features[draggedIndex]];
      
      return {
        ...newData,
        features
      };
    });
  };

  const handleStoryToFeatureDrop = async (storyId: string, targetFeatureId: string) => {
    console.log('handleStoryToFeatureDrop called:', { storyId, targetFeatureId });
    
    setBoardData(prev => {
      const newData = { ...prev };
      
      // Find the story in sprints or backlog
      let storyFound = false;
      
      // Check sprints
      for (const sprint of newData.sprints) {
        const storyIndex = sprint.stories.findIndex(s => s.id === storyId);
        if (storyIndex !== -1) {
          sprint.stories[storyIndex].featureId = targetFeatureId;
          storyFound = true;
          break;
        }
      }
      
      // Check backlog if not found in sprints
      if (!storyFound) {
        const storyIndex = newData.backlogStories.findIndex(s => s.id === storyId);
        if (storyIndex !== -1) {
          newData.backlogStories[storyIndex].featureId = targetFeatureId;
          storyFound = true;
        }
      }

      return newData;
    });

    // Make only one API call to update the parent epic in JIRA
    try {
      console.log('Making changeIssueEpic API call for:', storyId, 'to epic:', targetFeatureId);
      await changeIssueEpic(storyId, targetFeatureId);
      console.log('changeIssueEpic API call completed for:', storyId);
    } catch (error) {
      console.error('Error updating story parent:', error);
    }
  };

  const handleFeatureReorder = (draggedFeatureId: string, targetIndex: number) => {
    setBoardData(prev => {
      const newData = { ...prev };
      const features = [...newData.features];
      
      // Find the dragged feature
      const draggedIndex = features.findIndex(f => f.id === draggedFeatureId);
      if (draggedIndex === -1) return prev;
      
      // Remove the dragged feature from its current position
      const [draggedFeature] = features.splice(draggedIndex, 1);
      
      // Insert at the new position
      features.splice(targetIndex, 0, draggedFeature);
      
      return {
        ...newData,
        features
      };
    });
  };

  const addNewSprint = async () => {
    const newSprint: Sprint = {
      id: `SPR-${generateId()}`,
      name: `Sprint ${boardData.sprints.length + 1}`,
      goal: `Sprint ${boardData.sprints.length + 1} goal`,
      stories: []
    };
    setBoardData(prev => ({
      ...prev,
      sprints: [...prev.sprints, newSprint]
    }));
    // --- JIRA API: Create sprint ---
    createSprint({ name: newSprint.name, goal: newSprint.goal });
  };

  const addNewFeature = async () => {
    const newFeature: Feature = {
      id: `PTP-${generateId()}`,
      title: 'New Feature',
      status: 'todo',
      type: 'feature',
      priority: 'medium',
      tags: ['new'],
      stories: []
    };
    setBoardData(prev => ({
      ...prev,
      features: [...prev.features, newFeature]
    }));
    // --- JIRA API: Create epic/feature ---
    createIssue({
      fields: {
        summary: newFeature.title,
        issuetype: { name: 'Epic' },
        priority: { name: newFeature.priority },
        description: newFeature.status,
        // Add other fields as needed
      }
    });
  };

  return (
    <div className="agile-board">
      <div className="board-header">
        <h1>Agile Board</h1>
        <div className="board-actions">
          <button onClick={addNewFeature} className="add-button">
            + Add Feature
          </button>
          <button onClick={addNewSprint} className="add-button">
            + Add Sprint
          </button>
          {selectedBoard && (
            <button 
              onClick={() => loadBoardData(selectedBoard)} 
              className="add-button"
              disabled={isLoadingData}
            >
              {isLoadingData ? 'Loading...' : '🔄 Refresh'}
            </button>
          )}
        </div>
      </div>
      {/* Project and Board Selection */}
      <div className="project-board-selection" style={{ display: 'flex', gap: 16, margin: '16px 0' }}>
        <div>
          <label htmlFor="project-select">Project: </label>
          <select
            id="project-select"
            value={selectedProject}
            onChange={e => setSelectedProject(e.target.value)}
          >
            <option value="">Select Project</option>
            {projects.map(project => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="board-select">Board: </label>
          <select
            id="board-select"
            value={selectedBoard}
            onChange={e => setSelectedBoard(e.target.value)}
          >
            <option value="">Select Board</option>
            {boards.map(board => (
              <option key={board.id} value={board.id}>{board.name}</option>
            ))}
          </select>
        </div>
        {isLoadingData && (
          <div style={{ alignSelf: 'center', marginLeft: '16px' }}>
            Loading board data...
          </div>
        )}
      </div>

      {/* Top Row - Features/Work Items */}
      <div className="features-row">
        <div className="features-card">
          <div className="features-header card-header-shared">
            <h3 className="features-title card-title-shared">Features</h3>
            <div className="features-info card-info-shared">
              <span className="feature-count card-count-shared">{boardData.features.length} features</span>
            </div>
          </div>
          <div className="features-container">
            {boardData.features.map((feature, index) => (
              <div key={feature.id} className="feature-position-wrapper">
                {/* Drop zone before each feature for reordering */}
                <div
                  className={`feature-drop-zone ${featureDropIndex === index ? 'drop-active' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setFeatureDropIndex(index);
                  }}
                  onDragLeave={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const isLeavingDropZone = 
                      e.clientX < rect.left || 
                      e.clientX > rect.right || 
                      e.clientY < rect.top || 
                      e.clientY > rect.bottom;
                    
                    if (isLeavingDropZone) {
                      setFeatureDropIndex(null);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setFeatureDropIndex(null);
                    
                    const draggedFeatureId = e.dataTransfer.getData('application/feature-id');
                    const draggedStoryId = e.dataTransfer.getData('application/story-id');
                    
                    if (draggedFeatureId) {
                      // Feature reordering
                      handleFeatureReorder(draggedFeatureId, index);
                    } else if (draggedStoryId) {
                      // Story dropped in gap between features - assign to the feature after this gap
                      if (index < boardData.features.length) {
                        handleStoryToFeatureDrop(draggedStoryId, feature.id);
                      }
                    }
                  }}
                />
                
                <div 
                  className={`feature-column ${featureDragOver === feature.id ? 'drag-over' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setFeatureDragOver(feature.id);
                  }}
                  onDragLeave={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const isLeavingDropZone = 
                      e.clientX < rect.left || 
                      e.clientX > rect.right || 
                      e.clientY < rect.top || 
                      e.clientY > rect.bottom;
                    
                    if (isLeavingDropZone) {
                      setFeatureDragOver(null);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setFeatureDragOver(null);
                    
                    const draggedFeatureId = e.dataTransfer.getData('application/feature-id');
                    const draggedStoryId = e.dataTransfer.getData('application/story-id') || 
                                          e.dataTransfer.getData('text/plain');
                    
                    if (draggedFeatureId && draggedFeatureId !== feature.id) {
                      // Feature dropped on another feature - swap positions
                      handleFeatureSwap(draggedFeatureId, feature.id);
                    } else if (draggedStoryId) {
                      // Story dropped on feature - assign to this feature
                      handleStoryToFeatureDrop(draggedStoryId, feature.id);
                    }
                  }}
                >
                <WorkItemCard
                  workItem={feature}
                  className="feature-card"
                  onClick={() => handleFeatureClick(feature)}
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', feature.id);
                    e.dataTransfer.setData('application/feature-id', feature.id);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                />
                </div>
                
                {/* Drop zone after the last feature */}
                {index === boardData.features.length - 1 && (
                  <div
                    className={`feature-drop-zone ${featureDropIndex === boardData.features.length ? 'drop-active' : ''}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setFeatureDropIndex(boardData.features.length);
                    }}
                    onDragLeave={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const isLeavingDropZone = 
                        e.clientX < rect.left || 
                        e.clientX > rect.right || 
                        e.clientY < rect.top || 
                        e.clientY > rect.bottom;
                      
                      if (isLeavingDropZone) {
                        setFeatureDropIndex(null);
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setFeatureDropIndex(null);
                      
                      const draggedFeatureId = e.dataTransfer.getData('application/feature-id');
                      if (draggedFeatureId) {
                        handleFeatureReorder(draggedFeatureId, boardData.features.length);
                      }
                    }}
                  />
                )}
              </div>
            ))}
            {boardData.features.length === 0 && (
              <div className="empty-state">
                <p>No features yet. Click "Add Feature" to get started.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sprint Swimlanes */}
      <div className="sprints-container">
        {boardData.sprints.map(sprint => (
          <SprintSwimlane
            key={sprint.id}
            sprint={sprint}
            features={boardData.features}
            onStoryDrop={handleStoryDrop}
            onStoryClick={handleStoryClick}
          />
        ))}
        {boardData.sprints.length === 0 && (
          <div className="empty-state">
            <p>No sprints yet. Click "Add Sprint" to create your first sprint.</p>
          </div>
        )}
      </div>

      {/* Backlog Section */}
      {boardData.backlogStories.length > 0 && (
        <div className="backlog-section">
          <div className="backlog-card">
            <div className="backlog-header card-header-shared">
              <h3 className="backlog-title card-title-shared">Backlog</h3>
              <div className="backlog-info card-info-shared">
                <span className="backlog-story-count card-count-shared">{boardData.backlogStories.length} stories</span>
              </div>
            </div>
            <div 
              className={`backlog-content ${backlogDragOver ? 'drag-over' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setBacklogDragOver(true);
              }}
              onDragLeave={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const isLeavingDropZone = 
                  e.clientX < rect.left || 
                  e.clientX > rect.right || 
                  e.clientY < rect.top || 
                  e.clientY > rect.bottom;
                
                if (isLeavingDropZone) {
                  setBacklogDragOver(false);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                setBacklogDragOver(false);
                const storyId = e.dataTransfer.getData('text/plain') || 
                               e.dataTransfer.getData('application/story-id');
                if (storyId) {
                  handleBacklogDrop(storyId);
                }
              }}
            >
              {(() => {
                const columnCount = Math.max(boardData.features.length, 1);
                return Array.from({ length: columnCount }).map((_, columnIndex) => {
                  // Get stories for this column position in the grid layout
                  const columnStories = boardData.backlogStories.filter((_, storyIndex) => 
                    storyIndex % columnCount === columnIndex
                  );
                  
                  return (
                    <div key={columnIndex} className="backlog-column">
                      {columnStories.map(story => (
                        <WorkItemCard
                          key={story.id}
                          workItem={story}
                          className="story-card"
                          onClick={() => handleStoryClick(story)}
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', story.id);
                            e.dataTransfer.setData('application/story-id', story.id);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                        />
                      ))}
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AgileBoard;
