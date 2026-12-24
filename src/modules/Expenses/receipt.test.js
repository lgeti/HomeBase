import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  boughtShoppingItems,
  formWithReceipt,
  fridgeItemsFrom,
  inventoryGroupOf,
  inventoryItemsFrom,
  PANTRY,
  receiptAsText,
  receiptLinesFrom,
  restockedInventoryItems,
  reviewItems,
  SKIP,
  suggestedGroup,
  toInventory,
} from './receipt.js'

const scanned = [
  { receiptText: 'MLEKO 1L 3.2%', name: 'Milk 1 L', quantity: null, price: 1.19, isFood: true, inventoryGroup: 'Other' },
  { receiptText: 'JAJCA M 10/1', name: 'Eggs', quantity: '10', price: 2.89, isFood: true, inventoryGroup: 'Other', foodStorage: 'pantry' },
  { receiptText: 'WC PAPIR 8/1', name: 'Toilet paper', quantity: '8', price: 3.99, isFood: false, inventoryGroup: 'Bathroom' },
]
const groups = [{ id: 'g-app', name: 'Appliances' }, { id: 'g-bath', name: 'Bathroom' }, { id: 'g-clean', name: 'Cleaning' }]

describe('reviewItems', () => {
  it('sends food where it is kept and leaves the rest out until chosen', () => {
    assert.deepEqual(reviewItems(scanned).map((item) => [item.key, item.destination]), [[0, 'fridge'], [1, PANTRY], [2, SKIP]])
  })
})

describe('suggestedGroup', () => {
  it("matches the reader's suggestion to the household's group by name", () => {
    assert.equal(suggestedGroup(scanned[2], groups).id, 'g-bath')
    assert.equal(suggestedGroup(scanned[0], groups), null)
  })
})

describe('fridgeItemsFrom and inventoryItemsFrom', () => {
  it('split the lines by where they go', () => {
    const items = reviewItems(scanned)
    items[0].destination = SKIP
    items[2].destination = toInventory('g-bath')
    assert.deepEqual(fridgeItemsFrom(items), [{ name: 'Eggs', quantity: '10', location: PANTRY }])
    assert.deepEqual(inventoryItemsFrom(items, '2026-10-11'), [
      { groupId: 'g-bath', name: 'Toilet paper', quantity: '8', price: 3.99, purchasedOn: '2026-10-11' },
    ])
    assert.equal(inventoryGroupOf('fridge'), null)
  })
})

describe('boughtShoppingItems', () => {
  const shopping = [
    { id: 's1', name: 'Milk', kind: 'buy', status: 'open' },
    { id: 's2', name: 'toilet paper', kind: 'buy', status: 'open' },
    { id: 's3', name: 'Bread', kind: 'buy', status: 'open' },
    { id: 's4', name: 'Milk', kind: 'buy', status: 'bought' },
    { id: 's5', name: 'Old milk jug', kind: 'sell', status: 'listed' },
  ]

  it('finds open items to buy that match anything on the receipt', () => {
    assert.deepEqual(boughtShoppingItems(reviewItems(scanned), shopping).map((item) => item.id), ['s1', 's2'])
  })
})

describe('restockedInventoryItems', () => {
  it('finds running-low inventory items that the receipt bought', () => {
    const inventory = [
      { id: 'i1', name: 'Toilet paper', isRunningLow: true },
      { id: 'i2', name: 'Toilet cleaner', isRunningLow: false },
      { id: 'i3', name: 'Dish soap', isRunningLow: true },
    ]
    assert.deepEqual(restockedInventoryItems(reviewItems(scanned), inventory).map((item) => item.id), ['i1'])
  })
})

describe('formWithReceipt', () => {
  const form = { amount: '', categoryId: 'car', tag: 'Fuel', description: '', date: '2026-10-12', paidByMemberId: 'm1' }

  it('fills in what the receipt says', () => {
    assert.deepEqual(formWithReceipt(form, { total: 10.56, date: '2026-10-11', shop: 'Mercator', categoryId: 'groceries' }), {
      ...form, amount: '10.56', date: '2026-10-11', description: 'Mercator', categoryId: 'groceries', tag: '',
    })
  })

  it('keeps the form where the receipt was unreadable', () => {
    assert.deepEqual(formWithReceipt(form, { total: null, date: null, shop: null, categoryId: 'car' }), form)
  })
})

describe('receiptLinesFrom', () => {
  it('keeps each named line with where it was put', () => {
    const groups = [{ id: 'g1', name: 'Bathroom' }]
    const lines = receiptLinesFrom([
      { receiptText: 'MLEKO 1L', name: ' Milk 1 L ', quantity: null, price: 1.19, destination: 'fridge' },
      { receiptText: 'TESTENINE', name: 'Pasta', quantity: '2', price: 1.5, destination: PANTRY },
      { receiptText: 'WC PAPIR', name: 'Toilet paper', quantity: '8', price: 3.99, destination: toInventory('g1') },
      { receiptText: 'VRECKA', name: 'Bag', quantity: null, price: null, destination: SKIP },
      { receiptText: 'X', name: '  ', quantity: null, price: 1, destination: SKIP },
    ], groups)
    assert.deepEqual(lines, [
      { name: 'Milk 1 L', receiptText: 'MLEKO 1L', quantity: '', price: 1.19, storedIn: 'Fridge' },
      { name: 'Pasta', receiptText: 'TESTENINE', quantity: '2', price: 1.5, storedIn: 'Pantry' },
      { name: 'Toilet paper', receiptText: 'WC PAPIR', quantity: '8', price: 3.99, storedIn: 'Bathroom' },
      { name: 'Bag', receiptText: 'VRECKA', quantity: '', price: null, storedIn: '' },
    ])
  })
})

describe('receiptAsText', () => {
  it('lists the shop, the date and each item', () => {
    const text = receiptAsText({
      description: 'Mercator',
      date: '2026-12-23',
      receiptItems: [{ name: 'Milk 1 L', quantity: null }, { name: 'Eggs', quantity: '10' }],
    })
    assert.equal(text, 'Mercator, 2026-12-23\n- Milk 1 L\n- Eggs × 10')
  })
})
