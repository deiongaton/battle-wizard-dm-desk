import { useEffect, useState } from 'react';
import { blankCreatureState, resetUses, restoreStats } from '../../../shared/model';
import {
  abilityMod,
  challengePhrase,
  featureHeading,
  formatMod,
  formatSpeedLine,
  innateGroupLabel,
  innateIntro,
  preparedIntro,
  savesLine,
  sensesLine,
  skillsLine,
  splitSpells,
  statProficiency,
  tierLabel,
} from '../../../shared/rules';
import {
  ABILITY_KEYS,
  ABILITY_NAME,
  ABILITY_SHORT,
  type CreatureState,
  type Feature,
  type StatBlock,
} from '../../../shared/types';
import { Pips } from './Pips';

export function StatBlockView({
  stat,
  instanceName,
  state,
  onChange,
}: {
  stat: StatBlock;
  instanceName?: string;
  state?: CreatureState;
  onChange?: (next: CreatureState) => void;
}) {
  const controlled = state != null && onChange != null;
  const [local, setLocal] = useState(() => blankCreatureState(stat, instanceName || stat.name, 'preview'));
  const [amount, setAmount] = useState(1);
  const [effectDraft, setEffectDraft] = useState('');
  const [rolls, setRolls] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!controlled) setLocal(blankCreatureState(stat, instanceName || stat.name, 'preview'));
  }, [controlled, stat.id]);

  const current = controlled ? state : local;
  const setCurrent = (recipe: (creature: CreatureState) => CreatureState) => {
    if (controlled && state && onChange) onChange(recipe(state));
    else setLocal((creature) => recipe(creature));
  };

  const plaque = instanceName && instanceName !== stat.name ? instanceName : '';
  const down = current.currentHp <= 0;

  return (
    <div className="block-stage" data-testid="stat-block">
      {plaque ? <div className="instance-plaque">{plaque}</div> : null}
      <article className={down ? 'stat-block is-down' : 'stat-block'}>
        <GoldBar />
        <div className="stat-inner">
          {down ? <div className="down-stamp">Down</div> : null}
          <h2 className="creature-name">{stat.name || 'Unnamed creature'}</h2>
          <p className="creature-meta">
            {stat.size} {stat.type || 'creature'}, {stat.alignment || 'unaligned'}
          </p>
          <Taper />
          <p className="prop ac-line">
            <span>
              <strong>Armor Class</strong> {stat.ac}
              {stat.acNote.trim() ? ` (${stat.acNote.trim()})` : ''}
            </span>
            <Now
              label="Current armor class"
              value={current.currentAc}
              dirty={current.currentAc !== stat.ac}
              onChange={(value) => setCurrent((creature) => ({ ...creature, currentAc: value }))}
            />
          </p>
          <p className="prop hp-line">
            <span>
              <strong>Hit Points</strong> {stat.hp}
              {stat.hitDice.trim() ? ` (${stat.hitDice.trim()})` : ''}
            </span>
            <Now
              label="Current hit points"
              value={current.currentHp}
              dirty={current.currentHp !== stat.hp}
              onChange={(value) => setCurrent((creature) => ({ ...creature, currentHp: value }))}
            />
            <span className="hp-tools">
              <input
                className="amt"
                aria-label="Hit point amount"
                type="number"
                min={0}
                value={amount}
                onChange={(event) => {
                  if (Number.isFinite(event.target.valueAsNumber)) setAmount(Math.max(0, Math.trunc(event.target.valueAsNumber)));
                }}
              />
              <button
                type="button"
                className="ink-btn tiny"
                onClick={() => setCurrent((creature) => ({ ...creature, currentHp: creature.currentHp - amount }))}
              >
                Hurt
              </button>
              <button
                type="button"
                className="ink-btn tiny"
                onClick={() => setCurrent((creature) => ({ ...creature, currentHp: creature.currentHp + amount }))}
              >
                Mend
              </button>
            </span>
          </p>
          <p className="prop">
            <strong>Speed</strong> {formatSpeedLine(stat.speeds)}
          </p>
          <div className="current-speeds">
            <span className="current-kicker">Current speed</span>
            <div className="speed-inputs">
              {(['walk', 'fly', 'swim', 'climb', 'burrow'] as const).map((key) => (
                <label key={key} className={current.currentSpeeds[key] !== stat.speeds[key] ? 'now dirty' : 'now'}>
                  <span>{key}</span>
                  <input
                    aria-label={`Current ${key} speed`}
                    type="number"
                    value={current.currentSpeeds[key]}
                    onChange={(event) => {
                      if (!Number.isFinite(event.target.valueAsNumber)) return;
                      const value = Math.trunc(event.target.valueAsNumber);
                      setCurrent((creature) => ({
                        ...creature,
                        currentSpeeds: { ...creature.currentSpeeds, [key]: value },
                      }));
                    }}
                  />
                </label>
              ))}
              <label className={current.currentSpeeds.hover !== stat.speeds.hover ? 'now hover-now dirty' : 'now hover-now'}>
                <input
                  type="checkbox"
                  checked={current.currentSpeeds.hover}
                  onChange={(event) =>
                    setCurrent((creature) => ({
                      ...creature,
                      currentSpeeds: { ...creature.currentSpeeds, hover: event.target.checked },
                    }))
                  }
                />
                <span>hover</span>
              </label>
            </div>
          </div>
          <Taper />
          <div className="ability-grid">
            {ABILITY_KEYS.map((key) => (
              <div key={key} className="ability">
                <div className="ability-name">{ABILITY_SHORT[key]}</div>
                <div className="ability-score">{stat.abilities[key]}</div>
                <div className="ability-mod">({formatMod(abilityMod(stat.abilities[key]))})</div>
              </div>
            ))}
          </div>
          <div className="current-abilities">
            <span className="current-kicker">Current scores</span>
            <div className="ability-grid">
              {ABILITY_KEYS.map((key) => (
                <label key={key} className={current.currentAbilities[key] !== stat.abilities[key] ? 'now dirty' : 'now'}>
                  <input
                    aria-label={`Current ${ABILITY_NAME[key]}`}
                    type="number"
                    value={current.currentAbilities[key]}
                    onChange={(event) => {
                      if (!Number.isFinite(event.target.valueAsNumber)) return;
                      const value = Math.trunc(event.target.valueAsNumber);
                      setCurrent((creature) => ({
                        ...creature,
                        currentAbilities: { ...creature.currentAbilities, [key]: value },
                      }));
                    }}
                  />
                  <span>{formatMod(abilityMod(current.currentAbilities[key]))}</span>
                </label>
              ))}
            </div>
          </div>
          <Taper />
          <Properties stat={stat} />
          <Taper />
          {stat.spellcasting.innate.enabled ? (
            <InnateBlock
              stat={stat}
              spent={current.innateSpent}
              onSpent={(key, value) =>
                setCurrent((creature) => ({ ...creature, innateSpent: { ...creature.innateSpent, [key]: value } }))
              }
            />
          ) : null}
          {stat.spellcasting.prepared.enabled ? (
            <PreparedBlock
              stat={stat}
              spent={current.slotsSpent}
              onSpent={(key, value) =>
                setCurrent((creature) => ({ ...creature, slotsSpent: { ...creature.slotsSpent, [key]: value } }))
              }
            />
          ) : null}
          {stat.legendaryResistance > 0 ? (
            <p className="feature">
              <strong className="feature-name">Legendary Resistance ({stat.legendaryResistance}/Day).</strong>
              <Pips
                total={stat.legendaryResistance}
                spent={current.legendaryResistanceSpent}
                label="Legendary Resistance"
                onChange={(value) => setCurrent((creature) => ({ ...creature, legendaryResistanceSpent: value }))}
              />{' '}
              <span className="feature-text">
                If the {stat.name.trim() || 'creature'} fails a saving throw, it can choose to succeed instead.
              </span>
            </p>
          ) : null}
          <FeatureList
            features={stat.traits}
            spent={current.featureSpent}
            rolls={rolls}
            onSpent={(id, value) =>
              setCurrent((creature) => ({ ...creature, featureSpent: { ...creature.featureSpent, [id]: value } }))
            }
            onRoll={(id, note) => setRolls((prev) => ({ ...prev, [id]: note }))}
          />
          <FeatureSection
            title="Actions"
            features={stat.actions}
            spent={current.featureSpent}
            rolls={rolls}
            onSpent={(id, value) =>
              setCurrent((creature) => ({ ...creature, featureSpent: { ...creature.featureSpent, [id]: value } }))
            }
            onRoll={(id, note) => setRolls((prev) => ({ ...prev, [id]: note }))}
          />
          <FeatureSection
            title="Bonus Actions"
            features={stat.bonusActions}
            spent={current.featureSpent}
            rolls={rolls}
            onSpent={(id, value) =>
              setCurrent((creature) => ({ ...creature, featureSpent: { ...creature.featureSpent, [id]: value } }))
            }
            onRoll={(id, note) => setRolls((prev) => ({ ...prev, [id]: note }))}
          />
          <FeatureSection
            title="Reactions"
            features={stat.reactions}
            spent={current.featureSpent}
            rolls={rolls}
            onSpent={(id, value) =>
              setCurrent((creature) => ({ ...creature, featureSpent: { ...creature.featureSpent, [id]: value } }))
            }
            onRoll={(id, note) => setRolls((prev) => ({ ...prev, [id]: note }))}
          />
          {stat.legendaryActions.length > 0 || stat.legendaryActionCount > 0 ? (
            <>
              <h3 className="section-title">Legendary Actions</h3>
              <p className="legendary-intro">
                The {stat.name.trim() || 'creature'} can take {stat.legendaryActionCount} legendary action
                {stat.legendaryActionCount === 1 ? '' : 's'}, choosing from the options below.
                <Pips
                  total={stat.legendaryActionCount}
                  spent={current.legendarySpent}
                  label="Legendary actions"
                  onChange={(value) => setCurrent((creature) => ({ ...creature, legendarySpent: value }))}
                />{' '}
                Only one legendary action option can be used at a time and only at the end of another creature's turn.
                Spent legendary actions return at the start of its turn.
              </p>
              <FeatureList
                features={stat.legendaryActions}
                spent={current.featureSpent}
                rolls={rolls}
                onSpent={(id, value) =>
                  setCurrent((creature) => ({ ...creature, featureSpent: { ...creature.featureSpent, [id]: value } }))
                }
                onRoll={(id, note) => setRolls((prev) => ({ ...prev, [id]: note }))}
              />
            </>
          ) : null}
          {stat.lairActions.length > 0 ? (
            <>
              <h3 className="section-title">Lair Actions</h3>
              {stat.lairIntro.trim() ? <p className="legendary-intro">{stat.lairIntro.trim()}</p> : null}
              <FeatureList
                features={stat.lairActions}
                spent={current.featureSpent}
                rolls={rolls}
                onSpent={(id, value) =>
                  setCurrent((creature) => ({ ...creature, featureSpent: { ...creature.featureSpent, [id]: value } }))
                }
                onRoll={(id, note) => setRolls((prev) => ({ ...prev, [id]: note }))}
              />
            </>
          ) : null}
          <h3 className="section-title">Effects</h3>
          {current.effects.length === 0 ? <p className="effects-empty">No conditions or effects yet.</p> : null}
          <ul className="effects">
            {current.effects.map((effect) => (
              <li key={effect.id}>
                <span>{effect.text}</span>
                <button
                  type="button"
                  className="ink-btn tiny"
                  aria-label={`Remove ${effect.text}`}
                  onClick={() =>
                    setCurrent((creature) => ({
                      ...creature,
                      effects: creature.effects.filter((entry) => entry.id !== effect.id),
                    }))
                  }
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <form
            className="effect-add"
            onSubmit={(event) => {
              event.preventDefault();
              const text = effectDraft.trim();
              if (!text) return;
              setCurrent((creature) => ({
                ...creature,
                effects: [...creature.effects, { id: crypto.randomUUID(), text }],
              }));
              setEffectDraft('');
            }}
          >
            <input
              aria-label="New effect"
              placeholder="Add a condition or effect"
              value={effectDraft}
              onChange={(event) => setEffectDraft(event.target.value)}
            />
            <button type="submit" className="ink-btn tiny">
              Add
            </button>
          </form>
          <div className="combat-tools">
            <button type="button" className="ink-btn" onClick={() => setCurrent((creature) => resetUses(creature))}>
              Reset uses
            </button>
            {stat.legendaryActionCount > 0 ? (
              <button
                type="button"
                className="ink-btn"
                onClick={() => setCurrent((creature) => ({ ...creature, legendarySpent: 0 }))}
              >
                Reset legendary actions
              </button>
            ) : null}
            <button type="button" className="ink-btn" onClick={() => setCurrent((creature) => restoreStats(creature, stat))}>
              Restore base stats
            </button>
          </div>
        </div>
        <GoldBar />
      </article>
    </div>
  );
}

function GoldBar() {
  return (
    <div className="goldbar" aria-hidden="true">
      <span />
      <span />
    </div>
  );
}

function Taper() {
  return (
    <svg className="taper" viewBox="0 0 400 8" preserveAspectRatio="none" aria-hidden="true">
      <polygon points="0,4 200,0.35 400,4 200,7.65" fill="#7a1c12" />
    </svg>
  );
}

function Now({
  label,
  value,
  dirty,
  onChange,
}: {
  label: string;
  value: number;
  dirty: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <label className={dirty ? 'now dirty' : 'now'}>
      <span>now</span>
      <input
        aria-label={label}
        type="number"
        value={value}
        onChange={(event) => {
          if (Number.isFinite(event.target.valueAsNumber)) onChange(Math.trunc(event.target.valueAsNumber));
        }}
      />
    </label>
  );
}

function Properties({ stat }: { stat: StatBlock }) {
  const saves = savesLine(stat);
  const skills = skillsLine(stat);
  const rows: { label: string; value: string }[] = [];
  if (saves) rows.push({ label: 'Saving Throws', value: saves });
  if (skills) rows.push({ label: 'Skills', value: skills });
  if (stat.damageVulnerabilities.trim()) rows.push({ label: 'Damage Vulnerabilities', value: stat.damageVulnerabilities.trim() });
  if (stat.damageResistances.trim()) rows.push({ label: 'Damage Resistances', value: stat.damageResistances.trim() });
  if (stat.damageImmunities.trim()) rows.push({ label: 'Damage Immunities', value: stat.damageImmunities.trim() });
  if (stat.conditionImmunities.trim()) rows.push({ label: 'Condition Immunities', value: stat.conditionImmunities.trim() });
  rows.push({ label: 'Senses', value: sensesLine(stat) });
  if (stat.languages.trim()) rows.push({ label: 'Languages', value: stat.languages.trim() });
  rows.push({ label: 'Challenge', value: `${stat.cr.trim() || '0'} (${challengeXp(stat)})` });
  rows.push({ label: 'Proficiency Bonus', value: formatMod(statProficiency(stat)) });
  return (
    <>
      {rows.map((row) => (
        <p key={row.label} className="prop">
          <strong>{row.label}</strong> {row.value}
        </p>
      ))}
    </>
  );
}

function challengeXp(stat: StatBlock): string {
  const phrase = challengePhrase(stat);
  const match = phrase.match(/\((.+) XP\)/);
  return match ? `${match[1]} XP` : phrase;
}

function InnateBlock({
  stat,
  spent,
  onSpent,
}: {
  stat: StatBlock;
  spent: Record<string, number>;
  onSpent: (key: string, value: number) => void;
}) {
  const innate = stat.spellcasting.innate;
  return (
    <div className="spell-block">
      <p className="feature">
        <strong className="feature-name">Innate Spellcasting.</strong> <span className="feature-text">{innateIntro(stat)}</span>
      </p>
      {innate.groups.map((group) => {
        const label = innateGroupLabel(group);
        const spells = splitSpells(group.spells);
        if (group.maxUses > 0 && group.each && spells.length > 0) {
          return (
            <p key={group.id} className="spell-line">
              <em>{label}:</em>{' '}
              {spells.map((spell, index) => (
                <span key={`${group.id}-${index}`}>
                  {index > 0 ? ', ' : ''}
                  {spell}{' '}
                  <Pips
                    total={group.maxUses}
                    spent={spent[`${group.id}::${index}`] ?? 0}
                    label={`${label} ${spell}`}
                    onChange={(value) => onSpent(`${group.id}::${index}`, value)}
                  />
                </span>
              ))}
            </p>
          );
        }
        return (
          <p key={group.id} className="spell-line">
            <em>{label}:</em>{' '}
            {group.maxUses > 0 ? (
              <Pips
                total={group.maxUses}
                spent={spent[group.id] ?? 0}
                label={label}
                onChange={(value) => onSpent(group.id, value)}
              />
            ) : null}{' '}
            {group.spells}
          </p>
        );
      })}
    </div>
  );
}

function PreparedBlock({
  stat,
  spent,
  onSpent,
}: {
  stat: StatBlock;
  spent: Record<string, number>;
  onSpent: (key: string, value: number) => void;
}) {
  const prepared = stat.spellcasting.prepared;
  return (
    <div className="spell-block">
      <p className="feature">
        <strong className="feature-name">Spellcasting.</strong> <span className="feature-text">{preparedIntro(stat)}</span>
      </p>
      {prepared.tiers.map((tier) => (
        <p key={tier.id} className="spell-line">
          <em>{tierLabel(tier)}:</em>{' '}
          {tier.level > 0 && tier.slots > 0 ? (
            <Pips
              total={tier.slots}
              spent={spent[tier.id] ?? 0}
              label={tierLabel(tier)}
              onChange={(value) => onSpent(tier.id, value)}
            />
          ) : null}{' '}
          {tier.spells}
        </p>
      ))}
    </div>
  );
}

function FeatureSection({
  title,
  features,
  spent,
  rolls,
  onSpent,
  onRoll,
}: {
  title: string;
  features: Feature[];
  spent: Record<string, number>;
  rolls: Record<string, string>;
  onSpent: (id: string, value: number) => void;
  onRoll: (id: string, note: string) => void;
}) {
  if (features.length === 0) return null;
  return (
    <>
      <h3 className="section-title">{title}</h3>
      <FeatureList features={features} spent={spent} rolls={rolls} onSpent={onSpent} onRoll={onRoll} />
    </>
  );
}

function FeatureList({
  features,
  spent,
  rolls,
  onSpent,
  onRoll,
}: {
  features: Feature[];
  spent: Record<string, number>;
  rolls: Record<string, string>;
  onSpent: (id: string, value: number) => void;
  onRoll: (id: string, note: string) => void;
}) {
  return (
    <>
      {features.map((feature) => {
        const showPips = feature.use.kind !== 'none' && feature.use.max > 0;
        const heading = featureHeading(feature);
        return (
          <p key={feature.id} className="feature">
            <strong className="feature-name">{heading}.</strong>
            {showPips ? (
              <Pips
                total={feature.use.max}
                spent={spent[feature.id] ?? 0}
                label={heading}
                onChange={(value) => onSpent(feature.id, value)}
              />
            ) : null}
            {feature.use.kind === 'recharge' ? (
              <button
                type="button"
                className="ink-btn tiny"
                onClick={() => {
                  const roll = 1 + Math.floor(Math.random() * 6);
                  const success = roll >= feature.use.rechargeMin && roll <= feature.use.rechargeMax;
                  onSpent(feature.id, success ? 0 : Math.max(1, feature.use.max));
                  onRoll(feature.id, `d6 ${roll}${success ? ', recharged' : ', still spent'}`);
                }}
              >
                Roll
              </button>
            ) : null}
            {rolls[feature.id] ? <span className="roll-note">{rolls[feature.id]}</span> : null}{' '}
            <span className="feature-text">{feature.text}</span>
          </p>
        );
      })}
    </>
  );
}
