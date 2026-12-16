/**
 * Zero-dependency mathematical & scientific notation typesetter for HigherEduGraph.
 *
 * Safely converts mixed Chinese/English academic prose containing Unicode-ASCII
 * math notation (e.g. `f̂(ξ)=∫_{-∞}^{∞} f(x)e^{-2πiξx}dx`, `Σ_{i=k}^{min(K,n)}`,
 * `lim_{|ξ|→∞}`, `(∂G/∂n_i)_{T,p,n_{j≠i}}`, `L^1(R)`, `dp_sat/dT`) into clean,
 * XSS-safe semantic HTML with stacked operator limits, balanced nested scripts,
 * and crisp CSS diacritics — while preserving ALL_CAPS identifiers like AS_PATH.
 */

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

// Read balanced `{...}` starting at index `idx` (where str[idx] === '{').
// Returns { content, nextIdx } or null if unbalanced.
function readBraced(str, idx) {
  if (str[idx] !== '{') return null;
  let depth = 0;
  for (let i = idx; i < str.length; i++) {
    if (str[i] === '{') depth++;
    else if (str[i] === '}') {
      depth--;
      if (depth === 0) {
        return { content: str.slice(idx + 1, i), nextIdx: i + 1 };
      }
    }
  }
  return null;
}

// Read a single unbraced script token after `_` or `^`.
// Handles: `1`, `∞`, `−∞`, `i`, `t`, `rev`, `sat`, `xc`, `vap`, `max`, `min`, `n`
function readUnbracedToken(str, idx, isSup) {
  const rest = str.slice(idx);
  if (isSup) {
    // Superscript: optional sign + digits/letters/infinity/star/prime, e.g. ^2, ^-1, ^∞, ^*, ^T, ^n
    const m = rest.match(/^([+\-−]?[0-9]+|[+\-−]?[a-zA-Zα-ωΑ-Ω∞*†′]+)/);
    if (!m) return null;
    // Keep alphabetic unbraced superscripts compact (1-3 chars like T, -1, n, k, ∞, rev)
    const tok = m[1];
    if (/^[a-zA-Z]{4,}$/.test(tok)) return { content: tok[0], nextIdx: idx + 1 };
    return { content: tok, nextIdx: idx + tok.length };
  }
  // Subscript: digits, single Greek/Latin char, or short scientific abbreviation (2-4 lowercase letters like rev, sat, xc, vap, max, min, eff, eq, tot, out, in)
  const m = rest.match(/^([0-9]+|[a-z]{1,4}(?![a-zA-Z0-9_])|[A-Za-zα-ωΑ-Ω∞])/);
  if (!m) return null;
  return { content: m[1], nextIdx: idx + m[1].length };
}

// Parse optional `_...` and `^...` (in either order) starting at `idx`.
function readScripts(str, idx) {
  let sub = null;
  let sup = null;
  let cur = idx;
  for (let pass = 0; pass < 2; pass++) {
    const ch = str[cur];
    if (ch === '_' && sub === null) {
      const braced = readBraced(str, cur + 1);
      if (braced) {
        sub = braced.content;
        cur = braced.nextIdx;
        continue;
      }
      const tok = readUnbracedToken(str, cur + 1, false);
      if (tok) {
        sub = tok.content;
        cur = tok.nextIdx;
        continue;
      }
    } else if (ch === '^' && sup === null) {
      const braced = readBraced(str, cur + 1);
      if (braced) {
        sup = braced.content;
        cur = braced.nextIdx;
        continue;
      }
      const tok = readUnbracedToken(str, cur + 1, true);
      if (tok) {
        sup = tok.content;
        cur = tok.nextIdx;
        continue;
      }
    }
    break;
  }
  return { sub, sup, nextIdx: cur };
}

// Check if an underscore at `idx` belongs to a code/protocol identifier like AS_PATH, LOCAL_PREF, view_id
function isIdentifierUnderscore(str, idx) {
  const before = str.slice(Math.max(0, idx - 16), idx);
  const after = str.slice(idx + 1, idx + 17);
  // ALL_CAPS_IDENT (e.g. AS_PATH, LOCAL_PREF)
  if (/[A-Z]{2,}$/.test(before) && /^[A-Z]{2,}/.test(after)) return true;
  // snake_case code token with >= 3 lowercase chars on BOTH sides (e.g. view_id, work_id, human_verified)
  // Exclude known math words like lim, min, max, sup, inf, argmax, argmin
  const mBefore = before.match(/([a-z]{3,})$/);
  const mAfter = after.match(/^([a-z]{3,})/);
  if (mBefore && mAfter) {
    const mathWords = new Set(['lim', 'min', 'max', 'sup', 'inf', 'arg', 'argmax', 'argmin', 'sin', 'cos', 'exp', 'log', 'det', 'ker', 'dim', 'cov', 'var']);
    if (!mathWords.has(mBefore[1])) return true;
  }
  return false;
}

const BIG_OPS = new Set(['∫', '∬', '∭', '∮', '∑', 'Σ', '∏', '⋃', '⋂']);
const UNICODE_SUBS = '₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₒₓₕₖₗₘₙₚₛₜᵢⱼ';
const UNICODE_SUB_MAP = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
  '₊': '+', '₋': '−', '₌': '=', '₍': '(', '₎': ')', 'ₐ': 'a', 'ₑ': 'e', 'ₒ': 'o', 'ₓ': 'x',
  'ₕ': 'h', 'ₖ': 'k', 'ₗ': 'l', 'ₘ': 'm', 'ₙ': 'n', 'ₚ': 'p', 'ₛ': 's', 'ₜ': 't', 'ᵢ': 'i', 'ⱼ': 'j',
};

function decodeUnicodeSub(s) {
  return [...s].map(c => UNICODE_SUB_MAP[c] || c).join('');
}

// Core recursive parser converting raw (unescaped) math text into safe HTML
function renderMathInner(str) {
  let out = '';
  let i = 0;

  while (i < str.length) {
    const ch = str[i];

    // 1. Combining circumflex/tilde/bar (e.g. f̂ = f + \u0302, T̂ = T + \u0302, X̄ = X + \u0304)
    if (i + 1 < str.length && (str[i + 1] === '\u0302' || str[i + 1] === '\u0304' || str[i + 1] === '\u0303')) {
      const comb = str[i + 1];
      const cls = comb === '\u0302' ? 'm-hat' : (comb === '\u0304' ? 'm-bar' : 'm-tilde');
      out += `<span class="${cls}">${escapeHtml(ch)}</span>`;
      i += 2;
      continue;
    }

    // 2. Named limit operators: lim_{...}, min_{...}, max_{...}, sup_{...}, inf_{...}, argmax_{...}, argmin_{...}
    const opMatch = str.slice(i).match(/^(argmax|argmin|lim|min|max|sup|inf)(?=_)/);
    if (opMatch && (i === 0 || !/[A-Za-z]/.test(str[i - 1]))) {
      const opName = opMatch[1];
      const { sub, sup, nextIdx } = readScripts(str, i + opName.length);
      if (sub !== null || sup !== null) {
        out += `<span class="m-limop"><span class="m-opname">${escapeHtml(opName)}</span>`;
        if (sub !== null) out += `<span class="m-limsub">${renderMathInner(sub)}</span>`;
        if (sup !== null) out += `<sup class="m-sup">${renderMathInner(sup)}</sup>`;
        out += `</span>`;
        i = nextIdx;
        continue;
      }
    }

    // 3. Big operators: ∫, ∑, Σ, ∏ with braced/unbraced or unicode-sub + ^sup limits (e.g. ∫_{-∞}^{∞}, ∫₀^∞, Σ_{i=k}^{min(K,n)})
    if (BIG_OPS.has(ch)) {
      let cur = i + 1;
      let sub = null;
      let sup = null;

      // Consume leading unicode subscript digits/letters immediately attached to operator (e.g. ∫₀^∞)
      let uniSub = '';
      while (cur < str.length && UNICODE_SUBS.includes(str[cur])) {
        uniSub += str[cur++];
      }
      if (uniSub) sub = decodeUnicodeSub(uniSub);

      const sc = readScripts(str, cur);
      if (sc.sub !== null) sub = sc.sub;
      if (sc.sup !== null) sup = sc.sup;
      cur = sc.nextIdx;

      const opGlyph = ch === 'Σ' ? '∑' : ch;
      if (sub !== null || sup !== null) {
        out += `<span class="m-bigop"><span class="m-op">${opGlyph}</span><span class="m-lims"><span class="m-limsup">${sup !== null ? renderMathInner(sup) : ''}</span><span class="m-limsub">${sub !== null ? renderMathInner(sub) : ''}</span></span></span>`;
      } else {
        out += `<span class="m-op-solo">${opGlyph}</span>`;
      }
      i = cur;
      continue;
    }

    // 4. General subscript / superscript (`_`, `^`) attached to previous atom
    if ((ch === '_' && !isIdentifierUnderscore(str, i)) || ch === '^') {
      const { sub, sup, nextIdx } = readScripts(str, i);
      if (nextIdx > i && (sub !== null || sup !== null)) {
        if (sub !== null && sup !== null) {
          out += `<span class="m-subsup"><sup class="m-sup">${renderMathInner(sup)}</sup><sub class="m-sub">${renderMathInner(sub)}</sub></span>`;
        } else if (sup !== null) {
          out += `<sup class="m-sup">${renderMathInner(sup)}</sup>`;
        } else if (sub !== null) {
          out += `<sub class="m-sub">${renderMathInner(sub)}</sub>`;
        }
        i = nextIdx;
        continue;
      }
    }

    // 5. Preserve newlines cleanly & escape ordinary characters
    if (ch === '\n') {
      out += '<br>';
      i++;
      continue;
    }

    out += escapeHtml(ch);
    i++;
  }

  return out;
}

/**
 * Format academic prose + inline formulas into safe, cleanly typeset HTML.
 */
export function formatMathText(raw) {
  if (raw === null || raw === undefined) return '';
  return renderMathInner(String(raw));
}
