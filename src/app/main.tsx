import '@fontsource/lilita-one/latin.css';
import '@fontsource/lilita-one/latin-ext.css';
import '@fontsource/zen-kaku-gothic-new/latin-500.css';
import '@fontsource/zen-kaku-gothic-new/latin-ext-500.css';
import '@fontsource/zen-kaku-gothic-new/latin-700.css';
import '@fontsource/zen-kaku-gothic-new/latin-ext-700.css';
import '@fontsource/zen-kaku-gothic-new/latin-900.css';
import '@fontsource/zen-kaku-gothic-new/latin-ext-900.css';
import { render } from 'preact';
import { sample } from '../story/sample';
import { Editor } from './Editor';

// Opens the sample story. Prompt 3 puts the list of stories in front of it.
render(<Editor story={sample} />, document.getElementById('app')!);
