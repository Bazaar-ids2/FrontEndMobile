import { View, Text, StyleSheet } from "react-native";

export default function SalesTab() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Ventas</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fef3c7",
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    color: "#78716c",
    fontSize: 16,
  },
});
