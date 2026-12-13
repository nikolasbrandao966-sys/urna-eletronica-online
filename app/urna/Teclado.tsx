'use client';
export function Teclado(props: {
  travado: boolean; votando: boolean;
  onDigitar: (d: string) => void; onBranco: () => void; onCorrige: () => void; onConfirma: () => void;
}) {
  const dis = !props.votando || props.travado;
  return (
    <div className="keypad">
      <div className="keys">
        {['1','2','3','4','5','6','7','8','9'].map((d) => (
          <button key={d} className="key" onClick={() => props.onDigitar(d)} disabled={dis}>{d}</button>
        ))}
        <button className="key key-zero" onClick={() => props.onDigitar('0')} disabled={dis}>0</button>
      </div>
      <div className="keys-actions">
        <button className="key key-branco" onClick={props.onBranco} disabled={dis}>BRANCO</button>
        <button className="key key-corrige" onClick={props.onCorrige} disabled={dis}>CORRIGE</button>
        <button className="key key-confirma" onClick={props.onConfirma} disabled={dis}>CONFIRMA</button>
      </div>
    </div>
  );
}
