import '@docouno/unica/styles.css';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import { THEME_PRESETS, UnicaProvider } from '@docouno/unica';
import { createRoot } from 'react-dom/client';
import { FullPageChat } from './specimens/chat/chat.examples.js';

const requestedTheme = new URLSearchParams(location.search).get('theme');
const theme = THEME_PRESETS.find((preset) => preset.id === requestedTheme)?.id ?? 'soft-light';
document.documentElement.dataset.theme = theme;

const root = document.getElementById('root');
if (!root) {
  throw new Error('Missing chat root.');
}
createRoot(root).render(
  <UnicaProvider theme={theme}>
    <FullPageChat standalone />
  </UnicaProvider>,
);
