import { useLayoutEffect, useMemo, useRef, ReactNode } from 'react';
import katex from 'katex';
import { describe } from './Params';

export function Tex({ children, block }: { children: string; block?: boolean }) {
  const html = useMemo(() => katex.renderToString(children, { displayMode: !!block, throwOnError: false }), [children, block]);
  return block ? <FitEq html={html} /> : <span dangerouslySetInnerHTML={{ __html: html }} />;
}

/**
 * A display equation that shrinks, rather than scrolls, when the screen is too narrow for it.
 * It never goes below 55% so it stays readable; anything still wider scrolls as a last resort.
 */
function FitEq({ html }: { html: string }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const eq = el.querySelector<HTMLElement>('.katex-display');
      if (!eq) return;
      eq.style.fontSize = '';
      const base = parseFloat(getComputedStyle(eq).fontSize);
      const natural = eq.scrollWidth;
      const room = el.clientWidth;
      const scale = natural > room ? Math.max(0.55, (room / natural) * 0.97) : 1;
      eq.style.fontSize = `${base * scale}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [html]);
  return <div className="eq" ref={box} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** A term's colour, shared by the law, the numbers and the key. */
export const hue = {
  a: '#7db4ff',
  b: '#e8b04b',
  c: '#7fc79a',
  d: '#ff8f8f',
};
export const tint = (colour: string, tex: string) => `{\\color{${colour}}{${tex}}}`;

/**
 * An equation in context: where it comes from, the law, the same law with the numbers
 * now on the sliders, and what each term is.
 */
export function LiveEq({ from, law, now, terms }: { from: ReactNode; law: string; now: string; terms: [symbol: string, meaning: string, colour?: string][] }) {
  return (
    <div className="liveeq">
      <p className="liveeq-from">{from}</p>
      <Tex block>{law}</Tex>
      <div className="eyebrow">With your numbers</div>
      <Tex block>{now}</Tex>
      <dl>
        {terms.map(([symbol, meaning, colour]) => (
          <div key={symbol}>
            <dt style={{ color: colour }}><Tex>{symbol}</Tex></dt>
            <dd>{meaning}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Dial(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  hint?: string;
}) {
  const text = props.format ? props.format(props.value) : String(props.value);
  const param = describe(props.label);
  const f = (props.value - props.min) / (props.max - props.min);
  return (
    <label className="dial">
      <span>
        {props.label}
        <output>{text}</output>
      </span>
      <div>
        {param && (
          <svg className="glyph" viewBox="0 0 48 48" aria-hidden="true">
            {param.draw(f, props.value)}
          </svg>
        )}
        <input type="range" min={props.min} max={props.max} step={props.step} value={props.value} aria-label={props.label} aria-valuetext={text} onChange={(e) => props.onChange(Number(e.target.value))} />
      </div>
      {param && <small>{param.what}</small>}
      {props.hint && <small>{props.hint}</small>}
    </label>
  );
}

const REFS = {
  shah: ['Shah, K. & Mittal, S. (2023). Is a baseball like knuckleball possible in cricket? Flow, 3, E16.', 'Open access. Side force and drag of a new ball over many seam angles.'],
  mehta1985: ['Mehta, R. D. (1985). Aerodynamics of sports balls. Annual Review of Fluid Mechanics, 17, 151\u2013189.', 'Review of boundary layers, swing and Magnus forces.'],
  mehta2005: ['Mehta, R. D. (2005). An overview of cricket ball swing. Sports Engineering, 8, 181\u2013192.', 'Conventional, reverse and contrast swing.'],
  barton: ['Barton, N. G. (1982). On the swing of a cricket ball in flight. Proceedings of the Royal Society of London A, 379, 109\u2013131.', 'Flight modelling and measured side forces.'],
  sayers: ['Sayers, A. T. & Hill, A. (1999). Aerodynamics of a cricket ball. Journal of Wind Engineering and Industrial Aerodynamics, 79, 169\u2013182.', 'Wind-tunnel drag and side force.'],
  scobie: ['Scobie, J. A., Pickering, S. G., Almond, D. P. & Lock, G. D. (2013). Fluid dynamics of cricket ball swing. Proc. IMechE Part P, 227(3), 196\u2013208.', 'Flow visualisation over new and used balls.'],
  carre1999: ['Carr\u00e9, M. J., Baker, S. W., Newell, A. J. & Haake, S. J. (1999). The dynamic behaviour of cricket balls during impact and variations due to grass and soil type. Sports Engineering, 2, 145\u2013160.', 'Stroboscopic study of bounce on test plots.'],
  carre2004: ['Carr\u00e9, M. J., James, D. M. & Haake, S. J. (2004). Impact of a non-homogeneous sphere on a rigid surface. Proc. IMechE Part C, 218, 273\u2013281.', 'Ball deformation on and off the seam, as summarised by Howard.'],
  james2005: ['James, D. M., Carr\u00e9, M. J. & Haake, S. J. (2005). Predicting the playing character of cricket pitches. Sports Engineering, 8, 193\u2013207.', 'Pace predicted from friction and restitution with a rigid-body model.'],
  howard: ['Howard, R. (2012). Cricket ball bounce. Fourth-year undergraduate project, University of Cambridge.', 'Laboratory pitches: restitution and friction against water content. Not peer reviewed.'],
  mcauliffe: ['McAuliffe, K. W. & Gibbs, R. J. (1997). An investigation of the pace and bounce of cricket pitches in New Zealand. International Turfgrass Society Research Journal, 8, 109\u2013119.', 'Grass cover and pace, as reported by Howard.'],
  jackson: ['Jackson, R., Harberd, E., Lock, G. & Scobie, J. (2020). Investigation of reverse swing and Magnus effect on a cricket ball using particle image velocimetry. Applied Sciences, 10(22), 7990.', 'University of Bath flow measurements.'],
  grimshaw: ['Grimshaw, S. D., Briggs, A. & Atkins, N. R. (2024). A review and reassessment of the aerodynamics of cricket ball swing. Flow, 4, E6. doi:10.1017/flo.2024.4', 'Open access. Humidity, wind and turbulence are reviewed in section 5.'],
  james2012: ['James, D., MacDonald, D. C. & Hart, J. (2012). The effect of atmospheric conditions on the swing of a cricket ball. Procedia Engineering, 34, 188\u2013193.', 'Humidity and seam swelling tested.'],
  scobie2020: ['Scobie, J. A., Shelley, W. P., Jackson, R. W., Hughes, S. P. & Lock, G. D. (2020). Practical perspective of cricket ball swing. Proc. IMechE Part P, 234(1), 59\u201371.', 'Humidity and turbulence-grid tests, as reported in Grimshaw et al.'],
  bentley: ['Bentley, K. (1982). An experimental study of cricket ball swing. Imperial College Aero Technical Note 82-106.', 'Early test of the humidity theory.'],
  sherwin: ['Sherwin, K. & Sproston, L. (1982). Aerodynamics of a cricket ball. International Journal of Mechanical Engineering Education, 10, 71\u201379.', 'No humidity effect between 61% and 100%.'],
  binnie: ['Binnie, A. M. (1976). The effect of humidity on the \u2018swing\u2019 of cricket balls. International Journal of Mechanical Sciences, 18, 497\u2013499.', 'The condensation-shock proposal.'],
  achenbach: ['Achenbach, E. (1972). Experiments on the flow past spheres at very high Reynolds numbers. Journal of Fluid Mechanics, 54, 565\u2013575.', 'Sphere drag through the transition.'],
  mcc: ['Marylebone Cricket Club. Laws of Cricket, Law 4: The Ball.', 'Mass and circumference limits.'],
} as const;

export type RefKey = keyof typeof REFS;

const LINKS: Partial<Record<RefKey, string>> = {
  mehta1985: 'https://doi.org/10.1146/annurev.fl.17.010185.001055',
  mehta2005: 'https://doi.org/10.1007/BF02844161',
  barton: 'https://doi.org/10.1098/rspa.1982.0008',
  sayers: 'https://doi.org/10.1016/S0167-6105(97)00299-7',
  achenbach: 'https://doi.org/10.1017/S0022112072000874',
  carre2004: 'https://doi.org/10.1243/095440604322900408',
  james2005: 'https://doi.org/10.1007/BF02844162',
  jackson: 'https://doi.org/10.3390/app10227990',
  scobie2020: 'https://doi.org/10.1177/1754337119872874',
  shah: 'https://doi.org/10.1017/flo.2023.12',
  grimshaw: 'https://doi.org/10.1017/flo.2024.4',
  james2012: 'https://www.sciencedirect.com/science/article/pii/S1877705812016463',
  carre1999: 'https://doi.org/10.1046/j.1460-2687.1999.00029.x',
  howard: 'https://www-geo.eng.cam.ac.uk/system/files/documents/howard.pdf',
  scobie: 'https://researchportal.bath.ac.uk/en/publications/fluid-dynamics-of-cricket-ball-swing/',
};

export type Evidence = 'measured' | 'hypothesis' | 'assumption';
export function Tag({ kind }: { kind: Evidence }) {
  const text = { measured: 'measured', hypothesis: 'hypothesis', assumption: 'model assumption' }[kind];
  return <span className={'tag ev-' + kind}>{text}</span>;
}

export function References({ ids }: { ids: RefKey[] }) {
  return (
    <footer className="wrap refs">
      <h3>References</h3>
      <ol>
        {ids.map((id) => (
          <li key={id}>
            {REFS[id][0]} <span className="note">{REFS[id][1]}</span>
            {LINKS[id] && (
              <>
                {' '}
                <a href={LINKS[id]} target="_blank" rel="noreferrer">source &#8599;</a>
              </>
            )}
          </li>
        ))}
      </ol>
      <p className="note">
        The model on this site is a teaching simplification informed by these sources. Its functional forms and most
        coefficients are not taken from any one of them and have not been validated against ball-tracking data.
      </p>
    </footer>
  );
}
