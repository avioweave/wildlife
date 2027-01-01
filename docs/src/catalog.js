// Species catalog: wildlife native to the Front Royal / Shenandoah Valley area, scoped per this repo's README
// (birds, fish, amphibians/reptiles, and small native mammals -- NOT the larger-animal/livestock scope covered
// by Menagerie: no deer, bear, coyote, or farm/park megafauna here).
//
// Sources (common-knowledge field-guide facts, not a single citation): Virginia DWR species pages, Cornell
// Lab of Ornithology (birds), and standard North American field guides for the fish/herp/mammal entries.
// Lengths are typical ADULT size ranges in meters (snout-to-vent + tail for reptiles/mammals where relevant).

export const CATEGORIES = ['bird', 'fish', 'reptile', 'amphibian', 'mammal'];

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
  'northern-cardinal': {
    name: 'Northern Cardinal', sciName: 'Cardinalis cardinalis', category: 'bird',
    habitat: 'backyard thickets, woodland edges, feeders -- year-round resident, not migratory',
    lengthM: [0.21, 0.23], builder: 'bird', preset: 'cardinal',
    locomotion: ['idle', 'fly'], notes: 'Virginia\'s state bird; crested, seed-eating perching bird, non-flocking.',
  },
  'smallmouth-bass': {
    name: 'Smallmouth Bass', sciName: 'Micropterus dolomieu', category: 'fish',
    habitat: 'the South Fork Shenandoah River and clear rocky streams', lengthM: [0.25, 0.5],
    builder: 'fish', preset: 'bass', locomotion: ['idle', 'swim'],
    notes: 'tied to avioweave/water habitats.',
  },
  'brook-trout': {
    name: 'Brook Trout', sciName: 'Salvelinus fontinalis', category: 'fish',
    habitat: 'cold, clear mountain headwater streams in Shenandoah National Park', lengthM: [0.15, 0.3],
    builder: 'fish', preset: 'brook-trout', locomotion: ['idle', 'swim'],
    notes: "Virginia's official state fish; Shenandoah's only trout native to the watershed (not stocked rainbows/browns).",
  },
  'eastern-painted-turtle': {
    name: 'Eastern Painted Turtle', sciName: 'Chrysemys picta picta', category: 'reptile',
    habitat: 'slow water, ponds and river backwaters; basks on logs', lengthM: [0.1, 0.25],
    builder: 'turtle', preset: 'painted-turtle', locomotion: ['idle', 'walk'],
    notes: 'Virginia\'s most widespread basking turtle.',
  },
  'eastern-box-turtle': {
    name: 'Eastern Box Turtle', sciName: 'Terrapene carolina carolina', category: 'reptile',
    habitat: 'deciduous woodlands and brushy fields, not aquatic -- a terrestrial turtle', lengthM: [0.11, 0.2],
    builder: 'turtle', preset: 'box-turtle', locomotion: ['idle', 'walk'],
    notes: 'a hinged-plastron box turtle that can fully close its shell; Virginia state reptile.',
  },
  copperhead: {
    name: 'Copperhead', sciName: 'Agkistrodon contortrix', category: 'reptile',
    habitat: 'rocky wooded hillsides and talus slopes across the Blue Ridge/Shenandoah Valley',
    lengthM: [0.5, 0.9], builder: 'snake', preset: 'copperhead', locomotion: ['idle', 'slither'],
    notes: 'the only venomous snake common around Front Royal; hourglass-blotched pattern, ambush hunter.',
  },
  'american-bullfrog': {
    name: 'American Bullfrog', sciName: 'Lithobates catesbeianus', category: 'amphibian',
    habitat: 'ponds, slow streams and wetland edges', lengthM: [0.09, 0.2],
    builder: 'frog', preset: 'bullfrog', locomotion: ['idle', 'hop'],
    notes: 'a real tadpole-to-adult metamorphosis -- the species used to demo @avioweave/growth\'s age lifecycle.',
  },
  raccoon: {
    name: 'Raccoon', sciName: 'Procyon lotor', category: 'mammal',
    habitat: 'woodlands, streambanks and suburban edges across the valley; dexterous, nocturnal forager',
    lengthM: [0.6, 0.95], builder: 'mammal', preset: 'raccoon', locomotion: ['idle', 'walk'],
    notes: 'black facial mask and a bushy ringed tail; one of the most common small mammals seen near water.',
  },
  'virginia-opossum': {
    name: 'Virginia Opossum', sciName: 'Didelphis virginiana', category: 'mammal',
    habitat: 'woodlands, fencerows and suburban edges; denning in brush piles and hollow logs',
    lengthM: [0.6, 0.9], builder: 'mammal', preset: 'virginia-opossum', locomotion: ['idle', 'walk'],
    notes: "North America's only native marsupial; pale face, naked prehensile tail.",
  },
};

export const SPECIES_KEYS = Object.keys(CATALOG);
