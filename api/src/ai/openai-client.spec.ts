import { OpenAiResponsesClient } from './openai-client';

describe('OpenAiResponsesClient', () => {
  const originalKey = process.env.OPENAI_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = originalKey;
  });

  it('reports a clear error when the provider key is missing', async () => {
    delete process.env.OPENAI_API_KEY;
    await expect(new OpenAiResponsesClient().respond({
      messages: [{ role: 'user', content: 'hello' }],
      tools: [],
      signal: new AbortController().signal,
    })).rejects.toThrow('OPENAI_API_KEY is not configured');
  });
});
