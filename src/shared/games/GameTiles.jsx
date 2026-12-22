import { GAME_IDS, GAME_TEXT, art } from './meta.js';

/** The games as four tiles: pick one and the gift room opens on it. */
export default function GameTiles({ look, games = GAME_IDS, labels = {}, onPick }) {
  return (
    <ul className="gtiles" role="list">
      {games.map((g) => {
        const t = { ...GAME_TEXT[g], ...labels[g] };
        return <li key={g}><button type="button" onClick={() => onPick(g)}><strong>{t.label}</strong><small>{t.line}</small><img src={art(look, `t-${g}`)} alt="" width="360" height="360" loading="lazy" /></button></li>;
      })}
    </ul>
  );
}
