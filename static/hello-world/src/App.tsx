import React, { useState, useCallback, useEffect } from 'react';
import { DragAndDrop } from '@progress/kendo-react-common';
import { DropDownList } from '@progress/kendo-react-dropdowns';
import { DroppableBox } from './components/droppable-box/DroppableBox';
import { DraggableBox } from './components/draggable-box/DraggableBox';
import { BoardDataLoader, RefreshButton } from './components/loaders';
import { EpicHeader, SprintHeader } from './components/table-headers';
import { getProjects, getBoards, getSprints, getEpics, getSprintIssues, getEpicIssues, moveIssuesToSprint, changeIssueEpic, rankIssues } from './api/jira';
import { flagService } from './services/flagService';

interface BoxItem {
  id: string;
  content: string;
  issueKey: string;
  dueDate?: string;
  assignee?: string;
  summary?: string;
  issueType?: string;
  issueTypeIconUrl?: string;
  status?: string;
  fixVersion?: string;
  priority?: string;
  color: string;
  groupId?: string; // To associate with horizontal boxes (only for issues, not epics)
  swimlane?: number; // Sprint index (only for issues, not epics)
  key?: string; // Epic key for API calls (only for epics)
  epicKey?: string; // Epic key for display (only for epics)
}

const App = () => {
    // State for horizontal boxes and vertical boxes (populated from API)
    const [horizontalBoxes, setHorizontalBoxes] = useState<BoxItem[]>([]);
    const [boxes, setBoxes] = useState<BoxItem[]>([]);
    
    const [draggedBoxId, setDraggedBoxId] = useState<string | null>(null);
    const [dragIndicator, setDragIndicator] = useState<{epicId: string, position: 'before' | 'after'} | null>(null);
    const [storyDragIndicator, setStoryDragIndicator] = useState<{storyId: string, position: 'before' | 'after'} | null>(null);
    const [isDraggingEpic, setIsDraggingEpic] = useState(false);

    // Reset drag state when dragging is cancelled
    useEffect(() => {
        const handleDragEnd = () => {
            if (isDraggingEpic) {
                setDragIndicator(null);
                setIsDraggingEpic(false);
            }
            setStoryDragIndicator(null);
        };

        document.addEventListener('dragend', handleDragEnd);
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && isDraggingEpic) {
                setDragIndicator(null);
                setIsDraggingEpic(false);
                setDraggedBoxId(null);
            }
            if (e.key === 'Escape' && storyDragIndicator) {
                setStoryDragIndicator(null);
                setDraggedBoxId(null);
            }
        });

        return () => {
            document.removeEventListener('dragend', handleDragEnd);
        };
    }, [isDraggingEpic, storyDragIndicator]);

    // State for project and board selections
    const [selectedProject, setSelectedProject] = useState<any>(null);
    const [selectedBoard, setSelectedBoard] = useState<any>(null);
    
    // API data for projects and boards
    const [projects, setProjects] = useState<any[]>([]);
    const [boards, setBoards] = useState<any[]>([]);
    const [sprints, setSprints] = useState<any[]>([]);
    const [loading, setLoading] = useState({ projects: false, boards: false, boardData: false });

    // Fetch projects on component mount
    useEffect(() => {
        const fetchProjects = async () => {
            setLoading(prev => ({ ...prev, projects: true }));
            try {
                const response = await getProjects();
                // If response is a Response object, parse as JSON
                const data = typeof response.json === 'function' ? await response.json() : response;
                console.log('Projects API response:', data);

                const projectsData = Array.isArray(data.values) ? data.values : [];
                setProjects(
                    projectsData.map((project: any) => ({
                        id: project.id || project.key,
                        name: project.name || project.displayName || 'Unknown Project',
                        key: project.key
                    }))
                );
            } catch (error) {
                console.error('Error fetching projects:', error);
                flagService.showJiraOperation(false, 'load-data', 'Failed to load projects. Please check your connection and try again.');
                setProjects([]);
            } finally {
                setLoading(prev => ({ ...prev, projects: false }));
            }
        };

        fetchProjects();
    }, []);

    // Fetch boards when project is selected
    useEffect(() => {
        const fetchBoards = async () => {
            if (!selectedProject || !selectedProject.id) {
                setBoards([]);
                return;
            }

            setLoading(prev => ({ ...prev, boards: true }));
            try {
                const response = await getBoards(selectedProject.id);
                // If response is a Response object, parse as JSON
                const data = typeof response.json === 'function' ? await response.json() : response;
                const boardsData = Array.isArray(data.values) ? data.values : [];
                setBoards(boardsData.map((board: any) => ({
                    id: board.id,
                    name: board.name,
                    projectId: selectedProject.id
                })));
            } catch (error) {
                console.error('Error fetching boards:', error);
                flagService.showJiraOperation(false, 'load-data', 'Failed to load boards for the selected project. Please try again.');
                setBoards([]);
            } finally {
                setLoading(prev => ({ ...prev, boards: false }));
            }
        };

        fetchBoards();
    }, [selectedProject]);

    // Get available boards (now they're all available since they're filtered by project)
    const availableBoards = boards;

    // Helper function to update epic and sprint via Jira API
    const updateJiraIssueLocation = useCallback(async (issueId: string, currentBox: BoxItem, targetGroupId: string, targetSwimlane: number) => {
        const apiCalls = [];
        
        // Update epic if changed
        if (currentBox.groupId !== targetGroupId) {
            console.log(`Moving issue ${issueId} from epic ${currentBox.groupId} to epic ${targetGroupId}`);
            
            // Determine the epic key for the API call
            let epicKey = null;
            if (targetGroupId !== 'no-epic') {
                // Find the epic in horizontalBoxes to get the actual epic key
                const targetEpic = horizontalBoxes.find(epic => epic.id === targetGroupId);
                epicKey = targetEpic?.key || targetGroupId; // Use key if available, fallback to ID
            }
            
            apiCalls.push(
                changeIssueEpic(issueId, epicKey)
                    .then(() => {
                        console.log(`Successfully moved issue ${issueId} to epic ${epicKey || 'null'}`);
                        flagService.showJiraOperation(true, 'update-epic', `Issue successfully moved to ${epicKey ? 'epic' : 'no epic'}`);
                    })
                    .catch((error: any) => {
                        console.error(`Failed to move issue ${issueId} to epic ${epicKey}:`, error);
                        flagService.showJiraOperation(false, 'update-epic', `Failed to move issue to ${epicKey ? 'epic' : 'no epic'}. Please try again.`);
                        throw error;
                    })
            );
        }

        // Update sprint if changed
        if ((currentBox.swimlane ?? 0) !== targetSwimlane && sprints[targetSwimlane]) {
            const targetSprintId = sprints[targetSwimlane].id;
            console.log(`Moving issue ${issueId} to sprint ${targetSprintId}`);
            apiCalls.push(
                moveIssuesToSprint(targetSprintId, [issueId])
                    .then(() => {
                        console.log(`Successfully moved issue ${issueId} to sprint ${targetSprintId}`);
                        flagService.showJiraOperation(true, 'move-issue', 'Issue successfully moved to sprint');
                    })
                    .catch((error) => {
                        console.error(`Failed to move issue ${issueId} to sprint ${targetSprintId}:`, error);
                        flagService.showJiraOperation(false, 'move-issue', 'Failed to move issue to sprint. Please try again.');
                        throw error;
                    })
            );
        }

        if (apiCalls.length > 0) {
            try {
                await Promise.all(apiCalls);
                console.log(`Successfully updated issue ${issueId} location`);
                // Don't show a general success message here as specific operations already show their own messages
            } catch (apiError) {
                console.error('Jira API error:', apiError);
                // Individual operations already show their error messages, so we can just log the overall error
                throw apiError;
            }
        }
    }, [sprints, horizontalBoxes]);

    // Helper function to find group item indices
    const findGroupItemIndices = useCallback((boxes: BoxItem[], groupId: string, swimlane: number) => {
        const indices = [];
        for (let i = 0; i < boxes.length; i++) {
            if (boxes[i].groupId === groupId && (boxes[i].swimlane ?? 0) === swimlane) {
                indices.push(i);
            }
        }
        return indices;
    }, []);

    // Helper function to insert item at position within group
    const insertItemInGroup = useCallback((newBoxes: BoxItem[], draggedBox: BoxItem, targetGroupId: string, targetSwimlane: number, position: number) => {
        const groupItems = newBoxes.filter(
            box => box.groupId === targetGroupId && (box.swimlane ?? 0) === targetSwimlane
        );
        
        if (groupItems.length === 0) {
            newBoxes.push(draggedBox);
        } else {
            const groupItemIndices = findGroupItemIndices(newBoxes, targetGroupId, targetSwimlane);
            const insertPosition = Math.min(position, groupItems.length);
            const insertIndex = insertPosition === 0 ? 
                groupItemIndices[0] : 
                insertPosition >= groupItemIndices.length ? 
                    groupItemIndices[groupItemIndices.length - 1] + 1 : 
                    groupItemIndices[insertPosition];
            
            newBoxes.splice(insertIndex, 0, draggedBox);
        }
    }, [findGroupItemIndices]);

    // Helper function to parse target IDs and extract group/swimlane info
    const parseTargetId = useCallback((targetId: string) => {
        const parts = targetId.split('-');
        let targetGroupId: string, targetSwimlane = 0, position: number;

        if (targetId.startsWith('dropzone-')) {
            if (parts[2].startsWith('swimlane')) {
                targetGroupId = parts[1];
                targetSwimlane = parseInt(parts[2].charAt(parts[2].length - 1));
                position = parseInt(parts[3]);
            } else {
                targetGroupId = parts[1];
                position = parseInt(parts[2]);
                targetSwimlane = 0;
            }
        } else if (targetId.startsWith('column-')) {
            if (parts.length > 2 && parts[2] === 'swimlane') {
                targetGroupId = parts[1];
                targetSwimlane = parseInt(parts[3]);
            } else {
                targetGroupId = parts[1];
            }
            position = 0; // Default position for column drops
        } else {
            targetGroupId = parts[1] || '';
            position = 0;
        }

        return { targetGroupId, targetSwimlane, position };
    }, []);

    // Handle creating new item at specific position
    // Helper function to get color based on issue status
    const getIssueColor = useCallback((status: string) => {
        switch (status?.toLowerCase()) {
            case 'to do':
            case 'open':
                return '#fff2e8';
            case 'in progress':
                return '#e6f7ff';
            case 'done':
            case 'resolved':
                return '#f6ffed';
            case 'blocked':
                return '#fff1f0';
            default:
                return '#f0f0f0';
        }
    }, []);

    // Data loading function that can be called from useEffect and refresh button
    const loadJiraData = useCallback(async () => {
            if (!selectedBoard) {
                // Reset to empty data when no board is selected
                setHorizontalBoxes([]);
                setBoxes([]);
                return;
            }

            setLoading(prev => ({ ...prev, boardData: true }));
            try {
                console.log('Loading Jira data for board:', selectedBoard.id);
                
                // Get epics for the selected board
                const epicsResponse = await getEpics(selectedBoard.id);
                const epicsData = typeof epicsResponse.json === 'function' ? await epicsResponse.json() : epicsResponse;
                console.log('Epics:', epicsData);
                
                // Get sprints for the selected board
                const sprintsResponse = await getSprints(selectedBoard.id);
                const sprintsData = typeof sprintsResponse.json === 'function' ? await sprintsResponse.json() : sprintsResponse;
                console.log('Sprints:', sprintsData);

                // Colors for epics
                const epicColors = ['#f0f5ff', '#fcffe6', '#feffe8', '#f4ffb8', '#e6fffb', '#fff0f6', '#f9f0ff', '#e6f7ff'];
                
                // Transform epics to horizontal boxes
                const epics = Array.isArray(epicsData.values) ? epicsData.values : [];
                const newHorizontalBoxes: BoxItem[] = epics.length > 0 
                    ? epics.map((epic: any, index: number) => ({
                        id: epic.id.toString(),
                        content: epic.name || epic.summary || `Epic ${index + 1}`,
                        color: epicColors[index % epicColors.length],
                        key: epic.key, // Store epic key for API calls
                        epicKey: epic.key, // Store epic key for display
                        issueKey: epic.key || `EPIC-${index + 1}`, // Add issueKey for display
                        issueType: epic.fields?.issuetype?.name || 'Epic',
                        issueTypeIconUrl: epic.fields?.issuetype?.iconUrl || undefined
                      }))
                    : [{ id: 'no-epic', content: 'No Epic', color: '#f5f5f5', epicKey: 'NO-EPIC', issueKey: 'NO-EPIC' }];

                setHorizontalBoxes(newHorizontalBoxes);

                // Get issues for each epic and active sprints
                const sprints = Array.isArray(sprintsData.values) ? sprintsData.values : [];
                const activeSprints = sprints.filter((sprint: any) => 
                    sprint.state === 'active' || sprint.state === 'future'
                );

                // Set sprints for swimlane labels
                setSprints(activeSprints);

                console.log('Active sprints:', activeSprints);

                // Collect all issues
                const allIssues: BoxItem[] = [];

                // First, get all sprint issues directly
                const allSprintIssues: any[] = [];
                for (let sprintIndex = 0; sprintIndex < activeSprints.length; sprintIndex++) {
                    const sprint = activeSprints[sprintIndex];
                    try {
                        const sprintIssuesResponse = await getSprintIssues(sprint.id);
                        const sprintIssuesData = typeof sprintIssuesResponse.json === 'function' ? await sprintIssuesResponse.json() : sprintIssuesResponse;
                        const issues = Array.isArray(sprintIssuesData.issues) ? sprintIssuesData.issues : [];
                        
                        issues.forEach((issue: any) => {
                            allSprintIssues.push({ ...issue, sprintIndex });
                        });
                    } catch (error) {
                        console.error(`Error fetching issues for sprint ${sprint.id}:`, error);
                    }
                }

                // If we have sprint issues, organize them by epic
                if (allSprintIssues.length > 0) {
                    allSprintIssues.forEach((issue: any, index: number) => {
                        // Try to find epic from issue
                        let groupId = 'no-epic';
                        const epicKey = issue.fields?.parent?.key || issue.fields?.epic?.key;
                        
                        if (epicKey) {
                            const foundEpic = epics.find((epic: any) => epic.key === epicKey || epic.id.toString() === epicKey);
                            if (foundEpic) {
                                groupId = foundEpic.id.toString();
                            }
                        }

                        allIssues.push({
                            id: issue.id || issue.key,
                            content: issue.fields?.summary || issue.key || `Issue ${index + 1}`,
                            issueKey: issue.key || issue.id,
                            summary: issue.fields?.summary || undefined,
                            issueType: issue.fields?.issuetype?.name || undefined,
                            issueTypeIconUrl: issue.fields?.issuetype?.iconUrl || undefined,
                            status: issue.fields?.status?.name || undefined,
                            fixVersion: issue.fields?.fixVersions?.[0]?.name || undefined,
                            priority: issue.fields?.priority?.name || undefined,
                            dueDate: issue.fields?.duedate ? new Date(issue.fields.duedate).toLocaleDateString() : undefined,
                            assignee: issue.fields?.assignee?.displayName || undefined,
                            color: getIssueColor(issue.fields?.status?.name),
                            groupId: groupId,
                            swimlane: issue.sprintIndex ?? 0
                        });
                    });
                } else {
                    // Fallback: Get issues for each epic if no sprint issues found
                    for (let epicIndex = 0; epicIndex < epics.length; epicIndex++) {
                        const epic = epics[epicIndex];
                        try {
                            const epicIssuesResponse = await getEpicIssues(epic.id);
                            const epicIssuesData = typeof epicIssuesResponse.json === 'function' ? await epicIssuesResponse.json() : epicIssuesResponse;
                            const issues = Array.isArray(epicIssuesData.issues) ? epicIssuesData.issues : [];

                            issues.forEach((issue: any, index: number) => {
                                // Determine swimlane based on issue's sprint
                                let swimlane = 0;
                                if (issue.fields?.sprint) {
                                    const issueSprintId = issue.fields.sprint.id;
                                    const sprintIndex = activeSprints.findIndex((sprint: any) => sprint.id === issueSprintId);
                                    swimlane = sprintIndex >= 0 ? sprintIndex : 0;
                                }

                                allIssues.push({
                                    id: issue.id || issue.key,
                                    content: issue.fields?.summary || issue.key || `Issue ${index + 1}`,
                                    issueKey: issue.key || issue.id,
                                    summary: issue.fields?.summary || undefined,
                                    issueType: issue.fields?.issuetype?.name || undefined,
                                    issueTypeIconUrl: issue.fields?.issuetype?.iconUrl || undefined,
                                    status: issue.fields?.status?.name || undefined,
                                    fixVersion: issue.fields?.fixVersions?.[0]?.name || undefined,
                                    priority: issue.fields?.priority?.name || undefined,
                                    dueDate: issue.fields?.duedate ? new Date(issue.fields.duedate).toLocaleDateString() : undefined,
                                    assignee: issue.fields?.assignee?.displayName || undefined,
                                    color: getIssueColor(issue.fields?.status?.name),
                                    groupId: epic.id.toString(),
                                    swimlane: swimlane
                                });
                            });
                        } catch (error) {
                            console.error(`Error fetching issues for epic ${epic.id}:`, error);
                        }
                    }
                }

                // If still no issues, get backlog issues
                if (allIssues.length === 0) {
                    try {
                        const backlogResponse = await getSprintIssues('backlog');
                        const backlogData = typeof backlogResponse.json === 'function' ? await backlogResponse.json() : backlogResponse;
                        const backlogIssues = Array.isArray(backlogData.issues) ? backlogData.issues : [];
                        
                        backlogIssues.forEach((issue: any, index: number) => {
                            let groupId = 'no-epic';
                            const epicKey = issue.fields?.parent?.key || issue.fields?.epic?.key;
                            
                            if (epicKey) {
                                const foundEpic = epics.find((epic: any) => epic.key === epicKey);
                                if (foundEpic) {
                                    groupId = foundEpic.id.toString();
                                }
                            }

                            allIssues.push({
                                id: issue.id || issue.key,
                                content: issue.fields?.summary || issue.key || `Issue ${index + 1}`,
                                issueKey: issue.key || issue.id,
                                summary: issue.fields?.summary || undefined,
                                issueType: issue.fields?.issuetype?.name || undefined,
                                issueTypeIconUrl: issue.fields?.issuetype?.iconUrl || undefined,
                                status: issue.fields?.status?.name || undefined,
                                fixVersion: issue.fields?.fixVersions?.[0]?.name || undefined,
                                priority: issue.fields?.priority?.name || undefined,
                                dueDate: issue.fields?.duedate ? new Date(issue.fields.duedate).toLocaleDateString() : undefined,
                                assignee: issue.fields?.assignee?.displayName || undefined,
                                color: getIssueColor(issue.fields?.status?.name),
                                groupId: groupId,
                                swimlane: 0 // Default to swimlane 0 for backlog items
                            });
                        });
                    } catch (error) {
                        console.error('Error fetching backlog issues:', error);
                        flagService.showJiraOperation(false, 'load-data', 'Failed to load some backlog issues.');
                    }
                }

                setBoxes(allIssues);
                flagService.showJiraOperation(true, 'load-data', 'Jira data loaded successfully');
                
            } catch (error) {
                console.error('Error loading Jira data:', error);
                flagService.showJiraOperation(false, 'load-data', 'Failed to load Jira data. Please check your connection and try again.');
                // Keep existing data on error
            } finally {
                setLoading(prev => ({ ...prev, boardData: false }));
            }
    }, [selectedBoard, getIssueColor]);

    // Load data from Jira when a board is selected
    useEffect(() => {
        loadJiraData();
    }, [loadJiraData]);

    // Set the ID of the box being dragged
    const handleDragStart = useCallback((id: string) => {
        // Use requestAnimationFrame to prevent UI freeze during drag start
        window.requestAnimationFrame(() => {
            setDraggedBoxId(id);
            setIsDraggingEpic(id.startsWith('horizontal-'));
        });
    }, []);

    // Reset drag state when drag ends (for cases where drop doesn't occur)
    const handleDragEnd = useCallback(() => {
        setDraggedBoxId(null);
        setIsDraggingEpic(false);
        setDragIndicator(null);
        setStoryDragIndicator(null);
    }, []);

    // Handle mouse position during epic drag for positioning indicator
    const handleEpicMouseMove = useCallback((e: React.MouseEvent, epicId: string) => {
        if (!isDraggingEpic || !draggedBoxId) return;
        
        // Don't show indicator when hovering over the epic being dragged
        const draggedEpicId = draggedBoxId.replace('horizontal-', '');
        if (epicId === draggedEpicId) return;
        
        const rect = e.currentTarget.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const halfWidth = rect.width / 2;
        const position = mouseX < halfWidth ? 'before' : 'after';
        
        setDragIndicator({ epicId, position });
    }, [isDraggingEpic, draggedBoxId]);

    const handleEpicMouseLeave = useCallback((epicId: string) => {
        return () => {
            if (isDraggingEpic && dragIndicator?.epicId === epicId) {
                setDragIndicator(null);
            }
        };
    }, [isDraggingEpic, dragIndicator]);

    // Handle mouse position during story drag for positioning indicator
    const handleStoryMouseMove = useCallback((e: React.MouseEvent, storyId: string) => {
        if (!draggedBoxId || draggedBoxId.startsWith('horizontal-') || isDraggingEpic) return;
        
        // Don't show indicator when hovering over the story being dragged
        if (storyId === draggedBoxId) return;
        
        const rect = e.currentTarget.getBoundingClientRect();
        const mouseY = e.clientY - rect.top;
        const halfHeight = rect.height / 2;
        const position = mouseY < halfHeight ? 'before' : 'after';
        
        setStoryDragIndicator({ storyId, position });
    }, [draggedBoxId, isDraggingEpic]);

    const handleStoryMouseLeave = useCallback((storyId: string) => {
        return () => {
            if (storyDragIndicator?.storyId === storyId) {
                setStoryDragIndicator(null);
            }
        };
    }, [storyDragIndicator]);

    // Handle story-to-story drops with hover positioning
    const handleStoryDrop = useCallback(async (targetStoryId: string) => {
        if (!draggedBoxId || !storyDragIndicator || draggedBoxId === targetStoryId || draggedBoxId.startsWith('horizontal-')) {
            setStoryDragIndicator(null);
            return;
        }

        // Store the current state
        const currentDraggedBoxId = draggedBoxId;
        const currentIndicator = storyDragIndicator;
        
        // Clear drag state
        setDraggedBoxId(null);
        setStoryDragIndicator(null);

        try {
            // Find the dragged and target boxes
            const draggedBox = boxes.find(box => box.id === currentDraggedBoxId);
            const targetBox = boxes.find(box => box.id === targetStoryId);
            
            if (!draggedBox || !targetBox) {
                console.error('Could not find dragged or target box');
                return;
            }

            // Update UI immediately (optimistic update)
            setBoxes(prevBoxes => {
                const newBoxes = [...prevBoxes];
                const draggedBoxIndex = newBoxes.findIndex(box => box.id === currentDraggedBoxId);
                const targetBoxIndex = newBoxes.findIndex(box => box.id === targetStoryId);
                
                if (draggedBoxIndex === -1 || targetBoxIndex === -1) {
                    return prevBoxes;
                }
                
                // Remove dragged box from current position
                const boxToMove = { ...newBoxes[draggedBoxIndex] };
                newBoxes.splice(draggedBoxIndex, 1);
                
                // Update the target indices after removal
                const updatedTargetIndex = targetBoxIndex > draggedBoxIndex ? targetBoxIndex - 1 : targetBoxIndex;
                
                // Insert at the correct position based on the indicator
                const insertIndex = currentIndicator.position === 'before' ? updatedTargetIndex : updatedTargetIndex + 1;
                
                // Update the box to match target's group and swimlane
                boxToMove.groupId = targetBox.groupId;
                boxToMove.swimlane = targetBox.swimlane;
                
                newBoxes.splice(insertIndex, 0, boxToMove);
                
                return newBoxes;
            });

            // Make API calls for epic/sprint changes if needed
            if (draggedBox.groupId !== targetBox.groupId) {
                let epicKey = null;
                if ((targetBox.groupId || '') !== 'no-epic') {
                    const targetEpic = horizontalBoxes.find(epic => epic.id === targetBox.groupId);
                    epicKey = targetEpic?.key || targetBox.groupId;
                }
                
                try {
                    await changeIssueEpic(currentDraggedBoxId, epicKey);
                    console.log(`Successfully moved issue ${currentDraggedBoxId} to epic ${epicKey || 'null'}`);
                } catch (error) {
                    console.error(`Failed to move issue ${currentDraggedBoxId} to epic ${epicKey}:`, error);
                    throw error;
                }
            }
            
            if (draggedBox.swimlane !== targetBox.swimlane) {
                const targetSprintId = sprints[targetBox.swimlane || 0]?.id;
                if (targetSprintId) {
                    try {
                        await moveIssuesToSprint(targetSprintId, [currentDraggedBoxId]);
                        console.log(`Successfully moved issue ${currentDraggedBoxId} to sprint ${targetSprintId}`);
                    } catch (error) {
                        console.error(`Failed to move issue ${currentDraggedBoxId} to sprint ${targetSprintId}:`, error);
                        throw error;
                    }
                }
            }

            // Update ranking based on position
            const rankBeforeIssue = currentIndicator.position === 'before' ? targetStoryId : null;
            const rankAfterIssue = currentIndicator.position === 'after' ? targetStoryId : null;
            
            try {
                await rankIssues({
                    issues: [currentDraggedBoxId],
                    rankBeforeIssue,
                    rankAfterIssue
                });
                console.log(`Ranked story ${currentDraggedBoxId} ${currentIndicator.position} ${targetStoryId}`);
            } catch (rankError) {
                console.error(`Failed to rank story ${currentDraggedBoxId}:`, rankError);
            }

            flagService.showJiraOperation(true, 'move-issue', 'Issue moved successfully');
            
        } catch (error) {
            console.error('Error in story drop:', error);
            flagService.showJiraOperation(false, 'move-issue', 'Failed to move issue. Please try again.');
            // Reload data to restore consistent state
            await loadJiraData();
        }
    }, [draggedBoxId, storyDragIndicator, boxes, sprints, horizontalBoxes, loadJiraData]);

    // Handle dropping a box onto another box, drop zone, or empty column
    const handleDrop = useCallback(async (targetId: string) => {
        // Safeguard against invalid operations
        if (!draggedBoxId || draggedBoxId === targetId) {
            setDraggedBoxId(null);
            return;
        }

        // Store the draggedBoxId and clear it immediately to prevent race conditions
        const currentDraggedBoxId = draggedBoxId;
        setDraggedBoxId(null);
        setIsDraggingEpic(false);
        setDragIndicator(null);
            
        try {
            // Handle dropping epic onto epic dropzone (epic reordering via dropzones)
            if (targetId.startsWith('epic-dropzone-') && currentDraggedBoxId.startsWith('horizontal-')) {
                const draggedGroupId = currentDraggedBoxId.replace('horizontal-', '');
                const targetPosition = parseInt(targetId.split('-')[2]);
                
                console.log(`Epic reordering: dragging ${draggedGroupId} to position ${targetPosition}`);
                
                // Update UI immediately (optimistic update)
                setHorizontalBoxes(prevBoxes => {
                    const newBoxes = [...prevBoxes];
                    const draggedBoxIndex = newBoxes.findIndex(box => box.id === draggedGroupId);
                    
                    if (draggedBoxIndex === -1) {
                        console.log("Dragged epic not found:", draggedGroupId);
                        return prevBoxes;
                    }
                    
                    const draggedBox = newBoxes[draggedBoxIndex];
                    newBoxes.splice(draggedBoxIndex, 1);
                    
                    // Insert at the correct position
                    const insertPosition = Math.min(targetPosition, newBoxes.length);
                    newBoxes.splice(insertPosition, 0, draggedBox);
                    
                    return newBoxes;
                });
                
                // Update boxes to maintain order consistency
                setBoxes(prevBoxes => {
                    const result: BoxItem[] = [];
                    const updatedHorizontalBoxes = [...horizontalBoxes];
                    const draggedBoxIndex = updatedHorizontalBoxes.findIndex(box => box.id === draggedGroupId);
                    
                    if (draggedBoxIndex !== -1) {
                        const draggedBox = updatedHorizontalBoxes[draggedBoxIndex];
                        updatedHorizontalBoxes.splice(draggedBoxIndex, 1);
                        
                        const insertPosition = Math.min(targetPosition, updatedHorizontalBoxes.length);
                        updatedHorizontalBoxes.splice(insertPosition, 0, draggedBox);
                    }
                    
                    // Rebuild boxes array in the new epic order
                    updatedHorizontalBoxes.forEach(group => {
                        const groupItems = prevBoxes.filter(box => box.groupId === group.id);
                        result.push(...groupItems);
                    });
                    
                    return result;
                });

                // Call API after UI update - use same ranking logic as stories
                try {
                    const draggedEpic = horizontalBoxes.find(epic => epic.id === draggedGroupId);
                    const epicKey = draggedEpic?.key || draggedGroupId;
                    
                    // Find epics in the target position for ranking context - use only one reference point
                    let rankBeforeIssue = null;
                    let rankAfterIssue = null;
                    
                    if (horizontalBoxes.length > 1) {
                        if (targetPosition === 0) {
                            // Moving to first position - rank before the current first epic
                            rankBeforeIssue = horizontalBoxes[0].key || horizontalBoxes[0].id;
                        } else if (targetPosition >= horizontalBoxes.length) {
                            // Moving to last position - rank after the current last epic
                            const lastEpic = horizontalBoxes[horizontalBoxes.length - 1];
                            rankAfterIssue = lastEpic.key || lastEpic.id;
                        } else {
                            // Moving to middle position - rank after the epic at (targetPosition - 1)
                            const afterEpic = horizontalBoxes[targetPosition - 1];
                            rankAfterIssue = afterEpic.key || afterEpic.id;
                        }
                    }
                        
                    if (horizontalBoxes.length > 1) {
                        await rankIssues({
                            issues: [epicKey],
                            rankBeforeIssue,
                            rankAfterIssue
                        });
                        console.log(`Reordered epic ${epicKey} to position ${targetPosition} with ranking:`, {
                            rankBeforeIssue,
                            rankAfterIssue,
                            totalEpics: horizontalBoxes.length,
                            method: rankBeforeIssue ? 'rankBefore' : (rankAfterIssue ? 'rankAfter' : 'none')
                        });
                        flagService.showJiraOperation(true, 'reorder-epic', `Epic successfully repositioned`);
                    }
                } catch (apiError) {
                    console.error('Jira API error for epic reorder via dropzone:', apiError);
                    flagService.showJiraOperation(false, 'reorder-epic', 'Failed to reorder epic. Please try again.');
                }
                
                return;
            }
            
            // Handle dropping onto a dropzone between items
            if (targetId.startsWith('dropzone-') && !currentDraggedBoxId.startsWith('horizontal-')) {
                const { targetGroupId, targetSwimlane, position } = parseTargetId(targetId);

                // Find the dragged box to get current epic and sprint info
                const draggedBox = boxes.find(box => box.id === currentDraggedBoxId);
                if (!draggedBox) {
                    return;
                }

                // Store original state for potential rollback
                const originalBox = { ...draggedBox };

                // Update UI immediately (optimistic update)
                setBoxes(prevBoxes => {
                    try {
                        const newBoxes = [...prevBoxes];
                        const draggedBoxIndex = newBoxes.findIndex(box => box.id === currentDraggedBoxId);
                        
                        if (draggedBoxIndex === -1) {
                            console.log("Dragged box not found:", currentDraggedBoxId);
                            return prevBoxes;
                        }
                        
                        const draggedBox = { ...newBoxes[draggedBoxIndex] };
                        const originalGroupId = draggedBox.groupId;
                        const originalSwimlane = draggedBox.swimlane ?? 0;
                        
                        newBoxes.splice(draggedBoxIndex, 1);
                        
                        draggedBox.groupId = targetGroupId;
                        draggedBox.swimlane = targetSwimlane;
                        
                        if (targetGroupId === originalGroupId && targetSwimlane === originalSwimlane) {
                            const groupItemsAfterRemoval = newBoxes.filter(
                                box => box.groupId === targetGroupId && (box.swimlane ?? 0) === targetSwimlane
                            );
                            
                            const insertPosition = Math.min(position, groupItemsAfterRemoval.length);
                            const groupItemIndices = findGroupItemIndices(newBoxes, targetGroupId, targetSwimlane);
                            
                            if (groupItemIndices.length === 0) {
                                newBoxes.push(draggedBox);
                            } else {
                                const insertIndex = insertPosition === 0 ? 
                                    groupItemIndices.length > 0 ? groupItemIndices[0] : newBoxes.length :
                                    insertPosition >= groupItemIndices.length ? 
                                        groupItemIndices[groupItemIndices.length - 1] + 1 : 
                                        groupItemIndices[insertPosition];
                                
                                newBoxes.splice(insertIndex, 0, draggedBox);
                            }
                        } else {
                            insertItemInGroup(newBoxes, draggedBox, targetGroupId, targetSwimlane, position);
                        }
                        
                        return newBoxes;
                    } catch (error) {
                        console.error("Error in dropzone handler:", error);
                        return prevBoxes;
                    }
                });

                // Call Jira APIs for epic and sprint changes (after UI update)
                try {
                    await updateJiraIssueLocation(currentDraggedBoxId, originalBox, targetGroupId, targetSwimlane);

                    // Update rank/position if needed
                    if (position !== undefined) {
                        try {
                            // Find issues in the target group and swimlane for ranking context
                            const targetGroupIssues = boxes.filter(box => 
                                box.groupId === targetGroupId && 
                                box.swimlane === targetSwimlane &&
                                box.id !== currentDraggedBoxId
                            );
                            
                            let rankBeforeIssue = null;
                            let rankAfterIssue = null;
                            
                            if (targetGroupIssues.length > 0) {
                                // Use only one ranking reference to avoid conflicts
                                if (position === 0) {
                                    // Moving to first position - rank before the current first issue
                                    rankBeforeIssue = targetGroupIssues[0].id;
                                } else if (position >= targetGroupIssues.length) {
                                    // Moving to last position - rank after the current last issue
                                    rankAfterIssue = targetGroupIssues[targetGroupIssues.length - 1].id;
                                } else {
                                    // Moving to middle position - rank after the issue at (position - 1)
                                    rankAfterIssue = targetGroupIssues[position - 1].id;
                                }
                                
                                await rankIssues({
                                    issues: [currentDraggedBoxId],
                                    rankBeforeIssue,
                                    rankAfterIssue
                                });
                                console.log(`Updated rank for issue ${currentDraggedBoxId} at position ${position} with ranking:`, {
                                    rankBeforeIssue,
                                    rankAfterIssue,
                                    method: rankBeforeIssue ? 'rankBefore' : (rankAfterIssue ? 'rankAfter' : 'none')
                                });
                            }
                        } catch (rankError) {
                            console.error(`Failed to rank issue ${currentDraggedBoxId}:`, rankError);
                        }
                    }
                } catch (apiError) {
                    console.error('Jira API error:', apiError);
                    // TODO: Implement rollback logic here if needed
                }
                
                return;
            }
                
            // Handle dropping onto column container (empty column case)
            if (targetId.startsWith('column-') && !currentDraggedBoxId.startsWith('horizontal-')) {
                const { targetGroupId, targetSwimlane } = parseTargetId(targetId);

                // Find the dragged box for API calls
                const draggedBox = boxes.find(box => box.id === currentDraggedBoxId);
                if (!draggedBox) {
                    return;
                }

                // Store original state for potential rollback
                const originalBox = { ...draggedBox };

                // Update UI immediately (optimistic update)
                setBoxes(prevBoxes => {
                    try {
                        const newBoxes = [...prevBoxes];
                        const draggedBoxIndex = newBoxes.findIndex(box => box.id === currentDraggedBoxId);
                        
                        if (draggedBoxIndex === -1) {
                            console.log("Dragged box not found:", currentDraggedBoxId);
                            return prevBoxes;
                        }
                        
                        const draggedBox = { ...newBoxes[draggedBoxIndex] };
                        newBoxes.splice(draggedBoxIndex, 1);
                        
                        draggedBox.groupId = targetGroupId;
                        draggedBox.swimlane = targetSwimlane;
                        
                        const groupItemIndices = findGroupItemIndices(newBoxes, targetGroupId, targetSwimlane);
                        
                        if (groupItemIndices.length === 0) {
                            newBoxes.push(draggedBox);
                        } else {
                            const lastGroupItemIndex = groupItemIndices[groupItemIndices.length - 1];
                            newBoxes.splice(lastGroupItemIndex + 1, 0, draggedBox);
                        }
                        
                        return newBoxes;
                    } catch (error) {
                        console.error("Error handling column drop:", error);
                        return prevBoxes;
                    }
                });

                // Call API after UI update
                try {
                    await updateJiraIssueLocation(currentDraggedBoxId, originalBox, targetGroupId, targetSwimlane);
                } catch (apiError) {
                    console.error('Jira API error:', apiError);
                    // TODO: Implement rollback logic here if needed
                }
                
                return;
            }
            
            // Skip epic-to-epic direct swapping - only allow dropzone-based positioning
            if (currentDraggedBoxId.startsWith('horizontal-') && targetId.startsWith('horizontal-')) {
                console.log('Direct epic-to-epic dragging is disabled. Use dropzones between epics for positioning.');
                return;
            }
            
            // Handle individual issue swapping
            if (!targetId.startsWith('dropzone-') && !currentDraggedBoxId.startsWith('horizontal-')) {
                const draggedBox = boxes.find(box => box.id === currentDraggedBoxId);
                const targetBox = boxes.find(box => box.id === targetId);
                
                if (draggedBox && targetBox) {
                    // Store original state for potential rollback
                    const originalDraggedBox = { ...draggedBox };

                    // Update UI immediately (optimistic update)
                    setBoxes(prevBoxes => {
                        const newBoxes = [...prevBoxes];
                        const draggedBoxIndex = newBoxes.findIndex(box => box.id === currentDraggedBoxId);
                        const targetBoxIndex = newBoxes.findIndex(box => box.id === targetId);
                        
                        if (draggedBoxIndex === -1 || targetBoxIndex === -1) {
                            console.log("Invalid indices:", draggedBoxIndex, targetBoxIndex);
                            return prevBoxes;
                        }
                        
                        const draggedBox = { ...newBoxes[draggedBoxIndex] };
                        const targetBox = { ...newBoxes[targetBoxIndex] };
                        const targetGroupId = targetBox.groupId;
                        const targetSwimlane = targetBox.swimlane;
                        
                        newBoxes[draggedBoxIndex] = targetBox;
                        
                        if (draggedBox.groupId !== targetGroupId) {
                            draggedBox.groupId = targetGroupId;
                        }
                        if (draggedBox.swimlane !== targetSwimlane) {
                            draggedBox.swimlane = targetSwimlane;
                        }
                        
                        newBoxes[targetBoxIndex] = draggedBox;
                        
                        return newBoxes;
                    });

                    // Call API after UI update
                    try {
                        await updateJiraIssueLocation(currentDraggedBoxId, originalDraggedBox, targetBox.groupId!, targetBox.swimlane);

                        // Update rank for positioning
                        await rankIssues({
                            issues: [currentDraggedBoxId],
                            rankBeforeIssue: targetId,
                            rankAfterIssue: null
                        });
                        console.log(`Updated rank for issue ${currentDraggedBoxId} relative to ${targetId}`);
                    } catch (apiError) {
                        console.error('Jira API error for issue swap:', apiError);
                        // TODO: Implement rollback logic here if needed
                    }
                }
            }
        } catch (error) {
            console.error("Error in drag and drop operation:", error);
        }
    }, [draggedBoxId, horizontalBoxes, boxes, updateJiraIssueLocation, findGroupItemIndices, insertItemInGroup, parseTargetId]);

    // Handle drop on epic (convert to dropzone positioning)
    const handleEpicDrop = useCallback(async (epicId: string) => {
        if (!dragIndicator || !draggedBoxId || !draggedBoxId.startsWith('horizontal-')) return;
        
        // Find the target epic index
        const targetEpicIndex = horizontalBoxes.findIndex(epic => epic.id === epicId);
        if (targetEpicIndex === -1) return;

        const draggedEpicId = draggedBoxId.replace('horizontal-', '');
        const draggedEpicIndex = horizontalBoxes.findIndex(epic => epic.id === draggedEpicId);
        if (draggedEpicIndex === -1) return;

        // Calculate the final position based on the indicator
        let finalPosition = targetEpicIndex;
        if (dragIndicator.position === 'after') {
            finalPosition = targetEpicIndex + 1;
        }
        
        // Adjust position if dragging from before the target
        if (draggedEpicIndex < targetEpicIndex) {
            finalPosition--;
        }

        console.log(`Epic drop: dragging ${draggedEpicId} from position ${draggedEpicIndex} to position ${finalPosition} (${dragIndicator.position} ${epicId})`);

        // Reset drag state
        setDraggedBoxId(null);
        setIsDraggingEpic(false);
        setDragIndicator(null);

        // Update UI immediately (optimistic update)
        setHorizontalBoxes(prevBoxes => {
            const newBoxes = [...prevBoxes];
            const draggedBox = newBoxes[draggedEpicIndex];
            
            // Remove from old position
            newBoxes.splice(draggedEpicIndex, 1);
            
            // Insert at new position
            newBoxes.splice(finalPosition, 0, draggedBox);
            
            return newBoxes;
        });

        try {
            const draggedEpic = horizontalBoxes[draggedEpicIndex];
            const epicKey = draggedEpic.key || draggedEpic.id;

            // Calculate ranking - use only one reference point to avoid conflicts
            let rankBeforeIssue = null;
            let rankAfterIssue = null;
            
            if (horizontalBoxes.length > 1) {
                // Create a copy without the dragged epic to get the correct target array
                const epicsWithoutDragged = [...horizontalBoxes];
                epicsWithoutDragged.splice(draggedEpicIndex, 1);
                
                if (finalPosition === 0) {
                    // Moving to first position - rank before the current first epic
                    if (epicsWithoutDragged.length > 0) {
                        rankBeforeIssue = epicsWithoutDragged[0].key || epicsWithoutDragged[0].id;
                    }
                } else if (finalPosition >= epicsWithoutDragged.length) {
                    // Moving to last position - rank after the current last epic
                    if (epicsWithoutDragged.length > 0) {
                        rankAfterIssue = epicsWithoutDragged[epicsWithoutDragged.length - 1].key || epicsWithoutDragged[epicsWithoutDragged.length - 1].id;
                    }
                } else {
                    // Moving to middle position - rank after the epic at (finalPosition - 1)
                    const afterEpic = epicsWithoutDragged[finalPosition - 1];
                    rankAfterIssue = afterEpic.key || afterEpic.id;
                }
            }

            await rankIssues({
                issues: [epicKey],
                rankBeforeIssue,
                rankAfterIssue
            });

            console.log(`Reordered epic ${epicKey} to position ${finalPosition} with ranking:`, {
                rankBeforeIssue,
                rankAfterIssue,
                method: rankBeforeIssue ? 'rankBefore' : (rankAfterIssue ? 'rankAfter' : 'none')
            });
            flagService.showJiraOperation(true, 'reorder-epic', `Epic successfully repositioned`);

        } catch (error) {
            console.error('Epic reorder error:', error);
            flagService.showJiraOperation(false, 'reorder-epic', 'Failed to reorder epic. Please try again.');
            
            // Revert UI changes on error
            loadJiraData();
        }
    }, [dragIndicator, draggedBoxId, horizontalBoxes, loadJiraData]);

    return (
        <div style={{ padding: '2px', maxWidth: '1200px', margin: '0 auto' }}>
            {/* Project and Board Selection */}
            <div style={{ 
                display: 'flex', 
                gap: '20px', 
                marginBottom: '20px', 
                padding: '16px',
                backgroundColor: '#f8f9fa',
                borderRadius: '8px',
                alignItems: 'center'
            }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '14px', fontWeight: '600', color: '#333' }}>
                        Select Project:
                    </label>
                    <DropDownList
                        data={projects}
                        textField="name"
                        dataItemKey="id"
                        value={selectedProject}
                        onChange={(e) => {
                            setSelectedProject(e.value);
                            setSelectedBoard(null); // Reset board selection when project changes
                        }}
                        defaultItem={{ 
                            id: null, 
                            name: loading.projects ? "Loading projects..." : "Choose a project..." 
                        }}
                        disabled={loading.projects}
                        style={{ width: '200px' }}
                    />
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '14px', fontWeight: '600', color: '#333' }}>
                        Select Board:
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <DropDownList
                            data={availableBoards}
                            textField="name"
                            dataItemKey="id"
                            value={selectedBoard}
                            onChange={(e) => setSelectedBoard(e.value)}
                            defaultItem={{ 
                                id: null, 
                                name: loading.boards ? "Loading boards..." : 
                                    selectedProject ? "Choose a board..." : "Select a project first" 
                            }}
                            disabled={!selectedProject || loading.boards}
                            style={{ width: '200px' }}
                        />
                        {selectedBoard && (
                            <RefreshButton
                                onClick={() => {
                                    if (!loading.boardData) {
                                        loadJiraData();
                                    }
                                }}
                                isLoading={loading.boardData}
                                disabled={loading.boardData}
                            />
                        )}
                    </div>
                </div>
            </div>
            
            <BoardDataLoader 
                isLoading={selectedProject && selectedBoard && loading.boardData} 
                message="Loading board data..."
            />
            
            {selectedProject && selectedBoard && !loading.boardData && (
            <DragAndDrop>
                <div style={{ overflowX: 'auto', paddingBottom: '20px' }}>
                    {/* Epic Headers */}
                    <EpicHeader 
                        selectedProject={selectedProject} 
                        selectedBoard={selectedBoard} 
                    />
                    <div style={{ 
                        display: 'flex', 
                        flexDirection: 'row', 
                        gap: '0px', 
                        marginBottom: '16px',
                        overflowX: 'auto'
                    }}>
                        {/* First dropzone before all epics */}
                        <DroppableBox 
                            key={`epic-dropzone-start`}
                            id={`epic-dropzone-0`}
                            selected={false}
                            onDrop={handleDrop}
                        >
                            <div style={{ 
                                width: '2px',
                                height: '100%',
                                minHeight: '120px',
                                display: 'flex',
                                alignItems: 'center'
                            }}>
                            </div>
                        </DroppableBox>
                        
                        {horizontalBoxes.map((group) => (
                            <React.Fragment key={`epic-fragment-${group.id}`}>
                                {/* Show before indicator */}
                                {dragIndicator?.epicId === group.id && dragIndicator?.position === 'before' && (
                                    <div style={{
                                        width: '3px',
                                        height: '100%',
                                        minHeight: '120px',
                                        backgroundColor: '#1890ff',
                                        borderRadius: '1px',
                                        boxShadow: '0 0 8px rgba(24, 144, 255, 0.5)',
                                        transition: 'all 0.15s ease-in-out'
                                    }} />
                                )}
                                
                                <div 
                                    key={`header-container-${group.id}`}
                                    onMouseMove={(e) => handleEpicMouseMove(e, group.id)}
                                    onMouseLeave={handleEpicMouseLeave(group.id)}
                                    style={{ 
                                        minWidth: '220px', 
                                        width: '220px',
                                        display: 'flex', 
                                        justifyContent: 'center',
                                        border: '1px solid #f0f0f0',
                                        borderRadius: '8px',
                                        backgroundColor: `${group.color}20`,
                                        boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                                        position: 'relative'
                                    }}
                                >
                                    <DroppableBox 
                                        id={`horizontal-${group.id}`}
                                        selected={false}
                                        onDrop={() => handleEpicDrop(group.id)}
                                    >
                                        <div style={{ position: 'relative' }}>
                                            <DraggableBox
                                                id={group.id}
                                                content={`${group.content}`}
                                                issueKey={group.epicKey || group.key || 'EPIC'}
                                                issueType={group.issueType}
                                                issueTypeIconUrl={group.issueTypeIconUrl}
                                                onDragStart={() => handleDragStart(`horizontal-${group.id}`)}
                                                onDragEnd={handleDragEnd}
                                            />
                                        </div>
                                    </DroppableBox>
                                </div>
                                
                                {/* Show after indicator */}
                                {dragIndicator?.epicId === group.id && dragIndicator?.position === 'after' && (
                                    <div style={{
                                        width: '3px',
                                        height: '100%',
                                        minHeight: '120px',
                                        backgroundColor: '#1890ff',
                                        borderRadius: '1px',
                                        boxShadow: '0 0 8px rgba(24, 144, 255, 0.5)',
                                        transition: 'all 0.15s ease-in-out'
                                    }} />
                                )}
                            </React.Fragment>
                        ))}
                        
                        {/* Final dropzone after all epics */}
                        <DroppableBox 
                            key={`epic-dropzone-end`}
                            id={`epic-dropzone-${horizontalBoxes.length}`}
                            selected={false}
                            onDrop={handleDrop}
                        >
                            <div style={{ 
                                width: '2px',
                                height: '100%',
                                minHeight: '120px',
                                display: 'flex',
                                alignItems: 'center'
                            }}>
                            </div>
                        </DroppableBox>
                    </div>

                    {/* Dynamic Swimlanes */}
                    {sprints.map((sprint, sprintIndex) => (
                        <React.Fragment key={`swimlane-${sprintIndex}`}>
                            <SprintHeader sprintName={sprint.name} />
                            <div style={{ display: 'flex', flexDirection: 'row', gap: '1px' }}>
                                {horizontalBoxes.map((group) => {
                                    const groupBoxes = boxes.filter(box => box.groupId === group.id);
                                    const swimlaneBoxes = groupBoxes.filter(box => (box.swimlane ?? 0) === sprintIndex);
                                    return (
                                        <div key={`swimlane${sprintIndex}-column-${group.id}`} style={{
                                            minWidth: '220px',
                                            width: '220px',
                                            border: '1px solid #f0f0f0',
                                            borderRadius: '8px',
                                            backgroundColor: `${group.color}20`,
                                            boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                                            display: 'flex',
                                            flexDirection: 'column'
                                        }}>
                                            <DroppableBox 
                                                id={`column-${group.id}-swimlane-${sprintIndex}`}
                                                selected={false}
                                                onDrop={handleDrop}
                                            >
                                                <div style={{ 
                                                    display: 'flex', 
                                                    flexDirection: 'column', 
                                                    gap: '0px',
                                                    width: '100%',
                                                    minHeight: swimlaneBoxes.length ? 'auto' : '200px'
                                                }}>
                                                    {swimlaneBoxes.length > 0 ? (
                                                        <React.Fragment key={`group-${group.id}-swimlane${sprintIndex}-items`}>
                                                            {swimlaneBoxes.map((box) => (
                                                                <React.Fragment key={box.id}>
                                                                    {/* Show before indicator */}
                                                                    {storyDragIndicator?.storyId === box.id && storyDragIndicator?.position === 'before' && (
                                                                        <div style={{
                                                                            height: '3px',
                                                                            width: '100%',
                                                                            backgroundColor: '#1890ff',
                                                                            borderRadius: '1px',
                                                                            boxShadow: '0 0 8px rgba(24, 144, 255, 0.5)',
                                                                            transition: 'all 0.15s ease-in-out',
                                                                            margin: '2px 0'
                                                                        }} />
                                                                    )}
                                                                    
                                                                    <DroppableBox
                                                                        key={`story-drop-${box.id}`}
                                                                        id={box.id}
                                                                        selected={false}
                                                                        onDrop={handleStoryDrop}
                                                                    >
                                                                        <div 
                                                                            style={{ 
                                                                                width: '100%',
                                                                                minHeight: '60px'
                                                                            }}
                                                                            onMouseMove={(e) => handleStoryMouseMove(e, box.id)}
                                                                            onMouseLeave={handleStoryMouseLeave(box.id)}
                                                                        >
                                                                            <DraggableBox
                                                                                id={box.id}
                                                                                summary={box.content}
                                                                                issueKey={box.issueKey}
                                                                                dueDate={box.dueDate}
                                                                                assignee={box.assignee}
                                                                                issueType={box.issueType}
                                                                                issueTypeIconUrl={box.issueTypeIconUrl}
                                                                                status={box.status}
                                                                                fixVersion={box.fixVersion}
                                                                                priority={box.priority}
                                                                                onDragStart={() => handleDragStart(box.id)}
                                                                                onDragEnd={handleDragEnd}
                                                                            />
                                                                        </div>
                                                                    </DroppableBox>
                                                                    
                                                                    {/* Show after indicator */}
                                                                    {storyDragIndicator?.storyId === box.id && storyDragIndicator?.position === 'after' && (
                                                                        <div style={{
                                                                            height: '3px',
                                                                            width: '100%',
                                                                            backgroundColor: '#1890ff',
                                                                            borderRadius: '1px',
                                                                            boxShadow: '0 0 8px rgba(24, 144, 255, 0.5)',
                                                                            transition: 'all 0.15s ease-in-out',
                                                                            margin: '2px 0'
                                                                        }} />
                                                                    )}
                                                                </React.Fragment>
                                                            ))}
                                                        </React.Fragment>
                                                    ) : (
                                                        <div style={{ 
                                                            height: '100%', 
                                                            display: 'flex', 
                                                            justifyContent: 'center', 
                                                            alignItems: 'center', 
                                                            minHeight: '200px',
                                                            borderRadius: '8px',
                                                            transition: 'all 0.2s ease'
                                                        }}>
                                                        </div>
                                                    )}
                                                </div>
                                            </DroppableBox>
                                        </div>
                                    );
                                })}
                            </div>
                        </React.Fragment>
                    ))}
                </div>
            </DragAndDrop>
            )}
        </div>
    );
};

export default App;
