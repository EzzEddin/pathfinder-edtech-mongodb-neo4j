import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import GraphExplorer from './components/GraphExplorer';
import ProgramDirectory from './components/ProgramDirectory';
import ChatPanel from './components/ChatPanel';
import LearnerProfile from './components/LearnerProfile';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/graph" element={<GraphExplorer />} />
          <Route path="/programs" element={<ProgramDirectory />} />
          <Route path="/chat" element={<ChatPanel />} />
          <Route path="/profile" element={<LearnerProfile />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
