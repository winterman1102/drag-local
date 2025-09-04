import { useRef, useState, useCallback } from 'react';
import { useDraggable, NormalizedDragEvent } from '@progress/kendo-react-common';

interface DraggableBoxProps {
    id: string;
    onDragStart: () => void;
    onDragEnd?: () => void;
    color: string;
    summary?: string;
    content?: string; // For horizontal boxes (epics)
    issueKey?: string;
    dueDate?: string;
    assignee?: string;
    children?: React.ReactNode;
}

export const DraggableBox = ({ onDragStart, onDragEnd, color, summary, content, issueKey, dueDate, assignee }: DraggableBoxProps) => {
    const [isDragging, setIsDragging] = useState(false);
    const [initial, setInitial] = useState<{ x: number; y: number } | null>(null);
    const boxRef = useRef<HTMLDivElement>(null);

    // Determine if this is a horizontal epic box or vertical issue box
    // Epic boxes will have content prop, issue boxes will only have summary/issueKey/dueDate/assignee
    const isEpicBox = content !== undefined;
    const displayText = isEpicBox ? content : summary;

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
                minHeight: '60px',
                background: color,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'flex-start',
                cursor: isDragging ? 'grabbing' : 'grab',
                userSelect: 'none',
                fontSize: '12px',
                color: '#333',
                boxSizing: 'border-box',
                padding: '8px',
                zIndex: isDragging ? 9999 : 10,
                position: 'relative',
                opacity: isDragging ? 0.5 : 1,
                transition: 'opacity 0.2s ease',
                pointerEvents: isDragging ? 'none' : 'auto'
            }}
        >
            <div style={{ fontWeight: 'bold' }}>{issueKey}</div>
            <div>{displayText}</div>
            {!isEpicBox && (dueDate || assignee) && (
                <div style={{ fontSize: '10px', color: '#666' }}>
                    {dueDate && <span>Due: {dueDate}</span>}
                    {dueDate && assignee && <span> | </span>}
                    {assignee && <span>{assignee}</span>}
                </div>
            )}
        </div>
    );
};
