import { apiRequest } from './client'

const mapExpense = (expense) => {
  return {
    id: expense.expense_id,
    categoryId: expense.category_id,
    amount: Number(expense.amount),
    tag: expense.tag || undefined,
    description: expense.description || undefined,
    date: expense.expense_date,
    paidByMemberId: expense.paid_by_member_id,
    splitType: expense.split_type,
    isRecurring: expense.is_recurring,
    recurringFrequency: expense.recurring_frequency || undefined,
    nextDueDate: expense.next_due_date || undefined,
    isAutoAdded: Boolean(expense.recurring_source_id),
    // The lines of the scanned receipt it was added from; empty when it was typed in
    receiptItems: Array.isArray(expense.receipt_items) ? expense.receipt_items : [],
  }
}

export const createHousehold = (name, ownerName, members = []) =>
  apiRequest('/api/households', {
    method: 'POST',
    body: JSON.stringify({ name, ownerName, members }),
  })

export const fetchMyHousehold = () => apiRequest('/api/households/me')

// Pass memberId to invite an existing pending member, or displayName to add someone new
export const createInvitation = (householdId, { memberId, displayName }) =>
  apiRequest(`/api/households/${householdId}/invitations`, {
    method: 'POST',
    body: JSON.stringify({ memberId, displayName }),
  })

export const updateMyDisplayName = (householdId, displayName) =>
  apiRequest(`/api/households/${householdId}/members/me`, {
    method: 'PATCH',
    body: JSON.stringify({ displayName }),
  })

export const removeMember = (householdId, memberId) =>
  apiRequest(`/api/households/${householdId}/members/${memberId}`, { method: 'DELETE' })

export const acceptInvitation = (token) =>
  apiRequest(`/api/invitations/${encodeURIComponent(token)}/accept`, { method: 'POST' })

export const fetchExpenses = async (householdId) => {
  const expenses = await apiRequest(`/api/households/${householdId}/expenses`)
  return expenses.map(mapExpense)
}

export const createExpense = async (householdId, expense) => {
  const createdExpense = await apiRequest(`/api/households/${householdId}/expenses`, {
    method: 'POST',
    body: JSON.stringify(expense),
  })
  return mapExpense(createdExpense)
}

// Sends the full expense: the API validates it the same way as a new one
export const updateExpense = async (householdId, expenseId, expense) => {
  const updatedExpense = await apiRequest(`/api/households/${householdId}/expenses/${expenseId}`, {
    method: 'PATCH',
    body: JSON.stringify(expense),
  })
  return mapExpense(updatedExpense)
}

export const deleteExpense = (householdId, expenseId) =>
  apiRequest(`/api/households/${householdId}/expenses/${expenseId}`, {
    method: 'DELETE',
  })
