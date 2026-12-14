import test from 'node:test';
import assert from 'node:assert/strict';
import { formatMathText } from '../web/core/math-format.mjs';

test('formatMathText renders Fourier integral limits, exponentials, and combining hat cleanly', () => {
  const input = '对 f∈L^1(R)，其傅里叶变换定义为 f\u0302(ξ)=∫_{-∞}^{∞} f(x)e^{-2πiξx}dx，且 lim_{|ξ|→∞} f\u0302(ξ)=0。';
  const html = formatMathText(input);
  assert.ok(html.includes('L<sup class="m-sup">1</sup>(R)'));
  assert.ok(html.includes('<span class="m-hat">f</span>(ξ)'));
  assert.ok(html.includes('<span class="m-bigop"><span class="m-op">∫</span>'));
  assert.ok(html.includes('<span class="m-limsup">∞</span><span class="m-limsub">-∞</span>'));
  assert.ok(html.includes('e<sup class="m-sup">-2πiξx</sup>dx'));
  assert.ok(html.includes('<span class="m-limop"><span class="m-opname">lim</span><span class="m-limsub">|ξ|→∞</span></span>'));
  assert.ok(!html.includes('{') && !html.includes('}'));
});

test('formatMathText handles nested braces, big sums, unicode sub+sup, and preserves ALL_CAPS identifiers', () => {
  const thermo = 'μ_i＝(∂G/∂n_i)_{T,p,n_{j≠i}}';
  const h1 = formatMathText(thermo);
  assert.ok(h1.includes('μ<sub class="m-sub">i</sub>'));
  assert.ok(h1.includes('n<sub class="m-sub">j≠i</sub>'));
  assert.ok(!h1.includes('{'));

  const sum = 'P(X≥k)=Σ_{i=k}^{min(K,n)} C(K,i) 且 AUC=∫₀^∞ C(t)dt';
  const h2 = formatMathText(sum);
  assert.ok(h2.includes('<span class="m-op">∑</span>'));
  assert.ok(h2.includes('<span class="m-limsup">min(K,n)</span><span class="m-limsub">i=k</span>'));
  assert.ok(h2.includes('<span class="m-limsup">∞</span><span class="m-limsub">0</span>'));

  const cs = 'BGP 路由选择优先比较 LOCAL_PREF 与 AS_PATH，而 w_{t+1}=w_t-ηg_t';
  const h3 = formatMathText(cs);
  assert.ok(h3.includes('LOCAL_PREF'));
  assert.ok(h3.includes('AS_PATH'));
  assert.ok(h3.includes('w<sub class="m-sub">t+1</sub>'));
});

test('formatMathText escapes HTML/XSS safely', () => {
  const html = formatMathText('<script>alert(1)</script> x_{<t} & a>b');
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('x<sub class="m-sub">&lt;t</sub>'));
});
