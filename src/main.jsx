import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import App from './App';
import { AppStateProvider } from './state/AppState';
import { AuthProvider } from './state/Auth';
import { ToastProvider } from './components/ui/Toast';
import { session } from './api/storage';
import './index.css';

// `npm run build:artifact` keeps routing in memory for single-page hosts (no
// server rewrites); the last screen is remembered so a reload stays put.
const memory = import.meta.env.VITE_ROUTER === 'memory';
const last = memory ? session.get('fw.route') : null;

function Router({ children }) {
  return memory ? <MemoryRouter initialEntries={[last || '/']}>{children}</MemoryRouter> : <BrowserRouter>{children}</BrowserRouter>;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Router>
      <ToastProvider>
        <AuthProvider>
          <AppStateProvider>
            <App />
          </AppStateProvider>
        </AuthProvider>
      </ToastProvider>
    </Router>
  </React.StrictMode>,
);
