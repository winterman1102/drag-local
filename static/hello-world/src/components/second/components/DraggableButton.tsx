import { useState, useCallback, useRef } from 'react';
import { Button, ButtonHandle } from '@progress/kendo-react-buttons';
import { useDraggable, Icon, NormalizedDragEvent } from '@progress/kendo-react-common';

interface DraggableButtonProps {
    [key: string]: any;
}

export const DraggableButton = (props: DraggableButtonProps) => {
    const [pressed, setPressed] = useState<boolean>(false);
    const [dragged, setDragged] = useState<boolean>(false);
    const [initial, setInitial] = useState<{ x: number; y: number } | null>(null);
    const button = useRef<ButtonHandle | null>(null);

    const handlePress = useCallback(() => {
        setPressed(true);
    }, []);

    const handleDragStart = useCallback((event: NormalizedDragEvent) => {
        setDragged(true);
        setInitial({ x: event.clientX, y: event.clientY });
    }, []);

    const handleDrag = useCallback(
        (event: NormalizedDragEvent) => {
            if (!button.current || !button.current.element || !initial) {
                return;
            }
            const transform = `translate(${event.clientX - initial.x}px, ${event.clientY - initial.y}px)`;

            button.current.element.style.transition = 'none';
            button.current.element.style.transform = transform;
        },
        [initial]
    );

    const handleDragEnd = useCallback(() => {
        if (!button.current || !button.current.element) {
            return;
        }

        button.current.element.style.transition = 'transform .3s ease-in-out';
        button.current.element.style.transform = '';

        setDragged(false);
        setInitial(null);
    }, []);

    const handleRelease = useCallback(() => {
        setPressed(false);
    }, []);

    useDraggable(button, {
        onPress: handlePress,
        onDragStart: handleDragStart,
        onDrag: handleDrag,
        onDragEnd: handleDragEnd,
        onRelease: handleRelease
    });

    return (
        <Button {...props} style={{ zIndex: 10, position: 'absolute' }} ref={button} themeColor={'primary'}>
            <Icon name="move" size="medium" />
            {pressed ? (dragged ? 'Drop Me!' : 'Drag Me!') : 'Press Me!'}
        </Button>
    );
};
