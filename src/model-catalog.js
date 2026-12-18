export const TEXT_MODELS = [
  { id: 'sensenova-6.8-flash-lite', label: 'SenseNova 6.8 Flash Lite', provider: 'sensenova' },
  { id: 'agnes-2.5-flash', label: 'Agnes 2.5 Flash', provider: 'agnes' }
];

export const IMAGE_MODELS = [
  { id: 'sensenova-u1.6-lite', label: 'SenseNova U1.6 Lite', provider: 'sensenova' },
  { id: 'agnes-image-2.0-flash', label: 'Agnes Image 2.0 Flash', provider: 'agnes' }
];

export const DEFAULT_TEXT_MODEL = 'sensenova-6.8-flash-lite';
export const DEFAULT_IMAGE_MODEL = 'sensenova-u1.6-lite';

export function getModel(modelId, type) {
  const catalogue = type === 'text' ? TEXT_MODELS : IMAGE_MODELS;
  return catalogue.find((model) => model.id === modelId) || null;
}

export function getProviderConfig(provider, env = {}) {
  if (provider === 'sensenova') {
    return {
      baseUrl: 'https://token.sensenova.cn/v1',
      apiKey: env.SENSENOVA_API_KEY || env.OPENAI_API_KEY || ''
    };
  }
  if (provider === 'agnes') {
    return { baseUrl: 'https://apihub.agnes-ai.com/v1', apiKey: env.AGNES_API_KEY || '' };
  }
  return { baseUrl: '', apiKey: '' };
}
