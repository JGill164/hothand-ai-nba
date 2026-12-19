import type { Order } from '../rankings.ts';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';

type Props<K extends string> = {
  field: K;
  label: string;
  order: Order<K>;
  onSort: (key: K) => void;
  title?: string;
};
export function SortHeader<K extends string>({ field, label, order, onSort, title }: Props<K>) {
  const selected = field === order.key;
  const Icon = selected ? (order.ascending ? ArrowUp : ArrowDown) : ChevronsUpDown;
  const direction = selected ? (order.ascending ? 'ascending' : 'descending') : undefined;
  return (
    <th scope="col" aria-sort={direction} title={title}>
      <button onClick={() => onSort(field)} className="sort-key">
        {label} <Icon size={13} aria-hidden />
      </button>
    </th>
  );
}
