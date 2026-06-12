# 📝 CHECKLIST DETALLADO: Mejoras por Screen

---

## 🔐 LOGIN SCREEN

**Archivo:** `src/screens/LoginScreen.tsx`

### Cambios Propuestos:

- [ ] Agregar animaciones de entrada (SlideInRight)
- [ ] Inputs con validación en tiempo real
  - [ ] Email: validar formato @
  - [ ] Password: mostrar requirements
  - [ ] Feedback visual en inputs con error (borde rojo, ícono X)
- [ ] Animación de shake cuando hay error
- [ ] Button con loading state mejorado
  - [ ] Mostrar spinner durante login
  - [ ] Desactivar input mientras se procesa
- [ ] Toast success al loguearse
- [ ] Mejorar mensaje de error:
  - [ ] Antes: Alert genérico
  - [ ] Después: Toast animado con ícono
- [ ] Agregar "forgot password" link con animación
- [ ] Google login button con mejor estilo
- [ ] Links a registro con animación de color

**Específico:**
```
- Reemplazar ActivityIndicator + Text por Button con loading
- Agregar validación email en tiempo real (desactivar submit si inválido)
- Toast error en lugar de setState + showAlert
- Animaciones FadeInDown para cada input
- SlideInUp para buttons
```

---

## 📝 REGISTER SCREEN

**Archivo:** `src/screens/RegisterScreen.tsx`

### Cambios Propuestos:

- [ ] Form animado (FadeInUp con delays)
- [ ] Password strength indicator MEJORADO
  - [ ] Animación de barra de progreso
  - [ ] Colores más llamativos (rojo -> amarillo -> verde)
  - [ ] Check-marks animados para requisitos
- [ ] Real-time validation
  - [ ] Campo de email con validación live
  - [ ] Password requirements con checkmarks
  - [ ] Confirm password match indicator
- [ ] Input animations
  - [ ] Shake cuando hay error
  - [ ] Success checkmark animado
- [ ] Submit button
  - [ ] Desactivado mientras hay errores
  - [ ] Loading state mejorado
  - [ ] Success animation al registrarse
- [ ] Mejor navegación
  - [ ] "Ya tienes cuenta?" link con estilo mejorado

**Específico:**
```
- Mejorar strength indicator con animaciones
- Agregar Animated.View para los checks de requisitos
- Toast success elegante al completar registro
- Inputs con mejor focus states
- Agregar spring animation a los checkmarks
```

---

## 🏠 HOME SCREEN

**Archivo:** `src/screens/HomeScreen.tsx`

### Cambios Propuestos:

- [ ] Header animado
  - [ ] Avatar con presión animada
  - [ ] Search bar con focus animation
  - [ ] Notification icon con badge animado
- [ ] Categorías carousel
  - [ ] Card animations en scroll
  - [ ] Parallax effect en imágenes
  - [ ] Touch feedback mejorado
- [ ] Productos
  - [ ] Skeleton loader en lugar de ActivityIndicator
  - [ ] Animaciones FadeInUp para cada producto
  - [ ] Smooth infinita scroll loading
- [ ] Refresh control mejorado
  - [ ] Animación más suave
  - [ ] Loading spinner personalizado
- [ ] Empty state
  - [ ] Icono animado cuando no hay productos
  - [ ] Better typography

**Específico:**
```
- Reemplazar ActivityIndicator por SkeletonLoader
- Agregar FadeInRight/FadeInUp staggered en products
- Agregar Animated header con scroll shrink
- Cards con pressable states
- Parallax parallax scrolling en cateogorías
```

---

## 🛒 CART SCREEN

**Archivo:** `src/screens/CartScreen.tsx`

### Cambios Propuestos:

- [ ] Header mejorado
  - [ ] Back button con animación
  - [ ] Count badge animado
- [ ] Items del carrito
  - [ ] Animación de entrada para cada item
  - [ ] Quantity selector con animaciones
    - [ ] +/- buttons con feedback
    - [ ] Shake en out of stock
  - [ ] Delete swipe action animada (slide out rojo)
  - [ ] Stock warnings con color rojo
- [ ] Empty state
  - [ ] Ilustración del carrito vacío
  - [ ] "Explora productos" button animado
- [ ] Checkout button
  - [ ] Fixed bottom con shadow
  - [ ] Loading state mejorado
  - [ ] Deshabilitado si hay items sin stock
- [ ] Total price animation
  - [ ] Montos animados cuando cambian

**Específico:**
```
- Agregar Panresponder/Gesture para swipe delete
- Items con Animated.View FadeInUp
- Total con AnimatedText (si existe) o updateText animado
- Quantity con +/- button como AnimatedPressable
- Unavailable items con overlay rojo/transparent
```

---

## 💳 CHECKOUT SCREEN

**Archivo:** `src/screens/CheckoutScreen.tsx`

### Cambios Propuestos:

- [ ] Progreso de pasos animado
  - [ ] Progress bar animada
  - [ ] Checkmarks al completar pasos
  - [ ] Step indicators con colores
- [ ] Step 1: Address Form
  - [ ] Inputs mejorados
  - [ ] Validación en tiempo real
  - [ ] Dropdowns animados
  - [ ] Shake animation vs error
- [ ] Step 2: Review & Payment
  - [ ] Resumen animado
  - [ ] Voucher input mejorado
  - [ ] Cálculo de total con animación
  - [ ] Modales de pago animados mejorados
- [ ] Success state
  - [ ] Animación celebratoria (confetti-like)
  - [ ] Checkmark bounce animation
  - [ ] Order number reveal

**Específico:**
```
- Progress bar con valores animados (0%, 50%, 100%)
- Step indicators con: Circle + number + checkmark
- Dropdowns con FadeInDown animation
- Voucher code con validation feedback
- Success screen con ZoomIn + BounceIn effects
```

---

## 📦 PRODUCT DETAIL SCREEN

**Archivo:** `src/screens/ProductDetailScreen.tsx`

### Cambios Propuestos:

- [ ] Image gallery mejorada
  - [ ] Smooth scroll con parallax
  - [ ] Image counter animado
  - [ ] Tap to fullscreen con zoom animation
  - [ ] Swipe gestures
- [ ] Product info
  - [ ] Price animada al actualizar
  - [ ] Rating con estrellas animadas
  - [ ] Stock indicator animado
- [ ] Quantity selector
  - [ ] +/- con spring animation
  - [ ] Número animado
  - [ ] Shake si quiere más que stock
- [ ] Favorite button
  - [ ] Heart icon con spring bounce
  - [ ] Ripple effect en presión
- [ ] CTA buttons
  - [ ] "Add to cart" button mejorado
  - [ ] Success toast con animation
- [ ] Seller section
  - [ ] Avatar con presión
  - [ ] Card mejorado

**Específico:**
```
- Gallery con Animated.ScrollView parallax
- Heart favorite button con scale bounce animation
- Quantity con PanResponder para drag +/-
- Add to cart con LoadingState
- Success toast con checkmark bounce
```

---

## 📋 MY LISTINGS SCREEN

**Archivo:** `src/screens/MyListingsScreen.tsx`

### Cambios Propuestos:

- [ ] Empty state mejorado
- [ ] Listings list
  - [ ] Animaciones FadeInUp
  - [ ] Presión con shadow aumento
  - [ ] Cantidad animada
  - [ ] Stock indicator con color code
- [ ] FAB (Floating Action Button)
  - [ ] Crear nuevo listado
  - [ ] Spring animation on mount
  - [ ] Presión animada
- [ ] Delete/Edit actions
  - [ ] Swipe gestures mejorados
  - [ ] Confirmación animada
  - [ ] Success toast

---

## 📱 EDIT PROFILE SCREEN

**Archivo:** `src/screens/EditProfileScreen.tsx`

### Cambios Propuestos:

- [ ] Avatar section
  - [ ] Avatar con bordes redondeados
  - [ ] Tap para cambiar con animation modal
  - [ ] Image picker animado
- [ ] Form fields
  - [ ] Inputs mejorados
  - [ ] Validación en tiempo real
  - [ ] Save button al cambio
- [ ] Success feedback
  - [ ] Toast animado al guardar
  - [ ] Brief loading spinner

---

## 🔍 SEARCH SCREEN

**Archivo:** `src/screens/SearchScreen.tsx`

### Cambios Propuestos:

- [ ] Search input
  - [ ] AutoFocus con animation
  - [ ] Clear button con presión
  - [ ] Real-time search suggestions
- [ ] Resultados
  - [ ] Skeleton loaders durante búsqueda
  - [ ] FadeInUp animations
  - [ ] Empty state si no hay resultados
- [ ] Filtros
  - [ ] Collapse/Expand animations
  - [ ] Chip selection mejorada
  - [ ] Reset option con fade

---

## 🛍️ WISHLIST & ORDERS screens

**Archivo:** `src/screens/WishlistScreen.tsx`, `OrdersScreen.tsx`

### Cambios Propuestos:

- [ ] Empty states mejorados
- [ ] Items con animaciones
- [ ] Pull-to-refresh mejorado
- [ ] Presión en items con feedback

---

## 🔔 NOTIFICATIONS SCREEN

**Archivo:** `src/screens/NotificationsScreen.tsx`

### Cambios Propuestos:

- [ ] Animaciones suaves
- [ ] Mark as read con animation
- [ ] Swipe to delete mejorado

---

## ✅ GENERAL (Todos los screens)

**Cambios Globales:**

- [ ] Transiciones suaves entre screens
  - [ ] SlideInRight en entrada
  - [ ] SlideOutLeft en salida
- [ ] Consistent spacing (usar SPACING constant)
- [ ] Consistent border radius (usar BORDER_RADIUS constant)
- [ ] Consistent colors (usar COLORS constant)
- [ ] Status bar colors mejorados
- [ ] Safe area views correctas
- [ ] Keyboard avoiding en forms
- [ ] Haptic feedback en acciones principales

---

## 🎨 VARIABLES GLOBALES A CREAR

Priority 1 (Hacer ahora):
- [ ] `src/constants/colors.ts` 
- [ ] `src/constants/spacing.ts`
- [ ] `src/constants/typography.ts`

Priority 2 (Componentes):
- [ ] `src/components/Button.tsx`
- [ ] `src/components/TextInput.tsx`
- [ ] `src/components/Card.tsx`

Priority 3 (Utilidades):
- [ ] `src/components/SkeletonLoader.tsx`
- [ ] `src/components/EmptyState.tsx`
- [ ] `src/utils/animations.ts`

Priority 4 (Refinamientos):
- [ ] Actualizar contextos (AppAlert, Cart, etc.)
- [ ] Agregar haptic feedback
- [ ] Mejorar transiciones de screens

---

## 🎯 ORDEN DE IMPLEMENTACIÓN RECOMENDADO

1. **Semana 1: Fundamentos**
   - Constants (colors, spacing, typography)
   - Button component
   - TextInput component
   - Utilities (animations, shakes)

2. **Semana 2: Auth Screens**
   - LoginScreen modernizado
   - RegisterScreen modernizado
   - Mejorar AppAlertContext

3. **Semana 3: Main Screens**
   - HomeScreen con skeletons y animaciones
   - SearchScreen mejorado
   - CartScreen con swipe actions

4. **Semana 4: Commerce**
   - CheckoutScreen con progress
   - ProductDetailScreen mejorado
   - MyListingsScreen modernizado

5. **Semana 5-6: Polish**
   - Loading states mejorados
   - Empty states animados
   - Transiciones globales
   - Testing y refinamientos

