import { useRef, useState, useCallback } from 'react';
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
            style={{
                width: '100%',
                minHeight: '80px',
                background: '#ffffff',
                border: '1px solid #ddd',
                borderRadius: '3px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-start',
                alignItems: 'flex-start',
                cursor: isDragging ? 'grabbing' : 'grab',
                userSelect: 'none',
                fontSize: '13px',
                color: '#172b4d',
                boxSizing: 'border-box',
                padding: '8px 12px',
                zIndex: isDragging ? 9999 : 10,
                position: 'relative',
                opacity: isDragging ? 0.5 : 1,
                transition: 'opacity 0.2s ease, box-shadow 0.15s ease',
                pointerEvents: isDragging ? 'none' : 'auto',
                boxShadow: isDragging ? '0 4px 12px rgba(0,0,0,0.15)' : '0 1px 2px rgba(9,30,66,0.25)',
                marginBottom: '8px'
            }}
        >
            {/* Issue Type and Key */}
            <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '6px', 
                marginBottom: '6px',
                width: '100%'
            }}>
                {issueType && (
                    <div style={{
                        width: '16px',
                        height: '16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}>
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
                <div style={{ 
                    fontWeight: '500', 
                    fontSize: '12px', 
                    color: '#5e6c84',
                    textTransform: 'uppercase'
                }}>
                    {issueKey}
                </div>
                {priority && (
                    <div style={{ marginLeft: 'auto' }}>
                        <div style={{
                            width: '16px',
                            height: '16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            {getPriorityIcon(priority)}
                        </div>
                    </div>
                )}
            </div>
            
            {/* Summary */}
            <div style={{ 
                marginBottom: '8px',
                lineHeight: '1.4',
                fontSize: '14px',
                fontWeight: '400',
                color: '#172b4d'
            }}>
                {displayText}
            </div>
            {/* Details section for all cards (epic and non-epic) */}
            {status && (
                <span 
                    style={{
                        display: 'inline-block',
                        padding: '2px 6px',
                        backgroundColor: getStatusColor(status),
                        color: status?.toLowerCase().includes('progress') ? 'white' : '#333',
                        borderRadius: '3px',
                        fontSize: '11px',
                        fontWeight: 'bold',
                        textTransform: 'uppercase',
                        marginBottom: '4px'
                    }}
                >
                    {status}
                </span>
            )}
            {priority && (
                <div style={{ fontSize: '10px', color: '#666', marginBottom: '2px' }}>
                    <strong>Priority:</strong> {priority}
                </div>
            )}
            {fixVersion && (
                <div style={{ fontSize: '10px', color: '#666', marginBottom: '2px' }}>
                    <strong>Fix Version:</strong> {fixVersion}
                </div>
            )}
            {(assignee || dueDate) && (
                <div style={{ fontSize: '10px', color: '#666', marginTop: '2px' }}>
                    {assignee && <span><strong>Assignee:</strong> {assignee}</span>}
                    {assignee && dueDate && <span> | </span>}
                    {dueDate && <span><strong>Due:</strong> {dueDate}</span>}
                </div>
            )}
        </div>
    );
};
