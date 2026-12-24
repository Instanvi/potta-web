/** A piece of text and where it stands on the page. The origin is the top left corner. */
export type Box = { text: string; x: number; y: number; w: number; h: number; page: number };

/** Text on one line of the page, from left to right. */
export type Row = { cells: Box[]; text: string; page: number };

export type ReadLine = {
  description: string;
  quantity: number;
  unitPrice: number;
  /** Percent. Missing when the document does not say. */
  taxRate?: number;
};

export type ReadParty = { name: string; email?: string; phone?: string; taxId?: string; address?: string };

/** What could be read. Everything is a suggestion for a person to check. */
export type ReadDocument = {
  supplier?: ReadParty;
  customer?: ReadParty;
  number?: string;
  /** YYYY-MM-DD */
  date?: string;
  dueDate?: string;
  currency?: 'XAF' | 'USD' | 'EUR';
  lines: ReadLine[];
  /** One line was made from the total, because the separate lines could not be read. */
  linesFromTotal?: boolean;
  subtotal?: number;
  tax?: number;
  total?: number;
  /** Everything that was read, row by row. */
  text: string;
};
