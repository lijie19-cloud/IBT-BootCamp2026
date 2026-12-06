01-invalid-telebirr.json	400	Enter a TeleBirr number as 09xxxxxxxx or +2519xxxxxxxx.
02-short-name.json	400	Your name must be between 2 and 80 characters.
03-unknown-area.json	400	Choose Bole, Kazanchis, Piassa, or Megenagna as your delivery area.
04-missing-restaurant.json	404	Restaurant 99 was not found. Choose a restaurant from the list.
05-closed-restaurant.json	409	Restaurant 4 is closed. Choose an open restaurant to place your order.
06-missing-dish-id.json	400	lines.0.dishId must be a positive whole-number dish ID.
07-zero-quantity.json	400	lines.0.quantity must be at least 1.
08-empty-lines.json	400	Add at least one dish to your order.
09-duplicate-dishes.json	400	Each dish can appear once; update its quantity on that line.
10-unknown-property.json	400	property isAdmin should not exist
11-too-many-dishes.json	400	lines.0.quantity can be at most 20.
12-dish-from-another-restaurant.json	422	Dish 3 is not on restaurant 1's menu. Choose dishes from that restaurant.
