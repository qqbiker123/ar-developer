import { existsSync } from 'node:fs';
const basePath = process.env.BASE_PATH || '';

export default {
  output: 'export',
  trailingSlash: true,
  basePath,
  env: {
    NEXT_PUBLIC_PORTRAIT: existsSync('public/portrait.jpg') ? 'yes' : 'no',
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  devIndicators: false,
  images: { unoptimized: true },
};
