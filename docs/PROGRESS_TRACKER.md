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
| 6 | Home | 3 | ✅ | ✅ | ✅ | `HomeScreen` — Categorías, productos recientes, búsqueda, sección "Recomendados para vos" (auth). Falta: vincular recos a backend |
| 7 | Listado y búsqueda de productos | 3 | ✅ | ✅ | ✅ | `SearchScreen` — Búsqueda por nombre, filtro categoría con chip "Todos", paginación. Correctamente vinculada a backend. |
| 8 | Detalle de producto | 2 | ✅ | ✅ | ✅ | `ProductDetailScreen` — Info completa, oculta selector sin stock. Integrado 100% |
| 9 | Agregar producto al carrito | 2 | ✅ | ✅ | ✅ | `ProductDetailScreen` — Agrega al backend vía contexto, valida stock. Integración probada. |
| 10 | Gestión del carrito | 3 | ✅ | ✅ | ✅ | `CartScreen` — Lógica total por API: totalsums dinámicos guardados, remove, context syncs up OK. |
| 11 | Checkout e inicio de pago | 8 | ✅ | ❌ | 🔧 | `CheckoutScreen` — 3 pasos, dirección validada, estado "pago rechazado" con reintento + error genérico. Falta: pasarela pago, API |
| 12 | Estado y seguimiento de orden | 5 | ✅ | ❌ | 🔧 | `OrderDetailScreen` — Timeline 9 estados (incl. excepciones: rechazado, cancelada, reembolso), tracking con copiar, "Ya lo recibí". Falta: API |
| 13 | Historial de compras | 2 | ✅ | ❌ | 🔧 | `OrdersScreen` — Lista con 7 filtros (incl. rechazado, reembolso), badges, acciones, modal confirmación. Falta: API |
| 14 | Publicar producto | 3 | ✅ | ✅ | ✅ | `NewListingScreen` — Se integra FormData en `postCreateProduct` creando el producto real. |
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
| Historias conectadas al backend | 6/16 |
| Historias 100% funcionales | 6/16 |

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
| 28 | Ordenamiento de resultados | 2 | ✅ | ✅ | ✅ | Rama: `feature/coupons-and-sorting`. Filtering dropdown operacional. |
| 29 | Agregar/quitar de wishlist | 2 | ✅ | ❌ | 🔧 | `WishlistScreen` + corazón en ProductDetailScreen + acceso desde ProfileScreen. Falta: API, persistencia |
| 30 | Visualización de wishlist | 2 | ✅ | ❌ | 🔧 | `WishlistScreen` — Lista con stock/sin stock, agregar al carrito, quitar. Accesible desde perfil. Falta: datos reales |
| 31 | Calificar producto y vendedor | 5 | ❌ | ❌ | ❌ | Review post-entrega (1-5 estrellas, comentario) |
| 32 | Reputación del vendedor en perfil público | 3 | ❌ | ❌ | ❌ | Promedio + detalle de calificaciones en perfil público |
| 33 | Crear y gestionar cupones de descuento | 5 | ✅ | ✅ | ✅ | Rama: `feature/coupons-and-sorting`. VouchersScreen CRUD + todos CA implementados (CA1-4: Create, duplicate check, toggle active/inactive, listar propios). |
| 34 | Aplicar cupón en checkout | 3 | ✅ | ✅ | ✅ | Rama: `feature/coupons-and-sorting`. Input + validación + descuento dinámico. Todos CA: (CA1-4: valid aplied, invalid/expired/inactive rejected, one per order, max 100%). |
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
| Historias con vista completa | 5/17 (Wishlist, Ordenamiento, Cupones CRUD, Cupones Checkout) |
| Historias con vista parcial | 2/17 (Notificaciones, Stock bajo) |
| Historias sin iniciar | 10/17 |
| Puntos optativas con vista | 27 pts (de los 20-32 mínimos necesarios según equipo) |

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
| Resiliencia en UI | ✅ | Empty states, ActivityIndicator y errores axios (ECONNABORTED+404+500) operando. |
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
| ProductDetailScreen (Dueño) | /product/[id] | Vendedor |
| EditListingScreen | /edit-listing/[id] | Vendedor |
| ProfileScreen | /profile | Perfil |
| EditProfileScreen | /edit-profile | Perfil |
| WishlistScreen | /wishlist | Wishlist |
| NotificationsScreen | /notifications | Notificaciones |

**Total: 22 pantallas**

---

## Criterios de Aceptación - Épicas de Cupones ✅

### Historia #33: Crear y Gestionar Cupones (5 pts)

**Épica:** Crear y gestionar cupones de descuento

| CA | Criterio | Status | Implementación |
|----|----------|--------|-----------------|
| CA 1 | Crear cupón exitosamente con código único, descuento 1-100%, fecha vencimiento | ✅ | `VouchersScreen` → Modal crear con validación completa. API POST /vouchers |
| CA 2 | Rechazar código duplicado (único a nivel global) | ✅ | Cliente: valida contra lista local antes de enviar. API: rechaza si existe código |
| CA 3 | Desactivar cupón (deja de funcionar sin vencer) | ✅ | Toggle activo/inactivo en VouchersScreen. Cupones inactivos no validables en checkout |
| CA 4 | Listar cupones propios con código, %, fecha, estado | ✅ | Pantalla con lista: código, descuento %, vencimiento, badges (Activo/Inactivo/Expirado) |

**Pantalla:** [VouchersScreen](app/vouchers.tsx) | **Rutas:** `/vouchers`

**UI Features:**
- ✅ Toggle icon (green=activo, gray=inactivo)
- ✅ Badges: "Inactivo", "Expirado"
- ✅ CRUD completo (Create, Read, Edit, Delete)
- ✅ Confirmación modal para eliminar

---

### Historia #34: Aplicar Cupón en Checkout (3 pts)

**Épica:** Aplicar cupón de descuento durante checkout

| CA | Criterio | Status | Implementación |
|----|----------|--------|-----------------|
| CA 1 | Cupón válido y vigente aplica descuento, refleja nuevo total | ✅ | Input en CheckoutScreen step 3. Descuento dinámico: `finalPrice = max(0, total - (total * %))` |
| CA 2 | Cupón inválido/vencido/inactivo rechazado sin interrumpir flujo | ✅ | Error messages: "Cupón inválido", "Expirado", "Desactivado". Flujo limpio sin bloqueo |
| CA 3 | Un cupón por orden (no acumular descuentos) | ✅ | `appliedVoucher` es singular. Remover antes de aplicar otro |
| CA 4 | Descuento no supera 100%, total nunca negativo | ✅ | `discountAmount = min(totalPrice, totalPrice * %)`. `finalPrice = max(0, totalPrice - discountAmount)` |

**Pantalla:** [CheckoutScreen](src/screens/CheckoutScreen.tsx) | **Rutas:** `/checkout`

**UI Features:**
- ✅ Input cupón con validación en tiempo real
- ✅ Desglose: Subtotal → -Descuento (%) → Total
- ✅ Cupón aplicado con ticker verde
- ✅ Botón remover sin re-confirmar pago
- ✅ Error elegantes sin interrupción

---

## 🎨 UI/UX Modernization Project (feature/ui-polish-improvements)

**Rama:** `feature/ui-polish-improvements`  
**Estado:** Análisis completado, listo para implementación  
**Estimado:** 4-6 semanas de desarrollo  
**Impacto:** Mejora 100% de la experiencia visual

### Documentación Generada

| Documento | Descripción | Ubicación |
|-----------|-------------|-----------|
| Análisis principal | 10 áreas identificadas, 100+ mejoras | `UI_MODERNIZATION_ANALYSIS.md` |
| Ejemplos de código | Componentes listos para adaptar | `UI_CODE_EXAMPLES.md` |
| Checklist detallado | Mejoras específicas por screen | `UI_IMPLEMENTATION_CHECKLIST.md` |
| Resumen visual | Estadísticas e impacto esperado | `UI_MODERNIZATION_SUMMARY.md` |

### Mejoras Identificadas

**Categoría:** Animaciones & Transiciones
- ✅ 15+ animaciones nuevas (FadeIn, SlideIn, Bounce, Shake)
- ✅ Transiciones suaves entre screens
- ✅ Spring animations en interacciones
- ✅ Micro-interacciones mejoradas

**Categoría:** Diseño de Componentes
- ✅ Sistema de border radius consistente
- ✅ Sombras profundas (elevation system)
- ✅ Inputs mejorados con focus states
- ✅ Botones con 4 variantes (solid, outline, ghost)
- ✅ Cards modernas con glassmorphism option

**Categoría:** Validaciones & Feedback
- ✅ Shake animation en campos inválidos
- ✅ Inputs con borde animado en error
- ✅ Toast notifications animadas
- ✅ Validación en tiempo real
- ✅ Confirmación dialogs mejorados

**Categoría:** Loading & Empty States
- ✅ Skeleton loaders animados (shimmer)
- ✅ Progress bars animadas
- ✅ Empty states ilustrados
- ✅ Error states con retry
- ✅ Success celebrate animations

**Categoría:** Componentes Reutilizables
- ✅ Button.tsx (base para todos los botones)
- ✅ TextInput.tsx (input mejorado)
- ✅ Card.tsx (card reutilizable)
- ✅ SkeletonLoader.tsx (loading)
- ✅ EmptyState.tsx (estados vacíos)
- ✅ ProgressBar.tsx (progreso animado)
- ✅ Badge.tsx (badges mejorados)

### Plan de Implementación (Fases)

| Fase | Semana | Objetivo | Componentes |
|------|--------|----------|-------------|
| **1: Fundamentos** | 1-1.5 | Crear constants y componentes base | Colors, Spacing, Typography, Button, TextInput, Card |
| **2: Validaciones** | 1.5-2 | Mejorar validaciones y alertas | AppAlertContext, Shake animations, Toast, Input feedback |
| **3: Auth Screens** | 2-3 | Modernizar screens de autenticación | LoginScreen, RegisterScreen, mejorados |
| **4: Main Screens** | 3-4 | Mejorar screens principales | HomeScreen, CartScreen, SearchScreen con skeletons |
| **5: Commerce** | 4-5 | Modernizar checkout y producto | CheckoutScreen con progress, ProductDetailScreen mejorado |
| **6: Polish** | 5-6 | Refinamientos finales | Transitions, Haptics, Testing visual, Edge cases |

### Screens Priorizados

1. **LoginScreen** - Validaciones mejoradas, animaciones entrada
2. **RegisterScreen** - Progress bar animado, checkmarks dinámicos
3. **HomeScreen** - Skeleton loaders, FadeIn staggered
4. **CheckoutScreen** - Progress bar steps, validaciones
5. **CartScreen** - Swipe delete, quantity animations
6. **ProductDetailScreen** - Gallery parallax, heart bounce

### Tecnología

| Librería | Versión | Uso |
|----------|---------|-----|
| react-native-reanimated | 4.1.1 | Animaciones (✓ instalada) |
| expo-haptics | — | Haptic feedback (pendiente) |
| @expo/vector-icons | — | Iconografía (✓ instalada) |

### Criterios de Éxito

- [ ] Todas las pantallas con transiciones suaves
- [ ] Sistema de componentes reutilizable
- [ ] Errores con feedback visual animado
- [ ] Loading states atractivos
- [ ] Colores centralizados (0 hardcoding)
- [ ] Spacing consistente en toda la app
- [ ] Micro-interacciones satisfactorias
- [ ] Diseño se siente moderno y profesional
- [ ] Testing visual en múltiples dispositivos
- [ ] Documentación de sistema de diseño

---

## Próximos pasos prioritarios

1. **Fase 1: Crear Constants y Componentes Base** — Colors, TextInput, Button, Card
2. **Fase 2: Integrar en Auth Screens** — LoginScreen, RegisterScreen moderno
3. **Fase 3: Propagar a Otros Screens** — HomeScreen, CartScreen, etc.
4. **Conexión con backend** — Reemplazar todos los `MOCK_*` con llamadas a API reales (axios + API Gateway)
5. **Tests** — Cobertura 70%+ (unit tests de componentes y screens)
6. **Autenticación real** — JWT, refresh token, almacenamiento seguro (expo-secure-store). Login, Register, Profile, Configuración siguen limitadas al mockup actual.
7. **Endpoint para Perfil Vendedor y Optativas** — Orders backends, Payment Integrations, Optativas.
8. **Optativas de mayor impacto** — Filtros avanzados (3pts), Compartir producto (2pts), Cancelar orden (3pts)

