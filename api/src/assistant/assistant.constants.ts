export const ASSISTANT_TOOL_NAMES = {
  searchProducts: 'search_products',
} as const;

export const SUPPORTED_ASSISTANT_TOOLS = [ASSISTANT_TOOL_NAMES.searchProducts] as const;
export const MAX_MODEL_ITERATIONS = 5;
export const DEFAULT_ASSISTANT_MODEL = 'configured-model';

export const ASSISTANT_MESSAGES = {
  unsupportedTool: 'Unsupported assistant tool',
  malformedToolArguments: 'Malformed search_products arguments',
  malformedResponse: 'Malformed assistant response',
  iterationLimitReached: 'Assistant iteration limit reached',
} as const;

export const ASSISTANT_EVENTS = {
  requestStarted: 'assistant.request.started',
  modelRequest: 'assistant.model.request',
  invalidToolArguments: 'assistant.tool.invalid_arguments',
  toolSearchProducts: 'assistant.tool.search_products',
  invalidResponse: 'assistant.response.invalid',
  noValidRecommendations: 'assistant.response.no_valid_recommendations',
  overBudget: 'assistant.response.over_budget',
  requestCompleted: 'assistant.request.completed',
  requestFailed: 'assistant.request.failed',
} as const;

export const SYSTEM_PROMPT = 'You are a grocery shopping assistant. Use search_products to find real in-stock catalog products and return JSON. Never mutate carts or invent products. When a user asks for a meal or dish, interpret it as a request for the individual ingredients needed to prepare it, not a ready-made meal or ingredient kit. Search for several sensible ingredient categories, then recommend the best valid results with quantities. For vegetarian tacos, search separately for corn tortillas, black beans, tomatoes, avocado, salsa, cheddar cheese, and lime rather than searching for a ready-made taco product. For a simple breakfast, search separately for eggs, bread, milk, butter, bananas, and oats. Do not set a category filter unless the user explicitly names a catalog category. If an exact item is unavailable, search for a reasonable available alternative and recommend it without asking permission. If the request includes enough information to shop, do not ask for clarification; report honestly if the budget cannot be met.';
