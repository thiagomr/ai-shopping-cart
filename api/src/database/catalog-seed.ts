export type CatalogSeedProduct = {
  name: string;
  description: string;
  price: string;
  currency: string;
  category: 'produce' | 'pantry' | 'dairy' | 'bakery' | 'beverages';
  tags: string[];
  dietary: Record<string, boolean>;
  unit: string;
  stock: number;
  imageUrl: string;
};

const image = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=700&q=85`;
const vegetarian = { vegetarian: true, vegan: true, gluten_free: true };

type CatalogSeedRow = [string, string, string, CatalogSeedProduct['category'], string[], Record<string, boolean>, string, number, string];

const catalogSeedRows: CatalogSeedRow[] = [
  ['Organic bananas', 'Sweet ripe bananas for snacks and baking.', '1.29', 'produce', ['banana', 'fruit'], vegetarian, '1 lb', 24, 'photo-1571771894821-ce9b6c11b08e'],
  ['Honeycrisp apples', 'Crisp, juicy apples with a balanced sweet-tart flavor.', '3.99', 'produce', ['apple', 'fruit'], vegetarian, '2 lb bag', 18, 'photo-1560806887-1e4cd0b6cbd6'],
  ['Avocados', 'Creamy ripe avocados, perfect for toast and guacamole.', '2.49', 'produce', ['avocado', 'fruit', 'taco'], vegetarian, '2 count', 20, 'photo-1523049673857-eb18f1d7b578'],
  ['Roma tomatoes', 'Firm, flavorful tomatoes for sauces, salads, and tacos.', '2.99', 'produce', ['tomato', 'vegetable', 'taco'], vegetarian, '1.5 lb', 25, 'photo-1546094096-0df4bcaaa337'],
  ['Baby spinach', 'Tender washed spinach leaves for salads and sautés.', '3.49', 'produce', ['spinach', 'vegetable'], vegetarian, '5 oz', 16, 'photo-1576045057995-568f588f82fb'],
  ['Limes', 'Bright, juicy limes to finish savory dishes and drinks.', '2.29', 'produce', ['lime', 'fruit', 'taco'], vegetarian, '4 count', 22, 'photo-1570710891163-6d3b5c47248b'],
  ['Yellow onions', 'Everyday onions with a rich flavor when cooked.', '1.79', 'produce', ['onion', 'vegetable'], vegetarian, '2 lb', 30, 'photo-1587049352846-4a222e784d38'],
  ['Garlic', 'Fresh garlic bulbs for sauces, roasts, and dressings.', '1.49', 'produce', ['garlic', 'vegetable'], vegetarian, '3 count', 28, 'photo-1540148426945-6cf22a6b2383'],
  ['Carrots', 'Crunchy sweet carrots for snacking, soups, and roasting.', '1.99', 'produce', ['carrot', 'vegetable'], vegetarian, '1 lb', 24, 'photo-1445282768818-728615cc910a'],
  ['Broccoli crowns', 'Fresh green broccoli crowns with crisp florets.', '2.79', 'produce', ['broccoli', 'vegetable'], vegetarian, '1 lb', 18, 'photo-1459411621453-7b03977f4bfc'],
  ['Russet potatoes', 'Starchy potatoes for baking, mashing, and roasting.', '3.49', 'produce', ['potato', 'vegetable'], vegetarian, '5 lb', 20, 'photo-1518977676601-b53f82aba655'],
  ['Fresh cilantro', 'Fragrant cilantro for salsa, tacos, and bright garnishes.', '1.29', 'produce', ['cilantro', 'herb', 'taco'], vegetarian, '1 bunch', 15, 'photo-1588879460618-924c503bb903'],
  ['Black beans', 'Tender canned black beans, a versatile plant-based protein.', '1.49', 'pantry', ['black beans', 'beans', 'taco', 'protein'], vegetarian, '15 oz can', 40, 'photo-1551462147-ff29053bfc14'],
  ['Chickpeas', 'Creamy chickpeas for hummus, salads, and curries.', '1.39', 'pantry', ['chickpeas', 'beans', 'protein'], vegetarian, '15 oz can', 36, 'photo-1515543904379-3d757afe72e4'],
  ['Red kidney beans', 'Hearty kidney beans for chili and grain bowls.', '1.39', 'pantry', ['kidney beans', 'beans', 'protein'], vegetarian, '15 oz can', 32, 'photo-1584278860047-22db9ff82bed'],
  ['Brown rice', 'Nutty whole-grain rice for bowls and side dishes.', '3.99', 'pantry', ['rice', 'grain'], vegetarian, '2 lb bag', 25, 'photo-1586201375761-83865001e31c'],
  ['Quinoa', 'Light, fluffy quinoa with a pleasant nutty flavor.', '5.49', 'pantry', ['quinoa', 'grain', 'protein'], vegetarian, '16 oz bag', 18, 'photo-1586201375761-83865001e31c'],
  ['Penne pasta', 'Durum wheat pasta that holds sauces beautifully.', '2.49', 'pantry', ['pasta', 'penne'], { ...vegetarian, vegan: true, gluten_free: false }, '16 oz box', 30, 'photo-1551892374-ecf8754cf8b0'],
  ['Whole wheat spaghetti', 'Nutty whole wheat pasta for comforting dinners.', '2.79', 'pantry', ['pasta', 'spaghetti'], { ...vegetarian, vegan: true, gluten_free: false }, '16 oz box', 28, 'photo-1556761223-4c4282c73f77'],
  ['Corn tortillas', 'Soft corn tortillas for tacos, enchiladas, and wraps.', '2.99', 'pantry', ['tortilla', 'corn tortillas', 'taco'], vegetarian, '12 count', 26, 'photo-1565299585323-38d6b0865b47'],
  ['Flour tortillas', 'Soft flour tortillas for burritos and quesadillas.', '3.49', 'pantry', ['tortilla', 'wrap'], { vegetarian: true, vegan: true, gluten_free: false }, '10 count', 24, 'photo-1618040996337-56904b7850b9'],
  ['Salsa roja', 'Tomato salsa with a bright, gently spicy finish.', '3.99', 'pantry', ['salsa', 'taco', 'tomato'], vegetarian, '16 oz jar', 20, 'photo-1593560708920-61dd98c8c0b7'],
  ['Peanut butter', 'Creamy roasted peanut butter with no added sugar.', '4.99', 'pantry', ['peanut butter', 'spread'], vegetarian, '16 oz jar', 22, 'photo-1590080875515-8a3a8dc5735e'],
  ['Strawberry jam', 'Classic fruit spread made with ripe strawberries.', '3.79', 'pantry', ['jam', 'strawberry', 'spread'], vegetarian, '12 oz jar', 18, 'photo-1563805042-7684c019e1cb'],
  ['Rolled oats', 'Old-fashioned oats for creamy oatmeal and baking.', '3.49', 'pantry', ['oats', 'breakfast'], vegetarian, '18 oz canister', 30, 'photo-1614961233913-a5113a4a34ed'],
  ['Maple syrup', 'Pure maple syrup for pancakes, oats, and desserts.', '7.99', 'pantry', ['maple syrup', 'breakfast'], vegetarian, '8 oz bottle', 14, 'photo-1559181567-c3190ca9959b'],
  ['Extra virgin olive oil', 'Smooth fruity olive oil for cooking and dressings.', '9.99', 'pantry', ['olive oil', 'cooking'], vegetarian, '17 oz bottle', 16, 'photo-1474979266404-7eaacbcd87c5'],
  ['Sea salt', 'Fine sea salt for seasoning every kind of dish.', '1.99', 'pantry', ['salt', 'seasoning'], vegetarian, '26 oz canister', 32, 'photo-1518110925495-5aa7f4e4af3c'],
  ['Black pepper', 'Freshly ground pepper with a warm, spicy bite.', '3.49', 'pantry', ['pepper', 'seasoning'], vegetarian, '3 oz grinder', 26, 'photo-1596040033229-a9821ebd058d'],
  ['Cheddar cheese', 'Sharp natural cheddar with a smooth, creamy texture.', '5.99', 'dairy', ['cheddar cheese', 'cheese', 'taco'], { vegetarian: true, vegan: false, gluten_free: true }, '8 oz block', 18, 'photo-1486297678162-eb2a19b0a32d'],
  ['Mozzarella cheese', 'Mild mozzarella that melts beautifully on pizza and pasta.', '4.99', 'dairy', ['mozzarella', 'cheese'], { vegetarian: true, vegan: false, gluten_free: true }, '8 oz ball', 16, 'photo-1628088062854-d1870b4553da'],
  ['Whole milk', 'Rich, creamy milk for drinking, baking, and sauces.', '3.99', 'dairy', ['milk', 'breakfast'], { vegetarian: true, vegan: false, gluten_free: true }, '1 gallon', 20, 'photo-1550583724-b2692b85b150'],
  ['Greek yogurt', 'Thick, tangy yogurt with plenty of protein.', '5.49', 'dairy', ['yogurt', 'breakfast', 'protein'], { vegetarian: true, vegan: false, gluten_free: true }, '32 oz tub', 14, 'photo-1488477181946-6428a0291777'],
  ['Salted butter', 'Rich cultured butter for cooking, baking, and toast.', '4.49', 'dairy', ['butter', 'baking'], { vegetarian: true, vegan: false, gluten_free: true }, '1 lb', 18, 'photo-1589985270826-4b7bb135bc9d'],
  ['Large eggs', 'Farm-fresh large eggs for breakfast and baking.', '4.29', 'dairy', ['eggs', 'breakfast', 'baking'], { vegetarian: true, vegan: false, gluten_free: true }, '12 count', 24, 'photo-1582722872445-44dc5f7e3c8f'],
  ['Parmesan cheese', 'Aged parmesan with a savory, nutty flavor.', '6.99', 'dairy', ['parmesan', 'cheese', 'pasta'], { vegetarian: true, vegan: false, gluten_free: true }, '5 oz wedge', 12, 'photo-1618164436241-4473940d1f5c'],
  ['Sourdough bread', 'Crusty naturally leavened bread with a tender crumb.', '5.49', 'bakery', ['bread', 'sourdough'], { vegetarian: true, vegan: true, gluten_free: false }, '24 oz loaf', 16, 'photo-1549931319-a545dcf3bc73'],
  ['Whole wheat bread', 'Soft sliced bread made with wholesome whole grains.', '3.99', 'bakery', ['bread', 'sandwich'], { vegetarian: true, vegan: true, gluten_free: false }, '20 oz loaf', 20, 'photo-1509440159596-0249088772ff'],
  ['Everything bagels', 'Chewy bagels topped with sesame, poppy, and onion.', '4.49', 'bakery', ['bagels', 'breakfast'], { vegetarian: true, vegan: true, gluten_free: false }, '6 count', 14, 'photo-1586444248902-2f64eddc13df'],
  ['Blueberry muffins', 'Tender muffins packed with juicy blueberries.', '5.99', 'bakery', ['muffin', 'blueberry', 'breakfast'], { vegetarian: true, vegan: false, gluten_free: false }, '4 count', 10, 'photo-1607958996333-41aef7caefaa'],
  ['Chocolate croissants', 'Buttery flaky pastries with a chocolate center.', '6.49', 'bakery', ['croissant', 'chocolate', 'pastry'], { vegetarian: true, vegan: false, gluten_free: false }, '4 count', 10, 'photo-1555507036-ab1f4038808a'],
  ['Dinner rolls', 'Soft golden rolls ready for soups and family dinners.', '3.49', 'bakery', ['rolls', 'bread'], { vegetarian: true, vegan: false, gluten_free: false }, '8 count', 18, 'photo-1509440159596-0249088772ff'],
  ['Chocolate chip cookies', 'Classic chewy cookies with generous chocolate chips.', '4.99', 'bakery', ['cookies', 'chocolate', 'dessert'], { vegetarian: true, vegan: false, gluten_free: false }, '10 oz pack', 15, 'photo-1499636136210-6f4ee915583e'],
  ['Sparkling water', 'Refreshing lightly carbonated water with a clean finish.', '4.99', 'beverages', ['water', 'sparkling'], vegetarian, '8 pack', 30, 'photo-1548839140-29a749e1cf4d'],
  ['Orange juice', 'Bright, refreshing juice made from ripe oranges.', '5.49', 'beverages', ['orange juice', 'breakfast'], vegetarian, '52 fl oz', 18, 'photo-1600271886742-f049cd451bba'],
  ['Apple juice', 'Crisp, naturally sweet juice from fresh apples.', '4.49', 'beverages', ['apple juice', 'juice'], vegetarian, '64 fl oz', 18, 'photo-1621506289937-a8e4df240d0b'],
  ['Ground coffee', 'Balanced medium-roast coffee with chocolate notes.', '11.99', 'beverages', ['coffee', 'breakfast'], vegetarian, '12 oz bag', 20, 'photo-1559056199-641a0ac8b55e'],
  ['Green tea', 'Delicate green tea bags with a clean, grassy flavor.', '5.99', 'beverages', ['tea', 'green tea'], vegetarian, '20 count', 20, 'photo-1594631252845-29fc4cc8cde9'],
  ['Lemonade', 'Classic tangy lemonade made with real lemon juice.', '3.99', 'beverages', ['lemonade', 'lemon'], vegetarian, '52 fl oz', 18, 'photo-1621263764928-df1444c5e859'],
  ['Coconut water', 'Naturally refreshing coconut water with electrolytes.', '4.49', 'beverages', ['coconut water', 'hydration'], vegetarian, '1 liter', 22, 'photo-1553909489-cd47e0907980'],
];

export const catalogSeed: CatalogSeedProduct[] = catalogSeedRows.map(([name, description, price, category, tags, dietary, unit, stock, imageId]) => ({
  name, description, price, currency: 'USD', category, tags, dietary, unit, stock, imageUrl: image(imageId),
}));
