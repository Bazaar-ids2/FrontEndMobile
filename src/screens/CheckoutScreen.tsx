import { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Linking as RNLinking,
} from "react-native";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import * as WebBrowser from "expo-web-browser";
import { useAuth } from "@context/AuthContext";
import { useCart } from "@context/CartContext";
import { createOrder, applyVoucherToOrder } from "@services/orders";
import { getVoucherByCode } from "@services/vouchers";
import type { OrderCreateDTO, VoucherNormalized } from "@/types";

type Step = 1 | 2; // Step 2 is now the review/payment step
type CheckoutState = "form" | "error" | "payment_rejected";

const PROVINCIAS = [
  "Buenos Aires",
  "CABA",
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
  "Buenos Aires": ["La Plata", "Mar del Plata", "Bahía Blanca", "Quilmes", "Lanús"],
  CABA: ["Palermo", "Belgrano", "Recoleta", "Caballito", "Flores"],
  Córdoba: ["Córdoba Capital", "Villa Carlos Paz", "Río Cuarto"],
  "Santa Fe": ["Rosario", "Santa Fe Capital", "Rafaela"],
};

interface AddressData {
  direccion: string;
  codigoPostal: string;
  provincia: string;
  localidad: string;
  pisoDepto: string;
  indicaciones: string;
}

export const CheckoutScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { items, itemCount, totalPrice, loadCart } = useCart();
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

  // Listen for deep links to close the browser on iOS
  useEffect(() => {
    const handleDeepLink = (event: { url: string }) => {
      const { url } = event;
      console.log("[Checkout] Received Deep Link URL:", url);
      
      // Use expo-linking to parse the URL correctly
      const parsed = Linking.parse(url);
      console.log("[Checkout] Parsed Deep Link:", JSON.stringify(parsed, null, 2));
      
      // Check if it's our checkout return path
      // Handle both bazaar://checkout and the parsed path 'checkout'
      if (url.includes("bazaar://checkout") || parsed.path === "checkout") {
        console.log("[Checkout] Match found! Processing redirect...");
        
        if (Platform.OS === "ios") {
          WebBrowser.dismissBrowser();
        }

        const orderId = parsed.queryParams?.orderId;
        console.log("[Checkout] Extracted orderId:", orderId);
        
        // Refresh cart to clear purchased items
        loadCart();

        if (orderId) {
          console.log(`[Checkout] Redirecting to: /order-detail/${orderId}`);
          router.replace(`/order-detail/${orderId}`);
        } else {
          console.log("[Checkout] No orderId found, redirecting to: /(tabs)/orders");
          router.replace("/(tabs)/orders");
        }
      } else {
        console.log("[Checkout] URL does not match 'bazaar://checkout' or path 'checkout'");
      }
    };

    const subscription = RNLinking.addEventListener("url", handleDeepLink);
    
    // Also check if the app was opened via a deep link while closed
    Linking.getInitialURL().then((url) => {
      if (url) {
        console.log("[Checkout] Initial URL detected:", url);
        handleDeepLink({ url });
      }
    });

    return () => {
      subscription.remove();
    };
  }, [router, loadCart]);

  const isStep1Valid =
    address.direccion.trim().length > 0 &&
    address.codigoPostal.trim().length > 0 &&
    address.provincia.length > 0 &&
    address.localidad.length > 0;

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

      setAppliedVoucher(voucher);
      setVoucherError(null);
    } catch (error) {
      setVoucherError(
        error instanceof Error ? error.message : "Cupón inválido o expirado"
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
        quantity: item.quantity,
        unitPrice: item.price,
      })),
    };

    setIsSubmitting(true);
    try {
      // Step 1: Create the order
      let order = await createOrder(orderData);
      console.log("[Checkout] Order created:", JSON.stringify(order));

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
        // We also clear the cart here because the order was successfully created
        await loadCart();
      } else {
        // Fallback if no payment URL is provided (e.g. order already confirmed or free)
        await loadCart();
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
      <StatusBar style="light" backgroundColor="#c2410c" />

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
            <Ionicons name="chevron-back" size={20} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {step === 1 ? "Dirección de entrega" : "Confirmar compra"}
          </Text>
        </View>
      </SafeAreaView>

      {/* Step Indicator - hidden on error/rejection */}
      {checkoutState === "form" && (
        <View style={styles.stepIndicator}>
          <StepDot number={1} currentStep={step} label="Dirección" />
          <StepLine completed={step > 1} />
          <StepDot number={2} currentStep={step} label="Comprar" />
        </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {step === 1 && (
          <View style={styles.formCard}>
            <Text style={styles.label}>Dirección *</Text>
            <TextInput
              style={styles.input}
              placeholder="Av. Corrientes 1234"
              placeholderTextColor="#78716c"
              value={address.direccion}
              onChangeText={(t) => setAddress({ ...address, direccion: t })}
            />

            <Text style={styles.label}>Código postal *</Text>
            <TextInput
              style={styles.input}
              placeholder="1043"
              placeholderTextColor="#78716c"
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
                color="#78716c"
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
                color="#78716c"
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
              placeholderTextColor="#78716c"
              value={address.pisoDepto}
              onChangeText={(t) => setAddress({ ...address, pisoDepto: t })}
            />

            <Text style={styles.label}>Indicaciones (opcional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Timbre, referencias, etc."
              placeholderTextColor="#78716c"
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
                ${totalPrice.toLocaleString("es-AR")}
              </Text>
            </View>

            {/* Address summary */}
            <Text style={styles.confirmSectionLabel}>Detalle de la entrega</Text>
            <View style={styles.confirmCard}>
              <View style={styles.confirmCardContent}>
                <View style={styles.confirmIconRow}>
                  <Ionicons name="location-outline" size={24} color="#c2410c" />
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
                  <Ionicons name="wallet-outline" size={24} color="#c2410c" />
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
                    <Ionicons name="ticket-outline" size={24} color="#2e7820" />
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
                    placeholderTextColor="#78716c"
                    value={voucherCode}
                    onChangeText={setVoucherCode}
                    editable={!isValidatingVoucher}
                    autoCapitalize="characters"
                  />
                  <TouchableOpacity
                    style={[
                      styles.voucherButton,
                      (!voucherCode.trim() || isValidatingVoucher) && styles.voucherButtonDisabled,
                    ]}
                    onPress={applyVoucher}
                    disabled={!voucherCode.trim() || isValidatingVoucher}
                  >
                    {isValidatingVoucher ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Ionicons name="checkmark" size={18} color="#ffffff" />
                    )}
                  </TouchableOpacity>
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
                  ${totalPrice.toLocaleString("es-AR")}
                </Text>
              </View>
              {appliedVoucher && (
                <View style={styles.confirmRow}>
                  <Text style={[styles.confirmLabel, styles.discountLabel]}>
                    Descuento ({appliedVoucher.discountPercentage}%)
                  </Text>
                  <Text style={[styles.confirmValue, styles.discountValue]}>
                    -${discountAmount.toLocaleString("es-AR")}
                  </Text>
                </View>
              )}
            </View>

            {/* Total + confirm */}
            <View style={styles.confirmTotalRow}>
              <Text style={styles.confirmTotalLabel}>Total</Text>
              <Text style={styles.confirmTotalValue}>
                ${finalPrice.toLocaleString("es-AR")}
              </Text>
            </View>

            <View style={styles.confirmDividerFull} />

            <TouchableOpacity
              style={[styles.confirmButton, isSubmitting && styles.continueButtonDisabled]}
              activeOpacity={0.8}
              onPress={handleConfirm}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.confirmButtonText}>Confirmar compra</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Payment rejected state */}
        {checkoutState === "payment_rejected" && (
          <View style={styles.errorContainer}>
            <Ionicons name="card-outline" size={120} color="#b91c1c" />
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
            <Ionicons name="close-circle-outline" size={162} color="#c2410c" />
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

const StepLine = ({ completed }: { completed: boolean }) => (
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
}: {
  number: number;
  currentStep: Step;
  label: string;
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
          <Ionicons name="checkmark" size={12} color="#ffffff" />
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fef3c7",
  },
  topSafeArea: {
    backgroundColor: "#c2410c",
  },
  header: {
    backgroundColor: "#c2410c",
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
    color: "#ffffff",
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
    backgroundColor: "#fef3c7",
  },
  stepDotContainer: {
    alignItems: "center",
    gap: 6,
  },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#f0f0f0",
    alignItems: "center",
    justifyContent: "center",
  },
  stepDotActive: {
    backgroundColor: "#c2410c",
  },
  stepDotCompleted: {
    backgroundColor: "#2e7820",
  },
  stepDotText: {
    color: "#78716c",
    fontSize: 12,
    fontWeight: "700",
  },
  stepDotTextActive: {
    color: "#ffffff",
  },
  stepLabel: {
    color: "#78716c",
    fontSize: 10,
    fontWeight: "500",
  },
  stepLabelActive: {
    color: "#c2410c",
    fontWeight: "700",
  },
  stepLabelCompleted: {
    color: "#2e7820",
    fontWeight: "600",
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: "#e7e5e4",
    marginHorizontal: 8,
    marginBottom: 18,
  },
  stepLineCompleted: {
    backgroundColor: "#2e7820",
  },
  // Form
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  formCard: {
    backgroundColor: "#fef3c7",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 10,
    marginHorizontal: 16,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    shadowColor: "#c2410c",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  label: {
    color: "#1c1917",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 7,
    marginTop: 14,
  },
  input: {
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 6,
    height: 45,
    paddingHorizontal: 16,
    fontSize: 14,
    color: "#1c1917",
  },
  textArea: {
    height: 80,
    paddingTop: 12,
  },
  selectInput: {
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#e7e5e4",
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
    color: "#1c1917",
  },
  selectPlaceholder: {
    color: "#78716c",
  },
  dropdown: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e7e5e4",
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
    borderBottomColor: "#f0f0f0",
  },
  dropdownItemActive: {
    backgroundColor: "#fef3c7",
  },
  dropdownItemText: {
    fontSize: 14,
    color: "#1c1917",
  },
  dropdownItemTextActive: {
    color: "#c2410c",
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
    backgroundColor: "#c2410c",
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
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  // Confirmation step
  confirmContainer: {
    paddingHorizontal: 16,
    gap: 12,
  },
  confirmTitle: {
    color: "#1c1917",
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
    color: "#78716c",
    fontSize: 13,
  },
  confirmValue: {
    color: "#1c1917",
    fontSize: 13,
  },
  confirmSectionLabel: {
    color: "#1c1917",
    fontSize: 11,
    fontWeight: "600",
    marginTop: 10,
  },
  confirmCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e7e5e4",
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
    color: "#1c1917",
    fontSize: 14,
    lineHeight: 20,
  },
  confirmDetailSmall: {
    color: "#1c1917",
    fontSize: 12,
    lineHeight: 17,
  },
  confirmDivider: {
    height: 1,
    backgroundColor: "#d9d9d9",
  },
  confirmDividerWarning: {
    backgroundColor: "#F59E0B",
  },
  confirmDividerFull: {
    height: 1,
    backgroundColor: "#e7e5e4",
  },
  modifyLink: {
    color: "#c2410c",
    fontSize: 10,
  },
  confirmTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 20,
  },
  confirmTotalLabel: {
    color: "#1c1917",
    fontSize: 16,
    fontWeight: "700",
  },
  confirmTotalValue: {
    color: "#1c1917",
    fontSize: 18,
    fontWeight: "700",
  },
  confirmButton: {
    backgroundColor: "#c2410c",
    borderRadius: 6,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmButtonText: {
    color: "#ffffff",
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
    color: "#c2410c",
    fontSize: 20,
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 26,
  },
  errorSubtext: {
    color: "#78716c",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 8,
    paddingHorizontal: 16,
  },
  errorSecondaryButton: {
    borderWidth: 1,
    borderColor: "#c2410c",
    borderRadius: 6,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "stretch",
    marginTop: 12,
    marginHorizontal: 16,
  },
  errorSecondaryButtonText: {
    color: "#c2410c",
    fontSize: 15,
    fontWeight: "600",
  },
  errorButton: {
    backgroundColor: "#c2410c",
    borderRadius: 6,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "stretch",
    marginTop: 80,
    marginHorizontal: 16,
  },
  errorButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  // Voucher styles
  voucherInputContainer: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e7e5e4",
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
    color: "#1c1917",
    paddingVertical: 8,
  },
  voucherButton: {
    backgroundColor: "#c2410c",
    width: 36,
    height: 36,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  voucherButtonDisabled: {
    opacity: 0.5,
  },
  voucherError: {
    color: "#b91c1c",
    fontSize: 12,
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  priceBreakdownContainer: {
    marginTop: 12,
    gap: 8,
  },
  discountLabel: {
    color: "#2e7820",
  },
  discountValue: {
    color: "#2e7820",
  },
});

