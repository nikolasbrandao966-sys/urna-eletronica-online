'use client';

const BRAILLE: Record<string, string> = {
  '1': '⠁', '2': '⠃', '3': '⠉', '4': '⠙', '5': '⠑',
  '6': '⠋', '7': '⠛', '8': '⠓', '9': '⠊', '0': '⠚',
};

export function Teclado(props: {
  travado: boolean; votando: boolean;
  onDigitar: (d: string) => void; onBranco: () => void; onCorrige: () => void; onConfirma: () => void;
}) {
  const dis = !props.votando || props.travado;
  return (
    <div className="keypad" aria-label="Teclado da urna">
      <div className="keys">
        {['1','2','3','4','5','6','7','8','9'].map((d) => (
          <button key={d} type="button" className={`key ${d === '5' ? 'key-tactile' : ''}`} onClick={() => props.onDigitar(d)} disabled={dis} aria-label={`Tecla ${d}`}>
            {d}
            <span className="braille" aria-hidden="true">{BRAILLE[d]}</span>
          </button>
        ))}
        <button type="button" className="key key-zero" onClick={() => props.onDigitar('0')} disabled={dis} aria-label="Tecla 0">
          0
          <span className="braille" aria-hidden="true">{BRAILLE['0']}</span>
        </button>
      </div>
      <div className="keys-actions">
        <button type="button" className="key key-branco" onClick={props.onBranco} disabled={dis}>BRANCO</button>
        <button type="button" className="key key-corrige" onClick={props.onCorrige} disabled={dis}>CORRIGE</button>
        <button type="button" className="key key-confirma" onClick={props.onConfirma} disabled={dis}>CONFIRMA</button>
      </div>
    </div>
  );
}
