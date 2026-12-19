import { redirect } from 'next/navigation';

export default function AccountPayablesPaymentsRedirect() {
  redirect('/account_payables/bills');
}
