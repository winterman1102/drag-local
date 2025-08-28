import { useRef, useState, useCallback } from 'react';
import { useDraggable, NormalizedDragEvent } from '@progress/kendo-react-common';

interface DraggableBoxProps {
    id: string;
    onDragStart: () => void;
    color: string;
    content: string;
    children?: React.ReactNode;
}

export const DraggableBox = (props: DraggableBoxProps) => {
    const { onDragStart, color, content } = props;
    const [isDragging, setIsDragging] = useState(false);
    const [initial, setInitial] = useState<{ x: number; y: number } | null>(null);
    const boxRef = useRef<HTMLDivElement>(null);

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
                height: '100%', 
                background: color,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '2px',
                borderRadius: '4px',
                boxShadow: isDragging 
                    ? '0 8px 16px rgba(0,0,0,0.2)' 
                    : '0 2px 8px rgba(0,0,0,0.1)',
                cursor: isDragging ? 'grabbing' : 'grab',
                position: 'relative',
                userSelect: 'none',
                transition: 'box-shadow 0.2s ease'
            }}
        >
            <span style={{ fontWeight: 'bold', fontSize: '16px' }}>{content}</span>
            <span style={{ fontSize: '12px', color: '#666' }}>
                {isDragging ? 'Release to drop' : 'Drag to reorder'}
            </span>
        </div>
    );
};
