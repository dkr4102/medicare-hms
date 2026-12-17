import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

// Manual StrictMode if not imported
const StrictMode = React.StrictMode;

const rootElement = document.getElementById('root');

if (!rootElement) {
  console.error("Root element not found");
  alert("CRITICAL ERROR: Root element #root missing from index.html");
} else {
  try {
    console.log("Mounting App...");
    const root = createRoot(rootElement);
    root.render(
      <StrictMode>
        <App />
      </StrictMode>
    );
    console.log("App Mounted Successfully");
  } catch (error) {
    console.error("Failed to mount app:", error);
    rootElement.innerHTML = `<h1 style="color:red">App Crash: ${error.message}</h1>`;
  }
}
