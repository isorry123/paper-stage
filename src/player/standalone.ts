import { sample } from '../story/sample';
import { Player } from './player';

// Entry point inside an exported story file. Prompt 7 makes it read the embedded story.
document.documentElement.style.height = '100%';
document.body.style.cssText = 'margin:0;height:100%';
new Player(document.body, sample);
