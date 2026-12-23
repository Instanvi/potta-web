'use client';
import { useContext, useState } from 'react';
import { ContextData } from '@potta/components/providers/DataProvider';
import { cn } from '@/lib/utils';
import { tabClass } from '@/lib/tab-styles';
import SaleInvoiceTable from './component/saleInvoiceTable';
import SaleInvoiceCard from './component/saleInvoiceCard';
import RootLayout from '../layout';
import HeldOrders from './component/footer';

type Pane = 'products' | 'cart';

const POS = () => {
  /** Phones show one pane at a time. Both stay mounted, so the search and the cart are kept. */
  const [pane, setPane] = useState<Pane>('products');
  const cart = useContext(ContextData)?.data;
  const inCart = Array.isArray(cart) ? cart.length : 0;

  return (
    <RootLayout>
      <div className="flex h-full min-h-0 flex-col overflow-hidden">
        <div role="tablist" aria-label="Register" className="flex shrink-0 bg-brand-subtle md:hidden">
          {(['products', 'cart'] as const).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={pane === id}
              onClick={() => setPane(id)}
              className={cn(tabClass(pane === id), 'h-11 flex-1 justify-center')}
            >
              {id === 'products' ? 'Products' : `Cart (${inCart})`}
            </button>
          ))}
        </div>
        <div className="flex min-h-0 w-full flex-1 gap-0 p-2.5 pb-0">
          <div className={cn('min-h-0 w-full md:block md:w-[57%]', pane !== 'products' && 'hidden')}>
            <SaleInvoiceCard />
          </div>
          <div className={cn('min-h-0 w-full md:block md:w-[43%]', pane !== 'cart' && 'hidden')}>
            <SaleInvoiceTable />
          </div>
        </div>
        <div className="z-30 h-[72px] w-full shrink-0 bg-[#1E5B13] md:h-[100px]">
          <HeldOrders />
        </div>
      </div>
    </RootLayout>
  );
};
export default POS;
