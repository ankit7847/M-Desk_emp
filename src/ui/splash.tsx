import { Image, Text, View } from "react-native";
import { colors, fonts } from "@/ui/theme";

/** Common splash (design A-01): green screen, white logo tile, M-DESK EMPLOYEE, farm line art at the bottom. */
export function Splash() {
  return (
    <View style={{ flex: 1, backgroundColor: "#2A5B40", alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: 104, height: 104, borderRadius: 26, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 8 }}>
        <Image source={require("../../assets/logo.png")} style={{ width: 78, height: 78 }} resizeMode="contain" />
      </View>
      <Text style={{ fontFamily: fonts.bold, fontSize: 32, color: "#fff", letterSpacing: 1, marginTop: 22 }}>M-DESK</Text>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 10, color: "#B9D6C4", letterSpacing: 3.2, marginTop: 8 }}>EMPLOYEE</Text>
      <Image source={require("../../assets/farm-lines.png")} resizeMode="cover" style={{ position: "absolute", left: 0, right: 0, bottom: 0, width: "100%", height: 230, opacity: 0.16 }} />
      <View style={{ position: "absolute", bottom: 56, alignItems: "center", gap: 10 }}>
        <View style={{ flexDirection: "row", gap: 6 }}>
          {[1, 0.55, 0.3].map((o, i) => <View key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#fff", opacity: o }} />)}
        </View>
        <Text style={{ fontFamily: fonts.regular, fontSize: 10, color: "#B9D6C4" }}>Manikstu Agro Private Limited · v1.0.0</Text>
      </View>
    </View>
  );
}
