// Sample household data and the category catalogue.
// The sample is a working household budget the visitor can edit, delete and
// replace; every figure here feeds the same calculations as typed entries.

export const EXPENSE_CATEGORIES = [
  { name: 'Housing', bucket: 'needs', color: '#17695c' },
  { name: 'Groceries', bucket: 'needs', color: '#4c9a6c' },
  { name: 'Utilities', bucket: 'needs', color: '#2e7fa8' },
  { name: 'Transport', bucket: 'needs', color: '#5b7fb8' },
  { name: 'Health', bucket: 'needs', color: '#7a6fb0' },
  { name: 'Kids & School', bucket: 'needs', color: '#a86ba0' },
  { name: 'Dining Out', bucket: 'wants', color: '#e8a13a' },
  { name: 'Fun & Leisure', bucket: 'wants', color: '#e07b39' },
  { name: 'Subscriptions', bucket: 'wants', color: '#c95f4b' },
  { name: 'Shopping', bucket: 'wants', color: '#b84a6e' },
  { name: 'Giving', bucket: 'wants', color: '#8a7a3a' },
  { name: 'Savings', bucket: 'savings', color: '#1f8a70' },
];

export const INCOME_CATEGORIES = ['Salary', 'Side income', 'Other income'];

export const BUCKETS = {
  needs: { label: 'Needs', target: 50, color: '#17695c', blurb: 'Rent, food, bills, transport, health — the costs of keeping the household running.' },
  wants: { label: 'Wants', target: 30, color: '#e8a13a', blurb: 'Eating out, fun, subscriptions and shopping — the good life, chosen on purpose.' },
  savings: { label: 'Savings', target: 20, color: '#1f8a70', blurb: 'Money moved to goals and reserves before the month spends it for you.' },
};

export function categoryColor(name) {
  const found = EXPENSE_CATEGORIES.find((c) => c.name === name);
  return found ? found.color : '#8a8a7a';
}

export function categoryBucket(name) {
  const found = EXPENSE_CATEGORIES.find((c) => c.name === name);
  return found ? found.bucket : 'wants';
}

let seq = 0;
function tx(date, type, category, label, amount, member) {
  seq += 1;
  return { id: 'tx-' + seq, date, type, category, label, amount, member: member || 'Alex' };
}

function monthEntries(month, rows) {
  return rows.map(([day, type, category, label, amount, member]) =>
    tx(month + '-' + String(day).padStart(2, '0'), type, category, label, amount, member));
}

function summaryMonth(month, sideIncome, spend) {
  const rows = [
    [1, 'income', 'Salary', 'Salary — Alex', 4950, 'Alex'],
    [15, 'income', 'Salary', 'Salary — Jordan (part-time)', 1450, 'Jordan'],
    [20, 'income', 'Side income', 'Weekend repair work', sideIncome, 'Alex'],
  ];
  const labels = {
    Housing: 'Rent', Groceries: 'Groceries — monthly shops', Utilities: 'Electric, water & internet',
    Transport: 'Fuel & bus passes', Health: 'Pharmacy & appointments', 'Kids & School': 'School meals & clubs',
    'Dining Out': 'Meals out', 'Fun & Leisure': 'Days out & hobbies', Subscriptions: 'Music, streaming & gym',
    Shopping: 'Household shopping', Giving: 'Food bank donation', Savings: 'Moved to savings',
  };
  const days = { Housing: 1, Groceries: 14, Utilities: 18, Transport: 9, Health: 11, 'Kids & School': 6, 'Dining Out': 16, 'Fun & Leisure': 21, Subscriptions: 5, Shopping: 19, Giving: 7, Savings: 2 };
  for (const [category, amount] of Object.entries(spend)) {
    rows.push([days[category] || 10, 'expense', category, labels[category] || category, amount, 'Alex']);
  }
  return monthEntries(month, rows);
}

export function sampleState() {
  seq = 0;
  const transactions = [
    ...summaryMonth('2026-06', 180, { Housing: 1850, Groceries: 612, Utilities: 232, Transport: 301, Health: 96, 'Kids & School': 180, 'Dining Out': 264, 'Fun & Leisure': 188, Subscriptions: 77, Shopping: 298, Giving: 40, Savings: 900 }),
    ...summaryMonth('2026-07', 260, { Housing: 1850, Groceries: 655, Utilities: 219, Transport: 342, Health: 54, 'Kids & School': 142, 'Dining Out': 371, 'Fun & Leisure': 326, Subscriptions: 77, Shopping: 264, Giving: 40, Savings: 850 }),
    ...summaryMonth('2026-08', 140, { Housing: 1850, Groceries: 628, Utilities: 224, Transport: 389, Health: 88, 'Kids & School': 264, 'Dining Out': 342, 'Fun & Leisure': 402, Subscriptions: 89, Shopping: 318, Giving: 50, Savings: 800 }),
    ...summaryMonth('2026-09', 300, { Housing: 1850, Groceries: 601, Utilities: 238, Transport: 287, Health: 121, 'Kids & School': 231, 'Dining Out': 296, 'Fun & Leisure': 164, Subscriptions: 89, Shopping: 276, Giving: 50, Savings: 950 }),
    ...monthEntries('2026-10', [
      [1, 'income', 'Salary', 'Salary — Alex', 4950, 'Alex'],
      [15, 'income', 'Salary', 'Salary — Jordan (part-time)', 1450, 'Jordan'],
      [19, 'income', 'Side income', 'Sold the spare bike', 210, 'Jordan'],
      [1, 'expense', 'Housing', 'Rent', 1850, 'Alex'],
      [3, 'expense', 'Groceries', 'Weekly shop — market', 152, 'Jordan'],
      [10, 'expense', 'Groceries', 'Weekly shop — supermarket', 146, 'Alex'],
      [17, 'expense', 'Groceries', 'Weekly shop — market', 158, 'Jordan'],
      [24, 'expense', 'Groceries', 'Weekly shop — supermarket', 142, 'Alex'],
      [18, 'expense', 'Utilities', 'Electric bill', 124, 'Alex'],
      [22, 'expense', 'Utilities', 'Internet', 79, 'Alex'],
      [12, 'expense', 'Utilities', 'Water', 48, 'Alex'],
      [4, 'expense', 'Transport', 'Fuel', 92, 'Alex'],
      [2, 'expense', 'Transport', 'Bus passes', 74, 'Jordan'],
      [20, 'expense', 'Transport', 'Fuel', 108, 'Alex'],
      [9, 'expense', 'Health', 'Pharmacy', 68, 'Jordan'],
      [6, 'expense', 'Kids & School', 'School meals', 82, 'Jordan'],
      [14, 'expense', 'Kids & School', 'Football club fees', 64, 'Alex'],
      [21, 'expense', 'Kids & School', 'Stationery & books', 50, 'Jordan'],
      [8, 'expense', 'Dining Out', 'Pizza night', 58, 'Alex'],
      [15, 'expense', 'Dining Out', 'Lunch with friends', 74, 'Jordan'],
      [25, 'expense', 'Dining Out', 'Anniversary dinner', 156, 'Alex'],
      [12, 'expense', 'Fun & Leisure', 'Cinema tickets', 44, 'Jordan'],
      [26, 'expense', 'Fun & Leisure', 'Museum day', 86, 'Alex'],
      [28, 'expense', 'Fun & Leisure', 'Board game', 80, 'Jordan'],
      [5, 'expense', 'Subscriptions', 'Music, streaming & gym', 89, 'Alex'],
      [11, 'expense', 'Shopping', 'New kettle', 64, 'Jordan'],
      [19, 'expense', 'Shopping', 'Clothes for the kids', 178, 'Jordan'],
      [27, 'expense', 'Shopping', 'Garden tools', 100, 'Alex'],
      [7, 'expense', 'Giving', 'Food bank donation', 50, 'Alex'],
      [2, 'expense', 'Savings', 'Emergency fund', 500, 'Alex'],
      [2, 'expense', 'Savings', 'Holiday fund', 200, 'Alex'],
      [28, 'expense', 'Savings', 'General savings', 300, 'Alex'],
    ]),
    ...monthEntries('2026-11', [
      [1, 'income', 'Salary', 'Salary — Alex', 4950, 'Alex'],
      [15, 'income', 'Salary', 'Salary — Jordan (part-time)', 1450, 'Jordan'],
      [20, 'income', 'Side income', 'Weekend repair work', 240, 'Alex'],
      [1, 'expense', 'Housing', 'Rent', 1850, 'Alex'],
      [3, 'expense', 'Groceries', 'Weekly shop — market', 168, 'Jordan'],
      [10, 'expense', 'Groceries', 'Weekly shop — supermarket', 142, 'Alex'],
      [17, 'expense', 'Groceries', 'Weekly shop — market', 171, 'Jordan'],
      [24, 'expense', 'Groceries', 'Weekly shop — supermarket', 159, 'Alex'],
      [18, 'expense', 'Utilities', 'Electric bill', 138, 'Alex'],
      [22, 'expense', 'Utilities', 'Internet', 79, 'Alex'],
      [12, 'expense', 'Utilities', 'Water', 52, 'Alex'],
      [5, 'expense', 'Transport', 'Fuel', 96, 'Alex'],
      [19, 'expense', 'Transport', 'Fuel', 88, 'Alex'],
      [2, 'expense', 'Transport', 'Bus passes', 74, 'Jordan'],
      [21, 'expense', 'Transport', 'Car service', 60, 'Alex'],
      [8, 'expense', 'Health', 'Pharmacy', 42, 'Jordan'],
      [20, 'expense', 'Health', 'Dentist', 93, 'Alex'],
      [4, 'expense', 'Kids & School', 'School meals', 86, 'Jordan'],
      [13, 'expense', 'Kids & School', 'School shoes', 54, 'Jordan'],
      [16, 'expense', 'Kids & School', 'Swimming club fees', 88, 'Alex'],
      [7, 'expense', 'Dining Out', 'Burger night', 64, 'Alex'],
      [14, 'expense', 'Dining Out', 'Lunch with friends', 92, 'Jordan'],
      [21, 'expense', 'Dining Out', 'Noodle bar', 58, 'Alex'],
      [27, 'expense', 'Dining Out', 'Family dinner out', 121, 'Jordan'],
      [9, 'expense', 'Fun & Leisure', 'Cinema tickets', 38, 'Jordan'],
      [15, 'expense', 'Fun & Leisure', 'Books', 47, 'Alex'],
      [23, 'expense', 'Fun & Leisure', 'Day trip — train & entry', 190, 'Jordan'],
      [5, 'expense', 'Subscriptions', 'Music & streaming', 28, 'Alex'],
      [5, 'expense', 'Subscriptions', 'Gym membership', 52, 'Jordan'],
      [6, 'expense', 'Subscriptions', 'News subscription', 9, 'Alex'],
      [11, 'expense', 'Shopping', 'Winter coats', 210, 'Jordan'],
      [18, 'expense', 'Shopping', 'Kitchen bits', 86, 'Alex'],
      [25, 'expense', 'Shopping', 'Birthday gifts', 224, 'Jordan'],
      [6, 'expense', 'Giving', 'Food bank donation', 60, 'Alex'],
      [2, 'expense', 'Savings', 'Emergency fund', 500, 'Alex'],
      [2, 'expense', 'Savings', 'Holiday fund', 200, 'Alex'],
      [2, 'expense', 'Savings', 'Boiler fund', 150, 'Alex'],
      [28, 'expense', 'Savings', 'General savings', 250, 'Alex'],
    ]),
  ];
  return {
    version: 1,
    household: { name: 'The Maple Street household', members: ['Alex', 'Jordan'] },
    transactions,
    budgets: {
      Housing: 1850, Groceries: 650, Utilities: 280, Transport: 320, Health: 150,
      'Kids & School': 240, 'Dining Out': 300, 'Fun & Leisure': 250, Subscriptions: 100,
      Shopping: 400, Giving: 75, Savings: 1200,
    },
    goals: [
      { id: 'goal-emergency', name: 'Emergency fund', target: 15000, saved: 8450, monthly: 500, deadline: '2027-12-31' },
      { id: 'goal-holiday', name: 'Family holiday', target: 3600, saved: 1320, monthly: 200, deadline: '2027-07-31' },
      { id: 'goal-boiler', name: 'New boiler', target: 4200, saved: 900, monthly: 150, deadline: '2028-03-31' },
    ],
    bills: [
      { id: 'bill-rent', name: 'Rent', amount: 1850, dueDay: 1, category: 'Housing', paidMonth: '2026-11' },
      { id: 'bill-water', name: 'Water', amount: 52, dueDay: 12, category: 'Utilities', paidMonth: '2026-11' },
      { id: 'bill-electric', name: 'Electric', amount: 138, dueDay: 18, category: 'Utilities', paidMonth: '2026-11' },
      { id: 'bill-internet', name: 'Internet', amount: 79, dueDay: 22, category: 'Utilities', paidMonth: '2026-11' },
      { id: 'bill-mobile', name: 'Mobile phones', amount: 96, dueDay: 25, category: 'Utilities', paidMonth: '' },
      { id: 'bill-insurance', name: 'Home insurance', amount: 164, dueDay: 28, category: 'Housing', paidMonth: '' },
    ],
  };
}
