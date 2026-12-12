/* Everything that changes per client lives here. */
const still = matchMedia('(prefers-reduced-motion: reduce)').matches // no scroll hints when nothing moves
ScrollBuild.create('#scroll-build', {
  path: 'scroll-build/frames-together',
  frames: 73,
  firstImage: 'scroll-build/stills/open.jpg',
  finishedImage: 'scroll-build/stills/whole.jpg',
  alt: 'The layers of a double smash burger float above a wooden board and come together as you scroll, until the bun lands on top.',
  scrollScreens: 4.5,                    // higher = slower
  phone: { scrollScreens: 4.5, pause: 0 },
  focus: { x: 0.5, y: 0.5 },
  colors: { panel: '#1b1c19', text: '#fbf3e4', muted: '#c2baa9', accent: '#f7ac1e', 'button-text': '#1b1408' },
  button: { label: 'See the menu', href: '#menu' },
  stages: [
    { frame: 0,  label: 'The layers', title: 'Everything in it', text: 'Brioche, onion, pickles, tomato, beef, cheddar, lettuce and ember sauce.' + (still ? '' : ' Keep scrolling to put it together.') },
    { frame: 29, label: 'The base',   title: 'Lettuce goes first', text: 'Crisp lettuce over ember sauce, so the bottom bun stays dry.', length: 1.5 },
    { frame: 45, label: 'The smash',  title: 'Two patties, two cheddars', text: 'Pressed thin so the edges go dark and crisp. Cheddar goes on while the beef is still on the heat.' },
    { frame: 57, label: 'The crunch', title: 'Tomato, pickle, onion', text: 'Thick tomato, crinkle-cut pickles and red onion in rings. The cold, sharp part.' },
    { frame: 72, label: 'The bun',    title: 'The Double Ember', text: 'Toasted brioche on top, and it is ready to eat.' },
  ],
})
