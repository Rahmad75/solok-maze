import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import App from './App.tsx';
import './index.css';

const isGameDistributionBuild =
  (import.meta as unknown as { env?: { MODE?: string } }).env?.MODE ===
    'gamedistribution' ||
  (typeof window !== 'undefined' && Boolean(window.GD_OPTIONS));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {!isGameDistributionBuild && <Analytics />}
  </StrictMode>
);
