import { describe, expect, it } from 'vitest';
import { catalogOnly, copyOfficialStat, createCombatFromEncounter, createEncounter, creatureCatalog, normalizeStat, resolveStat } from './model';
import { officialMonsters } from './official';
import { seedLibrary } from './seed';

describe('SRD monster catalog', () => {
  it('includes the SRD creatures and keeps them out of a user library', () => {
    expect(officialMonsters.length).toBeGreaterThan(300);
    expect(officialMonsters.every((stat) => stat.id.startsWith('srd:') && stat.image == null)).toBe(true);
    const library = seedLibrary();
    expect(library.statBlocks.some((stat) => stat.id.startsWith('srd:'))).toBe(false);
    expect(JSON.stringify(library).includes('"srd:aboleth"')).toBe(false);
    expect(creatureCatalog(library.statBlocks).some((stat) => stat.id === 'srd:goblin')).toBe(true);
  });

  it('converts abilities, recharge, legendary actions, and spell slots', () => {
    const goblin = officialMonsters.find((stat) => stat.id === 'srd:goblin');
    const mage = officialMonsters.find((stat) => stat.id === 'srd:mage');
    const dragon = officialMonsters.find((stat) => stat.id === 'srd:ancient-red-dragon');
    const giant = officialMonsters.find((stat) => stat.id === 'srd:cloud-giant');
    expect(goblin?.actions.map((action) => action.name)).toEqual(['Scimitar', 'Shortbow']);
    expect(goblin?.type).toBe('humanoid (goblinoid)');
    expect(mage?.spellcasting.prepared.enabled).toBe(true);
    expect(mage?.spellcasting.prepared.tiers.some((tier) => tier.spells.includes('fireball') && tier.slots === 3)).toBe(true);
    expect(dragon?.actions.find((action) => action.name === 'Fire Breath')?.use.kind).toBe('recharge');
    expect(dragon?.legendaryActionCount).toBe(3);
    expect(giant?.spellcasting.innate.groups.some((group) => group.maxUses === 3 && group.each)).toBe(true);
  });

  it('copies an official creature into a custom draft and can fight beside one', () => {
    const aboleth = officialMonsters.find((stat) => stat.id === 'srd:aboleth');
    expect(aboleth).toBeTruthy();
    const copy = copyOfficialStat(aboleth!);
    expect(copy.id).not.toBe(aboleth!.id);
    expect(copy.name).toBe('Aboleth (Copy)');
    expect(catalogOnly([], aboleth!.id)).toBe(true);
    expect(catalogOnly([copy], copy.id)).toBe(false);

    const library = seedLibrary();
    library.statBlocks.push(copy);
    const encounter = createEncounter({
      id: 'mix',
      name: 'Mixed',
      creatures: [
        { id: 'row-srd', statBlockId: 'srd:goblin', count: 2 },
        { id: 'row-custom', statBlockId: copy.id, count: 1 },
      ],
    });
    const combat = createCombatFromEncounter(library, encounter, 'Mixed');
    expect(combat.creatures.map((creature) => creature.displayName).sort()).toEqual(['Aboleth (Copy)', 'Goblin A', 'Goblin B']);
    expect(combat.snapshots['srd:goblin']?.name).toBe('Goblin');
    expect(resolveStat(library.statBlocks, 'srd:mage')?.name).toBe('Mage');
  });

  it('keeps a reasonably small portrait and drops anything else', () => {
    const portrait = `data:image/webp;base64,${'a'.repeat(80)}`;
    const stat = normalizeStat({ name: 'Painted', image: portrait });
    expect(stat?.image).toBe(portrait);
    expect(normalizeStat({ name: 'Huge', image: `data:image/png;base64,${'a'.repeat(800_000)}` })?.image).toBeNull();
    expect(normalizeStat({ name: 'Nope', image: 'https://example.com/a.png' })?.image).toBeNull();
  });
});
