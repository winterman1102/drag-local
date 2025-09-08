import React, { useState } from 'react';
import { TabStrip, TabStripTab } from '@progress/kendo-react-layout';
import First from './First';
import Second from './components/second/Second';

// ...existing code...

export default function App() {
	const [selected, setSelected] = useState(0);
	return (
		<div style={{ padding: 32 }}>
			<TabStrip selected={selected} onSelect={e => setSelected(e.selected)}>
				<TabStripTab title="Tab 1">
					<Second />
				</TabStripTab>
				<TabStripTab title="Tab 2">
					<First />
				</TabStripTab>
			</TabStrip>
		</div>
	);
}

