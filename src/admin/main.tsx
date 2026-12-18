import '../icons.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PricesAdminApp } from './PricesAdminApp';
import './admin.css';

const root = document.getElementById('admin-root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <PricesAdminApp />
    </StrictMode>,
  );
}
