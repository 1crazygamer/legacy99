export const POSITIONS = ['PG', 'SG', 'SF', 'PF', 'C'];

/**
 * Curated, position-locked NBA archetypes.
 * Base attributes are calibrated so rookies start at 70-71 OVR before
 * allocating 15 starter points (yielding realistic 71-74 OVR rookies).
 */
export const ARCHETYPES_BY_POS = {
  PG: [
    {
      name: 'Floor General',
      tagline: 'Elite playmaker & pick-and-roll maestro with poised defense.',
      attrs: { shooting: 71, finishing: 66, playmaking: 76, perimDef: 70, intDef: 58, athleticism: 70 }
    },
    {
      name: 'Shot-Creating Playmaker',
      tagline: 'Off-the-dribble 3PT threat who breaks down switches.',
      attrs: { shooting: 75, finishing: 69, playmaking: 73, perimDef: 65, intDef: 56, athleticism: 71 }
    },
    {
      name: '3-and-D Guard',
      tagline: 'Point-of-attack perimeter clamp and reliable catch-and-shoot sniper.',
      attrs: { shooting: 74, finishing: 66, playmaking: 68, perimDef: 76, intDef: 61, athleticism: 71 }
    },
    {
      name: 'Slashing Playmaker',
      tagline: 'Explosive first step, rim pressure, and drive-and-kick vision.',
      attrs: { shooting: 66, finishing: 75, playmaking: 73, perimDef: 68, intDef: 60, athleticism: 76 }
    }
  ],
  SG: [
    {
      name: '3-Level Scorer',
      tagline: 'Pure bucket getter lethal from deep, mid-range, and the cup.',
      attrs: { shooting: 75, finishing: 72, playmaking: 68, perimDef: 66, intDef: 58, athleticism: 71 }
    },
    {
      name: '2-Way Sharpshooter',
      tagline: 'Deadeye perimeter spacing paired with disciplined wing defense.',
      attrs: { shooting: 75, finishing: 67, playmaking: 66, perimDef: 74, intDef: 62, athleticism: 70 }
    },
    {
      name: 'Slashing Wing',
      tagline: 'High-flying finisher who dominates transition and draws contact.',
      attrs: { shooting: 67, finishing: 76, playmaking: 67, perimDef: 70, intDef: 64, athleticism: 76 }
    },
    {
      name: 'Perimeter Lockdown',
      tagline: 'Relentless ballhawk who shuts down opposing stars and forces steals.',
      attrs: { shooting: 69, finishing: 69, playmaking: 66, perimDef: 77, intDef: 66, athleticism: 73 }
    }
  ],
  SF: [
    {
      name: '2-Way Creator',
      tagline: 'Balanced modern franchise wing who impacts every possession.',
      attrs: { shooting: 71, finishing: 71, playmaking: 68, perimDef: 72, intDef: 66, athleticism: 72 }
    },
    {
      name: 'Point Forward',
      tagline: 'Oversized primary facilitator who dictates tempo and mismatches.',
      attrs: { shooting: 69, finishing: 70, playmaking: 75, perimDef: 69, intDef: 67, athleticism: 71 }
    },
    {
      name: '3-and-D Wing',
      tagline: 'Switchable 1-through-4 defender with lethal perimeter touch.',
      attrs: { shooting: 74, finishing: 68, playmaking: 64, perimDef: 75, intDef: 70, athleticism: 71 }
    },
    {
      name: 'Slashing Finisher',
      tagline: 'Explosive downhill wing built to finish through paint traffic.',
      attrs: { shooting: 66, finishing: 76, playmaking: 66, perimDef: 70, intDef: 69, athleticism: 76 }
    }
  ],
  PF: [
    {
      name: '2-Way Stretch Four',
      tagline: 'Floor-spacing forward with switchable perimeter and paint help.',
      attrs: { shooting: 74, finishing: 69, playmaking: 64, perimDef: 70, intDef: 72, athleticism: 70 }
    },
    {
      name: 'Point Forward',
      tagline: 'Versatile frontcourt playmaking hub with rebound-and-run vision.',
      attrs: { shooting: 69, finishing: 71, playmaking: 74, perimDef: 69, intDef: 70, athleticism: 71 }
    },
    {
      name: 'Paint Beast',
      tagline: 'Relentless low-post finisher, glass dominator, and interior bully.',
      attrs: { shooting: 60, finishing: 76, playmaking: 61, perimDef: 66, intDef: 77, athleticism: 74 }
    },
    {
      name: 'Rim-Running Defender',
      tagline: 'Switch-everything lob threat and weakside shot-blocking eraser.',
      attrs: { shooting: 63, finishing: 73, playmaking: 62, perimDef: 73, intDef: 75, athleticism: 76 }
    }
  ],
  C: [
    {
      name: 'Stretch Big',
      tagline: 'Pick-and-pop five who pulls rim protectors out to the arc.',
      attrs: { shooting: 74, finishing: 71, playmaking: 63, perimDef: 63, intDef: 74, athleticism: 67 }
    },
    {
      name: 'Paint Beast',
      tagline: 'Dominant post scorer, putback machine, and physical rim bruiser.',
      attrs: { shooting: 58, finishing: 77, playmaking: 60, perimDef: 61, intDef: 76, athleticism: 71 }
    },
    {
      name: 'Defensive Anchor',
      tagline: 'Backline paint patroller, shot blocker, and rebounding general.',
      attrs: { shooting: 59, finishing: 72, playmaking: 62, perimDef: 66, intDef: 78, athleticism: 71 }
    },
    {
      name: 'Playmaking Glass Cleaner',
      tagline: 'High-post passing hub who owns the boards and triggers cutters.',
      attrs: { shooting: 66, finishing: 71, playmaking: 74, perimDef: 64, intDef: 74, athleticism: 68 }
    }
  ]
};

export function getArchetypesForPosition(pos) {
  return ARCHETYPES_BY_POS[pos] || ARCHETYPES_BY_POS.PG;
}

export function getDefaultArchetype(pos) {
  return getArchetypesForPosition(pos)[0];
}

export function getArchetypeSpec(pos, name) {
  const list = getArchetypesForPosition(pos);
  return list.find((a) => a.name === name) || list[0];
}

export function isValidArchetypeForPosition(pos, name) {
  return getArchetypesForPosition(pos).some((a) => a.name === name);
}

const POS_WEIGHTS = {
  PG: { shooting: 0.24, finishing: 0.16, playmaking: 0.26, perimDef: 0.15, intDef: 0.05, athleticism: 0.14 },
  SG: { shooting: 0.27, finishing: 0.20, playmaking: 0.15, perimDef: 0.17, intDef: 0.06, athleticism: 0.15 },
  SF: { shooting: 0.22, finishing: 0.20, playmaking: 0.14, perimDef: 0.18, intDef: 0.11, athleticism: 0.15 },
  PF: { shooting: 0.18, finishing: 0.22, playmaking: 0.10, perimDef: 0.14, intDef: 0.22, athleticism: 0.14 },
  C:  { shooting: 0.13, finishing: 0.24, playmaking: 0.08, perimDef: 0.09, intDef: 0.32, athleticism: 0.14 }
};

export function calcPlayerOVR(attrs, pos) {
  const weights = POS_WEIGHTS[pos] || {
    shooting: 0.20, finishing: 0.20, playmaking: 0.16, perimDef: 0.16, intDef: 0.14, athleticism: 0.14
  };
  let raw = 0;
  for (const k in weights) {
    raw += (attrs[k] || 70) * weights[k];
  }
  return Math.min(99, Math.max(60, Math.round(raw)));
}
