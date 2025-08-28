import { useState, useCallback, useRef } from 'react';
import { Button, ButtonHandle } from '@progress/kendo-react-buttons';
import { useDraggable, Icon, NormalizedDragEvent } from '@progress/kendo-react-common';

interface DraggableButtonProps {
    onDragStart?: () => void;
    style?: React.CSSProperties;
    className?: string;
}

export const DraggableButton = (props: DraggableButtonProps) => {
    const { onDragStart } = props;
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
        if (onDragStart) {
            onDragStart();
        }
    }, [onDragStart]);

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
        <Button 
            style={{ ...props.style, position: 'relative' }}
            className={props.className}
            ref={button} 
            themeColor={'primary'}
        >
            <Icon name="move" size="medium" />
            {pressed ? (dragged ? 'Drop Me!' : 'Drag Me!') : 'Press Me!'}
        </Button>
    );
};
