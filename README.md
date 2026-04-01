# Bazaar - Mobile App

Aplicacion mobile del marketplace Bazaar, desarrollada con React Native + Expo.

## Stack

- **React Native** con **Expo SDK 52**
- **TypeScript**
- **Expo Router** (file-based routing)
- **Axios** para HTTP
- **Jest** + React Native Testing Library para tests

## Setup local

1. Instalar [Node.js](https://nodejs.org/) (v20+)
2. Instalar dependencias:
   ```bash
   npm install
   ```
3. Copiar variables de entorno:
   ```bash
   cp .env.example .env
   ```
4. Iniciar el servidor de desarrollo:
   ```bash
   npm start
   ```

## Estructura del proyecto

```
app/                    # Expo Router - file-based routing
src/
  components/           # Componentes reutilizables
  screens/              # Pantallas de la app
  navigation/           # Configuracion y helpers de navegacion
  services/             # Llamadas a la API (axios)
  hooks/                # Custom hooks
  context/              # React contexts (auth, cart, etc.)
  utils/                # Funciones utilitarias
  constants/            # Constantes, colores, config
  types/                # Definiciones de tipos TypeScript
  assets/
    images/             # Iconos, splash, imagenes
    fonts/              # Fuentes custom
```
