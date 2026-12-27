import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Rules from './pages/Rules.jsx';
import PlayPage from './pages/play/PlayPage.jsx';
import Pult from './pages/Pult.jsx';
import History from './pages/History.jsx';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="rules/:section?" element={<Rules />} />
          <Route path="play" element={<PlayPage />} />
          <Route path="pult" element={<Pult />} />
          <Route path="history" element={<History />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
