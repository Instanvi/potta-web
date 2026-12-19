import { redirect } from 'next/navigation';

export default function AccountPayablesRedirect() {
  redirect('/account_payables/transactions');
}
