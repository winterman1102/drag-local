import { useState, useCallback } from 'react';
import { DragAndDrop } from '@progress/kendo-react-common';
import { DraggableButton } from './components/DraggableButton';
import { DroppableBox } from './components/DroppableBox';

const Second = () => {
    const [box, setBox] = useState<string>('A');

    const handleDrop = useCallback((id: string) => {
        setBox(id);
    }, []);

    return (
    <div style={{ height: 150, display: 'flex', flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 24 }}>
            <DragAndDrop>
                <DroppableBox selected={box === 'A'} id="A" onDrop={handleDrop}>
                    {box === 'A' ? <DraggableButton /> : null}
                </DroppableBox>
                <DroppableBox selected={box === 'B'} id="B" onDrop={handleDrop}>
                    {box === 'B' ? <DraggableButton /> : null}
                </DroppableBox>
                <DroppableBox selected={box === 'C'} id="C" onDrop={handleDrop}>
                    {box === 'C' ? <DraggableButton /> : null}
                </DroppableBox>
                <DroppableBox selected={box === 'D'} id="D" onDrop={handleDrop}>
                    {box === 'D' ? <DraggableButton /> : null}
                </DroppableBox>
            </DragAndDrop>
        </div>
    );
};

export default Second;
