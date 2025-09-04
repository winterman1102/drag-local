import { useRef, useState, useCallback } from 'react';
import './DraggableBox.scss';
import { useDraggable, NormalizedDragEvent } from '@progress/kendo-react-common';

interface DraggableBoxProps {
    id: string;
    onDragStart: () => void;
    onDragEnd?: () => void;
    summary?: string;
    content?: string; // For horizontal boxes (epics)
    issueKey?: string;
    dueDate?: string;
    assignee?: string;
    issueType?: string;
    issueTypeIconUrl?: string;
    status?: string;
    fixVersion?: string;
    priority?: string;
    children?: React.ReactNode;
}

const getPriorityIcon = (priority: string): string => {
    switch (priority?.toLowerCase()) {
        case 'highest':
            return '🔺';
        case 'high':
            return '⬆️';
        case 'medium':
            return '➡️';
        case 'low':
            return '⬇️';
        case 'lowest':
            return '🔻';
        default:
            return '➡️';
    }
};

const getStatusColor = (status: string): string => {
    switch (status?.toLowerCase()) {
        case 'to do':
        case 'open':
            return '#ddd';
        case 'in progress':
            return '#0052cc';
        case 'done':
        case 'resolved':
            return '#36b37e';
        case 'blocked':
            return '#de350b';
        default:
            return '#5e6c84';
    }
};

export const DraggableBox = ({ onDragStart, onDragEnd, summary, content, issueKey, dueDate, assignee, issueType, issueTypeIconUrl, status, fixVersion, priority }: DraggableBoxProps) => {
    const [isDragging, setIsDragging] = useState(false);
    const [initial, setInitial] = useState<{ x: number; y: number } | null>(null);
    const boxRef = useRef<HTMLDivElement>(null);

    // Use summary if present, otherwise content (for epics)
    const displayText = summary || content;

    const handleDragStart = useCallback((event: NormalizedDragEvent) => {
        setIsDragging(true);
        setInitial({ x: event.clientX, y: event.clientY });
        onDragStart();
    }, [onDragStart]);

    const handleDrag = useCallback(
        (event: NormalizedDragEvent) => {
            if (!boxRef.current || !initial) {
                return;
            }
            const transform = `translate(${event.clientX - initial.x}px, ${event.clientY - initial.y}px)`;

            boxRef.current.style.transition = 'none';
            boxRef.current.style.transform = transform;
            boxRef.current.style.zIndex = '9999';
        },
        [initial]
    );

    const handleDragEnd = useCallback(() => {
        if (!boxRef.current) {
            return;
        }

        boxRef.current.style.transition = 'transform .3s ease-in-out';
        boxRef.current.style.transform = '';
        boxRef.current.style.zIndex = '';

        setIsDragging(false);
        setInitial(null);
        
        // Call the parent's onDragEnd callback if provided
        if (onDragEnd) {
            onDragEnd();
        }
    }, [onDragEnd]);

    useDraggable(boxRef, {
        onDragStart: handleDragStart,
        onDrag: handleDrag,
        onDragEnd: handleDragEnd
    });

    return (
        <div
            ref={boxRef}
            className={`draggable-box${isDragging ? ' dragging' : ''}`}
        >
            {/* Issue Type and Key */}
            <div className="draggable-box__header">
                {issueType && (
                    <div className="draggable-box__icon">
                        <img 
                            src={issueTypeIconUrl} 
                            alt={issueType}
                            style={{
                                width: '16px',
                                height: '16px',
                                objectFit: 'contain'
                            }}
                        />
                    </div>
                )}
                <div className="draggable-box__key">
                    {issueKey}
                </div>
                {priority && (
                    <div className="draggable-box__priority">
                        <div className="draggable-box__icon">
                            {getPriorityIcon(priority)}
                        </div>
                    </div>
                )}
            </div>

            {/* Summary */}
            <div className="draggable-box__summary">
                {displayText}
            </div>
            {/* Details section for all cards (epic and non-epic) */}
            {status && (
                <span 
                    className="draggable-box__status"
                    style={{
                        backgroundColor: getStatusColor(status),
                        color: status?.toLowerCase().includes('progress') ? 'white' : '#333'
                    }}
                >
                    {status}
                </span>
            )}
            {priority && (
                <div className="draggable-box__priority-detail">
                    <strong>Priority:</strong> {priority}
                </div>
            )}
            {fixVersion && (
                <div className="draggable-box__fix-version">
                    <strong>Fix Version:</strong> {fixVersion}
                </div>
            )}
            {(assignee || dueDate) && (
                <div className="draggable-box__details">
                    {assignee && <span><strong>Assignee:</strong> {assignee}</span>}
                    {assignee && dueDate && <span> | </span>}
                    {dueDate && <span><strong>Due:</strong> {dueDate}</span>}
                </div>
            )}
        </div>
    );
};
