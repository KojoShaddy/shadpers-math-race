import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Admin from './pages/Admin';
import Join from './pages/Join';
import Lobby from './pages/Lobby';
import Race from './pages/Race';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Join />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/lobby/:raceId" element={<Lobby />} />
        <Route path="/race/:raceId" element={<Race />} />
      </Routes>
    </Router>
  );
}

export default App;
