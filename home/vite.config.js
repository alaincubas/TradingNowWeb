import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [
{
    name: 'tradernow-yahoo-news',
    config() {
      return {
        server: {
          proxy: {
            '/api/tradernow/yahoo-news': {
              target: 'https://feeds.finance.yahoo.com',
              changeOrigin: true,
              secure: true,
              rewrite: path => path.replace(
                /^\/api\/tradernow\/yahoo-news/,
                '/rss/2.0/headline'
              )
            }
          }
        }
      };
    }
  },
react(), tailwindcss()],
});