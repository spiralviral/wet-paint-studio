import sourceHashesManifest from '../../public/canon/source-hashes.json' with { type: 'json' };
import {
  PINNED_COMMIT_SHA,
  PINNED_GAME_VERSION,
  PINNED_REPO_NAME,
  type CanonRecord,
  type GamePackCanon,
  type SourceFileHash,
} from '../types/studioCanon';

/**
 * Exact, pinned read-only source inventory for the active WET-PAINT work branch.
 * Every file digest is a full SHA-256 of the UTF-8 source file at PINNED_COMMIT_SHA.
 */
export const PINNED_SOURCE_MANIFEST = sourceHashesManifest;

export const PINNED_SOURCE_FILES: SourceFileHash[] = sourceHashesManifest.files.map((file) => ({
  path: file.path,
  sha256: file.sha256,
  byteLength: file.byteLength,
  domain: file.domain,
}));

export function getPinnedFileHash(filePath: string): string | undefined {
  return PINNED_SOURCE_FILES.find((file) => file.path === filePath)?.sha256;
}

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
    { id: 'scar_1', roll: 1, name: 'Split knuckles', costNow: 'Hands −1 until rest.', leaves: 'Hands +1 permanently.', handsDeltaNow: -1, handsDeltaPermanent: 1, activePenaltyLabel: 'Hands −1 until rest', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'scar_2', roll: 2, name: 'Broken nose', costNow: 'Strangers are warier.', leaves: 'Drinkers at Mina Alvarez’s trust him.', waryStrangers: true, philoDrinkersTrust: true, activePenaltyLabel: 'Strangers wary (−1 mood)', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'scar_3', roll: 3, name: 'Cracked rib', costNow: 'Legs −1 this chapter.', leaves: 'Composure +2 permanently.', legsDeltaChapter: -1, composureMaxDelta: 2, activePenaltyLabel: 'Legs −1 this chapter', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'scar_4', roll: 4, name: 'Ringing ear', costNow: 'Misses one overheard clue.', leaves: 'Eye +1, he watches mouths.', missedClueNote: true, eyeDeltaPermanent: 1, activePenaltyLabel: 'Ringing ear', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'scar_5', roll: 5, name: 'The shakes', costNow: 'Hands −1 until food and sleep.', leaves: 'Self +1 permanently.', handsDeltaNow: -1, selfDeltaPermanent: 1, activePenaltyLabel: 'Hands −1 until food & sleep', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'scar_6', roll: 6, name: 'Blood in the eye', costNow: 'Strangers are warier.', leaves: 'Sees one hidden paint layer.', waryStrangers: true, hiddenLayerSeen: true, activePenaltyLabel: 'Strangers wary (−1 mood)', _meta: meta('src/data/itemsAndScars.ts') },
  ];

  const itemsAndLies: CanonRecord[] = [
    { id: 'lie_room19', name: 'Lie: Studio at 19 Orison Quay', kind: 'lie', slots: 1, droppable: false, source: 'Chapter 1', description: '“I’ve got a studio at 19 Orison Quay.” Holds one pocket until confessed to Aoife.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'lie_brother', name: 'Lie: Idris looked fine', kind: 'lie', slots: 1, droppable: false, source: 'Chapter 2', description: '“I saw your brother. He looked fine.” Holds one pocket until confessed.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'lie_sober', name: 'Lie: Ninety days off drink', kind: 'lie', slots: 1, droppable: false, source: 'Chapter 3', description: '“I’ve been off the drink for months.” Holds one pocket until confessed.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'lie_mural', name: 'Lie: Restored the flood mural', kind: 'lie', slots: 1, droppable: false, source: 'Chapter 4', description: '“I restored the flood mural.” Holds one pocket until confessed.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'lie_disappear', name: 'Lie: Not the type who disappears', kind: 'lie', slots: 1, droppable: false, source: 'Chapter 5', description: '“I’m not the type who disappears.” Holds one pocket until confessed.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'burden_hangover', name: 'Hangover', kind: 'burden', slots: 1, droppable: false, source: 'Opening morning', description: 'Ashtray mouth, turning ceiling fan, ringing head. Clears with food, water, and rest.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'item_bar_receipt', name: 'The Lattice Room receipt', kind: 'object', slots: 1, droppable: true, source: 'Milo’s flat', description: 'Damp thermal paper stamped at The Lattice Room. Shows what you drank and who signed below you.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'item_room_photos', name: 'Phone photos (4% battery)', kind: 'clue', slots: 1, droppable: true, source: '19 Orison Quay', description: 'Clear frames of the foundry mud, red-ink ledger page, and Deputy Registrar Elias Ndlovu’s early Civic Police stamp.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'item_ledger_page', name: 'Torn ledger page', kind: 'clue', slots: 1, droppable: true, source: '19 Orison Quay', description: 'Red ink on thin paper. Pulled from beneath Pavel Costa’s hand. Ndlovu will kill to get it back.', _meta: meta('src/data/itemsAndScars.ts') },
    { id: 'burden_all_fine', name: 'Burden: “All fine” text', kind: 'burden', slots: 1, droppable: false, source: 'Milo’s flat', description: 'You texted Dr. Noor Oliveira “all fine.” Small lies still sit heavy in your coat.', _meta: meta('src/data/itemsAndScars.ts') },
  ];

  const relics: CanonRecord[] = [
    { id: 'solvent_swab', name: 'Aoife’s solvent swab', does: 'Shows one underpainting', rechargesWhen: 'Milo tells her something true', useLabel: 'Wipe the top coat', useText: 'Thin enamel peels back cleanly under the cotton swab. Beneath the wet colour sits an earlier layer of lettering — older strokes somebody tried to paint out.', _meta: meta('src/data/relics.ts') },
    { id: 'pillai_coin', name: 'Nguyen’s coin', does: 'Forces one honest yes or no', rechargesWhen: 'Milo confesses anything', useLabel: 'Set the coin on the table', useText: 'The worn coin stops spinning flat. Nobody in Veyra Quay can pad an answer while it sits between you. If you are in a fight or duel, opponent nerve/Resolve drops by 2.', _meta: meta('src/data/relics.ts') },
    { id: 'philo_rag', name: 'The Lattice Room rag', does: 'Restores 1d6 Composure', rechargesWhen: 'He rests at her bar', useLabel: 'Press cold cotton to your face (1d6)', useText: 'Lime, tap water, and bleach. Not pretty, not magic, just enough cold air behind the eyes to keep standing.', _meta: meta('src/data/relics.ts') },
    { id: 'kabir_pencil', name: 'Idris’s pencil', does: 'Maps one drain route', rechargesWhen: 'Something is returned to its owner', useLabel: 'Sketch the runoff line', useText: 'Stubby carpenter’s graphite scratches out a dry brick culvert behind the Saltline Terraces, clear of Deputy Registrar Elias Ndlovu’s stairs.', _meta: meta('src/data/relics.ts') },
  ];

  const canvases: CanonRecord[] = [
    { id: 'dry_step', name: 'Canvas: A dry step', itemId: 'canvas_dry_step', burdenPrefix: 'burden_canvas_dry_step_', burdenName: 'Salt-crust on the cuff', slots: 2, subject: 'A dry step that holds back the tide', does: 'Steadies you against the next blow (+2 Composure out of combat, shield active in combat/grid, +2 Resolve & shield in a card duel).', seenRequirement: 'Truly seen: mud & tide line in Room 19, or drain route mapped with Idris’s pencil.', paintLabel: 'Paint canvas (2 slots)', useLabel: 'Lay the dry step (+1 burden)', useText: 'Chalk-pale oil holds a single square flat and dry while black rain slides around both shoes.', burdenText: 'The rain you pushed aside settles in your hem as heavy cold salt. Fills 1 pocket until scrubbed by food, water, and rest.', _meta: meta('src/data/canvases.ts') },
    { id: 'wall_door', name: 'Canvas: A door in a wall', itemId: 'canvas_wall_door', burdenPrefix: 'burden_canvas_wall_door_', burdenName: 'Plaster dust in the teeth', slots: 2, subject: 'A door in a wall', does: 'Opens a narrow gap through solid brick (Witnesses +1; barricades/exits & −1 enemy nerve in police combat, −1 enemy nerve in grid tactics, −2 Resolve in a card duel).', seenRequirement: 'Truly seen: painted-over wall stamp in Room 19, or underpainting wiped with Aoife’s solvent swab.', paintLabel: 'Paint canvas (2 slots)', useLabel: 'Set the door on plaster (+1 burden)', useText: 'Wet black edges catch the wall grain and draw a hinge where nobody ever hung one.', burdenText: 'Milo tastes dry lime for hours after stepping clear of the brick. Fills 1 pocket until scrubbed by food, water, and rest.', _meta: meta('src/data/canvases.ts') },
    { id: 'guard_face', name: 'Canvas: A face that stops guards', itemId: 'canvas_guard_face', burdenPrefix: 'burden_canvas_guard_face_', burdenName: 'Borrowed frown behind the eyes', slots: 2, subject: 'A face that makes a guard hesitate', does: 'Rattles uniforms (−2 enemy nerve & off-balance in combat/grid, Silence & −2 Resolve in a card duel; outside combat, primes −2 nerve against the next police encounter).', seenRequirement: 'Truly seen: Room 19’s fresh ledger, Mina behind her counter, Diallo taking the ledger, or facing uniforms.', paintLabel: 'Paint canvas (2 slots)', useLabel: 'Hold up the painted face (+1 burden)', useText: 'Two strokes of vermilion under hard eyebrows. Whoever looks straight at it forgets which order came first.', burdenText: 'For the rest of the day your own jaw locks into a stranger’s stare. Fills 1 pocket until scrubbed by food, water, and rest.', _meta: meta('src/data/canvases.ts') },
  ];

  const rumours: CanonRecord[] = [
    { id: 'brant_diary', title: 'Ndlovu’s diary', source: 'The Lattice Room', startsTrue: false, threshold: 3, gossip: '“Deputy Registrar Elias Ndlovu keeps a private diary of bribes behind the Records desk.”', crookedTruth: 'By night, there really is a black-bound diary locked in Ndlovu’s desk — except half the entries are written in Milo’s handwriting.', burdenId: 'lie_rumour_brant_diary', burdenName: 'Rumour-lie: Ndlovu’s diary', confessLabel: 'Confess you started the Ndlovu diary rumour', effectOnManifest: 'Debt +1 · Witnesses +1 · Adds 1 unconfessed lie burden.', witnessDelta: 1, _meta: meta('src/data/rumours.ts') },
    { id: 'tram_platform_badge', title: 'Petrov’s gate key', source: 'Orison Quay tram platform', startsTrue: false, threshold: 3, gossip: '“Civic Warden Samir Petrov traded a spare Orison Quay gate key on the wet platform.”', crookedTruth: 'By night, a brass key turns up inside Petrov’s rain slicker — stamped for Room 19, which still isn’t on any city map.', burdenId: 'lie_rumour_tram_platform_badge', burdenName: 'Rumour-lie: Petrov’s gate key', confessLabel: 'Confess you spread the gate key story', effectOnManifest: 'Debt +1 · Adds 1 unconfessed lie burden.', _meta: meta('src/data/rumours.ts') },
    { id: 'sable_register_ash', title: 'Kerosene on the register', source: 'Records Hall steps', startsTrue: true, threshold: 3, gossip: '“Okoye already soaked the witness register in kerosene before dawn.”', crookedTruth: 'It reeks of kerosene by night — except only the blank line scraped past witness twenty-nine caught fire.', burdenId: 'lie_rumour_sable_register_ash', burdenName: 'Rumour-lie: Okoye’s kerosene', confessLabel: 'Confess you fanned panic over the register', effectOnManifest: 'Debt +1 · Witnesses −1 · Adds 1 unconfessed lie burden.', witnessDelta: -1, _meta: meta('src/data/rumours.ts') },
    { id: 'philos_back_ledger', title: 'Mina Alvarez’s ice-tray ledger', source: 'The Lattice Room', startsTrue: false, threshold: 3, gossip: '“Mina hides an older rent ledger under the melting ice for every Saltline Terraces tenant.”', crookedTruth: 'By night, an oilcloth ledger really sits under the ice — listing every tab Milo swore he never ran.', burdenId: 'lie_rumour_philos_back_ledger', burdenName: 'Rumour-lie: Mina Alvarez’s ice ledger', confessLabel: 'Confess you started the ledger rumour at Mina Alvarez’s', effectOnManifest: 'Debt +1 · Adds 1 unconfessed lie burden.', _meta: meta('src/data/rumours.ts') },
  ];

  const thirtiethClues: CanonRecord[] = [
    { id: 'school_photo', title: 'A school photo', whereFound: 'Saltline Terraces drains, Records Hall, or Idris’s pencil', text: 'A curling class photograph from Veyra Civic School. Bottom row, second from the left — a quiet boy with paint on both cuffs.', _meta: meta('src/data/thirtiethName.ts') },
    { id: 'flood_mark', title: 'A flood mark on an old sketch', whereFound: 'Room 19 wall stamp or Aoife’s solvent swab', text: 'Under the fresh coat sits a charcoal waterline marked June ’98 — Saltline Terraces — Block 3. Someone painted out the room number after the flood.', _meta: meta('src/data/thirtiethName.ts') },
    { id: 'childhood_name', title: 'Mina calling him by a childhood name', whereFound: 'The Lattice Room', text: 'Mina forgets herself while sliding a cold glass across the zinc: “Stop pacing like that, Mili.” Nobody outside the Saltline Terraces ever used that name.', _meta: meta('src/data/thirtiethName.ts') },
  ];

  const companions: CanonRecord[] = [
    { id: 'nira', name: 'Aoife Mensah', role: 'Legal claims worker (no slot)', startingTrust: 4, personality: 'Sharp, guarded, allergic to bluffing.', values: 'Straight truth and clean claims.', dislikes: 'Being lied to or dragged into dirty deals.', autonomousStyle: 'Presses paperwork, watches timestamps, steps between Milo and trouble when Composure drops.', sharedMoveName: 'Record for the Court', _meta: meta('src/data/companions.ts') },
    { id: 'kale', name: 'Inspector Sofia Diallo', role: 'Investigate · Shield', startingTrust: 4, personality: 'Dry, exact, unimpressed by panic.', values: 'Evidence and law.', dislikes: 'Stolen pages, dirty shortcuts, hiding proof.', autonomousStyle: 'Checks sightlines, raises her shield stance, exposes legal flaws.', sharedMoveName: 'Badge & Warrant', _meta: meta('src/data/companions.ts') },
    { id: 'philo', name: 'Aunty Mina Alvarez', role: 'Calm · Restore Composure', startingTrust: 4, personality: 'Blunt, warm-edged, keeps a mental tab.', values: 'Honesty.', dislikes: 'Cheap lies and broken promises.', autonomousStyle: 'Calms shouting, hands Milo water, lowers tension without swinging.', sharedMoveName: 'House Rule', _meta: meta('src/data/companions.ts') },
    { id: 'latch', name: 'Kofi Sokolov (Latch)', role: 'Traps · Escape', startingTrust: 4, personality: 'Fast-talking, restless, watches exits.', values: 'Loyalty and freedom.', dislikes: 'Handing names to police or using people as bait.', autonomousStyle: 'Jams doors, flips wet rags, keeps escape routes clear.', sharedMoveName: 'Bolt Hole', _meta: meta('src/data/companions.ts') },
    { id: 'asha', name: 'Yuki Baptiste', role: 'Heavy hits · Protect', startingTrust: 4, personality: 'Steady, plainspoken, stubborn as iron pipe.', values: 'Solidarity.', dislikes: 'Private deals behind everyone’s back.', autonomousStyle: 'Steps in front of hits and delivers solid heavy strikes.', sharedMoveName: 'Pump Wall', _meta: meta('src/data/companions.ts') },
    { id: 'biscuit', name: 'Biscuit', role: 'Smell · Distract', startingTrust: 4, personality: 'Filthy talking stray born from a child’s lie.', values: 'Kindness and promises.', dislikes: 'Cruelty, shouting, frightening him.', autonomousStyle: 'Barks swear words at uniforms, sniffs out hair oil and lies.', sharedMoveName: 'Good Boy Alibi', _meta: meta('src/data/companions.ts') },
  ];

  const characters: CanonRecord[] = [
    { id: 'milo', name: 'Milo Okafor', role: 'Protagonist · Painter and sometime sign-writer, 34', note: 'Sees what has been painted over. Cannot say a plain thing when a better one is available. Wants last night erased; needs to become someone whose word holds.', age: 34, city: 'Veyra Quay', _meta: meta('src/data/characters.ts') },
    { id: 'nira', name: 'Aoife Mensah', role: 'Legal claims worker, 32', note: 'Works claims for flood families. Her brother Idris is officially twelve years dead. She saw him two months ago.', _meta: meta('src/data/characters.ts') },
    { id: 'kamat', name: 'Pavel Costa', role: 'Night clerk (deceased)', note: 'Found the original register. Dead on the bare floor of 19 Orison Quay in pale foundry mud.', _meta: meta('src/data/characters.ts') },
    { id: 'more', name: 'Civic Warden Rafael Zhang', role: 'Orison Quay beat', note: 'Senior officer at the door. Follows Deputy Registrar Elias Ndlovu’s stamp unless someone gives him a reason not to.', _meta: meta('src/data/characters.ts') },
    { id: 'jadhav', name: 'Civic Warden Samir Petrov', role: 'Junior Civic Warden', note: 'Watches the stairs and counts months to his transfer.', _meta: meta('src/data/characters.ts') },
    { id: 'anu', name: 'Dr. Noor Oliveira', role: 'Milo’s doctor', note: 'Not a fighter. Her missed call sits on the cracked phone screen at 7:00 AM.', _meta: meta('src/data/characters.ts') },
    { id: 'kale', name: 'Inspector Sofia Diallo', role: 'Companion · Chapter 1', note: 'Dry and exact. Values evidence and law. Notices if the ledger page goes missing.', _meta: meta('src/data/characters.ts') },
    { id: 'philo', name: 'Aunty Mina Alvarez', role: 'Licensed night-room owner · Chapter 1', note: 'Runs The Lattice Room and every argument in it. Values honesty.', _meta: meta('src/data/characters.ts') },
    { id: 'latch', name: 'Kofi Sokolov (Latch)', role: 'Smuggler · Chapter 2', note: 'Talks too fast. Values loyalty and freedom.', _meta: meta('src/data/characters.ts') },
    { id: 'asha', name: 'Yuki Baptiste', role: 'Former pump operator · Chapter 2', note: 'Values solidarity.', _meta: meta('src/data/characters.ts') },
    { id: 'biscuit', name: 'Biscuit', role: 'Talking stray · Chapter 2', note: 'Born from a child’s lie. Values kindness and promises.', _meta: meta('src/data/characters.ts') },
    { id: 'zoya', name: 'Lena Haddad', role: 'Trumpeter and eyewitness, 29', note: 'Saw Deputy Registrar Elias Ndlovu carrying something heavy on the roofline.', _meta: meta('src/data/characters.ts') },
    { id: 'pillai', name: 'Bastian Nguyen', role: 'Lodger and tenant above the Night Pharmacy Arcade', note: 'Cannot say anything untrue. Pays in exact change.', _meta: meta('src/data/characters.ts') },
    { id: 'kabir', name: 'Idris Mensah', role: 'Map surveyor · Aoife’s brother', note: 'Officially twelve years dead. In truth, hiding with the Saltline Terraces survivors.', _meta: meta('src/data/characters.ts') },
    { id: 'sable', name: 'Regional Registrar Marek Okoye', role: 'Regional Registrar · Global Civic Registry', note: 'Signed the false resident list and uses the Compact’s global record system to make it appear true.', _meta: meta('src/data/characters.ts') },
    { id: 'brant', name: 'Deputy Registrar Elias Ndlovu', role: 'Deputy Registrar and Civic Police liaison', note: 'Killed Pavel Costa and controls the local enforcement team.', _meta: meta('src/data/characters.ts') },
  ];

  const cityLocations: CanonRecord[] = [
    { id: 'tank_bunder', name: 'Room 19 · Orison Quay', shortRole: 'Room 19 landing · Door lettering', dangerNote: 'd6 uncertain check: 1–3 draws watchers / strain (−1 Composure); 4–6 lets you study the wall cleanly (+1 Eye note / +1 Composure).', timeFlavor: { Morning: 'Fresh rain runs down the painted letters on Door 19.', Afternoon: 'Neighbours keep their curtains tilted an inch behind the landing rail.', Night: 'The stairwell bulb flickers once for every tram passing below.' }, goodRollText: 'You read the landing cleanly before anybody turns a latch. A quiet minute to steady your breath.', badRollText: 'Two footsteps pause below the iron rail. You leave fast with tightened ribs.', goodEffectLabel: 'Composure +1', badEffectLabel: 'Composure −1', _meta: meta('src/data/cityTime.ts') },
    { id: 'philos_bar', name: 'The Lattice Room', shortRole: 'Plain talk · Water & rest', dangerNote: 'd6 uncertain check: 1–3 means sharp talk and a ledger reminder (+1 Debt); 4–6 earns quiet tea and a breather (+2 Composure).', timeFlavor: { Morning: 'Chairs stacked on damp steel tables. Mina wipes glasses in silence.', Afternoon: 'Dock clerks count exact change into wet saucers.', Night: 'Green glass bottles glow behind the mirror. Gossip thickens in the heat.' }, goodRollText: 'Mina sets plain tea and a dry stool beside the fan. Your head clears a notch.', badRollText: 'Somebody brings up your unpaid line in front of two clerks. Mina marks the slate.', goodEffectLabel: 'Composure +2 · Mina +1', badEffectLabel: 'Debt +1', _meta: meta('src/data/cityTime.ts') },
    { id: 'records_hall', name: 'Aster Records Hall', shortRole: 'Deeds, stamps & clerk counters', dangerNote: 'd6 uncertain check: 1–3 draws Ndlovu’s clerks (+1 Debt); 4–6 lets you catch a stamped trail (Law +1).', timeFlavor: { Morning: 'Brass fans rattle over damp ledger stacks.', Afternoon: 'Long queues under leaking fluorescent tubes.', Night: 'Night clerks trade wet tea through iron grilles.' }, goodRollText: 'You spot an out-of-sequence docket line before the clerk turns the page.', badRollText: 'A runner writes down your coat colour and nods toward Deputy Registrar Elias Ndlovu’s door.', goodEffectLabel: 'Law +1', badEffectLabel: 'Debt +1', _meta: meta('src/data/cityTime.ts') },
    { id: 'rooftop_terrace', name: 'Orison Quay roofline', shortRole: 'Water tank · Lena Haddad’s lookout', dangerNote: 'd6 uncertain check: 1–3 leaves you cold and exposed (Self −1); 4–6 steadies your nerves over the rain (+1 Self).', timeFlavor: { Morning: 'Wet string lights sag over empty plastic chairs.', Afternoon: 'The Ravelin Turbine Yards stacks cut through flat monsoon cloud.', Night: 'Music drifts from two terraces away while rain hits the tin tank.' }, goodRollText: 'Up above the street noise, you map the back stair angles clearly.', badRollText: 'The damp wind cuts straight through your shirt and drags last night back up.', goodEffectLabel: 'Self +1', badEffectLabel: 'Self −1', _meta: meta('src/data/cityTime.ts') },
    { id: 'salt_chawl_drains', name: 'Saltline Underdrains', shortRole: 'Foundry mud belt · Witnesses', dangerNote: 'd6 uncertain check: 1–3 spooks a watcher (−1 witness); 4–6 confirms names still hold (+1 witness note / Yuki +1).', timeFlavor: { Morning: 'Pale clay silt pools right at the mouth of the grate.', Afternoon: 'Runoff thunders behind the painted redevelopment hoardings.', Night: 'Lantern light slides once behind the iron bars, then blinks out.' }, goodRollText: 'Someone behind the grate recognises your name from the hoardings and nods once.', badRollText: 'A boot splashes too close to the ditch. Somebody moves deeper out of sight.', goodEffectLabel: 'Witnesses +1 · Yuki +1', badEffectLabel: 'Witnesses −1', _meta: meta('src/data/cityTime.ts') },
  ];

  const chapters: CanonRecord[] = [
    { id: 'ch_1', number: 1, title: 'Room 19', lie: '“I’ve got a studio at 19 Orison Quay.”', effect: 'The room exists, with a body in it.', night: 'Cocaine', mainFight: 'Menu and escape', _meta: meta('public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md') },
    { id: 'ch_2', number: 2, title: 'He Looked Fine', lie: '“I saw your brother. He looked fine.”', effect: 'A smiling, unblinking Idris appears.', night: 'Mushrooms', mainFight: 'Grid chase', _meta: meta('public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md') },
    { id: 'ch_3', number: 3, title: 'Ninety Days', lie: '“I’ve been off the drink for months.”', effect: 'A rested, charming Better Milo arrives.', night: 'MDMA', mainFight: 'Card duel', _meta: meta('public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md') },
    { id: 'ch_4', number: 4, title: 'Underpainting', lie: '“I restored the flood mural.”', effect: 'The official version gains his brushwork.', night: 'LSD', mainFight: 'Grid infiltration', _meta: meta('public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md') },
    { id: 'ch_5', number: 5, title: 'Roll Call', lie: '“I’m not the type who disappears.”', effect: 'His name joins the erased list.', night: 'DMT', mainFight: 'All three encounter formats', _meta: meta('public/assets/aistudio/Wet_Paint_story_bible_3e81b42c.md') },
  ];

  const encounters: CanonRecord[] = [
    { id: 'ch1_police_fight', mode: 'menu', title: 'The Police Arrive', subtitle: 'Menu scuffle · 19 Orison Quay', location: '19 Orison Quay · Doorway', clockLabel: '7:48 AM', summary: 'Strike (always lands), Talk, Look, Scene / Item, or Run against Civic Wardens More and Petrov.', sceneryTip: 'Rain bucket, jammed door latch, and pipe-knocking work without a roll.', _meta: meta('src/data/encountersData.ts') },
    { id: 'test_grid_gallery', mode: 'grid', title: 'Koru Koru Bellhouse Gallery', subtitle: '8×8 grid tactics · Cover +3 defence', location: 'Koru Koru Bellhouse Gallery', clockLabel: '11:20 PM', summary: 'Test set-piece: 8×8 floor, move 4, display cases grant +3 defence. Deputy Registrar Elias Ndlovu and two guards hold the exits.', sceneryTip: 'Cut the gallery breaker or topple a display case with no roll.', gridSize: 8, moveRange: 4, coverBonus: 3, _meta: meta('src/data/encountersData.ts') },
    { id: 'test_card_better_milo', mode: 'cards', title: 'The Better Milo', subtitle: 'Card duel · 10 Resolve each', location: 'Aoife’s Breakfast Table', clockLabel: '9:15 AM', summary: 'Argument duel: Truth, Lie, Bluff (d20 vs 12), Threat, and Silence against the rested double.', sceneryTip: 'Notice he never sweats — works with no roll to cut his Resolve.', _meta: meta('src/data/encountersData.ts') },
  ];

  const endings: CanonRecord[] = [
    { id: 'names_read', order: 1, title: 'Names Read', needs: 'Gate order, register, 20+ witnesses, Honesty 3+, Mercy 2+', lastImage: 'Residents reading their own names into the rain.', _meta: meta('src/data/endings.ts') },
    { id: 'official_truth', order: 2, title: 'Official Truth', needs: 'Gate order, register, Law 2+', lastImage: 'A judge’s stamp over half a page.', _meta: meta('src/data/endings.ts') },
    { id: 'broken_bell', order: 3, title: 'Broken Bell', needs: 'Always available', lastImage: 'Deeds and records bleaching blank across the city.', _meta: meta('src/data/endings.ts') },
    { id: 'new_registrar', order: 4, title: 'New Registrar', needs: 'Register, Greed 3+', lastImage: 'Milo offering someone tea.', _meta: meta('src/data/endings.ts') },
    { id: 'better_man', order: 5, title: 'The Better Man', needs: 'Forced when unconfessed lies (+1 if Debt ≥ 5) total 3 or more', lastImage: 'The double at Aoife’s door, Milo’s reflection shouting.', note: 'Includes one final Truth card scene: played, Milo gets his body back, but the night’s proof is lost.', _meta: meta('src/data/endings.ts') },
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
      setting: 'Veyra Quay',
      repo: PINNED_REPO_NAME,
      commitSha: PINNED_COMMIT_SHA,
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
        'The Meridian Compact’s Global Register is the single worldwide civic record; Okoye turns one forged Veyra entry into an official lie that the whole system repeats.',
        'A lie ends when its teller confesses to those who believed it.',
        'Confession undoes the magic, not the hurt.',
      ],
      writingRules: [
        'Keep sentences short and concrete.',
        'Let humour come from people and institutions, not from punching down.',
        'Give every character something they want right now.',
        'Do not invent new clues, lies, or endings.',
        'All named human characters use exactly two visible name parts.',
      ],
      factions: [
        'Meridian Compact — sole global government.',
        'Global Civic Registry — worldwide identity, residence, land and witness record.',
        'Veyra Quay regional registry — local branch manipulated by Okoye.',
        'Civic Police / Civic Wardens — local law enforcement.',
        'Saltline Terraces residents — the people erased from the official roll.',
        'The Lodgers — tenants above the Night Pharmacy Arcade.',
      ],
      cityTime: {
        slotsPerChapter: ['Morning', 'Afternoon', 'Night'],
        locationsPerChapter: 5,
        uncertainCheck: 'd6: 1–3 goes against Milo, 4–6 goes for him.',
      },
      moodRoll: '2d6 + reputation (±1): ≤4 Hostile, 5–6 Wary, 7–8 Curious, 9–10 Kind, 11–12 Helpful.',
    },
    traits, skills, scars, itemsAndLies, relics, canvases, rumours, thirtiethClues,
    companions, characters, cityLocations, chapters, encounters, endings, replayModes,
  };
}
