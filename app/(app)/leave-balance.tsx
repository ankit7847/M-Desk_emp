import { Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Screen, Txt } from "@/ui";
import { colors, fonts, radius } from "@/ui/theme";

const BLUE = "#3E6FD1";
const num = (v: string | string[] | undefined) => {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isFinite(n) ? n : 0;
};

// The company leave year runs 1 Sep – 31 Aug. Show the current one as DD/MM/YYYY.
function leaveYear() {
  const now = new Date();
  const startY = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  return `01/09/${startY} - 31/08/${startY + 1}`;
}

function BalRow({ label, value, last }: { label: string; value: number; last?: boolean }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 16, paddingHorizontal: 16, borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.border }}>
      <Txt size={15}>{label}</Txt>
      <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: BLUE }}>{value.toFixed(2)}</Text>
    </View>
  );
}

function SumRow({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10, paddingHorizontal: 16 }}>
      <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: colors.text }}>{label}</Text>
      <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: BLUE }}>{value.toFixed(2)}</Text>
    </View>
  );
}

// Leave balance breakdown for one leave type, opened by tapping a card on the Leave Summary.
export default function LeaveBalanceDetail() {
  const p = useLocalSearchParams<{ label?: string; eligible?: string; taken?: string; balance?: string; broughtForward?: string; creditInLieu?: string; earned?: string; advance?: string }>();
  const label = (Array.isArray(p.label) ? p.label[0] : p.label) || "Leave";
  const entitlement = num(p.eligible);
  const broughtForward = num(p.broughtForward);
  const creditInLieu = num(p.creditInLieu);
  const earned = num(p.earned);
  const advance = num(p.advance);
  const taken = num(p.taken);
  const total = entitlement + broughtForward + creditInLieu + earned;
  const balance = p.balance != null ? num(p.balance) : total - advance - taken;

  return (
    <Screen>
      <View style={{ gap: 2 }}>
        <Txt bold size={22}>{label}</Txt>
        <Txt size={14} muted>{leaveYear()}</Txt>
      </View>

      <View style={{ backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
        <BalRow label="Entitlement" value={entitlement} />
        <BalRow label="Brought Forward" value={broughtForward} />
        <BalRow label="Credit-in-Lieu" value={creditInLieu} />
        <BalRow label="Earned Leave" value={earned} last />
      </View>

      <SumRow label="Total" value={total} />

      <View style={{ backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
        <BalRow label="Advance Leave" value={advance} />
        <BalRow label="Taken Leave" value={taken} last />
      </View>

      <SumRow label="Balance" value={balance} />
    </Screen>
  );
}
