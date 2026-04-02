# Runbook de release de producción

**Estado:** pipeline automático de build de producción con EAS para APK Android  
**Última actualización:** 2026-04-02  
**Audiencia:** DevOps, backend y equipo mobile.

---

## Referencia rápida

| Elemento | Detalle |
|---|---|
| Disparador | Merge a `main` (automático) o ejecución manual |
| Comando de build | `eas build --platform android --profile production` |
| Salida | APK en GitHub Releases |
| Duración estimada | 15 a 20 minutos |
| Artefactos | APK, `build-info.json`, logs |
| Trazabilidad | SHA, tag, versionCode, Build ID |

---

## Cómo funciona

### Disparadores

1. **Automático (post-merge):** push a `main` luego de merge.
2. **Manual:** desde GitHub Actions, con opción de `build_tag`.

### Prerrequisitos

1. **Tag semántico existente:**
   ```bash
   git tag v1.0.0 && git push origin v1.0.0
   ```
2. **Secretos en GitHub:** `EAS_TOKEN` (obligatorio), `API_ENDPOINT_PROD` y `SENTRY_DSN_PROD` (opcionales).
3. **Credenciales EAS de Android configuradas:**
   ```bash
   eas credentials --platform android
   eas credentials --platform android --list
   ```
4. **Perfil `production` válido en `eas.json`.**

---

## Salida esperada

1. Workflow exitoso en GitHub Actions.
2. Release en GitHub con tag tipo `v1.0.0-build.42`.
3. Artefactos:
   - `app.apk`
   - `build-info.json`
   - `build-output.log`
4. Resumen con enlaces a commit, release y ejecución.

Ejemplo de `build-info.json`:

```json
{
  "version": "1.0.0",
  "versionCode": 1000001,
  "tag": "v1.0.0",
  "commitSHA": "abc123d",
  "buildNumber": 42,
  "timestamp": "2026-04-02T10:30:00Z",
  "easBuildId": "06ab1e85-a123-4bcd-5678-abcdef000000"
}
```

---

## Diagnóstico de fallas

### Error: `EAS_TOKEN` faltante

1. Crear/actualizar secreto `EAS_TOKEN`.
2. Re-ejecutar workflow.

### Error: no hay tags

1. Crear y pushear tag semántico.
2. Reintentar build de producción.

### Error de autenticación EAS

1. `eas logout` y `eas login`.
2. Reemplazar `EAS_TOKEN` en GitHub.

### Timeout en build de producción

1. Revisar cola y estado en EAS Dashboard.
2. Reintentar cuando se libere la cola.

### APK no generado

1. Revisar `build-output.log`.
2. Confirmar bandera `--output ./app.apk`.
3. Descargar manualmente desde EAS si aplica.

### Falla al subir release

1. Subir manualmente con `gh release create`.
2. Revisar permisos de `GITHUB_TOKEN`.
3. Si el repo/org fuerza solo lectura para Actions, configurar `RELEASE_PAT` en secretos.

---

## Reintento manual

1. Ir a GitHub Actions.
2. Abrir el workflow de release.
3. Ejecutar **Re-run failed jobs** o **Run workflow**.

---

## Rollback manual

1. Re-liberar desde un tag anterior:
   ```bash
   git tag v0.9.5 && git push origin v0.9.5
   ```
2. O lanzar workflow manual usando `build_tag: v0.9.5`.
3. Si hace falta, eliminar release defectuosa y recrearla.

---

## Monitoreo y notificaciones

- Estado: GitHub Actions y EAS Dashboard.
- Fallas: notificaciones nativas de GitHub.
- Se puede extender con Slack usando webhook.

---

## Mantenimiento

- Semanal: revisar cola/cuotas en EAS.
- Mensual: validar credenciales.
- Trimestral: rotar `EAS_TOKEN`.

---

## Documentación relacionada

- [EAS Build docs](https://docs.expo.dev/eas-update/build-with-eas-cli/)
- [Expo Credentials](https://docs.expo.dev/app-signing/managed-credentials/)
- [GitHub Actions](https://docs.github.com/en/actions)
- [eas.json](../eas.json)
- [Workflow de release](../.github/workflows/eas-release.yml)
- [Helper de versiones](../scripts/eas-version-helper.js)
