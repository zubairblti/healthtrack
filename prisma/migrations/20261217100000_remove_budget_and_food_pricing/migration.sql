-- Remove obsolete financial planning data while preserving health, nutrition, food, plan and grocery records.
ALTER TABLE `UserPreferences`
  DROP COLUMN `currency`,
  DROP COLUMN `dailyBudget`,
  DROP COLUMN `weeklyBudget`;

ALTER TABLE `DietPlan`
  DROP COLUMN `currency`,
  DROP COLUMN `budget`;

ALTER TABLE `DietMealItem`
  DROP COLUMN `estimatedCost`;

ALTER TABLE `FoodLogItem`
  DROP COLUMN `cost`,
  DROP COLUMN `currency`;

ALTER TABLE `GroceryList`
  DROP COLUMN `currency`;

ALTER TABLE `GroceryListItem`
  DROP COLUMN `cost`;

DROP TABLE `FoodPrice`;
