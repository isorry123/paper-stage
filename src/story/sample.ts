import { storybook } from './themes';
import type { Character, Effect, Id, Line, Path, Story } from './types';

/** Readable ids of the usual length, the same every time. */
const fixed = (name: string): Id => name.padEnd(10, '0').slice(0, 10);

const MOODS = ['Normal', 'Happy', 'Sad', 'Angry', 'Surprised'];
const mood = (name: string) => fixed(`m${name.toLowerCase()}`);
const starter = (key: string, name: string, color: string, voice: number): Character => ({
  id: fixed(key), name, color, size: 78, flip: false, voice,
  moods: MOODS.map(m => ({ id: mood(m), name: m, pic: `cast:${key}:${m.toLowerCase()}` })),
});

let count = 0;
const lineId = () => `line${String(++count).padStart(6, '0')}`;
const say = (key: string, feeling: string, text: string, effect?: Effect): Line =>
  ({ id: lineId(), type: 'say', who: fixed(key), mood: mood(feeling), text, ...(effect && { effect }) });
const tell = (text: string): Line => ({ id: lineId(), type: 'say', who: null, text });
const place = (key: string): Line => ({ id: lineId(), type: 'place', pic: `place:${key}` });
const music = (key: string): Line => ({ id: lineId(), type: 'music', sound: `tune:${key}` });
const sound = (key: string): Line => ({ id: lineId(), type: 'effect', sound: `fx:${key}` });
const leave = (key: string): Line => ({ id: lineId(), type: 'leave', who: fixed(key) });
const choice = (...options: [text: string, path: string][]): Line =>
  ({ id: lineId(), type: 'choice', options: options.map(([text, path]) => ({ id: fixed(`o${path}`), text, path: fixed(path) })) });
const path = (key: string, after: Path['after'], lines: Line[]): Path => ({ id: fixed(key), after, lines });

const paths = [
  path('start', 'back', [
    place('shrine'), music('shrine'),
    tell('The last night of the summer festival.'),
    say('hana', 'sad', 'Somebody took it, didn’t they?'),
    say('mochi', 'surprised', 'Wait. The lantern was *right here* last night!'),
    say('hana', 'sad', 'No lantern, no festival. That’s the rule.'),
    say('mochi', 'normal', 'Then we have to find it before sunrise.'),
    choice(['Follow the paw prints', 'pawprints'], ['Ask the ghost', 'askghost']),
    place('spooky'), music('spooky'),
    tell('At the top of the hill, one window was glowing.'),
    sound('door'),
    say('boo', 'sad', 'Okay. It was me. It gets really dark up here.'),
    say('mochi', 'surprised', 'You’re scared of the dark? You’re a *ghost!*', 'shout'),
    say('boo', 'normal', 'I can be two things.'),
    choice(['Take the lantern back', 'takeit'], ['Invite Boo to the festival', 'inviteboo']),
    tell('Nobody changed the rule. They just wrote Boo’s name under it.'),
    sound('tada'),
  ]),
  path('pawprints', 'back', [
    place('forest'), music('sneaky'), sound('steps'),
    say('mochi', 'happy', 'Look! Tiny, round, very stylish prints.'),
    say('hana', 'normal', 'Mochi. Those are yours.'),
    say('mochi', 'surprised', 'I get around.', 'whisper'),
    tell('But past the last pine, something was shining.'),
  ]),
  path('askghost', 'back', [
    sound('sparkle'),
    say('boo', 'happy', 'Hee hee. Ask me anything.', 'wobble'),
    say('hana', 'angry', 'Did you take the lantern?'),
    say('boo', 'surprised', 'Ask me anything *else.*'),
    leave('boo'),
    say('mochi', 'normal', 'Well, that ghost is hiding something.'),
  ]),
  path('takeit', 'end', [
    say('hana', 'sad', 'Sorry, Boo. We need it back.'),
    leave('boo'),
    tell('The festival was bright that night. One window on the hill was not.'),
  ]),
  path('inviteboo', 'back', [
    place('shrine'), music('festival'),
    say('hana', 'happy', 'It’s never dark at a festival. Come with us.'),
    say('boo', 'happy', 'I made snacks! They’re see-through.', 'wobble'),
    say('mochi', 'happy', 'I ate nine. I think.'),
  ]),
];

export const sample: Story = {
  version: 1, id: fixed('lantern'), title: 'The Lantern Thief', changedAt: 0, shape: '4:3',
  cast: [starter('hana', 'Hana', '#d9508a', 62), starter('mochi', 'Mochi', '#e98a2d', 40), starter('boo', 'Boo', '#8a78d6', 85)],
  places: [
    { id: fixed('shrine'), name: 'Shrine path', pic: 'place:shrine' },
    { id: fixed('forest'), name: 'Forest', pic: 'place:forest' },
    { id: fixed('spooky'), name: 'Spooky house', pic: 'place:spooky' },
  ],
  sounds: [], fonts: [], look: storybook, volume: { music: .6, fx: .8 },
  start: fixed('start'), paths: Object.fromEntries(paths.map(p => [p.id, p])),
};
