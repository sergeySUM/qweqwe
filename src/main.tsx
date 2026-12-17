import {createRoot} from 'react-dom/client';
import {pwaLifecycle} from './services/pwaLifecycle';
import App from './App.tsx';
import './index.css';

pwaLifecycle.init();

createRoot(document.getElementById('root')!).render(<App />);
