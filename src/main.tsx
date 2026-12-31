import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/anek-latin/standard.css';
import '@fontsource/anek-devanagari/devanagari-500.css';
import '@fontsource/anek-devanagari/devanagari-700.css';
import './styles.css';
import { App } from './App';
import { I18n } from './i18n/I18n';

createRoot(document.getElementById('root')!).render(<StrictMode><I18n><App /></I18n></StrictMode>);
