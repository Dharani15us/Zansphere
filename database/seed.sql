USE expense_splitter;

INSERT INTO groups (id, name, description) VALUES
(1, 'Goa Trip 2026', 'Vacation expenses for Goa trip'),
(2, 'Roommates', 'Shared apartment expenses');

INSERT INTO members (id, group_id, name, email) VALUES
(1, 1, 'Alice', 'alice@example.com'),
(2, 1, 'Bob', 'bob@example.com'),
(3, 1, 'Charlie', 'charlie@example.com'),
(4, 2, 'David', 'david@example.com'),
(5, 2, 'Emma', 'emma@example.com');

-- Expense 1: Alice pays 900 equal split for Alice, Bob, Charlie (300 each)
INSERT INTO expenses (id, group_id, description, amount, payer_id, split_type) VALUES
(1, 1, 'Dinner at Beach Resort', 900.00, 1, 'equal');

INSERT INTO expense_splits (expense_id, member_id, amount, percentage) VALUES
(1, 1, 300.00, NULL),
(1, 2, 300.00, NULL),
(1, 3, 300.00, NULL);

-- Expense 2: Bob pays 600 percentage split: Bob 50% (300), Charlie 50% (300)
INSERT INTO expenses (id, group_id, description, amount, payer_id, split_type) VALUES
(2, 1, 'Car Rental', 600.00, 2, 'percentage');

INSERT INTO expense_splits (expense_id, member_id, amount, percentage) VALUES
(2, 2, 300.00, 50.00),
(2, 3, 300.00, 50.00);

-- Expense 3: David pays 500 exact split: David 200, Emma 300
INSERT INTO expenses (id, group_id, description, amount, payer_id, split_type) VALUES
(3, 2, 'Grocery Shopping', 500.00, 4, 'exact');

INSERT INTO expense_splits (expense_id, member_id, amount, percentage) VALUES
(3, 4, 200.00, NULL),
(3, 5, 300.00, NULL);

INSERT INTO members (group_id, name, email) VALUES (1, 'Alice', 'alice@example.com');

