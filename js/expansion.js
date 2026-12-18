/* ───────────────── HALF-LIGHT · Overkill expansion data ───────────────── */
'use strict';

(function () {
  const cards = {
    aurora: {
      name: 'Aurora', cost: 1, icon: 'aurora',
      flavor: 'The dark, briefly willing to be beautiful.',
      dawn: { dmg: 5, tilt: 1 },
      dusk: { block: 5, tilt: -1 }
    },
    prism: {
      name: 'Prism', cost: 1, icon: 'prism',
      flavor: 'One light enters; a dozen leave.',
      dawn: { dmg: 4, draw: 1 },
      dusk: { weak: 1, draw: 1 }
    },
    meridian: {
      name: 'Meridian', cost: 2, icon: 'meridian', rare: true,
      flavor: 'The exact line where the day turns.',
      dawn: { dmg: 12, tilt: 2 },
      dusk: { block: 12, tilt: -2 }
    },
    penumbra: {
      name: 'Penumbra', cost: 1, icon: 'penumbra',
      flavor: 'The soft edge before the dark bites.',
      dawn: { block: 6, weak: 1 },
      dusk: { dmg: 6, hush: true }
    },
    zenith: {
      name: 'Zenith', cost: 2, icon: 'zenith', rare: true,
      flavor: 'The highest point, and the shortest breath.',
      dawn: { dmg: 9, energy: 1 },
      dusk: { block: 9, heal: 3 }
    },
    umbra: {
      name: 'Umbra', cost: 0, icon: 'umbra', rare: true,
      flavor: 'The last shadow, and it is yours.',
      dawn: { dmg: 3, tilt: 1, purge: true },
      dusk: { weak: 1, tilt: -1, purge: true }
    }
  };

  const enemies = [
    {
      id: 'glasswright', numeral: 'III', name: 'The Glasswright', short: 'Glasswright', hp: 68,
      epithet: 'Every shard is a small, sharp dawn',
      intro: 'Light catches on a thousand edges. None of them are kind.',
      fallLine: 'The Glasswright shatters into a quiet rain of light.',
      pattern: [
        { name: 'Shardfall', dmg: 6, hits: 2 },
        { name: 'Mirror Ward', block: 12, tilt: 1 },
        { name: 'Prism Cut', dmg: 16 },
        { name: 'Refract', hush: true, block: 8 },
        { name: 'Shatter', dmg: 20 }
      ]
    }
  ];

  const boons = [
    {
      id: 'sunstone', name: 'Sunstone', icon: 'sunstone',
      desc: 'Dawn halves deal +2 damage.',
      flavor: 'A warm stone that remembers noon.'
    },
    {
      id: 'moonwell', name: 'Moonwell', icon: 'moonwell',
      desc: 'Dusk halves grant +2 Ward.',
      flavor: 'A cup of still water. The moon is always in it.'
    },
    {
      id: 'twinflame', name: 'Twinflame', icon: 'twinflame',
      desc: 'Start each battle with 1 extra Light on turn 1.',
      flavor: 'Two small fires, leaning toward each other.'
    },
    {
      id: 'horizon', name: 'Horizon Walker', icon: 'horizon',
      desc: 'Start each battle with Horizon at +1 (toward Daybreak).',
      flavor: 'One step closer to the edge of the sky.'
    },
    {
      id: 'emberheart', name: 'Emberheart', icon: 'emberheart',
      desc: 'Max HP +8 and heal 8 when the boon is chosen.',
      flavor: 'The fire does not ask permission. It simply makes room.'
    },
    {
      id: 'lantern', name: 'Lantern', icon: 'lantern',
      desc: 'Draw 1 extra card at the start of each turn.',
      flavor: 'A small light, carried. It shows you one more thing.'
    },
    {
      id: 'thorn', name: 'Thornwake', icon: 'thorn',
      desc: 'The first time each battle you would drop to 0 HP or below, survive at 1 HP.',
      flavor: "The garden's oldest promise: not today."
    },
    {
      id: 'echo', name: 'Echo', icon: 'echo',
      desc: 'The first card you play each turn is echoed (played twice).',
      flavor: 'Say it once. The sky says it back.'
    }
  ];

  const icons = {
    aurora: '<path d="M4 20c1-7 3-13 6-16 2 3 2 9 1 16"/><path d="M10 20c1-8 3-14 6-17 2 4 2 10 1 17"/><path d="M16 20c1-6 2-11 4-14"/><path d="M3 20h18"/><path d="M5 5.5l.6 1.6 1.6.6-1.6.6L5 9.9l-.6-1.6-1.6-.6 1.6-.6z" fill="currentColor" stroke="none" opacity=".7"/>',
    prism: '<path d="M12 4 20.5 19.5h-17z"/><path d="M2 9.5h7M14.5 11l7-2M15 14.5h6.5M15.5 18l5.5 2.5"/>',
    meridian: '<path d="M3 16h18M6.5 16a5.5 5.5 0 0 1 11 0"/><path d="M12 3.5v4M5.2 6.8l2.4 2.4M18.8 6.8l-2.4 2.4"/><path d="M8 20h8"/>',
    penumbra: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none" opacity=".32"/><path d="M12 4v16M5.5 7.5l2 2M4.2 12.5l2.6 2.6M6.5 17.5l2 2" opacity=".75"/>',
    zenith: '<path d="M3 20 10 8l4 6 2-3 5 9z"/><circle cx="17.5" cy="4.8" r="2"/><path d="M17.5 1v1M21.3 4.8h-1M20.2 2.1l-.7.7"/>',
    umbra: '<path d="M16 4a8 8 0 1 0 4 12 6.5 6.5 0 0 1-4-12z"/><path d="M9.5 9.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="currentColor" stroke="none" opacity=".75"/>',
    sunstone: '<path d="M12 2.8 18.5 8 12 21.2 5.5 8z"/><path d="M5.5 8h13M12 2.8v18.4M8.8 8l3.2 13.2L15.2 8"/><path d="M12 10.5l1.4 1.8-1.4 3-1.4-3z" fill="currentColor" stroke="none" opacity=".55"/>',
    moonwell: '<path d="M14.5 3.5a6.5 6.5 0 1 0 4 11.5 5.5 5.5 0 0 1-4-11.5z"/><path d="M4 17.5c2-1.4 4-1.4 6 0s4 1.4 6 0 3-1.2 4-.6M6 21c1.5-1 3-1 4.5 0s3 1 4.5 0"/>',
    twinflame: '<path d="M8 3.5c1.2 2.4 3.2 3.6 3.2 6.4a3.2 3.2 0 0 1-6.4 0c0-1.2.5-2.1 1.3-2.9.2 1 .7 1.7 1.3 2C7.2 7 7.5 5.2 8 3.5z"/><path d="M16 6.5c1.2 2.4 3.2 3.6 3.2 6.4a3.2 3.2 0 0 1-6.4 0c0-1.2.5-2.1 1.3-2.9.2 1 .7 1.7 1.3 2C15.2 10 15.5 8.2 16 6.5z"/><path d="M5 20h14"/>',
    horizon: '<path d="M3 17h18M7 17a5 5 0 0 1 10 0"/><path d="M12 5v3M5.5 8.5l2 2M18.5 8.5l-2 2"/><path d="M8 21h8"/>',
    emberheart: '<path d="M12 20.5s-7.2-4.4-7.2-9.5A4.1 4.1 0 0 1 12 8.2a4.1 4.1 0 0 1 7.2 2.8c0 5.1-7.2 9.5-7.2 9.5z"/><path d="M12 10.5c.9 1.7 2.2 2.6 2.2 4.2a2.2 2.2 0 0 1-4.4 0c0-1.6 1.3-2.5 2.2-4.2z" fill="currentColor" stroke="none" opacity=".55"/>',
    lantern: '<path d="M9 3h6M12 3v3M7 9c0-2 2-3 5-3s5 1 5 3v7c0 2-2 3-5 3s-5-1-5-3z"/><path d="M9 21h6M12 17v4"/><path d="M12 9.5c1 1.5 1.8 2.2 1.8 3.5a1.8 1.8 0 0 1-3.6 0c0-1.3.8-2 1.8-3.5z" fill="currentColor" stroke="none" opacity=".55"/>',
    thorn: '<path d="M5 20c2-6 5-10 9-12 2-1 4-2 5-4"/><path d="M8 15l-3-1M10 11l-1-3M13 8l3 1M15 6l-1-3M6 19l3 1"/><path d="M18 4l1.5-1.5" opacity=".7"/>',
    echo: '<circle cx="7.5" cy="12" r="2" fill="currentColor" stroke="none"/><path d="M10.5 8.5a5 5 0 0 1 0 7M13.5 6a8.5 8.5 0 0 1 0 12M16.5 3.5a12 12 0 0 1 0 17"/>'
  };

  window.HL_EXPANSION = { cards: cards, enemies: enemies, boons: boons, icons: icons };
})();
