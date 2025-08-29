import { useRef, useState, useCallback } from 'react';
import { useDraggable, NormalizedDragEvent } from '@progress/kendo-react-common';

interface DraggableBoxProps {
    id: string;
    onDragStart: () => void;
    color: string;
    summary?: string;
    content?: string; // For horizontal boxes (epics)
    issueKey?: string;
    dueDate?: string;
    assignee?: string;
    children?: React.ReactNode;
}

export const DraggableBox = ({ onDragStart, color, summary, content, issueKey, dueDate, assignee }: DraggableBoxProps) => {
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
            boxRef.current.style.zIndex = '100';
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
    }, []);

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
                background: color,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                padding: '8px',
                borderRadius: '4px',
                boxShadow: isDragging
                    ? '0 8px 16px rgba(0,0,0,0.2)'
                    : '0 2px 8px rgba(0,0,0,0.1)',
                cursor: isDragging ? 'grabbing' : 'grab',
                position: 'relative',
                userSelect: 'none',
                transition: 'box-shadow 0.2s ease',
                gap: '4px',
            }}
        >
            {/* Top row: Issue key and drag hint */}
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 'bold', fontSize: '14px', color: '#0052CC' }}>{issueKey}</span>
                {isDragging && (
                    <span style={{ fontSize: '12px', color: '#666' }}>
                        Release to drop
                    </span>
                )}
            </div>
            {/* Summary/content */}
            <div style={{ fontWeight: 'bold', fontSize: '15px', color: '#222', marginBottom: '4px', wordBreak: 'break-word', textAlign: isEpicBox ? 'center' : 'left' }}>{displayText}</div>
            {/* Assignee and due date - only show for issues, not epics */}
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#6B778C' }}>
                <span>Due: {dueDate || '—'}</span>
                <span>Assignee: {assignee || 'Unassigned'}</span>
            </div>
        </div>
    );
};
