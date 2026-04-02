# Guía operativa del pipeline productivo EAS

**Estado:** activo  
**Última actualización:** 2026-04-02

---

## Objetivo

Automatizar la generación de APK de release para Android en cada merge a `main`, con trazabilidad completa por commit y versión, y con artefactos accesibles para el equipo.

---

## Flujo de publicación

1. Se mergea un pull request a `main`.
2. GitHub Actions ejecuta el workflow de release productivo.
3. EAS compila APK con perfil `production`.
4. Se publica un release con:
   - `app.apk`
   - `build-info.json`
   - `build-output.log`
5. El release queda vinculado a SHA, tag y número de build.

---

## Requisitos previos

1. Secretos en GitHub Actions:
   - `EAS_TOKEN` (obligatorio)
   - `API_ENDPOINT_PROD` (opcional)
   - `SENTRY_DSN_PROD` (opcional)
2. Credenciales de firma Android configuradas en EAS:
   ```bash
   eas credentials --platform android
   ```
3. Tag semántico disponible para versionado:
   ```bash
   git tag v1.0.0 && git push origin v1.0.0
   ```

---

## Configuración técnica relevante

- Perfil `production` orientado a distribución de release:
  - `distribution: "store"`
  - `credentialsSource: "local"`
  - `releaseChannel: "production"`
- Versión Android derivada de tag semántico + número de ejecución.
- Fórmula de versionCode:

```text
versionCode = MAJOR*1000000 + MINOR*10000 + PATCH*100 + BUILD_NUMBER
```

Ejemplo:

```text
v1.0.5 + build 42 => 1000542
```

---

## Trazabilidad

Cada release productivo incluye metadatos para auditoría y soporte:

- `version`
- `versionCode`
- `tag`
- `commitSHA`
- `buildNumber`
- `easBuildId`
- timestamp UTC

Esto permite responder rápidamente:

- Qué código llegó al APK publicado.
- Qué build de CI/CD lo generó.
- Qué versión/tag corresponde a cada artefacto.

---

## Primer uso

1. Configurar secretos.
2. Verificar credenciales EAS Android.
3. Crear y pushear un tag semántico.
4. Confirmar ejecución correcta en GitHub Actions.
5. Descargar APK desde Releases y validar en dispositivo/emulador.

---

## Operación diaria

- Flujo normal: merge a `main` y esperar publicación automática.
- Reintento manual: ejecutar workflow desde la pestaña Actions.
- Rollback: relanzar desde un tag anterior o recrear release.

---

## Documentación relacionada

- [Runbook operativo](PRODUCTION_RELEASE_RUNBOOK.md)
- [Configuración de secretos](GITHUB_ACTIONS_SECRETS_SETUP.md)
- [Guía rápida](QUICK_START_BUILD.md)
