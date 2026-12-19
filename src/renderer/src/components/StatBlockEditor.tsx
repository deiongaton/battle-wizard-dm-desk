import { useRef, useState } from 'react';
import { catalogOnly, copyOfficialStat, createStatBlock, makeFeature, saveStat, uid } from '../../../shared/model';
import { officialMonsters, officialStat } from '../../../shared/official';
import { downscaleCreatureImage } from '../images';
import { abilityMod, formatMod, statProficiency, statXp, xpForCr } from '../../../shared/rules';
import { formatHitDice, formatSenses, parseHitDice, parseSenses, SENSE_NAMES, STANDARD_DICE } from '../../../shared/statfields';
import {
  ABILITY_KEYS,
  ABILITY_NAME,
  ABILITY_SHORT,
  SKILL_ABILITIES,
  SIZES,
  type AbilityKey,
  type Feature,
  type InnateGroup,
  type LimitedUse,
  type SpellTier,
  type StatBlock,
  type UseKind,
} from '../../../shared/types';
import { useLibrary } from '../store';
import { StatBlockView } from './StatBlockView';
import { AreaField, DiscardDialog, DraftNumber, Field, Missing, NumberField, WorkspaceHeader } from './ui';

export function StatBlockEditor({ id }: { id?: string }) {
  const { library, update, goBack, openStat } = useLibrary();
  const [templateTab, setTemplateTab] = useState<'custom' | 'wotc'>('wotc');
  const existing = id ? library.statBlocks.find((entry) => entry.id === id) : undefined;
  const [stat, setStat] = useState<StatBlock>(() => structuredClone(existing ?? createStatBlock({ name: '' })));
  const [baseline] = useState(() => JSON.stringify(stat));
  const [confirming, setConfirming] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [templateQuery, setTemplateQuery] = useState('');
  const [imageError, setImageError] = useState<string | null>(null);
  const locked = id ? catalogOnly(library.statBlocks, id) : false;
  const lockedStat = locked && id ? officialStat(id) : undefined;
  if (lockedStat) {
    const duplicate = () => {
      const copy = copyOfficialStat(lockedStat);
      update((lib) => saveStat(lib, copy));
      openStat(copy.id, 'edit');
    };
    return (
      <div className="editor-page" data-testid="stat-locked">
        <WorkspaceHeader kicker="SRD stat block" title={lockedStat.name} onBack={goBack}>
          <button type="button" className="btn brass" onClick={duplicate}>
            Duplicate
          </button>
        </WorkspaceHeader>
        <p className="hint">Official creatures stay read-only. Duplicate makes a custom copy you can edit.</p>
      </div>
    );
  }
  if (id && !existing) return <Missing label="stat block" onBack={goBack} />;

  const patch = (partial: Partial<StatBlock>) => setStat((current) => ({ ...current, ...partial }));
  const dirty = JSON.stringify(stat) !== baseline;
  const displayName = stat.name.trim() || 'Untitled creature';
  const requestCancel = () => {
    if (!id || dirty) setDiscarding(true);
    else goBack();
  };
  const save = () => {
    const next = { ...stat, name: displayName };
    update((lib) => saveStat(lib, next));
    openStat(next.id, 'view');
  };

  return (
    <div className="editor-page" data-testid="stat-editor">
      <WorkspaceHeader kicker="Stat block" title={displayName} onBack={requestCancel} backLabel="Cancel">
        <button type="button" className="btn brass" onClick={save}>
          Save
        </button>
        <button type="button" className="btn leather" onClick={requestCancel}>
          Cancel
        </button>
        {id ? (
          <button type="button" className="btn danger" onClick={() => setConfirming(true)}>
            Delete
          </button>
        ) : null}
      </WorkspaceHeader>
      {discarding ? (
        <DiscardDialog name={displayName} onKeep={() => setDiscarding(false)} onDiscard={goBack} />
      ) : null}
      <div className="editor-layout">
        <form
          className="editor-form"
          onSubmit={(event) => event.preventDefault()}
        >
          {!id ? (
            <section className="form-card" data-testid="official-template">
              <h3>Start from a template</h3>
              <p className="hint">Optional. Pick a custom creature or an SRD creature to prefill this draft. Nothing is saved until you press Save.</p>
              <div className="stat-tabs" role="tablist">
                <button type="button" role="tab" aria-selected={templateTab === 'custom'} className={templateTab === 'custom' ? 'on' : ''} onClick={() => setTemplateTab('custom')}>
                  Custom
                </button>
                <button type="button" role="tab" aria-selected={templateTab === 'wotc'} className={templateTab === 'wotc' ? 'on' : ''} onClick={() => setTemplateTab('wotc')}>
                  WotC
                </button>
              </div>
              <div className="add-row">
                <input aria-label="Search templates" placeholder={templateTab === 'custom' ? 'Search custom creatures' : 'Search WotC creatures'} value={templateQuery} onChange={(event) => setTemplateQuery(event.target.value)} />
                <select
                  aria-label="Creature template"
                  defaultValue=""
                  onChange={(event) => {
                    const source =
                      templateTab === 'custom'
                        ? library.statBlocks.find((entry) => entry.id === event.target.value)
                        : officialMonsters.find((entry) => entry.id === event.target.value);
                    if (!source) return;
                    const draft = templateTab === 'wotc' ? copyOfficialStat(source) : structuredClone(source);
                    setStat({ ...draft, id: stat.id, name: source.name, createdAt: stat.createdAt });
                  }}
                >
                  <option value="">Choose a template</option>
                  {(templateTab === 'custom' ? library.statBlocks : officialMonsters)
                    .filter((entry) => entry.name.toLowerCase().includes(templateQuery.trim().toLowerCase()))
                    .slice(0, 40)
                    .map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {entry.name} (CR {entry.cr})
                      </option>
                    ))}
                </select>
              </div>
            </section>
          ) : null}
          <section className="form-card" id="sec-identity">
            <h3>Identity</h3>
            <div className="image-field">
              {stat.image ? (
                <PortraitPan
                  src={stat.image}
                  focus={stat.imageFocus ?? { x: 50, y: 50 }}
                  onChange={(imageFocus) => patch({ imageFocus })}
                />
              ) : (
                <p className="hint">No portrait yet.</p>
              )}
              <p className="hint">Recommended portrait: 1024×768 pixels, 4:3. Drag the preview or use the sliders to choose the visible part.</p>
              <label className="btn leather small">
                {stat.image ? 'Replace image' : 'Upload image'}
                <input
                  className="visually-hidden"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  data-testid="creature-image"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (!file) return;
                    void downscaleCreatureImage(file)
                      .then((image) => {
                        setImageError(null);
                        patch({ image });
                      })
                      .catch((error: unknown) => setImageError(error instanceof Error ? error.message : 'Could not use that image.'));
                  }}
                />
              </label>
              {stat.image ? (
                <button type="button" className="btn danger small" onClick={() => patch({ image: null })}>
                  Remove image
                </button>
              ) : null}
              {imageError ? <p className="hint">{imageError}</p> : null}
            </div>
            <div className="form-grid">
              <Field label="Name" value={stat.name} onChange={(name) => patch({ name })} />
              <label className="field">
                <span>Size</span>
                <select value={stat.size} onChange={(event) => patch({ size: event.target.value as StatBlock['size'] })}>
                  {SIZES.map((size) => (
                    <option key={size}>{size}</option>
                  ))}
                </select>
              </label>
              <Field label="Type" value={stat.type} onChange={(type) => patch({ type })} placeholder="humanoid (goblinoid)" />
              <Field label="Alignment" value={stat.alignment} onChange={(alignment) => patch({ alignment })} placeholder="neutral evil" />
            </div>
          </section>

          <section className="form-card">
            <h3>Armor, hit points, speed</h3>
            <div className="form-grid">
              <NumberField label="Armor class" value={stat.ac} fallback={10} onChange={(ac) => patch({ ac })} />
              <Field label="Armor note" value={stat.acNote} onChange={(acNote) => patch({ acNote })} placeholder="leather armor, shield" />
              <NumberField label="Hit points" value={stat.hp} fallback={1} onChange={(hp) => patch({ hp })} />
              <HitDiceField value={stat.hitDice} onChange={(hitDice) => patch({ hitDice })} />
            </div>
            <div className="form-grid speeds">
              <NumberField label="Walk" value={stat.speeds.walk} onChange={(walk) => patch({ speeds: { ...stat.speeds, walk } })} />
              <NumberField label="Fly" value={stat.speeds.fly} onChange={(fly) => patch({ speeds: { ...stat.speeds, fly } })} />
              <NumberField label="Swim" value={stat.speeds.swim} onChange={(swim) => patch({ speeds: { ...stat.speeds, swim } })} />
              <NumberField label="Climb" value={stat.speeds.climb} onChange={(climb) => patch({ speeds: { ...stat.speeds, climb } })} />
              <NumberField label="Burrow" value={stat.speeds.burrow} onChange={(burrow) => patch({ speeds: { ...stat.speeds, burrow } })} />
              <label className="check-field">
                <input
                  type="checkbox"
                  checked={stat.speeds.hover}
                  onChange={(event) => patch({ speeds: { ...stat.speeds, hover: event.target.checked } })}
                />
                <span>Hover</span>
              </label>
            </div>
          </section>

          <section className="form-card">
            <h3>Ability scores</h3>
            <div className="score-edit">
              {ABILITY_KEYS.map((key) => (
                <label key={key} className="field">
                  <span>
                    {ABILITY_SHORT[key]} {formatMod(abilityMod(stat.abilities[key]))}
                  </span>
                  <DraftNumber
                    label={`${ABILITY_SHORT[key]} score`}
                    value={stat.abilities[key]}
                    fallback={1}
                    min={1}
                    onChange={(score) => patch({ abilities: { ...stat.abilities, [key]: score } })}
                  />
                </label>
              ))}
            </div>
            <h4>Saving throws</h4>
            <div className="save-edit">
              {ABILITY_KEYS.map((key) => {
                const proficient = stat.saveProficiencies.includes(key);
                const auto = abilityMod(stat.abilities[key]) + statProficiency(stat);
                return (
                  <div key={key} className="save-cell">
                    <label>
                      <input
                        type="checkbox"
                        checked={proficient}
                        onChange={(event) => {
                          const saveProficiencies = event.target.checked
                            ? [...stat.saveProficiencies, key]
                            : stat.saveProficiencies.filter((entry) => entry !== key);
                          patch({ saveProficiencies });
                        }}
                      />
                      {ABILITY_NAME[key]}
                    </label>
                    {proficient ? (
                      <input
                        type="number"
                        aria-label={`${ABILITY_NAME[key]} save override`}
                        placeholder={formatMod(auto)}
                        value={stat.saveOverrides[key] ?? ''}
                        onChange={(event) => {
                          const raw = event.target.value.trim();
                          const saveOverrides = { ...stat.saveOverrides };
                          if (raw === '') delete saveOverrides[key];
                          else if (Number.isFinite(event.target.valueAsNumber)) saveOverrides[key] = Math.trunc(event.target.valueAsNumber);
                          patch({ saveOverrides });
                        }}
                      />
                    ) : (
                      <span className="save-auto">not listed</span>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="hint">Leave a save blank to use ability modifier + proficiency. Check a save to show it.</p>
          </section>

          <section className="form-card">
            <h3>Skills and defenses</h3>
            <SkillEditor stat={stat} onChange={(skills) => patch({ skills })} />
            <div className="form-grid">
              <Field label="Damage vulnerabilities" value={stat.damageVulnerabilities} onChange={(damageVulnerabilities) => patch({ damageVulnerabilities })} />
              <Field label="Damage resistances" value={stat.damageResistances} onChange={(damageResistances) => patch({ damageResistances })} />
              <Field label="Damage immunities" value={stat.damageImmunities} onChange={(damageImmunities) => patch({ damageImmunities })} />
              <Field label="Condition immunities" value={stat.conditionImmunities} onChange={(conditionImmunities) => patch({ conditionImmunities })} />
              <SensesEditor value={stat.senses} onChange={(senses) => patch({ senses })} />
              <label className="field">
                <span>Passive Perception</span>
                <input
                  type="number"
                  aria-label="Passive Perception"
                  placeholder="Automatic"
                  value={stat.passivePerception ?? ''}
                  onChange={(event) => {
                    const raw = event.target.value.trim();
                    if (raw === '') {
                      patch({ passivePerception: null });
                      return;
                    }
                    if (Number.isFinite(event.target.valueAsNumber)) patch({ passivePerception: Math.trunc(event.target.valueAsNumber) });
                  }}
                />
                <small>Blank uses 10 + Wisdom, or 10 + the Perception skill if one is listed.</small>
              </label>
              <Field label="Languages" value={stat.languages} onChange={(languages) => patch({ languages })} />
            </div>
          </section>

          <section className="form-card">
            <h3>Challenge</h3>
            <div className="form-grid">
              <Field label="Challenge rating" value={stat.cr} onChange={(cr) => patch({ cr })} placeholder="1/4" />
              <label className="field">
                <span>XP override</span>
                <input
                  type="number"
                  placeholder={String(xpForCr(stat.cr) ?? 0)}
                  value={stat.xpOverride ?? ''}
                  onChange={(event) => {
                    const raw = event.target.value.trim();
                    patch({ xpOverride: raw === '' ? null : Math.trunc(event.target.valueAsNumber) });
                  }}
                />
                <small>Showing {statXp(stat).toLocaleString('en-US')} XP.</small>
              </label>
              <label className="field">
                <span>Proficiency override</span>
                <input
                  type="number"
                  placeholder={formatMod(statProficiency({ ...stat, profOverride: null }))}
                  value={stat.profOverride ?? ''}
                  onChange={(event) => {
                    const raw = event.target.value.trim();
                    patch({ profOverride: raw === '' ? null : Math.trunc(event.target.valueAsNumber) });
                  }}
                />
                <small>Showing {formatMod(statProficiency(stat))}.</small>
              </label>
              <NumberField
                label="Legendary Resistance / day"
                value={stat.legendaryResistance}
                min={0}
                onChange={(legendaryResistance) => patch({ legendaryResistance: Math.max(0, legendaryResistance) })}
              />
            </div>
          </section>

          <SpellEditor stat={stat} onChange={(spellcasting) => patch({ spellcasting })} />

          <FeatureEditor title="Traits" features={stat.traits} onChange={(traits) => patch({ traits })} />
          <FeatureEditor title="Actions" features={stat.actions} onChange={(actions) => patch({ actions })} />
          <FeatureEditor title="Bonus actions" features={stat.bonusActions} onChange={(bonusActions) => patch({ bonusActions })} />
          <FeatureEditor title="Reactions" features={stat.reactions} onChange={(reactions) => patch({ reactions })} />
          <section className="form-card">
            <NumberField
              label="Legendary actions each turn"
              value={stat.legendaryActionCount}
              min={0}
              onChange={(legendaryActionCount) => patch({ legendaryActionCount: Math.max(0, legendaryActionCount) })}
              hint="Tick boxes for this pool reset when the creature's turn starts."
            />
            <FeatureEditor
              title="Legendary actions"
              features={stat.legendaryActions}
              onChange={(legendaryActions) => patch({ legendaryActions })}
              bare
            />
          </section>
          <section className="form-card">
            <label className="field">
              <span>Lair action introduction</span>
              <FormatBar target="lair-intro" value={stat.lairIntro} onChange={(lairIntro) => patch({ lairIntro })} />
              <textarea
                rows={3}
                data-format="lair-intro"
                value={stat.lairIntro}
                onChange={(event) => patch({ lairIntro: event.target.value })}
              />
            </label>
            <FeatureEditor title="Lair actions" features={stat.lairActions} onChange={(lairActions) => patch({ lairActions })} bare />
          </section>
        </form>
        <aside className="preview-col">
          <p className="preview-note">
            Preview ticks, current values, and effects stay on this page. They are not written onto the saved template.
          </p>
          <StatBlockView stat={stat} />
        </aside>
      </div>
      {confirming ? (
        <div className="modal-back" role="presentation" onMouseDown={() => setConfirming(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-label="Delete stat block" onMouseDown={(event) => event.stopPropagation()}>
            <h2>Delete {stat.name}?</h2>
            <p>The template leaves the library. Encounters that use it will show a missing creature. Combats already started keep their own copy.</p>
            <div className="modal-actions">
              <button type="button" className="btn leather" onClick={() => setConfirming(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn danger"
                onClick={() => {
                  update((lib) => ({ ...lib, statBlocks: lib.statBlocks.filter((entry) => entry.id !== stat.id) }));
                  goBack();
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

const SKILL_NAMES = [...SKILL_ABILITIES.map((skill) => skill.name)].sort((a, b) => a.localeCompare(b));

function SkillEditor({ stat, onChange }: { stat: StatBlock; onChange: (skills: StatBlock['skills']) => void }) {
  const [draft, setDraft] = useState('');
  return (
    <div className="stack">
      {stat.skills.map((skill, index) => (
        <div key={skill.id} className="inline-edit">
          <select
            aria-label="Skill name"
            value={skill.name}
            onChange={(event) => {
              const skills = stat.skills.slice();
              skills[index] = { ...skill, name: event.target.value };
              onChange(skills);
            }}
          >
            {!SKILL_NAMES.includes(skill.name) && skill.name ? <option value={skill.name}>{skill.name}</option> : null}
            {SKILL_NAMES.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <DraftNumber
            label={`${skill.name || 'Skill'} modifier`}
            value={skill.modifier}
            fallback={0}
            onChange={(modifier) => {
              const skills = stat.skills.slice();
              skills[index] = { ...skill, modifier };
              onChange(skills);
            }}
          />
          <button type="button" className="btn danger small" onClick={() => onChange(stat.skills.filter((entry) => entry.id !== skill.id))}>
            Remove
          </button>
        </div>
      ))}
      <div className="inline-edit">
        <select aria-label="New skill" value={draft} onChange={(event) => setDraft(event.target.value)}>
          <option value="">Select skill…</option>
          {SKILL_NAMES.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <button
          type="button"
          className="btn leather small"
          onClick={() => {
            const name = draft.trim();
            if (!name) return;
            const known = SKILL_ABILITIES.find((skill) => skill.name === name);
            const modifier = known ? abilityMod(stat.abilities[known.ability]) + statProficiency(stat) : 0;
            onChange([...stat.skills, { id: uid(), name, modifier }]);
            setDraft('');
          }}
        >
          Add skill
        </button>
      </div>
    </div>
  );
}

function HitDiceField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const parsed = parseHitDice(value);
  const dice = STANDARD_DICE.includes(parsed.die as (typeof STANDARD_DICE)[number]) ? [...STANDARD_DICE] : [...STANDARD_DICE, parsed.die].sort((a, b) => a - b);
  return (
    <label className="field">
      <span>Hit dice</span>
      <div className="hit-dice">
        <DraftNumber label="Number of hit dice" value={parsed.count} fallback={1} min={0} onChange={(count) => onChange(formatHitDice(count, parsed.die, parsed.extra))} />
        <span className="hit-dice-d">d</span>
        <select
          aria-label="Hit die size"
          value={parsed.die}
          onChange={(event) => onChange(formatHitDice(parsed.count, Number(event.target.value), parsed.extra))}
        >
          {dice.map((die) => (
            <option key={die} value={die}>
              {die}
            </option>
          ))}
        </select>
      </div>
      {parsed.extra ? <small>Kept {parsed.extra} from the saved hit dice.</small> : null}
    </label>
  );
}

function SensesEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const parsed = parseSenses(value);
  const write = (rows: typeof parsed.rows, leftover = parsed.leftover) => onChange(formatSenses(rows, leftover));
  return (
    <div className="field">
      <span>Senses</span>
      {parsed.rows.map((row, index) => (
        <div key={`${row.name}-${index}`} className="inline-edit">
          <select
            aria-label="Sense"
            value={row.name}
            onChange={(event) => {
              const rows = parsed.rows.slice();
              rows[index] = { ...row, name: event.target.value };
              write(rows);
            }}
          >
            <option value="">Select sense…</option>
            {SENSE_NAMES.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <DraftNumber
            label={`${row.name || 'Sense'} feet`}
            value={row.feet}
            fallback={0}
            step={5}
            min={0}
            onChange={(feet) => {
              const rows = parsed.rows.slice();
              rows[index] = { ...row, feet };
              write(rows);
            }}
          />
          <button type="button" className="btn danger small" onClick={() => write(parsed.rows.filter((_, rowIndex) => rowIndex !== index))}>
            Remove
          </button>
        </div>
      ))}
      <button type="button" className="btn leather small" onClick={() => write([...parsed.rows, { name: 'Darkvision', feet: 60 }])}>
        Add sense
      </button>
      {parsed.leftover.length ? <small>Also kept: {parsed.leftover.join(', ')}</small> : null}
    </div>
  );
}

function PortraitPan({ src, focus, onChange }: { src: string; focus: { x: number; y: number }; onChange: (focus: { x: number; y: number }) => void }) {
  const drag = useRef<{ x: number; y: number; focus: { x: number; y: number } } | null>(null);
  return (
    <div className="portrait-pan">
      <img
        className="creature-portrait pan-target"
        src={src}
        alt=""
        style={{ objectPosition: `${focus.x}% ${focus.y}%` }}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, y: event.clientY, focus };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!drag.current) return;
          const box = event.currentTarget.getBoundingClientRect();
          const x = Math.min(100, Math.max(0, drag.current.focus.x - ((event.clientX - drag.current.x) / box.width) * 100));
          const y = Math.min(100, Math.max(0, drag.current.focus.y - ((event.clientY - drag.current.y) / box.height) * 100));
          onChange({ x: Math.round(x), y: Math.round(y) });
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
      />
      <label className="field">
        <span>Horizontal position</span>
        <input aria-label="Horizontal position" type="range" min={0} max={100} value={focus.x} onChange={(event) => onChange({ ...focus, x: Number(event.target.value) })} />
      </label>
      <label className="field">
        <span>Vertical position</span>
        <input aria-label="Vertical position" type="range" min={0} max={100} value={focus.y} onChange={(event) => onChange({ ...focus, y: Number(event.target.value) })} />
      </label>
    </div>
  );
}

function FormatBar({ target, value, onChange }: { target: string; value: string; onChange: (value: string) => void }) {
  const apply = (kind: 'bold' | 'italic' | 'bullet') => {
    const area = document.querySelector<HTMLTextAreaElement>(`[data-format="${target}"]`);
    const start = area?.selectionStart ?? value.length;
    const end = area?.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || (kind === 'bullet' ? 'Item' : 'text');
    const insert =
      kind === 'bold'
        ? `**${selected}**`
        : kind === 'italic'
          ? `*${selected}*`
          : `${start > 0 && value[start - 1] !== '\n' ? '\n' : ''}${selected
              .split('\n')
              .map((line) => `- ${line.replace(/^[-*]\s+/, '')}`)
              .join('\n')}${end < value.length && value[end] !== '\n' ? '\n' : ''}`;
    onChange(`${value.slice(0, start)}${insert}${value.slice(end)}`);
  };
  return (
    <div className="format-bar">
      <button type="button" className="btn leather small" onMouseDown={(event) => event.preventDefault()} onClick={() => apply('bold')}>
        Bold
      </button>
      <button type="button" className="btn leather small" onMouseDown={(event) => event.preventDefault()} onClick={() => apply('italic')}>
        Italic
      </button>
      <button type="button" className="btn leather small" onMouseDown={(event) => event.preventDefault()} onClick={() => apply('bullet')}>
        Bullet list
      </button>
    </div>
  );
}

function FeatureEditor({
  title,
  features,
  onChange,
  bare = false,
}: {
  title: string;
  features: Feature[];
  onChange: (features: Feature[]) => void;
  bare?: boolean;
}) {
  const body = (
    <div className="stack">
      {!bare ? <h3>{title}</h3> : <h4>{title}</h4>}
      {features.map((feature, index) => (
        <article key={feature.id} className="feature-edit">
          <div className="inline-edit">
            <input
              aria-label={`${title} name`}
              value={feature.name}
              placeholder="Feature name"
              onChange={(event) => replace(features, index, { ...feature, name: event.target.value }, onChange)}
            />
            <button type="button" className="btn leather small" onClick={() => move(features, index, -1, onChange)} disabled={index === 0}>
              Up
            </button>
            <button
              type="button"
              className="btn leather small"
              onClick={() => move(features, index, 1, onChange)}
              disabled={index === features.length - 1}
            >
              Down
            </button>
            <button type="button" className="btn danger small" onClick={() => onChange(features.filter((entry) => entry.id !== feature.id))}>
              Remove
            </button>
          </div>
          <FormatBar
            target={feature.id}
            value={feature.text}
            onChange={(text) => replace(features, index, { ...feature, text }, onChange)}
          />
          <textarea
            rows={3}
            data-format={feature.id}
            aria-label={`${title} description`}
            value={feature.text}
            placeholder="Description. Use **bold**, *italics*, and lines that start with - for bullets."
            onChange={(event) => replace(features, index, { ...feature, text: event.target.value }, onChange)}
          />
          <UseEditor use={feature.use} onChange={(use) => replace(features, index, { ...feature, use }, onChange)} />
        </article>
      ))}
      <button
        type="button"
        className="btn leather"
        onClick={() => onChange([...features, makeFeature(uid(), '', '')])}
      >
        Add {title.toLowerCase().replace(/s$/, '')}
      </button>
    </div>
  );
  return bare ? body : <section className="form-card">{body}</section>;
}

function UseEditor({ use, onChange }: { use: LimitedUse; onChange: (use: LimitedUse) => void }) {
  return (
    <div className="use-edit">
      <label>
        Uses
        <select value={use.kind} onChange={(event) => onChange({ ...use, kind: event.target.value as UseKind, max: event.target.value === 'none' ? 0 : Math.max(1, use.max || 1) })}>
          <option value="none">Unlimited</option>
          <option value="day">Per day</option>
          <option value="short">Per short rest</option>
          <option value="long">Per long rest</option>
          <option value="recharge">Recharge</option>
          <option value="custom">Custom label</option>
        </select>
      </label>
      {use.kind !== 'none' ? (
        <label>
          Boxes
          <input
            type="number"
            min={1}
            max={20}
            value={use.max}
            onChange={(event) => {
              if (Number.isFinite(event.target.valueAsNumber)) onChange({ ...use, max: Math.max(1, Math.trunc(event.target.valueAsNumber)) });
            }}
          />
        </label>
      ) : null}
      {use.kind === 'recharge' ? (
        <>
          <label>
            From
            <input
              type="number"
              min={1}
              max={6}
              value={use.rechargeMin}
              onChange={(event) => {
                if (Number.isFinite(event.target.valueAsNumber)) onChange({ ...use, rechargeMin: Math.trunc(event.target.valueAsNumber) });
              }}
            />
          </label>
          <label>
            Through
            <input
              type="number"
              min={1}
              max={6}
              value={use.rechargeMax}
              onChange={(event) => {
                if (Number.isFinite(event.target.valueAsNumber)) onChange({ ...use, rechargeMax: Math.trunc(event.target.valueAsNumber) });
              }}
            />
          </label>
        </>
      ) : null}
      {use.kind === 'custom' ? (
        <label>
          Label
          <input value={use.customLabel} placeholder="3/Day each" onChange={(event) => onChange({ ...use, customLabel: event.target.value })} />
        </label>
      ) : null}
    </div>
  );
}

function SpellEditor({ stat, onChange }: { stat: StatBlock; onChange: (spellcasting: StatBlock['spellcasting']) => void }) {
  const spellcasting = stat.spellcasting;
  const innate = spellcasting.innate;
  const prepared = spellcasting.prepared;
  return (
    <section className="form-card">
      <h3>Spellcasting</h3>
      <label className="check-field">
        <input
          type="checkbox"
          checked={innate.enabled}
          onChange={(event) => onChange({ ...spellcasting, innate: { ...innate, enabled: event.target.checked } })}
        />
        <span>Innate spellcasting</span>
      </label>
      {innate.enabled ? (
        <div className="stack">
          <div className="form-grid">
            <AbilitySelect label="Innate ability" value={innate.ability} onChange={(ability) => onChange({ ...spellcasting, innate: { ...innate, ability } })} />
            <NullableNumber label="Save DC" value={innate.dc} onChange={(dc) => onChange({ ...spellcasting, innate: { ...innate, dc } })} />
            <NullableNumber label="Attack bonus" value={innate.attack} onChange={(attack) => onChange({ ...spellcasting, innate: { ...innate, attack } })} />
          </div>
          <AreaField label="Closing sentence" value={innate.notes} onChange={(notes) => onChange({ ...spellcasting, innate: { ...innate, notes } })} />
          <AreaField
            label="Introduction override"
            value={innate.introOverride}
            onChange={(introOverride) => onChange({ ...spellcasting, innate: { ...innate, introOverride } })}
            hint="Leave blank to write the introduction from the fields above."
          />
          {innate.groups.map((group, index) => (
            <div key={group.id} className="feature-edit">
              <div className="form-grid">
                <Field
                  label="Spells"
                  value={group.spells}
                  onChange={(spells) => onChange({ ...spellcasting, innate: { ...innate, groups: replaceGroup(innate.groups, index, { ...group, spells }) } })}
                  placeholder="misty step, detect magic"
                />
                <NumberField
                  label="Uses (0 = at will)"
                  value={group.maxUses}
                  min={0}
                  onChange={(maxUses) => onChange({ ...spellcasting, innate: { ...innate, groups: replaceGroup(innate.groups, index, { ...group, maxUses }) } })}
                />
              </div>
              <label className="check-field">
                <input
                  type="checkbox"
                  checked={group.each}
                  onChange={(event) =>
                    onChange({
                      ...spellcasting,
                      innate: { ...innate, groups: replaceGroup(innate.groups, index, { ...group, each: event.target.checked }) },
                    })
                  }
                />
                <span>Each spell has its own uses</span>
              </label>
              <Field
                label="Custom label"
                value={group.customLabel}
                onChange={(customLabel) => onChange({ ...spellcasting, innate: { ...innate, groups: replaceGroup(innate.groups, index, { ...group, customLabel }) } })}
                placeholder="3/Day each"
              />
              <button
                type="button"
                className="btn danger small"
                onClick={() => onChange({ ...spellcasting, innate: { ...innate, groups: innate.groups.filter((entry) => entry.id !== group.id) } })}
              >
                Remove group
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn leather"
            onClick={() =>
              onChange({
                ...spellcasting,
                innate: { ...innate, groups: [...innate.groups, { id: uid(), maxUses: 1, each: false, spells: '', customLabel: '' }] },
              })
            }
          >
            Add innate group
          </button>
        </div>
      ) : null}

      <label className="check-field">
        <input
          type="checkbox"
          checked={prepared.enabled}
          onChange={(event) => onChange({ ...spellcasting, prepared: { ...prepared, enabled: event.target.checked } })}
        />
        <span>Spell slots</span>
      </label>
      {prepared.enabled ? (
        <div className="stack">
          <div className="form-grid">
            <Field label="Class" value={prepared.className} onChange={(className) => onChange({ ...spellcasting, prepared: { ...prepared, className } })} />
            <NumberField
              label="Caster level"
              value={prepared.casterLevel}
              min={1}
              onChange={(casterLevel) => onChange({ ...spellcasting, prepared: { ...prepared, casterLevel } })}
            />
            <AbilitySelect
              label="Spellcasting ability"
              value={prepared.ability}
              onChange={(ability) => onChange({ ...spellcasting, prepared: { ...prepared, ability } })}
            />
            <NullableNumber label="Save DC" value={prepared.dc} onChange={(dc) => onChange({ ...spellcasting, prepared: { ...prepared, dc } })} />
            <NullableNumber label="Attack bonus" value={prepared.attack} onChange={(attack) => onChange({ ...spellcasting, prepared: { ...prepared, attack } })} />
          </div>
          <AreaField
            label="Introduction override"
            value={prepared.introOverride}
            onChange={(introOverride) => onChange({ ...spellcasting, prepared: { ...prepared, introOverride } })}
            hint="Leave blank to generate the spellcasting sentence."
          />
          {prepared.tiers.map((tier, index) => (
            <div key={tier.id} className="feature-edit">
              <div className="form-grid">
                <NumberField
                  label="Level (0 = cantrips)"
                  value={tier.level}
                  min={0}
                  onChange={(level) => onChange({ ...spellcasting, prepared: { ...prepared, tiers: replaceTier(prepared.tiers, index, { ...tier, level }) } })}
                />
                <NumberField
                  label="Slots"
                  value={tier.slots}
                  min={0}
                  onChange={(slots) => onChange({ ...spellcasting, prepared: { ...prepared, tiers: replaceTier(prepared.tiers, index, { ...tier, slots }) } })}
                />
                <Field
                  label="Spells"
                  value={tier.spells}
                  onChange={(spells) => onChange({ ...spellcasting, prepared: { ...prepared, tiers: replaceTier(prepared.tiers, index, { ...tier, spells }) } })}
                />
              </div>
              <button
                type="button"
                className="btn danger small"
                onClick={() => onChange({ ...spellcasting, prepared: { ...prepared, tiers: prepared.tiers.filter((entry) => entry.id !== tier.id) } })}
              >
                Remove level
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn leather"
            onClick={() => {
              const nextLevel = prepared.tiers.reduce((max, tier) => Math.max(max, tier.level), -1) + 1;
              const tier: SpellTier = { id: uid(), level: Math.max(0, nextLevel), slots: nextLevel <= 0 ? 0 : 1, spells: '' };
              onChange({ ...spellcasting, prepared: { ...prepared, tiers: [...prepared.tiers, tier] } });
            }}
          >
            Add spell level
          </button>
        </div>
      ) : null}
    </section>
  );
}

function AbilitySelect({ label, value, onChange }: { label: string; value: AbilityKey; onChange: (value: AbilityKey) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value as AbilityKey)}>
        {ABILITY_KEYS.map((key) => (
          <option key={key} value={key}>
            {ABILITY_NAME[key]}
          </option>
        ))}
      </select>
    </label>
  );
}

function NullableNumber({ label, value, onChange }: { label: string; value: number | null; onChange: (value: number | null) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        value={value ?? ''}
        placeholder="—"
        onChange={(event) => {
          const raw = event.target.value.trim();
          onChange(raw === '' || !Number.isFinite(event.target.valueAsNumber) ? null : Math.trunc(event.target.valueAsNumber));
        }}
      />
    </label>
  );
}

function replace<T>(items: T[], index: number, next: T, onChange: (items: T[]) => void) {
  const copy = items.slice();
  copy[index] = next;
  onChange(copy);
}

function move<T>(items: T[], index: number, direction: -1 | 1, onChange: (items: T[]) => void) {
  const target = index + direction;
  if (target < 0 || target >= items.length) return;
  const copy = items.slice();
  const [item] = copy.splice(index, 1);
  copy.splice(target, 0, item);
  onChange(copy);
}

function replaceGroup(groups: InnateGroup[], index: number, next: InnateGroup): InnateGroup[] {
  const copy = groups.slice();
  copy[index] = next;
  return copy;
}

function replaceTier(tiers: SpellTier[], index: number, next: SpellTier): SpellTier[] {
  const copy = tiers.slice();
  copy[index] = next;
  return copy;
}
