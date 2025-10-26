import React from 'react';
import './App.css'; // Assuming you have a basic App.css
import TypingBox from './components/TypingBox';

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <h1>AI-Powered Typing Assistance</h1>
        <h2>Improve your speed and accuracy for Digital Assignments</h2>
      </header>
      <main>
        <TypingBox />
      </main>
    </div>
  );
}

export default App;