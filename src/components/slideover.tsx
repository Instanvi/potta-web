'use client';
import { ReactNode, useState, FC, useEffect } from 'react';
import { X } from '@phosphor-icons/react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import Button from './button';

interface Tab {
  id: string;
  label: string;
  content: ReactNode;
}

interface props {
  children: ReactNode;
  edit: boolean;
  buttonText?: string;
  title: string;
  onOpen?: () => void;
  open?: boolean; // Made optional
  setOpen?: (value: boolean) => void; // Made optional
  closeButton?: boolean;
  noPanelScroll?: boolean;
  /** Full-viewport panel, for editors that sit beside a preview. */
  wide?: boolean;
  sliderClass?: string;
  sliderContentClass?: string;
  tabs?: Tab[];
  defaultTab?: string;
}

const Slider: FC<props> = ({
  children,
  edit,
  buttonText,
  title,
  onOpen,
  open: externalOpen,
  setOpen: externalSetOpen,
  closeButton,
  sliderClass,
  noPanelScroll,
  wide,
  sliderContentClass,
  tabs,
  defaultTab,
}) => {
  // Internal state for when open/setOpen aren't provided
  const [internalOpen, setInternalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(
    defaultTab || (tabs && tabs.length > 0 ? tabs[0].id : '')
  );

  // Determine if we're in controlled or uncontrolled mode
  const isControlled =
    externalOpen !== undefined && externalSetOpen !== undefined;

  // Use either the external or internal state
  const open = isControlled ? externalOpen : internalOpen;
  const setOpen = isControlled ? externalSetOpen : setInternalOpen;

  useEffect(() => {
    if (open && onOpen) {
      onOpen(); // Call the onOpen callback when slider opens
    }
  }, [open, onOpen]);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setOpen(!open);
  };

  return (
    <div className="">
      <div>
        {buttonText == 'card' && (
          <Button
            text={'New Card'}
            onClick={handleToggle}
            type={'button'}
            icon={<i className="ri-file-add-line"></i>}
          />
        )}
        {buttonText == 'ussd' && (
          <Button
            text={'New USSD'}
            onClick={handleToggle}
            type={'button'}
            icon={<i className="ri-file-add-line"></i>}
          />
        )}
        {buttonText == 'agent' && (
          <Button
            text={'New Agent'}
            onClick={handleToggle}
            type={'button'}
            icon={<i className="ri-file-add-line"></i>}
          />
        )}
        {buttonText == 'page' && (
          <Button
            text={'New Page'}
            onClick={handleToggle}
            type={'button'}
            icon={<i className="ri-file-add-line"></i>}
          />
        )}
        {buttonText == 'benefits' && (
          <Button
            text={'New Benefits'}
            onClick={handleToggle}
            type={'button'}
            icon={<i className="ri-file-add-line"></i>}
          />
        )}
        {buttonText == 'New Sales Receipt' && (
          <Button
            text={'New Sales Receipt'}
            onClick={handleToggle}
            type={'button'}
            icon={<i className="ri-file-add-line"></i>}
          />
        )}
        {buttonText == 'New Schedules' && (
          <Button
            text={'New Policy'}
            onClick={handleToggle}
            type={'button'}
            icon={<i className="ri-file-add-line"></i>}
          />
        )}
        {buttonText == 'vendor' && (
          <Button
            text={'Create New Vendor'}
            onClick={handleToggle}
            type={'button'}
            icon={<i className="ri-file-add-line"></i>}
          />
        )}
        {buttonText == 'journal' && (
          <Button
            text={'New Journal Entry'}
            onClick={handleToggle}
            type={'button'}
            icon={<i className="ri-file-add-line"></i>}
          />
        )}
        {buttonText == 'assets' && (
          <Button
            text={'Create Asset'}
            onClick={handleToggle}
            type={'button'}
            icon={<i className="ri-file-add-line"></i>}
          />
        )}
        {buttonText == 'deductions' && (
          <Button
            text={'New Deduction'}
            onClick={handleToggle}
            type={'button'}
            icon={<i className="ri-file-add-line"></i>}
          />
        )}
        {buttonText == 'payslips' && (
          <Button
            text={'Create Payslip'}
            onClick={handleToggle}
            type={'button'}
            icon={<i className="ri-file-add-line"></i>}
          />
        )}
        {buttonText == 'spend-program' && (
          <Button
            text={'New Spend Program'}
            onClick={handleToggle}
            type={'button'}
            icon={<i className="ri-file-add-line"></i>}
          />
        )}
      </div>
      {/* Opens from the right at half the screen (full width on phones). */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          showClose={false}
          aria-describedby={undefined}
          // `transform` keeps the forms' fixed button bars inside the panel.
          className={cn('transform gap-0 p-0', !noPanelScroll && 'overflow-hidden')}
          style={wide ? { width: '100%', maxWidth: '100%' } : undefined}
        >
          <div className={cn('flex h-full flex-col bg-white', !noPanelScroll && 'overflow-y-auto', sliderClass)}>
            <div
              className={cn(
                'flex w-full shrink-0 items-center justify-between border-b border-black/10 px-4 sm:px-6',
                tabs ? 'py-3' : 'py-5',
              )}
            >
              <div className="flex min-w-0 flex-1 items-end gap-8">
                <SheetTitle className="text-base sm:text-lg">{title}</SheetTitle>
                {tabs && tabs.length > 0 && (
                  <div className="flex w-fit">
                    {tabs.map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                          'flex cursor-pointer items-center px-4 text-muted-foreground',
                          activeTab === tab.id && 'border-b-2 border-primary font-medium text-primary',
                        )}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {!closeButton && (
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close panel"
                  className="-mr-2 ml-3 flex size-10 shrink-0 items-center justify-center rounded-[2px] text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <X size={20} />
                </button>
              )}
            </div>
            <div
              className={cn(
                'custom-scrollbar flex flex-1 bg-white',
                wide ? 'min-h-0 overflow-hidden p-0' : 'justify-center overflow-y-auto px-4 py-5 sm:px-6',
                sliderContentClass,
              )}
            >
              {tabs && tabs.length > 0
                ? tabs.find((tab) => tab.id === activeTab)?.content || children
                : children}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default Slider;
