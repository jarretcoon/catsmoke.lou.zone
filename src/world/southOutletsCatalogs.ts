import type { AbcItem, ShopCatalog } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * The shops of the Las Vegas South Premium Outlets (districts/heroSouthOutlets.district.ts): what F opens at each front. Same dialog and economy as every
 * other shop; outlet prices, which are lower, and the effects are cat logic.
 */
export const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id: `out-${id}`, cat, name, desc, price, fx, tag });
export const keep = (id: string, cat: string, name: string, desc: string, price: number, degen?: [number, string], tag?: string) => item(id, cat, name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) }, tag);
export const run = (id: string, cat: string, name: string, desc: string, price: number, speed: number, secs: number, icon: string, tag?: string) => item(id, cat, name, `${desc} Sprint +${Math.round((speed - 1) * 100)}% for ${secs} s.`, price, { speed, secs, icon }, tag);
export const food = (id: string, name: string, desc: string, price: number, tip: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, `${desc} Tips ×${tip} for ${secs / 60} min.`, price, { tip, speed: 1, secs, icon }, tag);
export const wear = (id: string, name: string, desc: string, price: number, key: string) => item(id, 'Accessories', name, `Wearable • +1 Swag. ${desc}`, price, { wear: key });
const shop = (title: string, what: string, greeting: string, bye: string, items: AbcItem[]): ShopCatalog => ({ title, sub: `Las Vegas South Premium Outlets • ${what}`, greeting, bye, items });

export const OUTLET: Record<string, ShopCatalog> = {
  'outlet-nike': shop('Nike Clearance Store', 'last season, still fast', 'Extra twenty off the back wall today.', 'Run safe', [
    run('nike-run', 'Shoes', 'Last Season’s Runners', 'Two pairs, because four paws.', 58, 1.2, 180, '👟', 'CLEARANCE'),
    keep('nike-sock', 'Apparel', 'Crew Socks, 6-Pack', 'He needs four. Two spares.', 12, [2, 'Sock Drawer']),
  ]),
  'outlet-adidas': shop('adidas Outlet', 'stripes by the pound', 'Lou! You brought your own stripes.', 'See you on the track', [
    run('adi-shell', 'Shoes', 'Shell Toes', 'White, three stripes, no laces needed.', 45, 1.18, 180, '👟'),
    keep('adi-track', 'Apparel', 'Track Jacket', 'Zips to the chin and over the ears.', 38, [5, 'Track Cat']),
  ]),
  'outlet-skechers': shop('Skechers', 'memory foam', 'Step on it. No, all four feet.', 'Walk easy', [
    run('ske-foam', 'Shoes', 'Memory Foam Slip-Ons', 'They remember every beetle.', 39, 1.12, 240, '👟'),
    keep('ske-insole', 'Shoes', 'Spare Insoles', 'Cut to size with one claw.', 9),
  ]),
  'outlet-famous': shop('Famous Footwear', 'buy one, get one half off', 'The second pair is half off. You need a second pair.', 'Come back for the other half', [
    run('fam-boot', 'Shoes', 'Rain Boots', 'It rained once, in March.', 24, 1.1, 180, '🥾'),
    keep('fam-box', 'Merch', 'An Empty Shoe Box', 'The best thing in the shop. He sat in it for an hour.', 1, [8, 'If I Fits'], 'LOU’S PICK'),
  ]),
  'outlet-levis': shop('Levi’s Outlet', 'denim', 'Waist? …Nine inches. Let me look in kids.', 'Wear them in', [
    keep('lev-501', 'Denim', '501s, Size Cat', 'Button fly, one extra hole for the tail.', 42, [6, 'Blue Jean Cat'], 'ICON'),
    keep('lev-trucker', 'Denim', 'Denim Jacket', 'Shrinks to fit. Has to.', 54, [6, 'Trucker Lou']),
  ]),
  'outlet-banana': shop('Banana Republic Factory', 'khaki, linen, more khaki', 'Everything in the store is fifty off. It always is.', 'Stay crisp', [
    keep('ban-linen', 'Apparel', 'Linen Shirt', 'Wrinkled before he reached the door.', 32, [4, 'Resort Wear']),
    keep('ban-belt', 'Accessories', 'Leather Belt', 'Goes round him three times.', 18),
  ]),
  'outlet-guess': shop('GUESS', 'the red triangle', 'Guess.', 'You guessed it', [
    keep('gue-tee', 'Apparel', 'Triangle Logo Tee', 'Black, one upside-down question.', 22, [4, 'Lucky GUESS']),
    keep('gue-watch', 'Accessories', 'Big Gold Watch', 'Wrong time, right wrist.', 68, [7, 'Watch Me']),
  ]),
  'outlet-madden': shop('Steve Madden', 'boots and platforms', 'These add four inches. You could use four inches.', 'Stomp safely', [
    keep('mad-platform', 'Shoes', 'Platform Boots', 'For once he can see over the counter.', 49, [7, 'Taller Cat']),
  ]),
  'outlet-calvin': shop('Calvin Klein', 'underwear with a waistband you can read', 'Black, white or grey?', 'Keep it simple', [
    keep('cal-brief', 'Underwear', 'Boxer Briefs, 3-Pack', 'He wears them as a hat.', 21, [6, 'Brief Encounter']),
    keep('cal-one', 'Fragrance', 'A Citrus Cologne', 'The whole nineties in one bottle.', 28, [3, 'Smells Expensive']),
  ]),
  'outlet-tommy': shop('Tommy Hilfiger', 'red, white and blue', 'Rugby stripes are on the left.', 'Ahoy', [
    keep('tom-rugby', 'Apparel', 'Rugby Shirt', 'Stripes over stripes.', 36, [5, 'Yacht Cat']),
    keep('tom-flag', 'Accessories', 'Flag Beach Towel', 'Six feet of towel, two of cat.', 19),
  ]),
  'outlet-polo': shop('Polo Ralph Lauren Factory', 'the small horse', 'The little horse comes in forty colors.', 'Ride on', [
    keep('pol-shirt', 'Apparel', 'Polo Shirt', 'There is a horse on it. Lou keeps an eye on the horse.', 44, [6, 'Polo Lou'], 'LOU’S PICK'),
    keep('pol-bear', 'Merch', 'A Bear in a Sweater', 'Better dressed than most of the Strip.', 48, [5, 'Bear Necessity']),
  ]),
  'outlet-eagle': shop('American Eagle', 'jeans and hoodies', 'Hey! Jeans are two for sixty.', 'Later!', [
    keep('eag-hood', 'Apparel', 'Soft Gray Hoodie', 'Hood up, nobody knows he is a cat.', 29, [4, 'Incognito']),
  ]),
  'outlet-truereligion': shop('True Religion Outlet', 'big stitches', 'Feel that stitching.', 'Bless', [
    keep('tru-jean', 'Denim', 'Horseshoe-Pocket Jeans', 'Very thick thread. Very tempting thread.', 58, [6, 'True Believer']),
  ]),
  'outlet-shoepalace': shop('Shoe Palace', 'a wall of sneakers', 'What size? …All of them?', 'Keep them clean', [
    run('pal-retro', 'Shoes', 'Retro High-Tops', 'Red and black, never to be creased.', 110, 1.25, 180, '👟', 'HOT'),
    keep('pal-lace', 'Shoes', 'Neon Laces', 'A toy with a second job.', 5, [3, 'On a String']),
  ]),
  'outlet-vans': shop('Vans Outlet', 'checkerboard', 'You skate?', 'Off the wall', [
    run('van-slip', 'Shoes', 'Checkerboard Slip-Ons', 'Slipped on, slipped off, slipped on.', 34, 1.15, 180, '👟'),
    keep('van-deck', 'Skate', 'A Used Skateboard', 'He rode it as far as the fountain.', 26, [7, 'Skate Cat']),
  ]),
  'outlet-converse': shop('Converse', 'the star on the ankle', 'High or low?', 'Stay classic', [
    run('con-high', 'Shoes', 'High-Tops', 'Canvas, rubber, one good scratch.', 36, 1.12, 180, '👟'),
  ]),
  'outlet-newbalance': shop('New Balance Factory Store', 'gray shoes, serious people', 'Dads and joggers to the left.', 'Go the distance', [
    run('new-dad', 'Shoes', 'Gray Dad Shoes', 'Wide fit. He has opinions about lawns now.', 62, 1.2, 240, '👟', 'LOU’S PICK'),
    keep('new-band', 'Training', 'Headband', 'Keeps the ears out of the way.', 8),
  ]),
  'outlet-underarmour': shop('Under Armour Factory House', 'tight and fast', 'You here to work?', 'Protect this house', [
    run('und-top', 'Training', 'Compression Top', 'Half the cat, all the speed.', 31, 1.18, 180, '💪'),
  ]),
  'outlet-gap': shop('Gap Factory', 'sweatshirts with one word on them', 'Hoodies are half off.', 'Fall into it', [
    keep('gap-hood', 'Apparel', 'The Logo Hoodie', 'Navy. Three letters. Warm.', 24, [4, 'Mind the Gap']),
  ]),
  'outlet-timberland': shop('Timberland', 'yellow boots', 'Waterproof. In the desert, but still.', 'Watch your step', [
    run('tim-boot', 'Shoes', 'Six-Inch Yellow Boots', 'Heavy, dry, unstoppable.', 88, 1.14, 240, '🥾'),
  ]),
  'outlet-samsonite': shop('Samsonite', 'for everything you just bought', 'First the shoes, then the suitcase. Everybody.', 'Safe travels', [
    keep('sam-case', 'Luggage', 'Hard-Shell Carry-On', 'Four wheels. One cat fits, with snacks.', 72, [6, 'Carry-On Cat'], 'LOU’S PICK'),
    keep('sam-tag', 'Luggage', 'Luggage Tag', 'It says LOU, THE STRIP.', 6),
  ]),
  'outlet-coach': shop('Coach Outlet', 'totes and wristlets', 'Everything has the C on it.', 'Carry on', [
    keep('coa-tote', 'Bags', 'Signature Tote', 'Lou looks out of it better than any small dog.', 128, [8, 'Tote Cat']),
    keep('coa-fob', 'Bags', 'Leather Key Fob', 'A car. He has several.', 22),
  ]),
  'outlet-kors': shop('Michael Kors Outlet', 'gold initials', 'It is seventy percent off seventy percent off.', 'Jet set', [
    keep('kor-watch', 'Accessories', 'Rose Gold Watch', 'Heavy enough to walk in circles.', 95, [7, 'Jet-Set Cat']),
    keep('kor-wallet', 'Bags', 'Initials Wallet', 'For the cash that is left.', 39),
  ]),
  'outlet-vera': shop('Vera Bradley', 'quilted flowers', 'This print is retired, so it is very special.', 'Bloom!', [
    keep('ver-duffel', 'Bags', 'Quilted Duffel', 'So many flowers that he sneezed.', 46, [5, 'In Full Bloom']),
  ]),
  'outlet-columbia': shop('Columbia Factory Store', 'jackets, in the desert', 'Going up to Mount Charleston? No? Just cold in the casino?', 'Stay warm', [
    keep('col-fleece', 'Outdoor', 'Fleece Vest', 'For blackjack rooms kept at sixty degrees.', 27, [4, 'AC Survivor']),
    wear('col-cap', 'Trail Cap', 'Mesh back, brim for the noon sun.', 16, 'trucker-hat'),
  ]),
  'outlet-northface': shop('The North Face Outlet', 'more jackets', 'Good to thirty below. It is ninety out.', 'Never stop', [
    keep('nor-puff', 'Outdoor', 'Black Puffer Jacket', 'Twice the cat.', 118, [8, 'Puffed Up']),
  ]),
  'outlet-reebok': shop('Reebok Outlet', 'classics', 'White on white on white.', 'Keep moving', [
    run('ree-classic', 'Shoes', 'White Leather Classics', 'White for about a block.', 42, 1.14, 180, '👟'),
  ]),
  'outlet-puma': shop('PUMA Outlet', 'the other big cat', 'Is that… are you two related?', 'Forever faster', [
    run('pum-suede', 'Shoes', 'Suede Classics', 'From one cat to another.', 40, 1.2, 180, '👟', 'FAMILY'),
    keep('pum-tee', 'Apparel', 'Leaping Cat Tee', 'He says the pose is wrong.', 18, [6, 'Cat on Cat']),
  ]),
  'outlet-crocs': shop('Crocs', 'holes on purpose', 'Pick your charms!', 'Comfy!', [
    run('cro-clog', 'Shoes', 'Lime Clogs', 'Sport mode is the strap.', 29, 1.1, 300, '🐊', 'SPORT MODE'),
    keep('cro-charm', 'Shoes', 'Fish Charm', 'It snaps in. He snapped it out.', 5),
  ]),
  'outlet-fivebelow': shop('Five Below', 'five dollars, mostly', 'It’s five! Or it’s five-fifty-five.', 'Let go and have fun', [
    keep('fiv-plush', 'Toys', 'Squishy Taco', 'Bitten twice.', 5, [3, 'Taco Tuesday']),
    keep('fiv-light', 'Room', 'LED Strip Lights', 'His box glows purple now.', 5, [3, 'Mood Lighting']),
  ]),
  'outlet-carters': shop('Carter’s', 'very small clothes', 'Aww. Three months or six?', 'Night night', [
    keep('car-onesie', 'Baby', 'Duck Onesie', 'It fits. Nobody may ever know.', 11, [7, 'Tell No One'], 'LOU’S PICK'),
  ]),
  'outlet-round1': shop('Round1 Arcade', 'games, claw machines and karaoke', 'Tap the card, pick a game!', 'Come back with more friends', [
    keep('rou-claw', 'Games', 'Ten Tries at the Claw', 'He climbed in through the prize flap. Allowed, apparently.', 10, [9, 'The Claw'], 'LOU’S PICK'),
    keep('rou-drum', 'Games', 'Big Drum, One Song', 'Full combo, all tail.', 3, [4, 'Drum Master']),
    food('rou-pizza', 'Arcade Pizza', 'Tastes of tokens.', 9, 1.2, 120, '🍕'),
  ]),
  'outlet-lids': shop('Lids', 'a hat for every team', 'We can stitch his name on it.', 'Tip of the hat', [
    wear('lid-cap', 'Snapback, Name Stitched', 'It says LOU, a little to the left.', 28, 'trucker-hat'),
  ]),
  'outlet-clarks': shop('Clarks', 'sensible shoes', 'Shall we measure those feet?', 'Mind how you go', [
    run('cla-desert', 'Shoes', 'Desert Boots', 'In the right place at last.', 52, 1.12, 300, '🥾'),
  ]),
  'outlet-perfumania': shop('Perfumania', 'every smell at once', 'Try this. And this. And this.', 'You smell like all of it', [
    keep('per-mist', 'Fragrance', 'Tester Cloud', 'He sneezed eleven times and tipped the lady.', 6, [4, 'Eau de Lou']),
    keep('per-gold', 'Fragrance', 'A Very Gold Bottle', 'Empty in a week, kept forever.', 34),
  ]),
  'outlet-viva': shop('Viva Vegas Gifts', 'magnets, dice, shot glasses', 'Three for ten on the magnets!', 'Viva!', [
    keep('viv-magnet', 'Gifts', 'Welcome Sign Magnet', 'The sign is three miles up the road.', 4, [2, 'Tourist']),
    keep('viv-dice', 'Gifts', 'Fuzzy Dice', 'Bitten, batted, hung on the mirror.', 9, [5, 'Snake Eyes'], 'LOU’S PICK'),
    wear('viv-shade', 'Neon Plastic Shades', 'It is bright out there.', 8, 'cheap-shades'),
  ]),
  'outlet-dickies': shop('Dickies', 'work clothes', 'What line of work?', 'Back to it', [
    keep('dic-874', 'Work', 'Work Pants', 'He has had eleven jobs. None needed pants.', 25, [5, 'Employee of the Month']),
  ]),
  'outlet-rackroom': shop('Rack Room Shoes', 'racks of them', 'Sandals are by the window.', 'Happy feet', [
    run('rac-sandal', 'Shoes', 'Pool Slides', 'Flap, flap, flap, flap.', 17, 1.08, 240, '🩴'),
  ]),
  'outlet-food': shop('South Food Court', 'pretzels, pizza, cinnamon rolls', 'Line starts here. Free samples if you look sad.', 'Tray return’s on the right', [
    food('foo-pretzel', 'Auntie Anne’s Pretzel', 'Buttered, salted, shared with nobody.', 6, 1.2, 120, '🥨', 'LOU’S PICK'),
    food('foo-slice', 'Sbarro Slice', 'Hangs over both sides of the plate.', 7, 1.25, 120, '🍕'),
    food('foo-roll', 'Cinnabon', 'The icing is on his whiskers until Tuesday.', 6, 1.3, 180, '🧁'),
    food('foo-stir', 'Stir Fry 88', 'Orange chicken, double orange.', 11, 1.35, 180, '🍗'),
    run('foo-julius', 'Drinks', 'Orange Julius', 'Froth and speed.', 6, 1.2, 90, '🍊'),
  ]),
  'outlet-directory': shop('Mall directory', '130 shops, two food courts, one map', 'YOU ARE HERE. So is Lou.', 'Happy hunting', [
    keep('dir-map', 'Free', 'Folded Mall Map', 'He folded it back wrong.', 0, [1, 'You Are Here'], 'FREE'),
    keep('dir-coupon', 'Free', 'Coupon Book', 'Good for ten percent off things already seventy off.', 5, [3, 'Coupon Cat']),
  ]),
};
Object.assign(CATALOGS, OUTLET);
