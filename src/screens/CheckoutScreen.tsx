import { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  TextInput,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import * as WebBrowser from "expo-web-browser";
import { useAuth } from "@context/AuthContext";
import { useCart } from "@context/CartContext";
import { createOrder, applyVoucherToOrder } from "@services/orders";
import { getVoucherByCode } from "@services/vouchers";
import { getErrorMessage , formatPrice} from "@utils/index";
import type { OrderCreateDTO, VoucherNormalized } from "@/types";
import { Button } from "@components/Button";
import { AppColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";

const PROVINCIAS = [
  "Buenos Aires",
  "Catamarca",
  "Chaco",
  "Chubut",
  "Córdoba",
  "Corrientes",
  "Entre Ríos",
  "Formosa",
  "Jujuy",
  "La Pampa",
  "La Rioja",
  "Mendoza",
  "Misiones",
  "Neuquén",
  "Río Negro",
  "Salta",
  "San Juan",
  "San Luis",
  "Santa Cruz",
  "Santa Fe",
  "Santiago del Estero",
  "Tierra del Fuego",
  "Tucumán",
];

const LOCALIDADES: Record<string, string[]> = {
  "Buenos Aires": ["La Plata", "Mar del Plata", "Bahía Blanca", "Pilar", "Luján"],
  "Catamarca": ["San Fernando del Valle de Catamarca", "Valle Viejo"],
  "Chaco": ["Resistencia", "Presidencia Roque Sáenz Peña"],
  "Chubut": ["Rawson", "Trelew", "Comodoro Rivadavia", "Puerto Madryn"],
  "Córdoba": ["Córdoba Capital", "Villa Carlos Paz", "Río Cuarto", "Villa María"],
  "Corrientes": ["Corrientes Capital", "Goya", "Paso de los Libres"],
  "Entre Ríos": ["Paraná", "Concordia", "Gualeguaychú"],
  "Formosa": ["Formosa Capital", "Clorinda"],
  "Jujuy": ["San Salvador de Jujuy", "Palpalá", "San Pedro"],
  "La Pampa": ["Santa Rosa", "General Pico"],
  "La Rioja": ["La Rioja Capital", "Chilecito"],
  "Mendoza": ["Mendoza Capital", "San Rafael", "Godoy Cruz", "Maipú"],
  "Misiones": ["Posadas", "Eldorado", "Oberá"],
  "Neuquén": ["Neuquén Capital", "San Martín de los Andes", "Cutral Có"],
  "Río Negro": ["Viedma", "Bariloche", "General Roca", "Cipolletti"],
  "Salta": ["Salta Capital", "San Ramón de la Nueva Orán", "Tartagal"],
  "San Juan": ["San Juan Capital", "Rawson", "Rivadavia"],
  "San Luis": ["San Luis Capital", "Villa Mercedes"],
  "Santa Cruz": ["Río Gallegos", "Caleta Olivia"],
  "Santa Fe": ["Santa Fe Capital", "Rosario", "Rafaela", "Venado Tuerto"],
  "Santiago del Estero": ["Santiago del Estero Capital", "La Banda"],
  "Tierra del Fuego": ["Ushuaia", "Río Grande"],
  "Tucumán": ["San Miguel de Tucumán", "Yerba Buena", "Tafí Viejo"],
};

type Step = 1 | 2; // Step 2 is now the review/payment step
type CheckoutState = "form" | "error" | "payment_rejected";

interface AddressData {
  direccion: string;
  codigoPostal: string;
  provincia: string;
  localidad: string;
  pisoDepto: string;
  indicaciones: string;
}

export const CheckoutScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { items, itemCount, totalPrice, clearCart, loadCart } = useCart();
  const [step, setStep] = useState<Step>(1);
  const [checkoutState, setCheckoutState] = useState<CheckoutState>("form");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Voucher state
  const [voucherCode, setVoucherCode] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<VoucherNormalized | null>(null);
  const [isValidatingVoucher, setIsValidatingVoucher] = useState(false);
  const [voucherError, setVoucherError] = useState<string | null>(null);

  const [address, setAddress] = useState<AddressData>({
    direccion: "",
    codigoPostal: "",
    provincia: "",
    localidad: "",
    pisoDepto: "",
    indicaciones: "",
  });

  const [showProvincias, setShowProvincias] = useState(false);
  const [showLocalidades, setShowLocalidades] = useState(false);

  // We no longer need the local deep link listener here as it's handled 
  // at the route level in app/checkout.tsx and globally in _layout.tsx
  useEffect(() => {
    // Just refresh the cart when the component mounts
    loadCart();
  }, [loadCart]);


  const isStep1Valid =
    address.direccion.trim().length > 0 &&
    address.codigoPostal.trim().length > 0 &&
    address.provincia.length > 0 &&
    address.localidad.length > 0;

  const cartSellerIds = Array.from(new Set(items.map((item) => item.sellerId)));
  const cartSellerId = cartSellerIds.length === 1 ? cartSellerIds[0] : null;

  const applyVoucher = async () => {
    if (!voucherCode.trim()) {
      setVoucherError("Ingresá un código de cupón");
      return;
    }

    setIsValidatingVoucher(true);
    setVoucherError(null);

    try {
      const voucher = await getVoucherByCode(voucherCode.trim().toUpperCase());
      
      // CA 2: Cupón inválido o vencido - Check if voucher is active
      if (!voucher.active) {
        setVoucherError("Este cupón ha sido desactivado");
        setIsValidatingVoucher(false);
        return;
      }
      
      // CA 2: Check if voucher has expired
      const expirationDate = new Date(voucher.expirationDate);
      if (expirationDate < new Date()) {
        setVoucherError("Este cupón ha expirado");
        setIsValidatingVoucher(false);
        return;
      }

      if (cartSellerId === null) {
        setVoucherError("El cupón solo aplica a compras de un solo vendedor");
        setIsValidatingVoucher(false);
        return;
      }

      if (cartSellerId !== voucher.sellerId) {
        setVoucherError("Este cupón solo aplica a publicaciones del mismo vendedor");
        setIsValidatingVoucher(false);
        return;
      }

      setAppliedVoucher(voucher);
      setVoucherError(null);
    } catch (error) {
      setVoucherError(
        getErrorMessage(error, "Cupón inválido o expirado. Verificá el código e intentá de nuevo.")
      );
    } finally {
      setIsValidatingVoucher(false);
    }
  };

  const removeVoucher = () => {
    setAppliedVoucher(null);
    setVoucherCode("");
    setVoucherError(null);
  };

  // Calculate discount
  // CA 4: Descuento no superior al total
  const discountAmount = appliedVoucher
    ? Math.min(
        totalPrice,
        (totalPrice * appliedVoucher.discountPercentage) / 100
      )
    : 0;
  const finalPrice = Math.max(0, totalPrice - discountAmount);

  const handleConfirm = async () => {
    if (!user || items.length === 0) return;

    if (appliedVoucher) {
      if (cartSellerId === null) {
        setVoucherError("El cupón solo aplica a compras de un solo vendedor");
        return;
      }

      if (cartSellerId !== appliedVoucher.sellerId) {
        setVoucherError("El cupón aplicado no corresponde a los productos del carrito");
        return;
      }
    }

    const fullAddress = [
      address.direccion,
      address.pisoDepto,
      address.localidad,
      address.provincia,
      address.codigoPostal,
      address.indicaciones,
    ]
      .filter(Boolean)
      .join(", ");

    const orderData: OrderCreateDTO = {
      buyerId: Number(user.id),
      buyerName: user.name,
      deliveryAddress: fullAddress,
      items: items.map((item) => ({
        productId: item.productId,
        sellerId: item.sellerId,
        productName: item.name,
        categoryId: item.categoryId,
        categoryName: item.categoryName,
        quantity: item.quantity,
        unitPrice: item.price,
      })),
    };

    setIsSubmitting(true);
    try {
      // Step 1: Create the order
      let order = await createOrder(orderData);
      console.log("[Checkout] Order created:", JSON.stringify(order));

      // NEW: Clear the cart immediately after order creation
      try {
        await clearCart();
        console.log("[Checkout] Cart cleared after order creation");
      } catch (cartErr) {
        console.error("[Checkout] Failed to clear cart after order creation:", cartErr);
        // We continue even if clearing fails, as the order is already created
      }

      // Step 2: Apply voucher if present — POST /orders/vouchers/{orderId}
      if (appliedVoucher) {
        try {
          const updatedOrder = await applyVoucherToOrder(order.id, { 
            voucherCode: appliedVoucher.code 
          });
          order = updatedOrder;
          console.log("[Checkout] Voucher applied, updated order:", JSON.stringify(order));
        } catch (voucherErr) {
          console.error("[Checkout] Voucher application failed:", voucherErr);
          // Voucher application failed but order was created — continue to payment
          // The discount won't apply but the order is valid
        }
      }

      if (order.paymentUrl) {
        // Open Mercado Pago Checkout Pro
        await WebBrowser.openBrowserAsync(order.paymentUrl);
        // After returning from browser, we rely on the Linking event or manual completion
      } else {
        // Fallback if no payment URL is provided (e.g. order already confirmed or free)
        router.replace("/(tabs)/orders");
      }
    } catch (err) {
      console.error("[Checkout] handleConfirm error:", err);
      setCheckoutState("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              if (checkoutState === "error" || checkoutState === "payment_rejected") {
                router.replace("/(tabs)");
              } else if (step === 1) {
                router.back();
              } else {
                setStep((step - 1) as Step);
              }
            }}
          >
            <Ionicons name="chevron-back" size={20} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {step === 1 ? "Dirección de entrega" : "Confirmar compra"}
          </Text>
        </View>
      </SafeAreaView>

      {/* Step Indicator - hidden on error/rejection */}
      {checkoutState === "form" && (
        <View style={styles.stepIndicator}>
          <StepDot number={1} currentStep={step} label="Dirección" styles={styles} COLORS={COLORS} />
          <StepLine completed={step > 1} styles={styles} />
          <StepDot number={2} currentStep={step} label="Comprar" styles={styles} COLORS={COLORS} />
        </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="always"
        showsVerticalScrollIndicator={false}
      >
        {step === 1 && (
          <View style={styles.formCard}>
            <Text style={styles.label}>Dirección *</Text>
            <TextInput
              style={styles.input}
              placeholder="Av. Corrientes 1234"
              placeholderTextColor={COLORS.textSecondary}
              value={address.direccion}
              onChangeText={(t) => setAddress({ ...address, direccion: t })}
            />

            <Text style={styles.label}>Código postal *</Text>
            <TextInput
              style={styles.input}
              placeholder="1043"
              placeholderTextColor={COLORS.textSecondary}
              value={address.codigoPostal}
              onChangeText={(t) => setAddress({ ...address, codigoPostal: t })}
              keyboardType="number-pad"
              maxLength={8}
            />

            <Text style={styles.label}>Provincia *</Text>
            <TouchableOpacity
              style={styles.selectInput}
              onPress={() => {
                setShowProvincias(!showProvincias);
                setShowLocalidades(false);
              }}
            >
              <Text
                style={[
                  styles.selectText,
                  !address.provincia && styles.selectPlaceholder,
                ]}
              >
                {address.provincia || "Seleccioná una provincia"}
              </Text>
              <Ionicons
                name={showProvincias ? "chevron-up" : "chevron-down"}
                size={16}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>
            {showProvincias && (
              <View style={styles.dropdown}>
                <ScrollView style={styles.dropdownScroll} nestedScrollEnabled>
                  {PROVINCIAS.map((prov) => (
                    <TouchableOpacity
                      key={prov}
                      style={[
                        styles.dropdownItem,
                        address.provincia === prov && styles.dropdownItemActive,
                      ]}
                      onPress={() => {
                        setAddress({ ...address, provincia: prov, localidad: "" });
                        setShowProvincias(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.dropdownItemText,
                          address.provincia === prov && styles.dropdownItemTextActive,
                        ]}
                      >
                        {prov}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            <Text style={styles.label}>Localidad / Barrio *</Text>
            <TouchableOpacity
              style={[
                styles.selectInput,
                !address.provincia && styles.selectInputDisabled,
              ]}
              onPress={() => {
                if (!address.provincia) return;
                setShowLocalidades(!showLocalidades);
                setShowProvincias(false);
              }}
              disabled={!address.provincia}
            >
              <Text
                style={[
                  styles.selectText,
                  !address.localidad && styles.selectPlaceholder,
                ]}
              >
                {address.localidad || "Seleccioná una localidad"}
              </Text>
              <Ionicons
                name={showLocalidades ? "chevron-up" : "chevron-down"}
                size={16}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>
            {showLocalidades && address.provincia && (
              <View style={styles.dropdown}>
                <ScrollView style={styles.dropdownScroll} nestedScrollEnabled>
                  {(LOCALIDADES[address.provincia] ?? ["Centro", "Norte", "Sur"]).map(
                    (loc) => (
                      <TouchableOpacity
                        key={loc}
                        style={[
                          styles.dropdownItem,
                          address.localidad === loc && styles.dropdownItemActive,
                        ]}
                        onPress={() => {
                          setAddress({ ...address, localidad: loc });
                          setShowLocalidades(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            address.localidad === loc && styles.dropdownItemTextActive,
                          ]}
                        >
                          {loc}
                        </Text>
                      </TouchableOpacity>
                    )
                  )}
                </ScrollView>
              </View>
            )}

            <Text style={styles.label}>Piso / Depto (opcional)</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: 4°B"
              placeholderTextColor={COLORS.textSecondary}
              value={address.pisoDepto}
              onChangeText={(t) => setAddress({ ...address, pisoDepto: t })}
            />

            <Text style={styles.label}>Indicaciones (opcional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Timbre, referencias, etc."
              placeholderTextColor={COLORS.textSecondary}
              value={address.indicaciones}
              onChangeText={(t) => setAddress({ ...address, indicaciones: t })}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <TouchableOpacity
              style={[styles.continueButton, !isStep1Valid && styles.continueButtonDisabled]}
              activeOpacity={0.8}
              onPress={() => setStep(2)}
              disabled={!isStep1Valid}
            >
              <Text style={styles.continueButtonText}>Continuar</Text>
            </TouchableOpacity>
          </View>
        )}

        {step === 2 && checkoutState === "form" && (
          <View style={styles.confirmContainer}>
            <Text style={styles.confirmTitle}>Revisá y confirmá</Text>

            {/* Order summary */}
            <View style={styles.confirmRow}>
              <Text style={styles.confirmLabel}>
                Productos ({itemCount})
              </Text>
              <Text style={styles.confirmValue}>
                {formatPrice(totalPrice)}
              </Text>
            </View>

            {/* Address summary */}
            <Text style={styles.confirmSectionLabel}>Detalle de la entrega</Text>
            <View style={styles.confirmCard}>
              <View style={styles.confirmCardContent}>
                <View style={styles.confirmIconRow}>
                  <Ionicons name="location-outline" size={24} color={COLORS.primary} />
                  <View style={styles.confirmCardTextGroup}>
                    <Text style={styles.confirmDetail}>{address.direccion}</Text>
                    <Text style={styles.confirmDetailSmall}>
                      {address.localidad}
                    </Text>
                  </View>
                </View>
                <View style={styles.confirmDivider} />
                <TouchableOpacity onPress={() => setStep(1)}>
                  <Text style={styles.modifyLink}>Modificar dirección</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Payment summary */}
            <Text style={styles.confirmSectionLabel}>Método de pago</Text>
            <View style={styles.confirmCard}>
              <View style={styles.confirmCardContent}>
                <View style={styles.confirmIconRow}>
                  <Ionicons name="wallet-outline" size={24} color={COLORS.primary} />
                  <View style={styles.confirmCardTextGroup}>
                    <Text style={styles.confirmDetail}>Mercado Pago</Text>
                    <Text style={styles.confirmDetailSmall}>
                      Serás redirigido para completar el pago de forma segura.
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Voucher Section */}
            <Text style={styles.confirmSectionLabel}>Cupón de descuento</Text>
            {appliedVoucher ? (
              <View style={styles.confirmCard}>
                <View style={styles.confirmCardContent}>
                  <View style={styles.confirmIconRow}>
                    <Ionicons name="ticket-outline" size={24} color={COLORS.success} />
                    <View style={styles.confirmCardTextGroup}>
                      <Text style={styles.confirmDetail}>{appliedVoucher.code}</Text>
                      <Text style={styles.confirmDetailSmall}>
                        {appliedVoucher.discountPercentage}% de descuento
                      </Text>
                    </View>
                  </View>
                  <View style={styles.confirmDivider} />
                  <TouchableOpacity onPress={removeVoucher}>
                    <Text style={styles.modifyLink}>Remover cupón</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.voucherInputContainer}>
                <View style={styles.voucherInputRow}>
                      <TextInput
                    style={styles.voucherInput}
                    placeholder="Ingresá código de cupón"
                    placeholderTextColor={COLORS.textSecondary}
                    value={voucherCode}
                    onChangeText={(text) => {
                      setVoucherCode(text);
                      if (voucherError) {
                        setVoucherError(null);
                      }
                    }}
                    editable={!isValidatingVoucher}
                    autoCapitalize="characters"
                    onSubmitEditing={applyVoucher}
                    blurOnSubmit={false}
                  />
                  <Button
                    text="Aplicar"
                    onPress={applyVoucher}
                    disabled={!voucherCode.trim() || isValidatingVoucher}
                    loading={isValidatingVoucher}
                    size="sm"
                    variant="solid"
                    color="primary"
                    style={styles.voucherButton}
                  />
                </View>
                {voucherError && (
                  <Text style={styles.voucherError}>{voucherError}</Text>
                )}
              </View>
            )}

            {/* Price breakdown */}
            <View style={styles.priceBreakdownContainer}>
              <View style={styles.confirmRow}>
                <Text style={styles.confirmLabel}>Subtotal</Text>
                <Text style={styles.confirmValue}>
                  {formatPrice(totalPrice)}
                </Text>
              </View>
              {appliedVoucher && (
                <View style={styles.confirmRow}>
                  <Text style={[styles.confirmLabel, styles.discountLabel]}>
                    Descuento ({appliedVoucher.discountPercentage}%)
                  </Text>
                  <Text style={[styles.confirmValue, styles.discountValue]}>
                    -{formatPrice(discountAmount)}
                  </Text>
                </View>
              )}
            </View>

            {/* Total + confirm */}
            <View style={styles.confirmTotalRow}>
              <Text style={styles.confirmTotalLabel}>Total</Text>
              <Text style={styles.confirmTotalValue}>
                {formatPrice(finalPrice)}
              </Text>
            </View>

            <View style={styles.confirmDividerFull} />

            <TouchableOpacity
              style={[styles.confirmButton, isSubmitting && styles.continueButtonDisabled, { marginBottom: insets.bottom }]}
              activeOpacity={0.8}
              onPress={handleConfirm}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Text style={styles.confirmButtonText}>Confirmar compra</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Payment rejected state */}
        {checkoutState === "payment_rejected" && (
          <View style={styles.errorContainer}>
            <Ionicons name="card-outline" size={120} color={COLORS.errorDark} />
            <Text style={styles.errorText}>Pago rechazado</Text>
            <Text style={styles.errorSubtext}>
              Tu pago no pudo ser procesado. Verificá los datos de tu tarjeta o intentá con otro medio de pago.
            </Text>
            <TouchableOpacity
              style={styles.errorButton}
              activeOpacity={0.8}
              onPress={() => {
                setCheckoutState("form");
                setStep(2);
              }}
            >
              <Text style={styles.errorButtonText}>Modificar datos de pago</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.errorSecondaryButton}
              activeOpacity={0.8}
              onPress={() => router.replace("/(tabs)")}
            >
              <Text style={styles.errorSecondaryButtonText}>Volver al inicio</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Generic error state */}
        {checkoutState === "error" && (
          <View style={styles.errorContainer}>
            <Ionicons name="close-circle-outline" size={162} color={COLORS.primary} />
            <Text style={styles.errorText}>Hubo un problema al procesar tu compra.</Text>
            <Text style={styles.errorText}>Por favor, reintentá en unos momentos.</Text>
            <TouchableOpacity
              style={styles.errorButton}
              activeOpacity={0.8}
              onPress={() => router.replace("/(tabs)")}
            >
              <Text style={styles.errorButtonText}>Volver al inicio</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const StepLine = ({ completed, styles }: { completed: boolean; styles: ReturnType<typeof makeStyles> }) => (
  <View
    style={[
      styles.stepLine,
      completed && styles.stepLineCompleted,
    ]}
  />
);

const StepDot = ({
  number,
  currentStep,
  label,
  styles,
  COLORS,
}: {
  number: number;
  currentStep: Step;
  label: string;
  styles: ReturnType<typeof makeStyles>;
  COLORS: AppColors;
}) => {
  const isActive = number === currentStep;
  const isCompleted = number < currentStep;

  return (
    <View style={styles.stepDotContainer}>
      <View
        style={[
          styles.stepDot,
          isActive && styles.stepDotActive,
          isCompleted && styles.stepDotCompleted,
        ]}
      >
        {isCompleted ? (
          <Ionicons name="checkmark" size={12} color={COLORS.white} />
        ) : (
          <Text
            style={[
              styles.stepDotText,
              isActive && styles.stepDotTextActive,
            ]}
          >
            {number}
          </Text>
        )}
      </View>
      <Text
        style={[
          styles.stepLabel,
          isActive && styles.stepLabelActive,
          isCompleted && styles.stepLabelCompleted,
        ]}
      >
        {label}
      </Text>
    </View>
  );
};

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryContainer,
  },
  topSafeArea: {
    backgroundColor: COLORS.primary,
  },
  header: {
    backgroundColor: COLORS.primary,
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  backButton: {
    position: "absolute",
    left: 16,
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "700",
  },
  // Step indicator
  stepIndicator: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
    paddingHorizontal: 24,
    backgroundColor: COLORS.primaryContainer,
  },
  stepDotContainer: {
    alignItems: "center",
    gap: 6,
  },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.gray[100],
    alignItems: "center",
    justifyContent: "center",
  },
  stepDotActive: {
    backgroundColor: COLORS.primary,
  },
  stepDotCompleted: {
    backgroundColor: COLORS.success,
  },
  stepDotText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: "700",
  },
  stepDotTextActive: {
    color: COLORS.white,
  },
  stepLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: "500",
  },
  stepLabelActive: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  stepLabelCompleted: {
    color: COLORS.success,
    fontWeight: "600",
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: COLORS.outline,
    marginHorizontal: 8,
    marginBottom: 18,
  },
  stepLineCompleted: {
    backgroundColor: COLORS.success,
  },
  // Form
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  formCard: {
    backgroundColor: COLORS.primaryContainer,
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: 10,
    marginHorizontal: 16,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  label: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 7,
    marginTop: 14,
  },
  input: {
    backgroundColor: COLORS.surfaceVariant,
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: 6,
    height: 45,
    paddingHorizontal: 16,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  textArea: {
    height: 80,
    paddingTop: 12,
    color: COLORS.textPrimary,
  },
  selectInput: {
    backgroundColor: COLORS.surfaceVariant,
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: 6,
    height: 45,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectInputDisabled: {
    opacity: 0.5,
  },
  selectText: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  selectPlaceholder: {
    color: COLORS.textSecondary,
  },
  dropdown: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: 6,
    marginTop: 4,
    overflow: "hidden",
  },
  dropdownScroll: {
    maxHeight: 180,
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  dropdownItemActive: {
    backgroundColor: COLORS.primaryContainer,
  },
  dropdownItemText: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  dropdownItemTextActive: {
    color: COLORS.primary,
    fontWeight: "600",
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  halfField: {
    flex: 1,
  },
  continueButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 6,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
  },
  continueButtonDisabled: {
    opacity: 0.5,
  },
  continueButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "700",
  },
  // Confirmation step
  confirmContainer: {
    paddingHorizontal: 16,
    gap: 12,
  },
  confirmTitle: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: "600",
    marginTop: 8,
    marginBottom: 4,
  },
  confirmRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  confirmLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  confirmValue: {
    color: COLORS.textPrimary,
    fontSize: 13,
  },
  confirmSectionLabel: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: "600",
    marginTop: 10,
  },
  confirmCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: 10,
    overflow: "hidden",
  },
  confirmCardContent: {
    padding: 14,
    gap: 10,
  },
  confirmIconRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  confirmCardTextGroup: {
    flex: 1,
    gap: 2,
  },
  confirmDetail: {
    color: COLORS.textPrimary,
    fontSize: 14,
    lineHeight: 20,
  },
  confirmDetailSmall: {
    color: COLORS.textPrimary,
    fontSize: 12,
    lineHeight: 17,
  },
  confirmDivider: {
    height: 1,
    backgroundColor: COLORS.gray[200],
  },
  confirmDividerWarning: {
    backgroundColor: COLORS.warning,
  },
  confirmDividerFull: {
    height: 1,
    backgroundColor: COLORS.outline,
  },
  modifyLink: {
    color: COLORS.primary,
    fontSize: 10,
  },
  confirmTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 20,
  },
  confirmTotalLabel: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "700",
  },
  confirmTotalValue: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: "700",
  },
  confirmButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 6,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "700",
  },
  // Error state
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 120,
    paddingHorizontal: 16,
    gap: 5,
  },
  errorText: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 26,
  },
  errorSubtext: {
    color: COLORS.textSecondary,
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 8,
    paddingHorizontal: 16,
  },
  errorSecondaryButton: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 6,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "stretch",
    marginTop: 12,
    marginHorizontal: 16,
  },
  errorSecondaryButtonText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: "600",
  },
  errorButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 6,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "stretch",
    marginTop: 80,
    marginHorizontal: 16,
  },
  errorButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "700",
  },
  // Voucher styles
  voucherInputContainer: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: 10,
    overflow: "hidden",
  },
  voucherInputRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  voucherInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
    paddingVertical: 8,
  },
  voucherButton: {
    minWidth: 80,
    height: 36,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  voucherButtonDisabled: {
    opacity: 0.5,
  },
  voucherError: {
    color: COLORS.errorDark,
    fontSize: 12,
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  priceBreakdownContainer: {
    marginTop: 12,
    gap: 8,
  },
  discountLabel: {
    color: COLORS.success,
  },
  discountValue: {
    color: COLORS.success,
  },
});

