import { CATALOGS } from '../shopCatalogs';
import { drink, item, keep } from './smallCasinoCatalogs';

/* What the front office of the BLVD apartments sells: things a cat who does not live there has no use for, and coffee. */

Object.assign(CATALOGS, {
  'blvd-desk': {
    title: 'Front Office',
    sub: 'The BLVD Apartments • a holiday motel once, home now',
    greeting: 'Are you on a lease, or are you a cat?',
    bye: 'The pool gate sticks a little',
    items: [
      drink('blv-coffee', 'Lobby Coffee', 'For residents. She pours one anyway. 🍹 for 20 s.', 2, 20, {}, 'LOU’S PICK'),
      keep('blv-key', 'Old Holiday Motel Key', 'Room 12, on a green tag. The door went in 2018.', 9),
      keep('blv-fern', 'A Fern in a Box', 'From under a window. It comes with the window’s opinion.', 12),
      keep('blv-tile', 'One Clay Roof Tile', 'Warm all day. He naps on it.', 6),
      item('blv-pack', 'Smokes', 'Pack Left in Number 230', '+20 smokes. Nobody asked for it back.', 12, { smokes: 20 }),
    ],
  },
  'chapel-bells': {
    title: 'Chapel of the Bells',
    sub: 'World famous since 1957 • no appointment, no questions',
    greeting: 'Bride or groom, sweetheart?',
    bye: 'Ring them on your way out',
    items: [
      keep('bel-certificate', 'Certificate of Marriage', 'To a sunbeam. Two strangers signed it.', 60),
      keep('bel-bell', 'A Small Gold Bell', 'For the collar. He hears himself coming now.', 15, [25, 'Rings with every step']),
      keep('bel-photo', 'Photo Under the Beams', 'Both of him look happy.', 25),
      item('bel-rice', 'Food', 'A Bag of Rice', 'To throw. Sprint +15% for 40 s: everybody chases somebody.', 3, { tip: 1, speed: 1.15, secs: 40, icon: '🍚' }),
      drink('bel-champagne', 'Plastic Glass of Champagne', 'The toast is short, the bubbles are not. 🍹 for 90 s.', 9, 90, {}, 'LOU’S PICK'),
    ],
  },
  'gun-club-shop': {
    title: 'Strip Gun Club',
    sub: 'The front desk • the range is for people with thumbs',
    greeting: 'Muffs on, whiskers in.',
    bye: 'Mind the lawn',
    items: [
      keep('sgc-target', 'Paper Target With One Claw Mark', 'Dead centre. Nobody saw how.', 8, [25, 'Best score of the day']),
      keep('sgc-muffs', 'Ear Muffs, Cat Size', 'He hears nothing and likes it.', 18),
      keep('sgc-shirt', 'Shirt: I SURVIVED THE FRONT DESK', 'It is very loud for a shirt.', 24),
      drink('sgc-water', 'Cold Water', 'From the machine by the lockers. 🍹 for 10 s.', 3, 10),
      item('sgc-pack', 'Smokes', 'Pack From the Lost and Found', '+20 smokes. Outside only.', 12, { smokes: 20 }),
    ],
  },
});
