// Species catalog: wildlife native to the Front Royal / Shenandoah Valley area, scoped per this repo's README
// (birds, fish, amphibians/reptiles -- small native wildlife, NOT the larger-animal scope covered by Menagerie).
//
// Sources (common-knowledge field-guide facts, not a single citation): Virginia DWR species pages, Cornell
// Lab of Ornithology (birds), and standard North American field guides for the fish/herp entries. Lengths are
// typical ADULT size ranges in meters.

export const CATEGORIES = ['bird', 'fish', 'reptile', 'amphibian'];

export const CATALOG = {
  'eastern-bluebird': {
    name: 'Eastern Bluebird', sciName: 'Sialia sialis', category: 'bird',
    habitat: 'open fields, orchards, fence lines -- common across the Shenandoah Valley',
    lengthM: [0.16, 0.21], builder: 'bird', preset: 'bluebird',
    locomotion: ['idle', 'fly'], notes: 'perches and hawks insects; not a flock/bird-strike risk species.',
  },
  'canada-goose': {
    name: 'Canada Goose', sciName: 'Branta canadensis', category: 'bird',
    habitat: 'rivers, ponds, open grass -- year-round resident, including near airfields',
    lengthM: [0.75, 1.1], builder: 'bird', preset: 'goose',
    locomotion: ['idle', 'walk', 'fly'], notes: 'flocking, grazes on grass, a real bird-strike risk species near runways.',
  },
  'smallmouth-bass': {
    name: 'Smallmouth Bass', sciName: 'Micropterus dolomieu', category: 'fish',
    habitat: 'the South Fork Shenandoah River and clear rocky streams', lengthM: [0.25, 0.5],
    builder: 'fish', preset: 'bass', locomotion: ['idle', 'swim'],
    notes: 'tied to avioweave/water habitats.',
  },
  'eastern-painted-turtle': {
    name: 'Eastern Painted Turtle', sciName: 'Chrysemys picta picta', category: 'reptile',
    habitat: 'slow water, ponds and river backwaters; basks on logs', lengthM: [0.1, 0.25],
    builder: 'turtle', preset: 'painted-turtle', locomotion: ['idle', 'walk'],
    notes: 'Virginia\'s most widespread basking turtle.',
  },
  'american-bullfrog': {
    name: 'American Bullfrog', sciName: 'Lithobates catesbeianus', category: 'amphibian',
    habitat: 'ponds, slow streams and wetland edges', lengthM: [0.09, 0.2],
    builder: 'frog', preset: 'bullfrog', locomotion: ['idle', 'hop'],
    notes: 'a real tadpole-to-adult metamorphosis -- the species used to demo @avioweave/growth\'s age lifecycle.',
  },
};

export const SPECIES_KEYS = Object.keys(CATALOG);
