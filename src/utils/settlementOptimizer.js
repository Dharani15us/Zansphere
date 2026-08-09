/**
 * Settlement Optimizer - Minimum Cash Flow Algorithm
 * Simplifies group debts into a minimal set of transactions.
 */
function calculateOptimizedSettlement(memberBalances) {
  // memberBalances: Array of { memberId, name, netBalance }
  const creditors = [];
  const debtors = [];

  for (const mb of memberBalances) {
    const rounded = Math.round(mb.netBalance * 100) / 100;
    if (rounded > 0) {
      creditors.push({ memberId: mb.memberId, name: mb.name, amount: rounded });
    } else if (rounded < 0) {
      debtors.push({ memberId: mb.memberId, name: mb.name, amount: -rounded });
    }
  }

  // Sort descending by amount
  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const settlements = [];
  let i = 0; // debtor index
  let j = 0; // creditor index

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];

    const amount = Math.min(debtor.amount, creditor.amount);
    const roundedAmount = Math.round(amount * 100) / 100;

    if (roundedAmount > 0) {
      settlements.push({
        fromMemberId: debtor.memberId,
        fromName: debtor.name,
        toMemberId: creditor.memberId,
        toName: creditor.name,
        amount: roundedAmount
      });
    }

    debtor.amount = Math.round((debtor.amount - amount) * 100) / 100;
    creditor.amount = Math.round((creditor.amount - amount) * 100) / 100;

    if (debtor.amount === 0) i++;
    if (creditor.amount === 0) j++;
  }

  return settlements;
}

module.exports = {
  calculateOptimizedSettlement
};
