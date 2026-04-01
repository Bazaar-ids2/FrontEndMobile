# ADR-002: Estrategia de navegacion

## Estado

Aceptado

## Contexto

La app necesita manejar multiples flujos de navegacion: autenticacion (login, registro, recupero password), navegacion principal con tabs (home, busqueda, carrito, perfil), y vistas de detalle (producto, orden, perfil vendedor). Se necesita una solucion que maneje estos flujos de forma clara y mantenible.

## Decision

Utilizamos **Expo Router** con file-based routing, combinando:

- **Stack navigation** para flujos de autenticacion y detalle
- **Tab navigation** para la navegacion principal post-login
- **Layouts anidados** para separar flujos auth vs app

La estructura de carpetas en `app/` define las rutas automaticamente.

## Alternativas consideradas

| Alternativa | Pros | Contras |
|-------------|------|---------|
| Expo Router (file-based) | Convencion sobre configuracion, facil de entender | Menos flexible para navegacion muy dinamica |
| React Navigation (manual) | Control total, flexibilidad maxima | Mas boilerplate, configuracion manual |

## Consecuencias

- Positivas: estructura predecible, deep linking gratis, facilita onboarding de nuevos devs
- Negativas: la estructura de carpetas define la navegacion (menos flexible)
- Riesgos: ninguno significativo para el scope del TP
