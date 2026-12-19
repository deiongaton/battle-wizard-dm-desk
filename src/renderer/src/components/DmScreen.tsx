import { useEffect, useRef, useState } from 'react';
import { defaultDmScreen, defaultPanel, SRD_CREDIT } from '../../../shared/srd';
import type { DmPanel, DmScreen as DmScreenData } from '../../../shared/types';
import { useLibrary } from '../store';
import { RichText } from './RichText';
import { Modal } from './Modal';

function screenOf(saved?: DmScreenData): DmScreenData {
  return saved ?? defaultDmScreen();
}

export function DmScreenPage() {
  const { library, update, goBack } = useLibrary();
  const screen = screenOf(library.dmScreen);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [draftTitle, setDraftTitle] = useState('House rule');
  const [draftBody, setDraftBody] = useState('- Write a reminder here.');
  const [confirm, setConfirm] = useState<null | { title: string; body: string; run: () => void }>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === screenRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  const toggleFullscreen = () => {
    const node = screenRef.current;
    if (!node) return;
    if (document.fullscreenElement === node) {
      void document.exitFullscreen();
      return;
    }
    void node.requestFullscreen().catch(() => undefined);
  };

  const save = (next: DmScreenData) => {
    update((lib) => ({ ...lib, dmScreen: next }));
  };
  const move = (index: number, direction: -1 | 1) => {
    const panels = screen.panels.slice();
    const target = index + direction;
    if (target < 0 || target >= panels.length) return;
    const [panel] = panels.splice(index, 1);
    panels.splice(target, 0, panel);
    save({ panels });
  };
  const patch = (id: string, partial: Partial<DmPanel>) => {
    save({ panels: screen.panels.map((panel) => (panel.id === id ? { ...panel, ...partial } : panel)) });
  };

  return (
    <div className="dm-screen" data-testid="dm-screen" ref={screenRef}>
      <div className="workspace-head">
        <button type="button" className="btn leather" onClick={() => goBack()}>
          Back
        </button>
        <button type="button" className="btn leather" data-testid="dm-fullscreen" onClick={toggleFullscreen}>
          {fullscreen ? 'Exit full screen' : 'Full screen'}
        </button>
        <div className="workspace-title">
          <p className="kicker">Reference</p>
          <h2>DM Screen</h2>
        </div>
        <div className="workspace-actions">
          <button type="button" className="btn leather" onClick={() => setAdding((value) => !value)}>
            Add panel
          </button>
          <button
            type="button"
            className="btn danger"
            onClick={() =>
              setConfirm({
                title: 'Reset the DM screen?',
                body: 'Every panel returns to the built-in text, and custom panels are removed.',
                run: () => save(defaultDmScreen()),
              })
            }
          >
            Reset screen
          </button>
        </div>
      </div>
      {adding ? (
        <form
          className="form-card dm-add"
          onSubmit={(event) => {
            event.preventDefault();
            const title = draftTitle.trim() || 'Custom panel';
            save({
              panels: [{ id: crypto.randomUUID(), title, body: draftBody, builtin: false, hidden: false }, ...screen.panels],
            });
            setDraftTitle('House rule');
            setDraftBody('- Write a reminder here.');
            setAdding(false);
          }}
        >
          <label className="field">
            <span>Title</span>
            <input value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} />
          </label>
          <label className="field">
            <span>Body</span>
            <textarea rows={5} value={draftBody} onChange={(event) => setDraftBody(event.target.value)} />
            <small>Use **bold**, lines that start with - for bullets, and | tables | like | this |.</small>
          </label>
          <div className="modal-actions">
            <button
              type="button"
              className="btn leather"
              onClick={() => {
                setDraftTitle('House rule');
                setDraftBody('- Write a reminder here.');
                setAdding(false);
              }}
            >
              Cancel
            </button>
            <button type="submit" className="btn brass">
              Save panel
            </button>
          </div>
        </form>
      ) : null}
      <div className="dm-grid">
        {screen.panels.map((panel, index) => (
          <article key={panel.id} className={panel.hidden ? 'dm-panel hidden' : 'dm-panel'} draggable onDragStart={(event) => event.dataTransfer.setData('text/plain', String(index))} onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
            event.preventDefault();
            const from = Number(event.dataTransfer.getData('text/plain'));
            if (!Number.isInteger(from) || from === index) return;
            const panels = screen.panels.slice();
            const [moved] = panels.splice(from, 1);
            panels.splice(index, 0, moved);
            save({ panels });
          }}>
            <header>
              <h3>{panel.title || 'Untitled panel'}</h3>
              <div className="dm-tools">
                <button type="button" className="btn leather small" onClick={() => move(index, -1)} disabled={index === 0}>
                  Up
                </button>
                <button type="button" className="btn leather small" onClick={() => move(index, 1)} disabled={index === screen.panels.length - 1}>
                  Down
                </button>
                <button type="button" className="btn leather small" onClick={() => patch(panel.id, { hidden: !panel.hidden })}>
                  {panel.hidden ? 'Show' : 'Hide'}
                </button>
                <button type="button" className="btn leather small" onClick={() => setEditingId(editingId === panel.id ? null : panel.id)}>
                  {editingId === panel.id ? 'Done' : 'Edit'}
                </button>
                {panel.builtin ? (
                  <button
                    type="button"
                    className="btn leather small"
                    onClick={() => {
                      const original = defaultPanel(panel.id);
                      if (!original) return;
                      setConfirm({
                        title: `Reset ${panel.title}?`,
                        body: 'The built-in wording comes back. Your edits to this panel are discarded.',
                        run: () => patch(panel.id, { title: original.title, body: original.body, hidden: false }),
                      });
                    }}
                  >
                    Reset
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn danger small"
                    onClick={() =>
                      setConfirm({
                        title: `Delete ${panel.title}?`,
                        body: 'This custom panel is removed from the DM screen and the cheat sheet.',
                        run: () => save({ panels: screen.panels.filter((entry) => entry.id !== panel.id) }),
                      })
                    }
                  >
                    Delete
                  </button>
                )}
              </div>
            </header>
            {editingId === panel.id ? (
              <div className="stack">
                <input aria-label="Panel title" value={panel.title} onChange={(event) => patch(panel.id, { title: event.target.value })} />
                <textarea aria-label="Panel body" rows={8} value={panel.body} onChange={(event) => patch(panel.id, { body: event.target.value })} />
              </div>
            ) : (
              <RichText text={panel.body} />
            )}
          </article>
        ))}
      </div>
      <p className="srd-credit">{SRD_CREDIT}</p>
      {confirm ? (
        <Modal title={confirm.title} onClose={() => setConfirm(null)}>
          <p>{confirm.body}</p>
          <div className="modal-actions">
            <button type="button" className="btn leather" onClick={() => setConfirm(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                confirm.run();
                setConfirm(null);
              }}
            >
              Confirm
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
