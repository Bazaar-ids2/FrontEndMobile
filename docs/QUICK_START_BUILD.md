# Guía rápida de build de producción

**Para desarrollo y equipo de release**

---

## Disparar un build de producción

### Opción automática (recomendada)

```bash
# Crear tag semántico y publicarlo
git tag v1.0.5
git push origin v1.0.5
```

El workflow se dispara automáticamente al merge/push a `main`.

### Opción manual

1. Ir a GitHub Actions > Production APK Build & Release.
2. Clic en **Run workflow**.
3. Elegir rama `main`.
4. Opcional: definir `build_tag`.

---

## Monitoreo

- GitHub Actions: https://github.com/FrontEndMobile/actions/workflows/eas-release.yml
- EAS Dashboard: https://expo.dev/eas
- Releases: https://github.com/FrontEndMobile/releases

---

## Descargar APK

1. Abrir Releases del repo.
2. Elegir release `vX.Y.Z-build.N`.
3. Descargar `app.apk`.
4. (Opcional) descargar `build-info.json`.

---

## Comandos útiles

```bash
# Estado de builds en EAS
eas build --status --platform android

# Ver logs de un build
eas build:log <BUILD_ID>

# Validar firma del APK
jarsigner -verify app.apk
```

---

## Problemas comunes

| Problema | Solución rápida |
|---|---|
| No inicia build | Crear/pushear tag semántico |
| No hay tags | `git tag v1.0.0 && git push origin v1.0.0` |
| Token inválido | `eas logout && eas login`, actualizar `EAS_TOKEN` |
| APK faltante | Revisar `build-output.log` en artefactos |
| Falla release | Subida manual con `gh release create` |

---

## Documentación relacionada

- [Guía operativa del pipeline](EAS_PRODUCTION_PIPELINE_SETUP.md)
- [Runbook operativo](PRODUCTION_RELEASE_RUNBOOK.md)
- [Configuración de secretos](GITHUB_ACTIONS_SECRETS_SETUP.md)
