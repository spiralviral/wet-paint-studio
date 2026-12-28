import {
  PINNED_COMMIT_DATE,
  PINNED_COMMIT_SHA,
  PINNED_GAME_VERSION,
  PINNED_REPO_NAME,
  type CanonRecord,
  type GamePackCanon,
  type SourceFileHash,
} from '../types/studioCanon';

export const PINNED_SOURCE_FILES: SourceFileHash[] = [
  {
    path: 'public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md',
    sha256: '3e81b42c8e80',
    byteLength: 27070,
    domain: 'Story Bible',
  },
  {
    path: 'src/types/game.ts',
    sha256: '28944c8732e5',
    byteLength: 11857,
    domain: 'Type Contracts',
  },
  {
    path: 'src/data/rules.ts',
    sha256: '8166c39e3665',
    byteLength: 3050,
    domain: 'Rules & Mechanics',
  },
  {
    path: 'src/data/itemsAndScars.ts',
    sha256: 'd6078d9cba41',
    byteLength: 4817,
    domain: 'Ten Pockets & Scars',
  },
  {
    path: 'src/data/relics.ts',
    sha256: '43f8b155e693',
    byteLength: 1907,
    domain: 'Relics',
  },
  {
    path: 'src/data/canvases.ts',
    sha256: '7915bdeaf491',
    byteLength: 4222,
    domain: 'Canvases',
  },
  {
    path: 'src/data/rumours.ts',
    sha256: 'e43c093ba2b2',
    byteLength: 3480,
    domain: 'Rumours',
  },
  {
    path: 'src/data/thirtiethName.ts',
    sha256: 'e524c15d3851',
    byteLength: 2032,
    domain: 'Thirtieth Name Clues',
  },
  {
    path: 'src/data/companions.ts',
    sha256: 'a47419767ed7',
    byteLength: 12612,
    domain: 'Companions',
  },
  {
    path: 'src/data/cityTime.ts',
    sha256: '0e9b559c7667',
    byteLength: 6065,
    domain: 'City Time & Locations',
  },
  {
    path: 'src/data/encountersData.ts',
    sha256: '27e452bb042f',
    byteLength: 8233,
    domain: 'Encounters',
  },
  {
    path: 'src/data/endings.ts',
    sha256: '993f14219ffe',
    byteLength: 4896,
    domain: 'Endings',
  },
  {
    path: 'src/data/replayModes.ts',
    sha256: 'f47c196cbf51',
    byteLength: 3714,
    domain: 'Replay Modes',
  },
  {
    path: 'src/data/characters.ts',
    sha256: '8fca8976e562',
    byteLength: 3177,
    domain: 'Characters',
  },
  {
    path: 'src/data/story.ts',
    sha256: '0f814c85428b',
    byteLength: 10726,
    domain: 'Chapters & Scenes',
  },
];

const meta = (sourceFile: string, canonStatus: 'established' | 'provisional' = 'established') => ({
  sourceFile,
  sourceCommit: PINNED_COMMIT_SHA,
  canonStatus,
});

export function createPinnedCanonSnapshot(): GamePackCanon {
  const traits: CanonRecord[] = [
    { id: 'law', label: 'Law', lowLabel: 'Chaos', highLabel: 'Law', min: -10, max: 10, start: 0, _meta: meta('src/data/rules.ts') },
    { id: 'good', label: 'Good', lowLabel: 'Evil', highLabel: 'Good', min: -10, max: 10, start: 0, _meta: meta('src/data/rules.ts') },
    { id: 'honesty', label: 'Honesty', lowLabel: 'Lies', highLabel: 'Honesty', min: -10, max: 10, start: 0, _meta: meta('src/data/rules.ts') },
    { id: 'mercy', label: 'Mercy', lowLabel: 'Hard', highLabel: 'Mercy', min: -10, max: 10, start: 0, _meta: meta('src/data/rules.ts') },
    { id: 'greed', label: 'Greed', lowLabel: 'Sparse', highLabel: 'Greed', min: -10, max: 10, start: 0, _meta: meta('src/data/rules.ts') },
    { id: 'self', label: 'Self', lowLabel: 'Slipping', highLabel: 'Steady', min: -10, max: 10, start: 0, _meta: meta('src/data/rules.ts') },
  ];

  const skills: CanonRecord[] = [
    { id: 'eye', label: 'Eye', startingBonus: 4, note: 'Notices paint layers, gaps, and weaknesses.', _meta: meta('src/data/rules.ts') },
    { id: 'mouth', label: 'Mouth', startingBonus: 3, note: 'Talks past uniforms, crowds, and doubts.', _meta: meta('src/data/rules.ts') },
    { id: 'hands', label: 'Hands', startingBonus: 1, note: 'Strikes, latches, and holds.', _meta: meta('src/data/rules.ts') },
    { id: 'legs', label: 'Legs', startingBonus: 0, note: 'Stairs, sills, and getting clear.', _meta: meta('src/data/rules.ts') },
  ];

  const scars: CanonRecord[] = [
    { id: 'scar_1', roll: 1, name: 'Split knuckles', costNow: 'Hands −1 until rest.', leaves: 'Hands +1 permanently.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'scar_2', roll: 2, name: 'Broken nose', costNow: 'Strangers are warier.', leaves: 'Drinkers at Philo’s trust him.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'scar_3', roll: 3, name: 'Cracked rib', costNow: 'Legs −1 this chapter.', leaves: 'Composure +2 permanently.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'scar_4', roll: 4, name: 'Ringing ear', costNow: 'Misses one overheard clue.', leaves: 'Eye +1, he watches mouths.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'scar_5', roll: 5, name: 'The shakes', costNow: 'Hands −1 until food and sleep.', leaves: 'Self +1 permanently.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'scar_6', roll: 6, name: 'Blood in the eye', costNow: 'Strangers are warier.', leaves: 'Sees one hidden paint layer.', _meta: meta('src/data/itemsAndScars.ts') },
  ];

  const itemsAndLies: CanonRecord[] = [
    { id: 'lie_room19', name: 'Lie: Studio at 19 Tank Bunder', kind: 'lie', slots: 1, droppable: false, source: 'Chapter 1', description: '“I’ve got a studio at 19 Tank Bunder.” Holds one pocket until confessed to Nira.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'lie_brother', name: 'Lie: Kabir looked fine', kind: 'lie', slots: 1, droppable: false, source: 'Chapter 2', description: '“I saw your brother. He looked fine.” Holds one pocket until confessed.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'lie_sober', name: 'Lie: Ninety days off drink', kind: 'lie', slots: 1, droppable: false, source: 'Chapter 3', description: '“I’ve been off the drink for months.” Holds one pocket until confessed.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'lie_mural', name: 'Lie: Restored the flood mural', kind: 'lie', slots: 1, droppable: false, source: 'Chapter 4', description: '“I restored the flood mural.” Holds one pocket until confessed.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'lie_disappear', name: 'Lie: Not the type who disappears', kind: 'lie', slots: 1, droppable: false, source: 'Chapter 5', description: '“I’m not the type who disappears.” Holds one pocket until confessed.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'burden_hangover', name: 'Hangover', kind: 'burden', slots: 1, droppable: false, source: 'Opening morning', description: 'Ashtray mouth, turning ceiling fan, ringing head. Clears with food, water, and rest.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'item_bar_receipt', name: 'Philo’s bar receipt', kind: 'object', slots: 1, droppable: true, source: 'Milo’s flat', description: 'Damp thermal paper stamped at Philo’s permit room. Shows what you drank and who signed below you.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'item_room_photos', name: 'Phone photos (4% battery)', kind: 'clue', slots: 1, droppable: true, source: '19 Tank Bunder', description: 'Clear frames of the foundry mud, red-ink ledger page, and Deputy Brant’s early police stamp.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'item_ledger_page', name: 'Torn ledger page', kind: 'clue', slots: 1, droppable: true, source: '19 Tank Bunder', description: 'Red ink on thin paper. Pulled from beneath Harish Kamat’s hand. Brant will kill to get it back.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'burden_all_fine', name: 'Burden: “All fine” text', kind: 'burden', slots: 1, droppable: false, source: 'Milo’s flat', description: 'You texted Dr. Anu “all fine.” Small lies still sit heavy in your coat.', _meta: meta('src/data/itemsAndScars.ts') },
  ];

  const relics: CanonRecord[] = [
    { id: 'solvent_swab', name: 'Nira’s solvent swab', does: 'Shows one underpainting', rechargesWhen: 'Milo tells her something true', _meta: meta('src/data/relics.ts') },
    { id: 'pillai_coin', name: 'Pillai’s coin', does: 'Forces one honest yes or no', rechargesWhen: 'Milo confesses anything', _meta: meta('src/data/relics.ts') },
    { id: 'philo_rag', name: 'Philo’s bar rag', does: 'Restores 1d6 Composure', rechargesWhen: 'He rests at her bar', _meta: meta('src/data/relics.ts') },
    { id: 'kabir_pencil', name: 'Kabir’s pencil', does: 'Maps one drain route', rechargesWhen: 'Something is returned to its owner', _meta: meta('src/data/relics.ts') },
  ];

  const canvases: CanonRecord[] = [
    { id: 'dry_step', name: 'Canvas: A dry step', slots: 2, subject: 'A dry step that holds back the tide', does: 'Steadies against the next blow (+2 Composure / shield / +2 Resolve in card duel).', seenRequirement: 'Mud & tide line in Room 19, or drain route mapped with Kabir’s pencil.', _meta: meta('src/data/canvases.ts') },
    { id: 'wall_door', name: 'Canvas: A door in a wall', slots: 2, subject: 'A door in a wall', does: 'Opens a narrow gap through solid brick (Witnesses +1; −1 enemy nerve / −2 Resolve).', seenRequirement: 'Painted-over wall stamp in Room 19, or underpainting wiped with Nira’s solvent swab.', _meta: meta('src/data/canvases.ts') },
    { id: 'guard_face', name: 'Canvas: A face that stops guards', slots: 2, subject: 'A face that makes a guard hesitate', does: 'Rattles uniforms (−2 enemy nerve & off-balance / Silence & −2 Resolve).', seenRequirement: 'Room 19’s fresh ledger, Philo behind her counter, Kale taking the ledger, or facing uniforms.', _meta: meta('src/data/canvases.ts') },
  ];

  const rumours: CanonRecord[] = [
    { id: 'brant_diary', title: 'Brant’s diary', source: 'Philo’s permit room', startsTrue: false, threshold: 3, gossip: '“Deputy Brant keeps a private diary of bribes behind the Records desk.”', crookedTruth: 'Black-bound diary locked in Brant’s desk — half the entries are written in Milo’s handwriting.', effectOnManifest: 'Debt +1 · Witnesses +1 · Adds 1 unconfessed lie burden.', _meta: meta('src/data/rumours.ts') },
    { id: 'tram_platform_badge', title: 'Jadhav’s gate key', source: 'Tank Bunder tram platform', startsTrue: false, threshold: 3, gossip: '“Constable Jadhav traded a spare Tank Bunder gate key on the wet platform.”', crookedTruth: 'Brass key turns up inside Jadhav’s rain slicker — stamped for Room 19.', effectOnManifest: 'Debt +1 · Adds 1 unconfessed lie burden.', _meta: meta('src/data/rumours.ts') },
    { id: 'sable_register_ash', title: 'Kerosene on the register', source: 'Records Hall steps', startsTrue: true, threshold: 3, gossip: '“Sable already soaked the witness register in kerosene before dawn.”', crookedTruth: 'Only the blank line scraped past witness twenty-nine caught fire.', effectOnManifest: 'Debt +1 · Witnesses −1 · Adds 1 unconfessed lie burden.', _meta: meta('src/data/rumours.ts') },
    { id: 'philos_back_ledger', title: 'Philo’s ice-tray ledger', source: 'Philo’s permit room', startsTrue: false, threshold: 3, gossip: '“Philo hides an older rent ledger under the melting ice for every Salt Chawl tenant.”', crookedTruth: 'Oilcloth ledger sits under the ice listing every tab Milo swore he never ran.', effectOnManifest: 'Debt +1 · Adds 1 unconfessed lie burden.', _meta: meta('src/data/rumours.ts') },
  ];

  const thirtiethClues: CanonRecord[] = [
    { id: 'school_photo', title: 'A school photo', whereFound: 'Salt Chawl drains, Records Hall, or Kabir’s pencil', text: 'Class photograph from Salt Chawl Municipal School. Bottom row, second from left — a quiet boy with paint on both cuffs.', _meta: meta('src/data/thirtiethName.ts') },
    { id: 'flood_mark', title: 'A flood mark on an old sketch', whereFound: 'Room 19 wall stamp or Nira’s solvent swab', text: 'Under the fresh coat sits a charcoal waterline marked June ’98 — Chawl 3.', _meta: meta('src/data/thirtiethName.ts') },
    { id: 'childhood_name', title: 'Philo calling him by a childhood name', whereFound: 'Philo’s permit room', text: '“Stop pacing like that, Mili.” Nobody outside the Salt Chawls ever used that name.', _meta: meta('src/data/thirtiethName.ts') },
  ];

  const companions: CanonRecord[] = [
    { id: 'nira', name: 'Nira Sawant', role: 'Legal claims worker (no slot)', startingTrust: 4, values: 'Straight truth and clean claims.', dislikes: 'Being lied to or dragged into dirty deals.', sharedMoveName: 'Record for the Court', _meta: meta('src/data/companions.ts') },
    { id: 'kale', name: 'Inspector Kale', role: 'Investigate · Shield', startingTrust: 4, values: 'Evidence and law.', dislikes: 'Stolen pages, dirty shortcuts, hiding proof.', sharedMoveName: 'Badge & Warrant', _meta: meta('src/data/companions.ts') },
    { id: 'philo', name: 'Aunty Philo', role: 'Calm · Restore Composure', startingTrust: 4, values: 'Honesty.', dislikes: 'Cheap lies and broken promises.', sharedMoveName: 'House Rule', _meta: meta('src/data/companions.ts') },
    { id: 'latch', name: 'Latch', role: 'Traps · Escape', startingTrust: 4, values: 'Loyalty and freedom.', dislikes: 'Handing names to police or using people as bait.', sharedMoveName: 'Bolt Hole', _meta: meta('src/data/companions.ts') },
    { id: 'asha', name: 'Asha Gawde', role: 'Heavy hits · Protect', startingTrust: 4, values: 'Solidarity.', dislikes: 'Private deals behind everyone’s back.', sharedMoveName: 'Pump Wall', _meta: meta('src/data/companions.ts') },
    { id: 'biscuit', name: 'Biscuit', role: 'Smell · Distract', startingTrust: 4, values: 'Kindness and promises.', dislikes: 'Cruelty, shouting, frightening him.', sharedMoveName: 'Good Boy Alibi', _meta: meta('src/data/companions.ts') },
  ];

  const characters: CanonRecord[] = [
    { id: 'milo', name: 'Milo D’Souza', role: 'Protagonist · Painter & sign-writer, 34', note: 'Sees what has been painted over. Wants last night erased; needs to become someone whose word holds.', _meta: meta('src/data/characters.ts') },
    { id: 'kamat', name: 'Harish Kamat', role: 'Night clerk (deceased)', note: 'Found the original register. Dead on the bare floor of 19 Tank Bunder in pale foundry mud.', _meta: meta('src/data/characters.ts') },
    { id: 'more', name: 'Constable More', role: 'Tank Bunder beat', note: 'Senior officer at the door. Follows Deputy Brant’s stamp unless given a reason not to.', _meta: meta('src/data/characters.ts') },
    { id: 'jadhav', name: 'Constable Jadhav', role: 'Junior constable', note: 'Watches the stairs and counts months to his transfer.', _meta: meta('src/data/characters.ts') },
    { id: 'anu', name: 'Dr. Anu', role: 'Milo’s doctor', note: 'Her missed call sits on the cracked phone screen at 7:00 AM.', _meta: meta('src/data/characters.ts') },
    { id: 'brant', name: 'Deputy Registrar Brant', role: 'Antagonist · Official enforcer', note: 'Killed Harish Kamat on Sable’s order and stamped the file early.', _meta: meta('public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md') },
    { id: 'sable', name: 'Registrar Prakash Sable', role: 'Antagonist · City Registrar', note: 'Soft-spoken, offers tea. Signed the false Salt Chawl list twelve years ago.', _meta: meta('public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md') },
    { id: 'pillai', name: 'Mr. Pillai', role: 'First Lodger', note: 'Rents above the chemist, pays exact change, cannot say untrue things.', _meta: meta('public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md') },
    { id: 'kabir', name: 'Kabir Sawant', role: 'Map surveyor · Nira’s brother', note: 'Officially twelve years dead; alive with survivors in the storm drains.', _meta: meta('public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md') },
    { id: 'zoya', name: 'Zoya', role: 'Trumpet player, 29', note: 'Saw Brant carry something heavy upstairs during Chapter 1’s rooftop night.', _meta: meta('public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md') },
  ];

  const cityLocations: CanonRecord[] = [
    { id: 'tank_bunder', name: '19 Tank Bunder', shortRole: 'Room 19 landing · Door lettering', goodEffect: 'Composure +1', badEffect: 'Composure −1', _meta: meta('src/data/cityTime.ts') },
    { id: 'philos_bar', name: 'Philo’s Permit Room', shortRole: 'Plain talk · Water & rest', goodEffect: 'Composure +2 · Philo +1', badEffect: 'Debt +1', _meta: meta('src/data/cityTime.ts') },
    { id: 'records_hall', name: 'Records Hall', shortRole: 'Deeds, stamps & clerk counters', goodEffect: 'Law +1', badEffect: 'Debt +1', _meta: meta('src/data/cityTime.ts') },
    { id: 'rooftop_terrace', name: 'Tank Bunder Rooftop', shortRole: 'Water tank · Zoya’s lookout', goodEffect: 'Self +1', badEffect: 'Self −1', _meta: meta('src/data/cityTime.ts') },
    { id: 'salt_chawl_drains', name: 'Salt Chawl Storm Drains', shortRole: 'Foundry mud belt · Witnesses', goodEffect: 'Witnesses +1 · Asha +1', badEffect: 'Witnesses −1', _meta: meta('src/data/cityTime.ts') },
  ];

  const chapters: CanonRecord[] = [
    { id: 'ch_1', number: 1, title: 'Room 19', lie: '“I’ve got a studio at 19 Tank Bunder.”', effect: 'The room exists, with a body in it.', night: 'Cocaine', mainFight: 'Menu and escape', _meta: meta('public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md') },
    { id: 'ch_2', number: 2, title: 'He Looked Fine', lie: '“I saw your brother. He looked fine.”', effect: 'A smiling, unblinking Kabir appears.', night: 'Mushrooms', mainFight: 'Grid chase', _meta: meta('public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md') },
    { id: 'ch_3', number: 3, title: 'Ninety Days', lie: '“I’ve been off the drink for months.”', effect: 'A rested, charming Better Milo arrives.', night: 'MDMA', mainFight: 'Card duel', _meta: meta('public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md') },
    { id: 'ch_4', number: 4, title: 'Underpainting', lie: '“I restored the flood mural.”', effect: 'The official version gains his brushwork.', night: 'LSD', mainFight: 'Grid infiltration', _meta: meta('public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md') },
    { id: 'ch_5', number: 5, title: 'Roll Call', lie: '“I’m not the type who disappears.”', effect: 'His name joins the erased list.', night: 'DMT', mainFight: 'All three', _meta: meta('public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md') },
  ];

  const encounters: CanonRecord[] = [
    { id: 'ch1_police_fight', mode: 'menu', title: 'The Police Arrive', location: '19 Tank Bunder · Doorway', clockLabel: '7:48 AM', summary: 'Strike (always lands), Talk, Look, Scene / Item, or Run against Constables More and Jadhav.', sceneryTip: 'Rain bucket, jammed door latch, and pipe-knocking work without a roll.', _meta: meta('src/data/encountersData.ts') },
    { id: 'test_grid_gallery', mode: 'grid', title: 'Bellhouse Gallery', location: 'Bellhouse Gallery', clockLabel: '11:20 PM', summary: '8×8 floor, move 4, display cases grant +3 defence. Deputy Brant and two guards hold the exits.', sceneryTip: 'Cut the gallery breaker or topple a display case with no roll.', gridSize: 8, moveRange: 4, coverBonus: 3, _meta: meta('src/data/encountersData.ts') },
    { id: 'test_card_better_milo', mode: 'cards', title: 'The Better Milo', location: 'Nira’s Breakfast Table', clockLabel: '9:15 AM', summary: 'Argument duel: Truth (3/6 dmg, −1 Composure), Lie (4 dmg, +1 Debt), Bluff (d20+Mouth vs 12), Threat (2 dmg, Law −1), Silence (blocks). 10 Resolve each.', sceneryTip: 'Notice he never sweats — no roll, −2 Resolve.', _meta: meta('src/data/encountersData.ts') },
  ];

  const endings: CanonRecord[] = [
    { id: 'names_read', order: 1, title: 'Names Read', needs: 'Gate order, register, 20+ witnesses, Honesty 3+, Mercy 2+', lastImage: 'Residents reading their own names into the rain.', _meta: meta('src/data/endings.ts') },
    { id: 'official_truth', order: 2, title: 'Official Truth', needs: 'Gate order, register, Law 2+', lastImage: 'A judge’s stamp over half a page.', _meta: meta('src/data/endings.ts') },
    { id: 'broken_bell', order: 3, title: 'Broken Bell', needs: 'Always available', lastImage: 'Deeds and records bleaching blank across the city.', _meta: meta('src/data/endings.ts') },
    { id: 'new_registrar', order: 4, title: 'New Registrar', needs: 'Register, Greed 3+', lastImage: 'Milo offering someone tea.', _meta: meta('src/data/endings.ts') },
    { id: 'better_man', order: 5, title: 'The Better Man', needs: 'Forced by 3+ unconfessed lies (Debt 5+ counts as +1)', lastImage: 'The double at Nira’s door, Milo’s reflection shouting.', _meta: meta('src/data/endings.ts') },
  ];

  const replayModes: CanonRecord[] = [
    { id: 'standard', label: 'Standard', shortRule: 'Full choice & custom seed', detail: 'All dialogue choices, nights, and custom run seeds available.', _meta: meta('src/data/replayModes.ts') },
    { id: 'second_draft', label: 'Second Draft', shortRule: '1 past lie starts true', detail: 'One lie from your last ending is already true when you wake up at 7:00 AM.', _meta: meta('src/data/replayModes.ts') },
    { id: 'plain_speech', label: 'Plain Speech', shortRule: 'No lies, bluffs, or false gossip', detail: 'You never choose a lie, bluff, or false rumour. The city offers shortcuts instead.', _meta: meta('src/data/replayModes.ts') },
    { id: 'dry_month', label: 'Dry Month', shortRule: 'Sober route only', detail: 'Turn down every night and follow the sober route through. All clues remain reachable.', _meta: meta('src/data/replayModes.ts') },
    { id: 'todays_rain', label: 'Today’s Rain', shortRule: 'Shared daily seed', detail: 'Locks today’s shared seed so two players can compare routes, scars, and endings.', _meta: meta('src/data/replayModes.ts') },
  ];

  return {
    rules: {
      gameTitle: 'Wet Paint',
      setting: 'Kajal Bunder',
      repo: PINNED_REPO_NAME,
      commitSha: PINNED_COMMIT_SHA,
      commitDate: PINNED_COMMIT_DATE,
      gameVersion: PINNED_GAME_VERSION,
      refrain: 'Don’t say it if you can’t pay for it.',
      difficulty: { easy: 8, normal: 12, hard: 16 },
      startingComposure: 10,
      maxPockets: 10,
      debtPerBurden: 5,
      startingTrust: 4,
      trustRange: { min: 0, max: 10, warningAt: 1, leaveAt: 0, sharedMoveAt: 7 },
      traitRange: { min: -10, max: 10 },
      startingWitnesses: 29,
      gridSize: 8,
      gridMoveRange: 4,
      coverDefenseBonus: 3,
      cityRules: [
        'A lie that someone believes starts to come true.',
        'The more it is believed, the more solid it gets.',
        'The city’s Register is an official lie that everyone is made to believe.',
        'A lie ends when its teller confesses to those who believed it.',
        'Confession undoes the magic, not the hurt.',
      ],
      writingRules: [
        'Keep sentences short and concrete.',
        'Let jokes come from people and institutions.',
        'Give every character something they want right now.',
        'Never invent a new clue, lie or ending.',
      ],
      factions: [
        'The Registrar’s Office (Sable & Brant)',
        'The Lodgers (above the chemist, exact change)',
        'Tank Bunder Police (Constables More & Jadhav)',
        'Salt Chawl Survivors (Kabir & residents)',
        'Philo’s Permit Room regulars',
      ],
      cityTime: {
        slotsPerChapter: ['Morning', 'Afternoon', 'Night'],
        locationsPerChapter: 5,
        uncertainCheck: 'd6: 1–3 goes against Milo, 4–6 goes for him.',
      },
      moodRoll: '2d6 + reputation (±1): ≤4 Hostile, 5–6 Wary, 7–8 Curious, 9–10 Kind, 11–12 Helpful.',
    },
    traits,
    skills,
    scars,
    itemsAndLies,
    relics,
    canvases,
    rumours,
    thirtiethClues,
    companions,
    characters,
    cityLocations,
    chapters,
    encounters,
    endings,
    replayModes,
  };
}
