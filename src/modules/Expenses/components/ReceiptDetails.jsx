import { useState } from 'react'
import Icon, { CategoryIcon } from '../../../components/Icon'
import { getCategoryById } from '../../../config/categories'
import { formatCurrency, formatShortDate, getMemberName } from '../../../core/utils/calculations'
import { receiptAsText } from '../receipt'

// What a scanned receipt bought, opened by tapping its expense. Read-only: "Edit expense" opens the form.
export default function ReceiptDetails({ expense, members, onEdit, onClose }) {
  const [copied, setCopied] = useState(false)
  const category = getCategoryById(expense.categoryId)
  const items = expense.receiptItems
  const meta = [
    formatShortDate(expense.date),
    `${getMemberName(members, expense.paidByMemberId)} paid`,
    expense.splitType === 'split' && 'Split',
  ].filter(Boolean).join(' · ')

  // Shares the list where the phone can (Messages, WhatsApp...), otherwise copies it
  const share = async () => {
    const text = receiptAsText(expense)
    try {
      if (navigator.share) {
        await navigator.share({ text })
        return
      }
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Closing the share sheet throws; nothing to do
    }
  }

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center gap-3">
        <CategoryIcon category={category} size={20} tile="h-11 w-11 rounded-xl" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-semibold text-hb-text">{expense.description || category?.name}</h2>
          <p className="truncate text-xs text-hb-text2">{meta}</p>
        </div>
        <p className="shrink-0 text-xl font-bold text-hb-text">{formatCurrency(expense.amount)}</p>
      </div>

      <section className="rounded-[14px] border border-hb-border bg-hb-surface2/60 p-3">
        <div className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-hb-text2">
          <Icon name="receipt" size={15} />
          {items.length === 1 ? '1 item on the receipt' : `${items.length} items on the receipt`}
        </div>
        <ul className="divide-y divide-hb-border">
          {items.map((item, index) => (
            <li key={index} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-hb-text">
                  {item.name}
                  {item.quantity && <span className="font-normal text-hb-text2"> × {item.quantity}</span>}
                </p>
                <p className="truncate text-[11px] text-hb-text3">
                  {[item.receiptText !== item.name && item.receiptText, item.storedIn].filter(Boolean).join(' · ')}
                </p>
              </div>
              {item.price !== null && item.price !== undefined && (
                <p className="shrink-0 text-sm text-hb-text">{formatCurrency(item.price)}</p>
              )}
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={share}
          className="flex items-center justify-center gap-2 rounded-xl border border-hb-input bg-hb-field py-2.5 text-sm font-semibold text-hb-text"
        >
          <Icon name="upload" size={16} />
          {copied ? 'Copied' : 'Share list'}
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="rounded-xl bg-hb-primary py-2.5 text-sm font-semibold text-hb-on-primary"
        >
          Edit expense
        </button>
      </div>
      <button type="button" onClick={onClose} className="py-1 text-sm font-semibold text-hb-text2">
        Close
      </button>
    </div>
  )
}
