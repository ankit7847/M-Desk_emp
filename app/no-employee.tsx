import { Card, Button, Screen, Txt } from "@/ui";
import { useSession } from "@/auth/session";

// A-07: signed in, but the account is not linked to an employee record (e.g. an admin-only account).
export default function NoEmployee() {
  const { signOut } = useSession();
  return (
    <Screen>
      <Card>
        <Txt bold size={18}>No employee profile yet</Txt>
        <Txt muted>Your account isn't linked to an employee record, so attendance, leave and payslips can't be shown. HR links it when your onboarding is done.</Txt>
        <Button title="Sign out" variant="outline" onPress={signOut} />
      </Card>
    </Screen>
  );
}
