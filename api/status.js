export default function handler(_request, response) {
  response.setHeader('Cache-Control', 'no-store');
  response.status(200).json({
    configured: false,
    model: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-2'
  });
}
