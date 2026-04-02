# Guía de configuración de secretos en GitHub Actions

**Propósito:** Documentar cómo configurar los secretos de GitHub Actions para el pipeline de build de producción con EAS.  
**Alcance:** credenciales de EAS, variables de entorno y endpoints de API.

---

## Resumen

El workflow de producción [`.github/workflows/eas-release.yml`](../.github/workflows/eas-release.yml) requiere secretos de GitHub Actions para autenticarse contra EAS y configurar el entorno de producción. Estos valores **nunca** se versionan en el repositorio.

---

## Secretos requeridos

### 1. `EAS_TOKEN` (crítico)

**Propósito:** autenticar con Expo/EAS para iniciar builds.  
**Tipo:** token de sesión de la cuenta Expo/EAS.

**Cómo generarlo:**

1. Autenticarse localmente:
   ```bash
   eas login
   ```
2. Obtener token de sesión:
   ```bash
   # Opción A: extraer directamente
   cat ~/.eas/credentials.json | jq -r '.auth.sessionSecret'

   # Opción B: inspeccionar archivo completo
   cat ~/.eas/credentials.json
   ```
3. Copiar el valor de `sessionSecret`.

**Cómo cargarlo en GitHub:**

1. Ir a **Settings** del repositorio.
2. Ir a **Secrets and variables** > **Actions**.
3. Crear **New repository secret**.
4. Nombre: `EAS_TOKEN`.
5. Valor: pegar `sessionSecret`.

**Validación rápida:**

```bash
# Luego de crear el secreto, ejecutar el workflow y validar
# el paso "Authenticate with EAS"
```

**Notas de seguridad:**

- Este token tiene acceso amplio a tu cuenta EAS.
- Rotarlo periódicamente (por ejemplo, trimestral).
- Si se compromete: `eas logout` y luego `eas login`.
- Guardarlo solo en `~/.eas/credentials.json` y en secretos de GitHub.

---

### 1.1 `RELEASE_PAT` (recomendado si GitHub Actions está en solo lectura)

**Cuándo hace falta:** cuando la organización/repo no permite `Read and write permissions` para `GITHUB_TOKEN`.  
**Propósito:** permitir que el workflow cree/actualice Releases y suba artefactos.

**Cómo crearlo (Fine-grained PAT):**

1. GitHub > **Settings** > **Developer settings** > **Personal access tokens** > **Fine-grained tokens**.
2. Crear token para este repositorio.
3. Permisos mínimos:
   - **Contents: Read and write**
   - **Metadata: Read**
4. Guardar token una sola vez.

**Cómo cargarlo en GitHub Actions:**

1. Repo > **Settings** > **Secrets and variables** > **Actions**.
2. Crear secreto `RELEASE_PAT` con ese token.

**Nota:** el workflow usa `RELEASE_PAT` si existe; si no existe, intenta con `GITHUB_TOKEN`.

---

### 2. `API_ENDPOINT_PROD` (opcional)

**Propósito:** endpoint de API de producción inyectado en tiempo de compilación.  
**Tipo:** URL.  
**Valor por defecto:** `https://api.bazaar-app.com/v1`.

Ejemplo:

```text
https://api.bazaar-app.com/v1
```

Uso en workflow:

```bash
API_ENDPOINT=${{ secrets.API_ENDPOINT_PROD }} eas build ...
```

---

### 3. `SENTRY_DSN_PROD` (opcional)

**Propósito:** DSN de Sentry para errores en producción.  
**Tipo:** URL de DSN.

Ejemplo:

```text
https://abcdefg123456@sentry.io/1234567
```

Dónde obtenerlo:

1. Ingresar a [Sentry](https://sentry.io).
2. Ir al proyecto.
3. **Settings** > **Projects** > **Client Keys (DSN)**.
4. Copiar DSN.

Uso en workflow:

```bash
SENTRY_DSN=${{ secrets.SENTRY_DSN_PROD }} eas build ...
```

---

## Firma de Android (EAS Credentials)

A diferencia de los secretos de GitHub, la clave de firma Android se guarda en servidores de Expo/EAS (cifrada), no en el repositorio.

### Configuración

1. Ejecutar una vez localmente:
   ```bash
   eas credentials --platform android
   ```
2. Seguir el asistente para crear o importar keystore.
3. Verificar:
   ```bash
   eas credentials --platform android --list
   ```

### Respaldo

```bash
eas credentials --platform android --export
```

---

## Variables de entorno consumidas por el workflow

| Secreto GitHub | Variable en build | Uso |
|---|---|---|
| `EAS_TOKEN` | `EAS_TOKEN` | autenticación de EAS CLI |
| `RELEASE_PAT` | `GH_TOKEN` | crear/actualizar GitHub Releases cuando `GITHUB_TOKEN` no tiene escritura |
| `API_ENDPOINT_PROD` | `API_ENDPOINT` | configuración de backend |
| `SENTRY_DSN_PROD` | `SENTRY_DSN` | inicialización de monitoreo |

Ejemplo en app:

```typescript
const apiEndpoint = process.env.API_ENDPOINT || 'https://api.bazaar-app.com/v1';
const sentryDsn = process.env.SENTRY_DSN;
```

---

## Checklist de verificación

- [ ] `EAS_TOKEN` configurado en GitHub Actions.
- [ ] `RELEASE_PAT` configurado si el repo tiene `GITHUB_TOKEN` de solo lectura.
- [ ] Paso de autenticación EAS validado en workflow.
- [ ] `API_ENDPOINT_PROD` configurado (opcional).
- [ ] `SENTRY_DSN_PROD` configurado (opcional).
- [ ] Credenciales Android creadas con `eas credentials --platform android`.
- [ ] `eas.json` con `"credentialsSource": "local"` en `production`.

---

## Rotación y mantenimiento

### Rotar `EAS_TOKEN`

1. Regenerar sesión:
   ```bash
   eas logout
   eas login
   cat ~/.eas/credentials.json | jq -r '.auth.sessionSecret'
   ```
2. Actualizar secreto `EAS_TOKEN` en GitHub.
3. Ejecutar un build de producción para validar.

### Rotar clave de firma (avanzado)

```bash
eas credentials --platform android --remove
eas credentials --platform android
```

---

## Solución de problemas

### "EAS_TOKEN secret not configured"

- Verificar existencia de `EAS_TOKEN` en Settings > Secrets > Actions.
- Re-ejecutar el workflow tras guardar el secreto.

### "Error during authentication: Invalid token"

- Regenerar token con `eas logout` + `eas login`.
- Confirmar que no se pegaron espacios adicionales.

### "Credentials not found for android"

- Ejecutar `eas credentials --platform android --list`.
- Si no hay credenciales, crearlas con `eas credentials --platform android`.

### "APK validation failed after build"

- Validar firma con `jarsigner -verify app.apk`.
- Revisar `build-output.log` en artefactos del workflow.

---

## Referencias

- [EAS Credentials](https://docs.expo.dev/app-signing/managed-credentials/)
- [GitHub Actions Secrets](https://docs.github.com/en/actions/security-guides/encrypted-secrets)
- [Sentry React Native](https://docs.sentry.io/platforms/react-native/)
- [Slack Webhooks](https://api.slack.com/messaging/webhooks)
