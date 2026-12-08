import type { DmPanel, DmScreen } from './types';

export const SRD_CREDIT =
  'Panel text is paraphrased from the System Reference Document 5.1 by Wizards of the Coast, available under CC-BY-4.0. It is not the full official rules text.';

const panels: Omit<DmPanel, 'hidden'>[] = [
  {
    id: 'srd-conditions',
    title: 'Conditions',
    builtin: true,
    body: `A condition lasts until it is countered or its duration ends. Some include others.

- **Blinded.** You can't see and automatically fail any check that requires sight. Attack rolls against you have advantage, and your attack rolls have disadvantage.
- **Charmed.** You can't attack the charmer or target them with harmful abilities or magical effects. The charmer has advantage on ability checks to interact socially with you.
- **Deafened.** You can't hear and automatically fail any check that requires hearing.
- **Frightened.** You have disadvantage on ability checks and attack rolls while the source of fear is in line of sight. You can't willingly move closer to it.
- **Grappled.** Your speed is 0. This ends if the grappler is incapacitated or you are moved beyond the grappler's reach.
- **Incapacitated.** You can't take actions or reactions.
- **Invisible.** You are impossible to see without special senses or magic. You can hide even if only lightly obscured. Attack rolls against you have disadvantage, and yours have advantage.
- **Paralyzed.** You are incapacitated and can't move or speak. You automatically fail Strength and Dexterity saves. Attacks against you have advantage, and a hit from within 5 feet is a critical hit.
- **Petrified.** You are transformed into a solid inanimate substance, along with worn and carried nonmagical objects. You are incapacitated, can't move or speak, and are unaware of your surroundings. Attacks against you have advantage. You automatically fail Strength and Dexterity saves, have resistance to all damage, and are immune to poison and disease.
- **Poisoned.** You have disadvantage on attack rolls and ability checks.
- **Prone.** Your only movement is crawling, unless you stand. Standing costs an amount of movement equal to half your speed. You have disadvantage on attack rolls. An attack against you has advantage if the attacker is within 5 feet; otherwise it has disadvantage.
- **Restrained.** Your speed is 0. Attacks against you have advantage, your attacks have disadvantage, and you have disadvantage on Dexterity saves.
- **Stunned.** You are incapacitated, can't move, and can speak only falteringly. You automatically fail Strength and Dexterity saves. Attacks against you have advantage.
- **Unconscious.** You are incapacitated, can't move or speak, and are unaware of your surroundings. You drop what you are holding and fall prone. You automatically fail Strength and Dexterity saves. Attacks against you have advantage, and a hit from within 5 feet is a critical hit.

**Exhaustion.** It is measured in six levels. Each level adds the effects below, and they stack.
| Level | Effect |
| 1 | Disadvantage on ability checks |
| 2 | Speed halved |
| 3 | Disadvantage on attack rolls and saving throws |
| 4 | Hit point maximum halved |
| 5 | Speed reduced to 0 |
| 6 | Death |
Finishing a long rest reduces exhaustion by 1 level if you had food and drink.`,
  },
  {
    id: 'srd-actions',
    title: 'Actions in Combat',
    builtin: true,
    body: `On your turn you can move up to your speed and take one action. You also get one reaction, which you can spend on your turn or someone else's, and you regain it at the start of your turn.

- **Attack.** Make one melee or ranged attack. Extra Attack and similar features can grant more.
- **Cast a Spell.** Cast a spell with a casting time of 1 action. You can normally cast only one leveled spell on your turn, even if a feature gives you another way to cast.
- **Dash.** Gain extra movement equal to your speed for this turn, after modifiers.
- **Disengage.** Your movement doesn't provoke opportunity attacks for the rest of the turn.
- **Dodge.** Until the start of your next turn, attacks against you have disadvantage if you can see the attacker, and you have advantage on Dexterity saves. You lose this if you are incapacitated or your speed drops to 0.
- **Help.** Give an ally advantage on the next ability check they make before your next turn, or on the next attack roll against a creature within 5 feet of you.
- **Hide.** Make a Dexterity (Stealth) check to hide, if you are not clearly seen.
- **Ready.** Choose a perceivable trigger and the action you will take in response, then spend your reaction when it happens. A readied spell uses concentration and is lost if you lose concentration or your next turn starts.
- **Search.** Devote attention to finding something; the DM calls for a Perception or Investigation check.
- **Use an Object.** Use an object that requires your action, such as pouring oil or pulling a lever.

**Bonus action.** You can take a bonus action only when a feature, spell, or item says you can.
**Reaction.** You get one per round. Opportunity attacks are the most common: when a hostile creature you can see leaves your reach, you can use your reaction to make one melee attack against it. You can't make one if you are incapacitated, or if the creature takes the Disengage action or teleports.
**Object interaction.** You can interact with one object or feature of the environment for free during your move or action. A second interaction usually takes the Use an Object action.`,
  },
  {
    id: 'srd-cover',
    title: 'Cover',
    builtin: true,
    body: `Walls, trees, creatures, and other obstacles can block attacks and effects.

- **Half cover.** The target is at least half concealed. +2 bonus to AC and Dexterity saving throws.
- **Three-quarters cover.** About three-quarters of the target is concealed. +5 bonus to AC and Dexterity saving throws.
- **Total cover.** The target is completely concealed. It can't be targeted directly by an attack or a spell, though some spells can reach around a corner.

A target with total cover from you has total cover. A lower degree doesn't stack with a higher one; use the best cover that applies.`,
  },
  {
    id: 'srd-dcs',
    title: 'Typical DCs',
    builtin: true,
    body: `When a check has no set DC, pick one that matches how hard the task is.

| Task | DC |
| Very easy | 5 |
| Easy | 10 |
| Medium | 15 |
| Hard | 20 |
| Very hard | 25 |
| Nearly impossible | 30 |

A contest is two opposed checks. The higher result wins. Ties mean the situation stays unchanged.`,
  },
  {
    id: 'srd-vision',
    title: 'Light and Vision',
    builtin: true,
    body: `- **Bright light.** Most creatures see normally. Gloom is still bright light for this purpose if the area is well lit.
- **Dim light.** Also called shadows. The area is lightly obscured, so Wisdom (Perception) checks that rely on sight have disadvantage.
- **Darkness.** A heavily obscured area. A creature effectively has the blinded condition when trying to see something in the darkness.
- **Lightly obscured.** Dim light, patchy fog, moderate foliage. Disadvantage on sight-based Perception checks.
- **Heavily obscured.** Darkness, opaque fog, dense foliage. Vision is blocked.

**Darkvision.** You see in darkness as if it were dim light, so it is still lightly obscured. You usually see shades of gray, not color. Darkvision does not reach through magical darkness unless the feature says so.

**Blindsight.** You perceive your surroundings without relying on sight, within a listed radius. You can see invisible creatures and into darkness in that radius, but not beyond it.

**Truesight.** Within the listed range you see in normal and magical darkness, see invisible creatures and objects, automatically detect visual illusions and succeed on saves against them, perceive the original form of a shapechanger or a creature transformed by magic, and see into the Ethereal Plane.`,
  },
  {
    id: 'srd-movement',
    title: 'Movement',
    builtin: true,
    body: `You can break up your movement around your action. Moving out of a hostile creature's reach provokes an opportunity attack unless you disengage, teleport, or something prevents it.

- **Difficult terrain.** Every foot of movement costs 1 extra foot. Low furniture, rubble, undergrowth, steep stairs, snow, and shallow bogs are typical examples.
- **Prone.** Dropping prone costs no movement. Standing costs half your speed. Crawling costs 1 extra foot per foot.
- **Climbing and swimming.** Each foot costs 1 extra foot, unless you have a climb or swim speed. At the DM's option, climbing a slippery or scant surface requires a Strength (Athletics) check.
- **Long jump.** With a 10-foot running start, you cover a number of feet up to your Strength score. From a stand, you cover half that. Each foot you clear costs a foot of movement.
- **High jump.** With a running start, you leap a number of feet equal to 3 + your Strength modifier (minimum 0). From a stand, you jump half that. You can extend your arms half your height above you during the jump.
- **Squeeze.** You can squeeze through a space one size smaller than you. Each foot costs 1 extra foot. You have disadvantage on attack rolls and Dexterity saves, and attack rolls against you have advantage.

Moving through a hostile creature's space is difficult terrain unless the creature is at least two sizes larger or smaller than you. You can't willingly end your move in another creature's space.`,
  },
  {
    id: 'srd-concentration',
    title: 'Concentration',
    builtin: true,
    body: `Some spells require you to concentrate to keep them going. You lose concentration, and the spell ends, if any of these happen:

- You cast another spell that requires concentration.
- You are incapacitated or killed.
- You take damage and fail a Constitution save. The DC is 10 or half the damage taken, whichever is higher. Taking damage from several sources means a separate save for each.
- The DM asks for a Constitution save because something else is disrupting you, such as a wave crashing over you. The DC reflects how severe it is.

Normal activity, such as moving and attacking, doesn't break concentration. The longer a disruption lasts, the more checks you might have to make.`,
  },
  {
    id: 'srd-death',
    title: 'Death Saves and 0 HP',
    builtin: true,
    body: `When you drop to 0 hit points, you fall unconscious, unless something else says otherwise. You start dying if the damage didn't kill you outright.

**Death saving throws.** At the start of each of your turns, roll a d20.
- 10 or higher is a success.
- 9 or lower is a failure.
- A natural 1 counts as two failures.
- A natural 20 means you regain 1 hit point and become conscious.
Three successes stabilize you. Three failures mean you die. Successes and failures don't need to be consecutive, and they reset when you stabilize or regain any hit points.

**Damage at 0 hit points.** A hit is one failure. A critical hit is two failures. If the damage equals or exceeds your hit point maximum, you die instantly.

**Massive damage.** If you take damage that drops you to 0 and the leftover damage equals or exceeds your hit point maximum, you die outright.

**Stabilizing.** A DC 10 Wisdom (Medicine) check, or any healing, stops the dying. A stable creature at 0 hit points is unconscious but no longer makes death saves. It regains 1 hit point after 1d4 hours.

**Knocking a creature out.** When you reduce a creature to 0 hit points with a melee attack, you can choose to knock it out. It falls unconscious and is stable.`,
  },
  {
    id: 'srd-resting',
    title: 'Resting',
    builtin: true,
    body: `**Short rest.** At least 1 hour of light activity: binding wounds, eating, and standing watch. You can spend one or more Hit Dice, rolling each and adding your Constitution modifier (minimum 0), and regain that many hit points. You finish the rest with any Hit Dice you didn't spend.

**Long rest.** At least 8 hours, with no more than 2 hours of walking, fighting, casting spells, or similar adventuring. At the end you regain all lost hit points and a number of Hit Dice equal to half your total (minimum one die). You can't benefit from more than one long rest in a 24-hour period, and you need at least 1 hit point to start it.

If the rest is interrupted by an hour or more of strenuous activity, you must start over to gain the benefit.`,
  },
  {
    id: 'srd-travel',
    title: 'Travel Pace',
    builtin: true,
    body: `Overland pace assumes a group moving together for about 8 hours.

| Pace | Distance | Effect |
| Fast | 4 miles per hour, 30 miles per day | −5 penalty to passive Wisdom (Perception) |
| Normal | 3 miles per hour, 24 miles per day | — |
| Slow | 2 miles per hour, 18 miles per day | Able to use stealth |

Difficult terrain, climbing, and poor visibility can slow the group further. A fast pace makes it harder to notice danger. A slow pace lets the group move stealthily.`,
  },
  {
    id: 'srd-falling',
    title: 'Falling and Suffocating',
    builtin: true,
    body: `**Falling.** At the end of a fall, a creature takes 1d6 bludgeoning damage for every 10 feet fallen, to a maximum of 20d6. It lands prone unless it avoids the damage somehow.

**Suffocating.** A creature can hold its breath for 1 + its Constitution modifier minutes (minimum 30 seconds). When it runs out of breath or is choking, it survives for a number of rounds equal to its Constitution modifier (minimum 1). At the start of its next turn it drops to 0 hit points and is dying. It can't regain hit points or be stabilized until it can breathe again.`,
  },
  {
    id: 'srd-objects',
    title: 'Object AC and HP',
    builtin: true,
    body: `Objects have Armor Class and hit points. Immunity or resistance to poison and psychic damage is usual. An object is immune to damage that wouldn't reasonably affect it, such as a rope ignoring psychic damage.

| Substance | AC |
| Cloth, paper, rope | 11 |
| Crystal, glass, ice | 13 |
| Wood, bone | 15 |
| Stone | 17 |
| Iron, steel | 19 |

**Hit points by size.** Fragile objects use the lower number. Resilient objects use the higher one.
| Size | Fragile | Resilient |
| Tiny (bottle, lock) | 2 | 5 |
| Small (chest, lute) | 3 | 10 |
| Medium (barrel, chandelier) | 4 | 18 |
| Large (cart, 10-ft. window) | 5 | 27 |

Huge and gargantuan objects can have more hit points, often split into sections. Damaging an object enough to reduce it to 0 hit points destroys it.`,
  },
];

export function defaultDmScreen(): DmScreen {
  return {
    panels: panels.map((panel) => ({ ...panel, hidden: false })),
  };
}

export function defaultPanel(id: string): DmPanel | undefined {
  return defaultDmScreen().panels.find((panel) => panel.id === id);
}
