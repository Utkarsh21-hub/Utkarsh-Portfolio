import {
  handlePortfolioAI,
  type PortfolioAIRequestBody,
} from '../lib/portfolioAIHandler.js';

interface VercelLikeRequest {
  method?: string;
  body?: unknown;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  json: (payload: Record<string, unknown>) => unknown;
  setHeader?: (name: string, value: string) => void;
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  if (req.method !== 'POST') {
    res.setHeader?.('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  let parsedBody: PortfolioAIRequestBody | null = null;
  if (typeof req.body === 'string') {
    try {
      parsedBody = JSON.parse(req.body) as PortfolioAIRequestBody;
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
  } else if (req.body && typeof req.body === 'object') {
    parsedBody = req.body as PortfolioAIRequestBody;
  }

  const result = await handlePortfolioAI(parsedBody);
  return res.status(result.status).json(result.body);
}
