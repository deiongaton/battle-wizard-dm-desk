import { useState } from 'react';
import { defaultDmScreen, SRD_CREDIT } from '../../../shared/srd';
import type { DmScreen } from '../../../shared/types';
import { RichText } from './RichText';

export function CheatSheet({ screen }: { screen?: DmScreen }) {
  const panels = (screen ?? defaultDmScreen()).panels.filter((panel) => !panel.hidden && panel.title.trim());
  const [openId, setOpenId] = useState<string | null>(panels[0]?.id ?? null);
  return (
    <aside className="cheat-sheet" data-testid="cheat-sheet">
      <h2>Cheat Sheet</h2>
      <div className="cheat-scroll">
        {panels.map((panel) => {
          const open = openId === panel.id;
          return (
            <section key={panel.id} className={open ? 'cheat-panel open' : 'cheat-panel'}>
              <button type="button" className="cheat-toggle" aria-expanded={open} onClick={() => setOpenId(open ? null : panel.id)}>
                <span>{panel.title}</span>
                <em>{open ? 'Hide' : 'Show'}</em>
              </button>
              {open ? <RichText text={panel.body} /> : null}
            </section>
          );
        })}
        <p className="srd-credit">{SRD_CREDIT}</p>
      </div>
    </aside>
  );
}
