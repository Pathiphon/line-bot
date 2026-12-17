import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './App.css';

import reportWebVitals from './reportWebVitals';
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom'
import { CookiesProvider } from 'react-cookie';
import './i81n'
import Cookies from 'js-cookie';
import { BootSkeleton } from './ui/Skeleton';
import ErrorBoundary from './ui/ErrorBoundary';
import { TOKEN_KEY, TOKEN_KEY_OWNER } from './config/token_key';

// Each world (public site, operator panel, customer panel) is its own chunk,
// so a visitor only downloads the one they open.
const App = lazy(() => import('./App'));
const Back_main = lazy(() => import('./components/back/Back_main'));
const Owner = lazy(() => import('./components/owner/Owner'));




// Which skeleton the first paint shows on a panel route: the shell when a session is stored, else the sign-in card.
const bootSession = (path) => {
  const key = path.startsWith('/admin') ? TOKEN_KEY : TOKEN_KEY_OWNER;
  return !!localStorage.getItem(key) && !!Cookies.get(key);
};

const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(

  <CookiesProvider>
    {/* antd (and its Thai locale) is set up inside each panel, so the public page does not load it. */}
      <BrowserRouter>
        <ErrorBoundary>
        <Suspense fallback={<BootSkeleton hasSession={bootSession} />}>
        <Routes>

          <Route path="/" element={<App />} ></Route>


          <Route path="/admin/*" element={<Back_main />} ></Route>
          <Route path="/login/*" element={<Owner />} ></Route>
          <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>
        </Suspense>
        </ErrorBoundary>
      </BrowserRouter>

  </CookiesProvider>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
