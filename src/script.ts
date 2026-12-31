// The words of the story. Change them here.
export type Speaker = 'Narrator' | 'Ganesha' | 'Mooshika' | 'Mom Cat' | 'Child Cat';
export type Line = [Speaker, string];

export const TITLE = 'The Modak Chase';
export const SUMMARY = 'A story of Lord Ganesha, Mooshika the rat, and two cats who never agree. Drag or use the arrows to move.';

export const CHAPTERS: { name: string; before: Line[] }[] = [
  {
    name: 'The modak game',
    before: [
      ['Narrator', 'One festival morning, a plate of warm modaks waited in the courtyard.'],
      ['Ganesha', 'Mooshika, my friend, shall we play? I will toss a modak and you will fetch it.'],
      ['Mooshika', 'Squeak! I am ready!'],
    ],
  },
  {
    name: 'Two noisy visitors',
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
    before: [
      ['Mooshika', 'Got you both! Little one, you will sit under this basket until you are quiet.'],
      ['Child Cat', 'Mother! Get me out!'],
      ['Mom Cat', 'We argue all day, but nobody keeps my child from me.'],
      ['Mom Cat', 'That rat cannot walk past a modak. I will drop one and slip by.'],
    ],
  },
  {
    name: 'Modak sharing',
    before: [
      ['Child Cat', 'You came for me!'],
      ['Mom Cat', 'Of course I came. You are still in trouble.'],
      ['Ganesha', 'Enough chasing for one day. There is a modak for everyone.'],
      ['Child Cat', 'The big plate is mine!'],
      ['Mom Cat', 'No, it is mine!'],
      ['Ganesha', 'Nobody eats until the plates are equal. Put any that cannot be split on my red plate.'],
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
