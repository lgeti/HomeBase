// Turning a scanned receipt into an expense, fridge and inventory items, and ticks on shopping lists
import { foodWords } from '../Fridge/recipes.js'

// Where a receipt line goes: 'fridge', 'pantry', 'inventory:<group id>', or 'skip'
export const FRIDGE = 'fridge'
export const PANTRY = 'pantry'
export const SKIP = 'skip'
const isFoodPlace = (destination) => destination === FRIDGE || destination === PANTRY
export const toInventory = (groupId) => `inventory:${groupId}`
export const inventoryGroupOf = (destination) => (destination?.startsWith('inventory:') ? destination.slice(10) : null)

// The household group the receipt reader suggested for a non-food line ("Bathroom"), matched by name
export const suggestedGroup = (item, groups) =>
  groups.find((group) => group.name.toLowerCase() === (item.inventoryGroup || '').toLowerCase()) || null

// Receipt lines for review: food goes where the reader says it is kept (fridge or pantry);
// everything else is offered for the inventory but not added
export const reviewItems = (items) =>
  items.map((item, index) => ({
    ...item,
    key: index,
    destination: item.isFood ? (item.foodStorage === PANTRY ? PANTRY : FRIDGE) : SKIP,
  }))

// Food for the fridge and the pantry, each with its place
export const fridgeItemsFrom = (items) =>
  items
    .filter((item) => isFoodPlace(item.destination) && item.name.trim())
    .map((item) => ({ name: item.name.trim(), quantity: item.quantity || '', location: item.destination }))

// Inventory items from the receipt, with its price and the purchase date
export const inventoryItemsFrom = (items, purchasedOn) =>
  items
    .filter((item) => inventoryGroupOf(item.destination) && item.name.trim())
    .map((item) => ({
      groupId: inventoryGroupOf(item.destination),
      name: item.name.trim(),
      quantity: item.quantity || '',
      price: item.price ?? '',
      purchasedOn: purchasedOn || '',
    }))

// Open items on shopping lists that were just bought: they share a word with a line on the receipt
export const boughtShoppingItems = (items, shoppingItems) => {
  const words = new Set(items.flatMap((item) => foodWords(item.name)))
  if (words.size === 0) return []
  return shoppingItems.filter((item) =>
    item.kind === 'buy' && item.status === 'open' && foodWords(item.name).some((word) => words.has(word)))
}

// Inventory items marked running low that this receipt restocks: they share a word with a line on it
export const restockedInventoryItems = (items, inventoryItems) => {
  const words = new Set(items.flatMap((item) => foodWords(item.name)))
  if (words.size === 0) return []
  return inventoryItems.filter((item) => item.isRunningLow && foodWords(item.name).some((word) => words.has(word)))
}

// The receipt's lines as they are kept with the expense: what was bought and where it was put
export const receiptLinesFrom = (items, inventoryGroups = []) =>
  items
    .filter((item) => item.name.trim())
    .map((item) => ({
      name: item.name.trim(),
      receiptText: item.receiptText || '',
      quantity: item.quantity || '',
      price: item.price ?? null,
      storedIn: item.destination === FRIDGE
        ? 'Fridge'
        : item.destination === PANTRY
          ? 'Pantry'
          : inventoryGroups.find((group) => group.id === inventoryGroupOf(item.destination))?.name || '',
    }))

// A saved receipt as plain text to share: "Mercator, 23 Dec" then one line per item
export const receiptAsText = (expense) =>
  [
    [expense.description, expense.date].filter(Boolean).join(', '),
    ...(expense.receiptItems || []).map((item) => `- ${item.name}${item.quantity ? ` × ${item.quantity}` : ''}`),
  ].filter(Boolean).join('\n')

// The expense form after a scan: only what the receipt actually told us is changed
export const formWithReceipt = (formData, receipt) => ({
  ...formData,
  amount: receipt.total ? String(receipt.total) : formData.amount,
  date: receipt.date || formData.date,
  description: receipt.shop || formData.description,
  categoryId: receipt.categoryId || formData.categoryId,
  tag: receipt.categoryId && receipt.categoryId !== formData.categoryId ? '' : formData.tag,
})
