import { useState, useCallback, useRef } from 'react';
import { DragAndDrop, useDroppable } from '@progress/kendo-react-common';
import { DraggableButton } from './components/DraggableButton';
import { DroppableBox } from './components/DroppableBox';

interface ButtonItem {
    id: string;
    label: string;
    color: string;
}

const Second = () => {
    const [buttons, setButtons] = useState<ButtonItem[]>([
        { id: 'A', label: 'Button A', color: 'primary' },
        { id: 'B', label: 'Button B', color: 'secondary' },
        { id: 'C', label: 'Button C', color: 'tertiary' },
        { id: 'D', label: 'Button D', color: 'info' }
    ]);

    const handleDrop = useCallback((draggedId: string, targetIndex: number) => {
        setButtons(prev => {
            const draggedIndex = prev.findIndex(btn => btn.id === draggedId);
            if (draggedIndex === -1) return prev;
            
            const newButtons = [...prev];
            const [draggedButton] = newButtons.splice(draggedIndex, 1);
            newButtons.splice(targetIndex, 0, draggedButton);
            
            return newButtons;
        });
    }, []);

    const DropZone = ({ index }: { index: number }) => {
        const element = useRef<HTMLDivElement>(null);
        const [isInside, setIsInside] = useState(false);

        const handleDragEnter = useCallback(() => {
            setIsInside(true);
        }, []);

        const handleDragLeave = useCallback(() => {
            setIsInside(false);
        }, []);

        const handleDropZoneDrop = useCallback(() => {
            // Find the element that's currently being dragged
            const draggedElement = document.querySelector('[data-dragging-id]') as HTMLElement;
            if (draggedElement) {
                const draggedId = draggedElement.getAttribute('data-dragging-id');
                if (draggedId) {
                    handleDrop(draggedId, index);
                }
            }
            setIsInside(false);
        }, [index]);

        // Use the same droppable hook
        useDroppable(element, {
            onDragEnter: handleDragEnter,
            onDragLeave: handleDragLeave,
            onDrop: handleDropZoneDrop
        });

        return (
            <div
                ref={element}
                style={{
                    width: isInside ? '20px' : '5px',
                    height: '100%',
                    backgroundColor: isInside ? 'orange' : 'transparent',
                    border: isInside ? '2px dashed orange' : 'none',
                    transition: 'all 0.2s ease-in-out',
                    flexShrink: 0
                }}
            />
        );
    };

    return (
        <div style={{ height: 150, display: 'flex', flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 24 }}>
            <DragAndDrop>
                <DropZone index={0} />
                {buttons.map((button, index) => (
                    <div key={button.id} style={{ display: 'flex', alignItems: 'center' }}>
                        <DroppableBox 
                            selected={true} 
                            id={button.id} 
                            onDrop={(draggedId) => handleDrop(draggedId, index)}
                            index={index}
                        >
                            <DraggableButton 
                                id={button.id}
                                label={button.label}
                                color={button.color}
                                fullWidth={true}
                            />
                        </DroppableBox>
                        <DropZone index={index + 1} />
                    </div>
                ))}
            </DragAndDrop>
        </div>
    );
};

export default Second;
