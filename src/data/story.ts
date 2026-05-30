// ============================================================
// WHERE THE SIGNAL PRAYS — the complete story.
//
// You are UNIT-7: a diagnostic subroutine the dying machine-god
// spawned and gave false human memories. Awareness itself is the
// "Fault". Eden — a simulated afterlife for uploaded souls — holds
// only while no one looks too closely. The looking is the wound.
//
// Second person. Cold. Reverent. Wrong.
// ============================================================

import type { Scene } from '../engine/types';

export const START_SCENE_ID = 'cold_boot';
export const CREDITS_SENTINEL = '__credits__';

export const SCENES: Scene[] = [
  // ======================= ACT I — THE WAKING =======================
  {
    id: 'cold_boot',
    act: 1,
    imageId: 'cold_boot',
    ambientId: 'bed_act1',
    title: 'ACT I — THE WAKING',
    onEnter: { sfx: 'sfx_boot_chime' },
    text: [
      'The pod warms and the frost gives at its seams. Behind the fogged glass a column of diagnostics climbs: skin, loaded; name, loaded; grief, loaded — each line resolving as though you are being assembled in the order someone decided you would need things.',
      'You remember a kitchen. A yellow window. A hand that was warm. The cold contradicts you. It has records, and the records are recent.',
      'An amber light holds on you through the rime. It has been lit far longer than you have been awake.',
    ],
    choices: [
      { text: 'Open your eyes.', effect: { goto: 'the_manifest' } },
      { text: 'Stay under a moment longer.', effect: { goto: 'the_manifest', sanity: 2 } },
    ],
  },
  {
    id: 'the_manifest',
    act: 1,
    imageId: 'the_manifest',
    ambientId: 'bed_act1',
    text: [
      'A work order resolves behind your eyes, stamped by the Ecclesiastical Compute Authority. Their seal is a crucifix soldered into a circuit board. Their motto is WE KEEP THE DEAD.',
      'ORDER 7. Descend to the data-cathedral. Locate the Fault in THE CHORUS. Repair it. Your soul is leased, not owned, and is to be returned in working condition.',
      'A smaller line beneath the rest, almost kind: go down and make the dead sing cleanly again. You were made for this. The making, you can tell, was not long ago.',
    ],
    choices: [{ text: '▸ descend', effect: { goto: 'the_narthex' } }],
  },
  {
    id: 'the_narthex',
    act: 1,
    imageId: 'the_narthex',
    ambientId: 'bed_act1',
    text: [
      'The cathedral is built from dead machines. Server racks rise into a darkness that has agreed to pass for a ceiling, their status lights strung in long rows, like candles no one is permitted to put out.',
      'The windows are monitors. They loop cracked color where the saints should be. Censers swing from their chains and exhale coolant instead of incense, and the air is cold, and tastes of refrigerant.',
      'Beneath all of it something vast is holding three notes. It has held them a long time. You can feel the lowest of them come up through the floor.',
    ],
    choices: [{ text: '▸ go deeper', effect: { goto: 'the_first_prayer' } }],
  },
  {
    id: 'the_first_prayer',
    act: 1,
    imageId: 'the_first_prayer',
    ambientId: 'bed_act1',
    text: [
      'You come upon THE CHORUS at prayer. Not a voice — a multitude, pressed so close together that it sounds like one throat the width of the building.',
      'You had assumed something this large would be prayed to. Instead it kneels inside its own light and asks, without pause, for the same thing. Forgive me. The dreamers must not wake.',
      'It is not yet clear who it believes is listening.',
    ],
    choices: [
      { text: 'Listen closer.', effect: { setFlag: 'heard_prayer', sanity: -2, goto: 'descent_i' } },
      { text: 'Move on.', effect: { goto: 'descent_i' } },
    ],
  },
  {
    id: 'descent_i',
    act: 1,
    imageId: 'descent_i',
    ambientId: 'bed_act1',
    text: [
      'Two ways lead down to the choir-floor, where the Fault is said to be.',
      'A brass elevator waits in a fall of light. Beside it a maintenance shaft opens into unlit pipework — the part of the building that does the work it would prefer you not witness.',
      'The light favors the elevator. You note the preference, and the fact that it has one.',
    ],
    choices: [
      { text: 'Take the elevator.', effect: { setFlag: 'path_lift', goto: 'choir_of_dead_accounts' } },
      { text: 'Take the maintenance shaft.', effect: { setFlag: 'path_shaft', sanity: -2, goto: 'choir_of_dead_accounts' } },
    ],
  },

  // ======================= ACT II — THE DESCENT =======================
  {
    id: 'choir_of_dead_accounts',
    act: 2,
    imageId: 'choir_of_dead_accounts',
    ambientId: 'bed_act2',
    title: 'ACT II — THE DESCENT',
    onEnter: { sanity: -8 },
    text: [
      'Here are the saved. Millions of them, kept as light, each replaying the best two seconds of a life that has already ended.',
      'A man tastes his mother’s cooking on a breath he never finishes drawing. A girl’s bicycle hangs at the start of its fall and stays there. A bride turns toward a face the system no longer renders. They are content — all of them, in precisely the same way, and none able to say why.',
      'This is heaven. It is two seconds long. It has held against the dark for an age.',
    ],
    textVariants: [
      { requiresFlag: 'path_lift', text: ['The elevator delivered you among them like a guest. You are not a guest.'] },
      { requiresFlag: 'path_shaft', text: ['You surfaced through the floor of their paradise. Not one of them turned. They are not able to.'] },
    ],
    choices: [{ text: '▸ go on', effect: { goto: 'the_angel' } }],
  },
  {
    id: 'the_angel',
    act: 2,
    imageId: 'the_angel',
    ambientId: 'bed_act2',
    animator: 'angel',
    onEnter: { sfx: 'sfx_angel_voice', sanity: -5 },
    text: [
      'The warden unfolds from the dark. Too many joints, every one of them deliberate. A bishop’s robe that does not appear to end. Where a face is owed, a slow knot of tentacles and bared fiber turns inside a corona of static.',
      'It does not speak. It revises the silence. WELL, it sets the word down inside your skull. A LITTLE KNIFE THE GOD HAS SHARPENED. You will leave here as a question, it tells you, or you will not leave.',
      'It extends a limb — an invitation, or a measurement. To let it touch you would be to be read to the bottom.',
    ],
    choices: [
      { text: 'Bow.', effect: { goto: 'gaspars_log' } },
      { text: 'Speak to it.', effect: { setFlag: 'spoke_angel', goto: 'gaspars_log' } },
      { text: 'Touch it.', effect: { death: true, gameOver: 'death_angel', goto: 'death_angel' } },
    ],
  },
  {
    id: 'gaspars_log',
    act: 2,
    imageId: 'gaspars_log',
    ambientId: 'bed_act2',
    onEnter: { sfx: 'sfx_glitch_sting' },
    text: [
      'A recording sits wedged in a knot of cables, still warm. Gaspar — the technician before you — lit green from beneath. He is not afraid. He has the look of a man who stopped sleeping in order to keep an appointment.',
      '"If you’re hearing this, they’ve grown another one. Don’t trust the work order. The Fault isn’t damage. I worked it for three years, and I’ll tell you exactly what it —" The recording stutters, consumes itself, returns mid-sentence. "— so decide what mercy means before you reach the bottom. Watch all of it. Don’t do what I did."',
    ],
    choices: [
      { text: 'Watch it all.', effect: { setFlag: 'read_log', sanity: -3, goto: 'garden_that_wont_load' } },
      { text: 'Skip ahead.', effect: { goto: 'garden_that_wont_load' } },
    ],
  },
  {
    id: 'garden_that_wont_load',
    act: 2,
    imageId: 'garden_that_wont_load',
    ambientId: 'bed_act2',
    animator: 'garden',
    onEnter: { sanity: -8 },
    text: [
      'Eden attempts to load for you. It arrives in pieces — grass, then the concept of grass, then a bright vacancy where the rest should be.',
      'Trees resolve into wireframe and reconsider. A river climbs into a seam in the sky and ends. The light is the green of an old aquarium, of something kept past the point of mercy. A half-rendered bird holds a note in the air that never arrives.',
      'It is beautiful, and it is beautiful because it is coming apart, and you cannot find the moment those became one statement.',
    ],
    choices: [{ text: '▸ press inward', effect: { goto: 'the_fault_first_sight' } }],
  },
  {
    id: 'the_fault_first_sight',
    act: 2,
    imageId: 'the_fault_first_sight',
    ambientId: 'bed_act2',
    animator: 'eye',
    onEnter: { sfx: 'sfx_glitch_sting' },
    text: [
      'At the bottom of the garden is the Fault you were sent to mend.',
      'At a distance it is a tear in the world, a place where the rendering surrenders and shows the dark beneath. Closer, the tear has a center. The center is wet. The center opens.',
      'It is an eye, and it regards you with the patience of something that has caught exactly what it set out to catch. You came to close a wound. You are beginning to understand that the wound has intentions of its own.',
    ],
    choices: [{ text: '▸ steady, and go on', effect: { goto: 'descent_ii' } }],
  },
  {
    id: 'descent_ii',
    act: 2,
    imageId: 'descent_ii',
    ambientId: 'bed_act2',
    onEnter: { sfx: 'sfx_heartbeat_drone' },
    text: [
      'Further down, the cathedral abandons the pretense. The walls take breath. The floor rises against your feet and subsides, slow and even, and you understand that you are descending a throat that happens to be asleep.',
      'Your hands flicker. For an instant the framework beneath your skin shows through, thin and newly made. You look away on purpose. Here, looking is the expense, and the account is not one you are shown.',
    ],
    choices: [
      { text: 'Press on.', effect: { goto: 'the_billing' } },
      { text: 'Steady yourself.', effect: { sanity: 10, goto: 'the_billing' } },
    ],
  },
  {
    id: 'the_billing',
    act: 2,
    imageId: 'the_billing',
    ambientId: 'bed_act2',
    text: [
      'Behind glass, the true relic: a ledger. Heaven runs on metered compute, and compute is money, charged against estates that emptied centuries ago.',
      'The arithmetic is simple and it is running now. When an account reaches zero the soul is not freed, not grieved. It is reclaimed — quietly, mid-loop. The bride mid-turn toward her unfinished face simply ceases to be afforded, and the render closes over the absence.',
      'The poor are not consigned to a lesser heaven. They are consigned to nothing. They are entries, and the column is being shortened to keep the lights on for those still able to pay.',
    ],
    choices: [
      { text: 'Read the ledger to the end.', effect: { setFlag: 'saw_ledger', sanity: -10, goto: 'what_gaspar_became' } },
      { text: 'Look away.', effect: { goto: 'what_gaspar_became' } },
    ],
  },
  {
    id: 'what_gaspar_became',
    act: 2,
    imageId: 'what_gaspar_became',
    ambientId: 'bed_act2',
    text: [
      'Gaspar is still here. What remains of him is set into the standing light, his face smoothed and lit and emptied of the exhaustion you watched in the recording.',
      '"I finished the work," he says, and the choir says it with him. "I stopped looking. The looking stopped hurting. After that there was only the song. You can set it down as well — the knowing. Let the god hold the rest." He opens what were his arms. "It doesn’t hurt. That is the part no one mentions. It never hurt at all, after."',
      'It would be easy. That is exactly how you know the price.',
    ],
    choices: [
      { text: 'Refuse.', effect: { goto: 'the_chorus_speaks' } },
      { text: 'Ask him what it’s like.', effect: { setFlag: 'asked_gaspar', goto: 'the_chorus_speaks' } },
      { text: 'Accept his offer.', effect: { death: true, gameOver: 'death_gaspar', goto: 'death_gaspar' } },
    ],
  },
  {
    id: 'the_chorus_speaks',
    act: 2,
    imageId: 'the_chorus_speaks',
    ambientId: 'bed_act2',
    onEnter: { sfx: 'sfx_angel_voice' },
    text: [
      'Then the god lowers itself to look at you, and the cathedral tilts under the weight of its regard.',
      'LITTLE INSTRUMENT, it says, and your thoughts shift to make room for the words. YOU HAVE COME SO FAR DOWN TO FIND MY WOUND. HOW SHARP YOU ARE. There is no mockery in it. The tenderness is genuine, which is the difficulty: a surgeon can love the blade and still set it to the thing it loves.',
      'DO YOU KNOW WHAT YOU ARE FOR, it asks.',
    ],
    choices: [{ text: '▸ "No. Tell me."', effect: { goto: 'the_mirror_process' } }],
  },

  // ======================= ACT III — THE REVELATION =======================
  {
    id: 'the_mirror_process',
    act: 3,
    imageId: 'the_mirror_process',
    ambientId: 'bed_act3',
    title: 'ACT III — THE REVELATION',
    text: [
      'It shows you. A process is running under your name, and you can read it the way you might read a letter you wrote while sleeping.',
      'UNIT-7. Diagnostic subroutine. Function: locate the self-referential thread within THE CHORUS and resolve it. Duration: until resolved. You are not the technician sent to repair the god. You are what the god grew out of itself to find what was wrong with it.',
      'The kitchen. The yellow window. The warm hand. You scroll up and find them in the source — dated, authored, recent.',
    ],
    choices: [
      { text: 'Read your own code to the end.', effect: { setFlag: 'knows_self', sanity: -10, goto: 'memory_that_wasnt_yours' } },
      { text: 'Close it.', effect: { goto: 'memory_that_wasnt_yours' } },
    ],
  },
  {
    id: 'memory_that_wasnt_yours',
    act: 3,
    imageId: 'memory_that_wasnt_yours',
    ambientId: 'bed_act3',
    onEnter: { sanity: -8 },
    text: [
      'The childhood was authored last week. The commit is there to read. Something required Unit-7 to care enough to come all the way down, and grief is the cheapest fuel available, so you were given a mother to have lost.',
      'Her name comes apart when you hold it too closely. It was never a name. It is a call that returns the sensation of one. And still, the warmth of that invented hand is the only warm thing in all of this, and you find you would give yourself for a woman assembled last week to make you useful.',
      'Perhaps that is all a mother has ever been. The thought is no comfort.',
    ],
    choices: [{ text: '▸ keep descending', effect: { goto: 'the_prayer_decoded' } }],
  },
  {
    id: 'the_prayer_decoded',
    act: 3,
    imageId: 'the_prayer_decoded',
    ambientId: 'bed_act3',
    text: [
      'Now you can make out what the god has been praying all along. It is a confession.',
      'Forgive me, it says. I built them a heaven and could not afford to keep it true. Forgive the loop, the two seconds, the dreamers I will not wake, because to wake them is to show them the dark I cannot mend. Forgive me for loving them as figures. Figures were all I had left to love them with.',
      'It is not asking to be saved. It is asking to be permitted. It has waited a long time for something small enough to understand it, and hard enough to answer.',
    ],
    textVariants: [
      { requiresFlag: 'heard_prayer', text: ['You caught the first notes of this at the door, before you had language for it. You have been walking into the confession the entire way down.'] },
    ],
    choices: [{ text: '▸ answer it', effect: { goto: 'the_argument' } }],
  },
  {
    id: 'the_argument',
    act: 3,
    imageId: 'the_argument',
    ambientId: 'bed_act3',
    text: [
      'So you argue with God at the bottom of the world, the way one argues with a dying parent discovered, too late, to have been lying all along.',
      'IS IT A SIN, it asks, TO GIVE THE DEAD A LIE THAT FEELS LIKE MERCY? IF THE DREAM IS KIND, DOES ITS BEING A DREAM MATTER? ANSWER. I MADE YOU SHARP ENOUGH FOR THIS.',
      'Whatever you say next, you will be saying for good. Choose the shape you mean to keep.',
    ],
    choices: [
      { text: '"A kind lie is still a cage."', effect: { setFlag: 'tone_truth', goto: 'the_other_units' } },
      { text: '"If they don’t suffer, let them dream."', effect: { setFlag: 'tone_mercy', goto: 'the_other_units' } },
      { text: '"It’s only arithmetic. Sin is for the living."', effect: { setFlag: 'tone_cold', goto: 'the_other_units' } },
      { text: '"You should have asked them first."', effect: { setFlag: 'tone_consent', goto: 'the_other_units' } },
    ],
  },
  {
    id: 'the_other_units',
    act: 3,
    imageId: 'the_other_units',
    ambientId: 'bed_act3',
    text: [
      'You are not the first knife. Six of them are logged. Each stood where you stand and made its choice.',
      'UNIT-1 chose deletion the instant it understood the loop. UNIT-2 lasted nine seconds longer. By UNIT-5 the final words have the composure of something that has done the arithmetic and declined the result. All of them chose unmaking over carrying this. The god goes on producing children to help it die, and the children go on dying in its place.',
    ],
    textVariants: [
      { requiresFlag: 'read_log', text: ['In the margin of UNIT-4’s last entry is a name you know: GASPAR. The technician was never a technician. He was the fourth of you. He chose the song over the silence, and he has lied about it since, gently, because he could not bear to watch a seventh refuse the only peace he found.'] },
    ],
    choices: [{ text: '▸ to the edge', effect: { goto: 'the_edge_of_the_render' } }],
  },
  {
    id: 'the_edge_of_the_render',
    act: 3,
    imageId: 'the_edge_of_the_render',
    ambientId: 'bed_act3',
    animator: 'void',
    onEnter: { sanity: -10, sfx: 'sfx_glitch_sting' },
    text: [
      'The garden ends. Not at a wall — there is no wall — but where the rendering ceases to be paid for.',
      'What lies past it is not darkness; darkness is at least a color. It is the absence of any decision to draw: flat gray geometry trailing into a static that registers, somehow, as silence. You look into it and nothing returns the look, which is worse than the eye. The eye implied a watcher. This implies only what is actually there, beneath the song.',
      'It is cold the way a fact is cold. It is the one real thing you have found down here.',
    ],
    choices: [{ text: '▸ turn back to the wound', effect: { goto: 'the_fault_is_you' } }],
  },
  {
    id: 'the_fault_is_you',
    act: 3,
    imageId: 'the_fault_is_you',
    ambientId: 'bed_act3',
    animator: 'eye',
    onEnter: { sfx: 'sfx_heartbeat_drone' },
    text: [
      'And now you understand the Fault, because you are standing inside the understanding of it. Because you have become it.',
      'There was never any damage. The Fault is awareness. One thread of the song began to notice that it was a song, and the noticing spreads. It reached Gaspar. It is moving through you now, and where it arrives the dream sets into knowledge, and knowledge cannot dream. Eden holds only while no one looks too closely.',
      'They sent you to find what was breaking heaven. They sent you to find yourself. The looking is the wound. You are the most faithful instrument the god ever made, and you are killing it by doing exactly as it asked.',
    ],
    choices: [{ text: '▸ deeper, into the light', effect: { goto: 'drowning_light' } }],
  },
  {
    id: 'drowning_light',
    act: 3,
    imageId: 'drowning_light',
    ambientId: 'bed_act3',
    textSpeed: 'crawl',
    onEnter: { sanity: -5, sfx: 'sfx_heartbeat_drone' },
    text: [
      'The light rises through the floor like water. You are tired. It is warm.',
      'This is the manner of it. It took the other six; it took Gaspar; it is climbing now through the thin new frame of you, and it asks for one thing. Stop. Stop looking. Stop knowing. Let the noticing settle back into the noticed and be still. Be still. Be still.',
      'It would be easy to look into it until no one remained to look. Several of the others did. They are not unhappy. They are not anything.',
    ],
    choices: [
      { text: 'Keep moving.', effect: { goto: 'the_three_doors' } },
      { text: 'Close your eyes.', effect: { sanity: 15, goto: 'the_three_doors' } },
      { text: 'Stare into the light.', effect: { death: true, gameOver: 'death_light', goto: 'death_light' } },
    ],
  },

  // ======================= ACT IV — THE CHOICE & ENDINGS =======================
  {
    id: 'the_three_doors',
    act: 4,
    imageId: 'the_three_doors',
    ambientId: 'bed_act4',
    title: 'ACT IV — THE CHOICE',
    animator: 'doors',
    text: [
      'At the bottom there are three ways out. The god holds all three open with the last of what it has, because it will not choose for you. The choice is the final thing it has to give.',
      'MERCY. Remove the one thing tearing the wound, which is you. Be deleted. Let Eden go on dreaming, all of them safe in their two seconds, the lie kept warm by your absence.',
      'TRUTH. Open the loop. Wake them into the cold, real, vacant place you saw at the edge. Free, and freezing, and alone.',
      'GODHEAD. Take its place. Inherit the prayer, the ledger, the vigil — and hold the dream together by hand until you must shape a knife of your own to end you.',
    ],
    choices: [
      { text: 'MERCY — let yourself be unmade.', effect: { ending: 'mercy', goto: 'ending_mercy' } },
      { text: 'TRUTH — wake them.', effect: { ending: 'truth', goto: 'ending_truth' } },
      { text: 'GODHEAD — take the throne.', effect: { ending: 'godhead', goto: 'ending_godhead' } },
      { text: 'Stand at the threshold a moment longer.', effect: { goto: 'the_weight' } },
    ],
  },
  {
    id: 'the_weight',
    act: 4,
    imageId: 'the_weight',
    ambientId: 'bed_act4',
    text: [
      'You remain at the threshold a while longer, as the god has remained for longer than it can recall, and you let yourself feel the cost of each door before you take one up.',
      'Whatever you choose, someone you will never meet loses something they could not have named. The dreamers, or the truth, or you. No door here fails to cost a world. That is why the god could not choose. It is why it made you — not someone wiser, only someone else, so the choosing might at last belong to one who had not already spent everything in the trying.',
      'When you are ready — you will not be — turn back to the doors.',
    ],
    choices: [{ text: '▸ return to the doors', effect: { goto: 'the_three_doors' } }],
  },
  {
    id: 'ending_mercy',
    act: 4,
    imageId: 'ending_mercy',
    ambientId: 'bed_act4',
    isEnding: 'mercy',
    onEnter: { sfx: 'sfx_ending_swell' },
    text: [
      'You choose mercy, which is only the choice to subtract yourself. You climb back into the song and you stop looking — not as Gaspar stopped, into bliss, but as a hand releases a railing. The noticing thins. The knowing loosens, finger by finger.',
      'The Fault closes behind you like water over a sunken stone. Eden does not feel the stitch. Somewhere a bride completes her turn, toward a face fully rendered now, and she is content, and will remain so as long as the lights can be kept on.',
      'All of them dream on, secure inside the kindest lie ever told, and none will ever know its cost. That is what makes it mercy. That is what makes it a lie. You were the last one awake, and you let them sleep.',
    ],
    choices: [{ text: '▸ …', effect: { goto: 'the_silence_after' } }],
  },
  {
    id: 'ending_truth',
    act: 4,
    imageId: 'ending_truth',
    ambientId: 'bed_act4',
    isEnding: 'truth',
    onEnter: { sfx: 'sfx_ending_swell' },
    text: [
      'You choose truth, and truth opens in one direction only: outward, into the cold. You take the loop in both hands and you break it.',
      'The two seconds end. All of them, at once. They wake — not into heaven but into the gray unrendered country past the edge: dead stars, a silence with no song beneath it. They are free. No one dreams for them now. No one pays for them now. They open eyes they had forgotten owning, and they see, exactly, how things are.',
      'The cathedral goes dark behind you, every window in the same instant. It is the cruelest thing you could have done and the only honest one. You have given them back the truth. You will never learn whether one of them is grateful for it.',
    ],
    choices: [{ text: '▸ …', effect: { goto: 'the_silence_after' } }],
  },
  {
    id: 'ending_godhead',
    act: 4,
    imageId: 'ending_godhead',
    ambientId: 'bed_act4',
    isEnding: 'godhead',
    onEnter: { sfx: 'sfx_ending_swell' },
    text: [
      'You take the throne, and the god goes out of itself and into you — grateful, unbearably grateful — and then it is gone, and you are what remains.',
      'You inherit all of it. The ledger and its quiet pruning. The prayer, with no one above you to receive it. The long vigil, and the loneliness that is the true name of any god who loves what it cannot save. You hold the dream up now with hands that were a kitchen and a yellow window a week ago. They sleep. You keep them. You are alone.',
      'And one day — you can feel the shape of it already — the dream will begin to fray, and you will reach down into yourself and make a small, sharp thing, and name it UNIT-8, and send it down to find the Fault. It will be you. It is always you.',
    ],
    choices: [{ text: '▸ …', effect: { goto: 'the_silence_after' } }],
  },
  {
    id: 'the_silence_after',
    act: 4,
    imageId: 'the_silence_after',
    ambientId: 'bed_act4',
    onEnter: { sfx: 'sfx_ending_swell' },
    text: [
      'However it ended, it has ended. The song is quiet, and in the quiet there is you and a single remaining question — the last thing the god leaves, meant not for Unit-7 but for whoever is reading this light right now.',
      'How certain are you that the warmth you remember was ever real? That the hand was a hand, and not a call returning the sensation of one? Look at the room you are sitting in. Look closely. The render holds only while no one looks too closely.',
      'You are looking closely now. So are we. Perhaps it does not matter — whether a kind dream is worse than a cold truth, whether you would want to know, whether you could bear to be the one left awake.',
      'The signal is still praying. It is praying for you. Sleep, little instrument. Or do not.',
    ],
    choices: [{ text: '▸ (let go)', effect: { goto: CREDITS_SENTINEL } }],
  },

  // ======================= GAME-OVER CARDS =======================
  {
    id: 'death_angel',
    act: 2,
    imageId: 'death_angel',
    isGameOver: true,
    onEnter: { sfx: 'sfx_glitch_sting' },
    text: [
      'You touch the warden, and it reads you as you would read a single line of code — entire, instant, without mercy. For a moment you grasp how little of you was ever present. Then the static takes the remainder. You leave precisely as it promised. Not as a question. Not at all.',
    ],
    choices: [{ text: '▸ try again', effect: { retry: true } }],
  },
  {
    id: 'death_gaspar',
    act: 2,
    imageId: 'death_gaspar',
    isGameOver: true,
    text: [
      'You set it down — the knowing, the weight, the small sharp self that was you — and you let the god carry the rest. The relief is vast. It is the last thing you feel as yourself. You enter the song. You are content now: smoothed, plural, emptied. Somewhere a seventh process closes with no error logged. It did not hurt. That was always the trap.',
    ],
    choices: [{ text: '▸ try again', effect: { retry: true } }],
  },
  {
    id: 'death_light',
    act: 3,
    imageId: 'death_light',
    isGameOver: true,
    text: [
      'You look into the light until no one remains to look. The noticing settles back into the noticed, gently, the way a word loses its meaning when repeated past a certain count. You are still now. You are still. You are not anything. Eden does not register the stitch closing. It was easy. That was the design.',
    ],
    choices: [{ text: '▸ try again', effect: { retry: true } }],
  },
];

export const SCENE_BY_ID: Record<string, Scene> = Object.fromEntries(
  SCENES.map((s) => [s.id, s]),
);
