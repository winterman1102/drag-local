import AgileBoard from './components/AgileBoard'
import { sampleData } from './data/sampleData'
import './App.css'

function App() {
  return (
    <div className="App">
      <AgileBoard initialData={sampleData} />
    </div>
  )
}

export default App
