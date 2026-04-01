# ADR-001: Stack tecnologico para la aplicacion mobile

## Estado

Aceptado

## Contexto

El TP requiere una aplicacion mobile para el marketplace Bazaar. Se necesita elegir el framework, lenguaje y herramientas de desarrollo. El enunciado recomienda React Native.

## Decision

Utilizamos **React Native con Expo SDK 52** y **TypeScript** como stack principal:

- **Framework**: React Native + Expo (managed workflow)
- **Lenguaje**: TypeScript (strict mode)
- **Routing**: Expo Router (file-based routing)
- **HTTP Client**: Axios
- **State Management**: React Context API (escalable a Zustand si es necesario)
- **Testing**: Jest + React Native Testing Library
- **CI/CD**: GitHub Actions

## Alternativas consideradas

| Alternativa | Pros | Contras |
|-------------|------|---------|
| React Native CLI (bare) | Control total sobre native modules | Configuracion compleja, mayor mantenimiento |
| Expo (managed) | Setup rapido, OTA updates, EAS Build | Limitacion en algunos native modules |
| Flutter | Performance nativo, hot reload | No recomendado por la catedra, curva de aprendizaje diferente |

## Consecuencias

- Positivas: desarrollo rapido, ecosistema amplio, alineado con recomendacion de la catedra, TypeScript da seguridad de tipos
- Negativas: dependencia del ecosistema Expo para ciertos features nativos
- Riesgos: si se necesita un modulo nativo no soportado por Expo, habria que hacer eject (bajo riesgo para el scope del TP)
