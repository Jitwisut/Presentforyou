import { ErrorPanel, PageTitle } from "@/components/admin/ui";
import PaymentSettings from "@/components/admin/PaymentSettings";
import { requireAdmin } from "@/lib/adminAuth";
import { loadPayments } from "@/lib/adminData";
import { maskNumber } from "@/lib/adminLabels";
import { livePaymentConfig } from "@/lib/payments";

export default async function Page() {
  const admin = await requireAdmin({ page: true });
  const [r, config] = await Promise.all([loadPayments(), livePaymentConfig()]);
  const canEdit = admin.role === "owner";
  return (
    <>
      <PageTitle title="บัญชีรับเงิน" sub="PromptPay, Slip2Go และสวิตช์เปิดรับชำระเงิน" />
      {r.ok ? (
        <PaymentSettings
          canEdit={canEdit} enabled={r.data.enabled} envFlag={process.env.ASK_PAYMENTS_ENABLED === "true"} ready={!!config} env={r.data.env}
          // viewers never receive the full number in the page payload
          accounts={r.data.accounts.map((a) => ({ ...a, number: canEdit ? a.number : maskNumber(a.number) }))}
        />
      ) : <ErrorPanel message={r.error} />}
    </>
  );
}
