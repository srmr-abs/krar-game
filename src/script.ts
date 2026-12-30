// The words of the story. Change them here.
export type Speaker = 'Narrator' | 'Ganesha' | 'Mooshika' | 'Mom Cat' | 'Child Cat';
export type Line = [Speaker, string];

export const TITLE = 'The Modak Chase';
export const SUMMARY = 'A story of Lord Ganesha, Mooshika the rat, and two cats who never agree.';

export const CHAPTERS: { name: string; button: string; help: string; before: Line[] }[] = [
  {
    name: 'The modak game',
    button: 'Dash',
    help: 'You are Mooshika. Drag, WASD or arrows to run. Catch the modaks.',
    before: [
      ['Narrator', 'One festival morning, a plate of warm modaks waited in the courtyard.'],
      ['Ganesha', 'Mooshika, my friend, shall we play? I will toss a modak and you will fetch it.'],
      ['Mooshika', 'Squeak! I am ready!'],
    ],
  },
  {
    name: 'Two noisy visitors',
    button: 'Dash',
    help: 'You are Mooshika. Run into both cats to catch them.',
    before: [
      ['Ganesha', 'Well caught, little friend. Every one of them!'],
      ['Child Cat', 'I smell modaks. I want one!'],
      ['Mom Cat', 'You will not touch them.'],
      ['Child Cat', 'I will! You cannot stop me!'],
      ['Mooshika', 'Squeak! Those two will knock over everything. I must catch them!'],
    ],
  },
  {
    name: 'Mother to the rescue',
    button: 'Drop modak',
    help: 'You are Mom Cat. Lift the basket, then reach the gate. Tap to drop a modak for Mooshika.',
    before: [
      ['Mooshika', 'Got you both! Little one, you will sit under this basket until you are quiet.'],
      ['Child Cat', 'Mother! Get me out!'],
      ['Mom Cat', 'We argue all day, but nobody keeps my child from me.'],
      ['Mom Cat', 'That rat cannot walk past a modak. I will drop one and slip by.'],
    ],
  },
  {
    name: 'Modak sharing',
    button: '',
    help: 'Give each plate the same number. Put any that cannot be split on Ganesha\'s plate, then check.',
    before: [
      ['Child Cat', 'You came for me!'],
      ['Mom Cat', 'Of course I came. You are still in trouble.'],
      ['Ganesha', 'Enough chasing for one day. There is a modak for everyone.'],
      ['Child Cat', 'The big plate is mine!'],
      ['Mom Cat', 'No, it is mine!'],
      ['Ganesha', 'Then nobody eats until the modaks are shared fairly. Will you help me count?'],
    ],
  },
];

export const ENDING: Line[] = [
  ['Narrator', 'Every plate was fair, and Ganesha had his share too.'],
  ['Child Cat', 'Mine look bigger.'],
  ['Mom Cat', 'They are exactly the same.'],
  ['Child Cat', 'Then I will eat mine faster!'],
  ['Narrator', 'Ganesha laughed until his belly shook. And the two cats? They argued until sunset.'],
];
