import { SCHEMA } from './prompt.js';

export class ProviderError extends Error {}

export const aiConfig = () => {
  const env = process.env;
  return {
    key: env.GROQ_API_KEY || env.AI_API_KEY || '',
    base: (env.AI_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, ''),
    model: env.AI_MODEL || 'openai/gpt-oss-120b',
  };
};

export type Draft = { status: 'ok' | 'needs_detail'; review: string; criticism_included: string[] };

export async function askModel(system: string, user: string, signal: AbortSignal): Promise<Draft> {
  const { key, base, model } = aiConfig();
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    signal,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      temperature: 0.8,
      max_completion_tokens: 1600,
      ...(model.includes('gpt-oss') ? { reasoning_effort: 'low' } : {}),
      response_format: { type: 'json_schema', json_schema: SCHEMA },
    }),
  });
  if (!res.ok) {
    // Status and provider code only: never log the customer's text or the key.
    const code = await res.json().then((j) => (j as { error?: { code?: string } }).error?.code, () => undefined);
    console.error('review: provider returned', res.status, code ?? '');
    throw new ProviderError(String(res.status));
  }
  const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  try {
    const d = JSON.parse(j.choices?.[0]?.message?.content ?? '') as Partial<Draft>;
    return {
      status: d.status === 'needs_detail' ? 'needs_detail' : 'ok',
      review: typeof d.review === 'string' ? d.review : '',
      criticism_included: Array.isArray(d.criticism_included) ? d.criticism_included.map(String) : [],
    };
  } catch {
    throw new ProviderError('unreadable');
  }
}
