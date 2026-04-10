# Bazaar - Mobile App

Aplicacion mobile del marketplace **Bazaar**, desarrollada con React Native + Expo.

## Stack

- **React Native** con **Expo SDK 54**
- **TypeScript** (strict mode)
- **Expo Router** (file-based routing)
- **Axios** para HTTP
- **Jest** + React Native Testing Library para tests
- **ESLint** para linting y reglas de seguridad
- **GitHub Actions** para CI/CD

## Estado de funcionalidades

- **Catalogo de productos**: conectado al backend, consumiendo el **microservicio de productos** para listar y consultar publicaciones.
- **Creacion de publicacion**: conectada al backend, enviando datos al **microservicio de productos** para crear nuevas publicaciones.

Estas dos features no estan mockeadas en frontend: operan con integracion real via API.

## Requisitos previos

- [Node.js](https://nodejs.org/) v20+
- npm 10+
- [Expo Go](https://expo.dev/client) en tu dispositivo (opcional, para testear en fisico)
- Emulador Android (Android Studio) o iOS (Xcode, solo macOS)

## Setup local

1. Clonar el repositorio:
   ```bash
   git clone <repo-url>
   cd FrontEndMobile
   ```

2. Instalar dependencias:
   ```bash
   npm install
   ```

3. Configurar variables de entorno:
   ```bash
   cp .env.example .env
   ```
   Editar `.env` con los valores correspondientes.

4. Iniciar el servidor de desarrollo:
   ```bash
   npm start
   ```

5. Escanear el QR con Expo Go o presionar `a` para Android / `i` para iOS.

## Scripts disponibles

| Comando | Descripcion |
|---------|-------------|
| `npm start` | Inicia Expo dev server |
| `npm run android` | Inicia en emulador Android |
| `npm run ios` | Inicia en simulador iOS |
| `npm run web` | Inicia la app en navegador |
| `npm run lint` | Ejecuta ESLint |
| `npm run lint:security` | Ejecuta reglas de seguridad (SAST) |
| `npm run typecheck` | Verifica tipos con TypeScript |
| `npm test` | Ejecuta tests con Jest |
| `npm run test:coverage` | Ejecuta tests con reporte de cobertura (min 70%) |

## Estructura del proyecto

```
app/                        # Expo Router - file-based routing
  _layout.tsx               # Layout raiz (providers, navegacion global)
  index.tsx                 # Entry point
  login.tsx                 # Pantalla de login
src/
  components/               # Componentes reutilizables
  screens/                  # Pantallas de la app
  navigation/               # Configuracion y helpers de navegacion
  services/                 # Llamadas a la API (axios)
  hooks/                    # Custom hooks
  context/                  # React contexts (AuthContext)
  utils/                    # Funciones utilitarias
  constants/                # Constantes, colores, config
  types/                    # Definiciones de tipos TypeScript
  assets/
    images/                 # Iconos, splash, imagenes
docs/
  adr/                      # Architecture Decision Records
.github/
  workflows/ci.yml          # Pipeline de CI
  workflows/eas-release.yml # Build/release de APK en produccion
  pull_request_template.md  # Template para PRs
```

## CI/CD

El pipeline de GitHub Actions se ejecuta en cada push y PR a `main` y `develop`:

| Job | Que valida |
|-----|-----------|
| **Lint** | Codigo cumple reglas de ESLint |
| **Type Check** | No hay errores de tipos TypeScript |
| **Tests** | Se ejecutan tests con Jest (CI permite repositorios sin tests) |
| **Security Audit** | No hay vulnerabilidades conocidas en dependencias + reglas SAST |
| **Secrets Scan** | No hay secrets hardcodeados en el codigo |

Los PRs **no pueden mergearse** si alguno de estos jobs falla.

Adicionalmente existe un workflow de release en `.github/workflows/eas-release.yml` para generar APK de produccion y publicar GitHub Release al hacer push a `main`.

## Branch protection (configurar en GitHub)

En **Settings > Branches > Add rule** para `main`:

1. Tildar **Require a pull request before merging**
2. Tildar **Require status checks to pass before merging**
3. Agregar los checks: `Lint`, `Type Check`, `Tests`, `Security Audit`, `Secrets Scan`
4. Tildar **Require branches to be up to date before merging**

## Contribucion

1. Crear branch desde `develop`: `git checkout -b feature/HU-XX-descripcion`
2. Hacer commits descriptivos (no "fix", "wip", "changes")
3. Abrir PR a `develop` usando el template
4. Referenciar la historia de usuario en el PR
5. Esperar que pase el CI y al menos 1 review

## Variables de entorno

Ver `.env.example` para la lista completa. **Nunca commitear archivos `.env`**.

## ADRs (Architecture Decision Records)

Las decisiones de arquitectura se documentan en `docs/adr/`. Ver el [template](docs/adr/template.md).

- [ADR-001: Stack tecnologico mobile](docs/adr/001-stack-mobile.md)
- [ADR-002: Estrategia de navegacion](docs/adr/002-navigation-strategy.md)
