import { Card, Button, Screen, Txt } from "@/ui";
import { useSession } from "@/auth/session";

// A-07: signed in, but the account is not linked to an employee record (e.g. an admin-only account).
export default function NoEmployee() {
  const { signOut, lastSession, lastMe } = useSession();
  return (
    <Screen>
      <Card>
        <Txt bold size={18}>No employee profile yet</Txt>
        <Txt muted>Your account isn't linked to an employee record, so attendance, leave and payslips can't be shown. HR links it when your onboarding is done.</Txt>
        <Txt size={11} muted>{`debug session: ${JSON.stringify(lastSession)?.slice(0, 250)}\ndebug me: ${JSON.stringify(lastMe)?.slice(0, 250)}`}</Txt>
        <Button title="Sign out" variant="outline" onPress={signOut} />
      </Card>
    </Screen>
  );
}
