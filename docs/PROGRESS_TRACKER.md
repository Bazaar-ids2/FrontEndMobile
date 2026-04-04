# Bazaar Mobile — Seguimiento de Historias de Usuario

**Última actualización:** 2026-04-04 (v2 - post audit)

Leyenda: ✅ Completo | 🔧 Parcial | ❌ No iniciado | ➖ No aplica (backend/backoffice)

---

## Historias Obligatorias (63 pts)

| # | Historia | Pts | Vista | Conexión Backend | Funcionalidad Total | Notas |
|---|---------|-----|-------|-----------------|---------------------|-------|
| 1 | Registro de usuarios | 2 | ✅ | ❌ | 🔧 | `RegisterScreen` — Validación completa (8+ chars, mayúscula, minúscula, número, especial), regex email, estados de error, banner "email ya en uso". Falta: API |
| 2 | Login con email y contraseña | 2 | ✅ | ❌ | 🔧 | `LoginScreen` — Formulario, redirect protegido, error genérico "Credenciales inválidas" (no revela campo). Falta: API, JWT |
| 3 | Recupero de contraseña | 3 | ✅ | ❌ | 🔧 | `ForgotPasswordScreen` — Email, respuesta genérica, cooldown 60s anti-abuse, reenvío. Falta: API, pantalla nueva contraseña |
| 4 | Edición de perfil | 3 | ✅ | ❌ | 🔧 | `EditProfileScreen` — Nombre (validación no vacío), descripción 250 chars, foto placeholder. Falta: API, subida foto |
| 5 | Visualización de perfil propio | 1 | ✅ | ❌ | 🔧 | `ProfileScreen` — Avatar, nombre, bio, publicaciones, wishlist, editar, cerrar sesión. Falta: datos API |
| 6 | Home | 3 | ✅ | ❌ | 🔧 | `HomeScreen` — Categorías, productos recientes, búsqueda, sección "Recomendados para vos" (auth). Falta: datos API |
| 7 | Listado y búsqueda de productos | 3 | ✅ | ❌ | 🔧 | `SearchScreen` — Búsqueda por nombre, filtro categoría con chip "Todos", paginación. Falta: API |
| 8 | Detalle de producto | 2 | ✅ | ❌ | 🔧 | `ProductDetailScreen` — Info completa, sin stock oculta selector cantidad, mensaje máximo stock. Falta: datos API |
| 9 | Agregar producto al carrito | 2 | ✅ | ❌ | 🔧 | `ProductDetailScreen` — Agregar con cantidad, valida stock, auth-guard. Falta: persistencia carrito, API |
| 10 | Gestión del carrito | 3 | ✅ | ❌ | 🔧 | `CartScreen` — Items, cantidad, eliminar, total, items no disponibles grises, checkout bloqueado si hay no disponibles. Falta: persistencia, API |
| 11 | Checkout e inicio de pago | 8 | ✅ | ❌ | 🔧 | `CheckoutScreen` — 3 pasos, dirección validada, estado "pago rechazado" con reintento + error genérico. Falta: pasarela pago, API |
| 12 | Estado y seguimiento de orden | 5 | ✅ | ❌ | 🔧 | `OrderDetailScreen` — Timeline 9 estados (incl. excepciones: rechazado, cancelada, reembolso), tracking con copiar, "Ya lo recibí". Falta: API |
| 13 | Historial de compras | 2 | ✅ | ❌ | 🔧 | `OrdersScreen` — Lista con 7 filtros (incl. rechazado, reembolso), badges, acciones, modal confirmación. Falta: API |
| 14 | Publicar producto | 3 | ✅ | ❌ | 🔧 | `NewListingScreen` — Formulario completo, stock >= 0, precio > 0, >= 1 imagen, portada. Falta: API |
| 15 | Gestión de stock y publicaciones | 3 | ✅ | ❌ | 🔧 | `MyListingsScreen` — Tabs, toggle habilitar/deshabilitar con confirmación, editar protege última imagen. Falta: API |
| 16 | Historial de ventas | 3 | ✅ | ❌ | 🔧 | `SalesHistoryScreen` + `SaleDetailScreen` — Historial con 8 estados, detalle con acciones dinámicas por estado (preparar/enviar/esperando). Falta: API |
| 17 | Listar usuarios del sistema | 1 | ➖ | ➖ | ➖ | Backoffice web — No aplica a mobile |
| 18 | Bloquear y desbloquear usuario | 2 | ➖ | ➖ | ➖ | Backoffice web — No aplica a mobile |
| 19 | Listar y moderar productos | 5 | ➖ | ➖ | ➖ | Backoffice web — No aplica a mobile |
| 20 | Listar ordenes del sistema | 2 | ➖ | ➖ | ➖ | Backoffice web — No aplica a mobile |
| 21 | Métricas del sistema | 5 | ➖ | ➖ | ➖ | Backoffice web — No aplica a mobile |

### Resumen obligatorias (mobile)

| Métrica | Valor |
|---------|-------|
| Historias con vista completa | 16/16 |
| Historias conectadas al backend | 0/16 |
| Historias 100% funcionales | 0/16 |

---

## Historias Optativas (59 pts disponibles)

| # | Historia | Pts | Vista | Conexión Backend | Funcionalidad Total | Notas |
|---|---------|-----|-------|-----------------|---------------------|-------|
| 22 | Login con proveedor federado (Google) | 3 | ❌ | ❌ | ❌ | Requiere config OAuth (Google) + pantalla |
| 23 | Registro con PIN | 2 | ❌ | ❌ | ❌ | PIN numérico 6+ dígitos, asociado a dispositivo |
| 24 | Visualización de perfil público | 2 | ❌ | ❌ | ❌ | Ver perfil de otro usuario (vendedor). Pantalla similar a ProfileScreen pero sin editar/cerrar sesión |
| 25 | Compartir link de producto | 2 | ❌ | ❌ | ❌ | Deep link + Share API nativa. Relativamente simple de implementar |
| 26 | Productos populares en home | 3 | ❌ | ❌ | ❌ | Sección en HomeScreen con productos más vendidos (últimos 30 días) |
| 27 | Filtros avanzados de búsqueda | 3 | ❌ | ❌ | ❌ | Filtrar por categoría + rango de precio. Combinar filtros |
| 28 | Ordenamiento de resultados | 2 | ❌ | ❌ | ❌ | Ordenar por precio asc/desc, más reciente |
| 29 | Agregar/quitar de wishlist | 2 | ✅ | ❌ | 🔧 | `WishlistScreen` + corazón en ProductDetailScreen + acceso desde ProfileScreen. Falta: API, persistencia |
| 30 | Visualización de wishlist | 2 | ✅ | ❌ | 🔧 | `WishlistScreen` — Lista con stock/sin stock, agregar al carrito, quitar. Accesible desde perfil. Falta: datos reales |
| 31 | Calificar producto y vendedor | 5 | ❌ | ❌ | ❌ | Review post-entrega (1-5 estrellas, comentario) |
| 32 | Reputación del vendedor en perfil público | 3 | ❌ | ❌ | ❌ | Promedio + detalle de calificaciones en perfil público |
| 33 | Crear y gestionar cupones de descuento | 5 | ❌ | ❌ | ❌ | CRUD de cupones para el vendedor |
| 34 | Aplicar cupón en checkout | 3 | ❌ | ❌ | ❌ | Input de código en CheckoutScreen, validación |
| 35 | Cancelar orden | 3 | ❌ | ❌ | ❌ | Botón en OrderDetailScreen (antes de envío) |
| 36 | Reembolso simulado al cancelar | 2 | ❌ | ❌ | ❌ | Estados de reembolso en timeline |
| 37 | Notificación de cambio de estado de orden | 5 | 🔧 | ❌ | ❌ | `NotificationsScreen` creada. Falta: push notifications reales (FCM), recepción en background |
| 38 | Notificación de stock bajo al vendedor | 2 | 🔧 | ❌ | ❌ | Indicador visual en MyListingsScreen (umbral 5). Falta: notificación push real |
| 39 | Recomendaciones basadas en historial | 5 | ❌ | ❌ | ❌ | Sección personalizada en HomeScreen |
| 40 | Métricas por categoría | 3 | ➖ | ➖ | ➖ | Backoffice web |
| 41 | Exportar datos de métricas | 2 | ➖ | ➖ | ➖ | Backoffice web |

### Resumen optativas (mobile)

| Métrica | Valor |
|---------|-------|
| Historias con vista completa | 2/17 (Wishlist) |
| Historias con vista parcial | 2/17 (Notificaciones, Stock bajo) |
| Historias sin iniciar | 13/17 |
| Puntos optativas con vista | 4 pts (de los 20-32 mínimos necesarios según equipo) |

---

## Requisitos No Funcionales — Estado Mobile

| Requisito | Estado | Notas |
|-----------|--------|-------|
| CI/CD pipeline | ✅ | GitHub Actions: lint, typecheck, tests, security audit |
| CI bloquea merge ante fallas | ✅ | PR checks configurados |
| Secretos fuera del código | ✅ | .env en .gitignore, secrets scan en CI |
| Prototipado UX (Figma) | ✅ | Diseñado en Figma, exportado con Anima |
| Sistema de diseño consistente | ✅ | Paleta naranja #c2410c, crema #fef3c7, tipografía Inter |
| Accesibilidad básica | 🔧 | Contraste OK, tamaños adecuados. Falta: labels accesibilidad en TouchableOpacity |
| Resiliencia en UI | 🔧 | Empty states implementados. Falta: indicadores de carga (loading spinners), manejo de errores de red |
| Testing 70%+ cobertura | ❌ | Tests pendientes |
| APK empaquetado | 🔧 | EAS config lista (PR #3 pendiente merge) |
| README con setup local | 🔧 | Verificar que esté actualizado |

---

## Pantallas implementadas

| Pantalla | Ruta | Épica |
|----------|------|-------|
| LoadingScreen | splash | — |
| LoginScreen | /login | Usuarios |
| RegisterScreen | /register | Usuarios |
| ForgotPasswordScreen | /forgot-password | Usuarios |
| HomeScreen | / (tab) | Catálogo |
| SearchScreen | /search (tab) | Catálogo |
| ProductDetailScreen | /product/[id] | Catálogo |
| CartScreen | /cart (tab) | Carrito |
| CheckoutScreen | /checkout | Checkout |
| OrdersScreen | /orders (tab) | Órdenes |
| OrderDetailScreen | /order-detail/[id] | Órdenes |
| SalesScreen | /sales (tab) | Vendedor |
| SalesHistoryScreen | /sales-history | Vendedor |
| SaleDetailScreen | /sale-detail/[id] | Vendedor |
| NewListingScreen | /new-listing | Vendedor |
| MyListingsScreen | /my-listings | Vendedor |
| ListingDetailScreen | /listing-detail/[id] | Vendedor |
| EditListingScreen | /edit-listing/[id] | Vendedor |
| ProfileScreen | /profile | Perfil |
| EditProfileScreen | /edit-profile | Perfil |
| WishlistScreen | /wishlist | Wishlist |
| NotificationsScreen | /notifications | Notificaciones |

**Total: 22 pantallas**

---

## Próximos pasos prioritarios

1. **Conexión con backend** — Reemplazar todos los `MOCK_*` con llamadas a API reales (axios + API Gateway)
2. **Tests** — Cobertura 70%+ (unit tests de componentes y screens)
3. **Loading states** — Agregar spinners/skeletons en todas las pantallas con datos de API
4. **Error handling** — Manejo de errores de red, timeouts, estados inconsistentes
5. **Autenticación real** — JWT, refresh token, almacenamiento seguro (expo-secure-store)
6. **Optativas de mayor impacto** — Filtros avanzados (3pts), Ordenamiento (2pts), Compartir producto (2pts), Cancelar orden (3pts)
