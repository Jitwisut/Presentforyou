import { PageTitle } from "@/components/admin/ui";
import PaymentSettings from "@/components/admin/PaymentSettings";

export default function Page() {
  return (<><PageTitle title="บัญชีรับเงิน" sub="PromptPay, Slip2Go และโหมดฟรีช่วงโปรโมต" /><PaymentSettings /></>);
}
