// Real photography (Unsplash, free for commercial use). Same image library as ubiqautomation.com.
// Swap any of these for your own project photos later: keep the keys, change the IDs or use local files.

export const photo = (id: string, w = 800) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

export const IMG = {
  // Auth
  signInHero: photo('1748063578185-3d68121b11ff', 1200), // modern villa at dusk, warm interior light
  signUpHero: photo('1544984243-ec57ea16fe25', 1200), // hillside villa and pool at sunset

  // Home rooms
  living: photo('1600607687939-ce8a6c25118c'),
  dining: photo('1617806118233-18e1de247200'),
  master: photo('1616594039964-ae9021a400a0'),
  kitchen: photo('1484154218962-a197022b5858'),
  theatre: photo('1593784991251-92ded75ea290'),
  exterior: photo('1613490493576-7fde63acd811'),
  study: photo('1497366754035-f200968a6e72'),
  lighting: photo('1600121848594-d8644e57abab'),
  guest: photo('1631049307264-da0ec9d70304'),

  // Home scenes
  morning: photo('1600607687644-c7171b42498f'),
  warm: photo('1618221195710-dd6b41faaea6'),
  dinner: photo('1414235077428-338989a2e8c0'), // warm dinner table
  movie: photo('1593784991251-92ded75ea290'),
  reading: photo('1586023492125-27b2c045efd7'),
  leave: photo('1600047509807-ba8f99d2cdde'),
  monsoon: photo('1600210492493-0946911123ea'),
  goodnight: photo('1616594039964-ae9021a400a0'),
  party: photo('1551882547-ff40c63fe5fa'),

  // Business (clinic)
  reception: photo('1524758631624-e2822e304c36'),
  waiting: photo('1567767292278-a4f21aa2d36e'),
  consult1: photo('1629909613654-28e377c37b09'),
  consult2: photo('1588776814546-1ffcf47267a5'),
  pharmacy: photo('1631217868264-e5b90bb7e133'),
  staff: photo('1497366811353-6870744d04b2'),
  corridor: photo('1497366216548-37526070297c'),

  // Places
  homeExterior: photo('1748063578185-3d68121b11ff', 600),
  clinicExterior: photo('1629909613654-28e377c37b09', 600),
};
