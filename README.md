# Flechazo IG (`flechazoig.com`)

Buzón anónimo con **Reto + Racha** diseñado para Historias de Instagram.

## Características
- **Google OAuth 2.0 (Auth.js v5)** con onboarding de `@usuario` único.
- **6 retos rápidos + 🎲 Ruleta** para enviar mensajes anónimos sin registro.
- **Bandeja privada (`/inbox`)** con acciones persistidas en PostgreSQL (`Cumplir reto ✓`, `Saltar`, `Eliminar`) y sistema de **🔥 Racha actual** + **🏆 Mejor racha**.
- **Generador de tarjetas PNG `9:16` (`1080×1920`)** en cliente con 4 fondos degradados, descarga directa y Web Share API.
- **Seguridad:** rate limiting por hash SHA-256 de IP + sal, Cloudflare Turnstile configurable, validación Zod, sanitización XSS y filtro anti-odio.
- **Deploy listo para Railway:** Dockerfile standalone + migraciones automáticas de Drizzle PostgreSQL al arrancar + `/api/health`.

## Desarrollo local
```bash
cp .env.example .env.local
npm install
npm run db:migrate
npm run dev
```

## Scripts
- `npm run lint` — ESLint
- `npm run typecheck` — TypeScript (`tsc --noEmit`)
- `npm test` — Tests unitarios con Vitest
- `npm run build` — Build de producción Next.js
