/** Stands in for the AI provider in browser tests. It proves the plumbing and the screens, not the quality of the writing. */
import { createServer } from 'node:http';

export function mockAi(port, mode = 'ok') {
  const state = { mode, calls: 0 };
  const server = createServer(async (req, res) => {
    let raw = '';
    for await (const c of req) raw += c;
    state.calls++;
    if (state.mode === 'slow') await new Promise((r) => setTimeout(r, 7500));
    if (state.mode === 'fail') { res.statusCode = 500; return res.end('{}'); }
    const prompt = JSON.parse(raw).messages[1].content;
    const facts = JSON.parse(prompt.match(/FACTS:\n(\{[\s\S]*?\n\})/)[1]);
    const n = state.calls;
    const review = prompt.includes('Language: everyday spoken Hindi') ? `नमूना समीक्षा ${'क'.repeat(n % 5 + 1)}, यह केवल जाँच के लिए है।`
      : prompt.includes('Language: Hinglish') ? `Yeh sirf test ka draft hai, ${'a'.repeat(n % 5 + 1)}.`
      : `Test draft ${'v'.repeat(n % 5 + 1)}. I ${facts.visit}. ${facts.criticism.map((c) => c.point).join('. ')}`;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ status: 'ok', review, criticism_included: facts.criticism.map((c) => c.id) }) } }] }));
  }).listen(port);
  return { state, close: () => server.close() };
}
