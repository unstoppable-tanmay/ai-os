import { HashRouter, Route, Routes } from "react-router-dom";
import Main from "./pages/main";
import Overlay from "./pages/overlay";

const App = () => {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Main />} />
        <Route path="/overlay" element={<Overlay />} />
      </Routes>
    </HashRouter>
  );
};

export default App;
