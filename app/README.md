# FreshCart frontend

From this directory:

```sh
npm install
npm run dev
npm test
npm run lint
npm run typecheck
npm run build
```

The Vite development server proxies `/products`, `/carts`, and `/assistant` to `http://localhost:3000`. Set `VITE_API_URL` in an environment file for another API origin; that origin must allow the frontend through CORS.
