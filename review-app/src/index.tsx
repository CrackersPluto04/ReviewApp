import { render } from 'preact';
// The self-hosted fonts of the theme (`src/theme/palette.ts`). Imported here and not in App.tsx, so the tests,
// which mount App themselves, never load font CSS.
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/fraunces/opsz.css';
import { App } from './App';

render(<App />, document.getElementById('app')!);
