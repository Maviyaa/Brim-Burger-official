/** Menu content and photography sourced from the official BRIM menu. */
export interface MenuItem {
  id: string;
  name: string;
  description: string;
  image: string;
  categoryId: string;
  badge?: string;
  price?: string;
}

export interface MenuCategory {
  id: string;
  name: string;
  description: string;
  image: string;
  items: MenuItem[];
}

export const menuCategories: MenuCategory[] = [
  {
    "id": "beef-burgers",
    "name": "Beef Burgers",
    "description": "Smashed beef, big flavour.",
    "image": "/images/menu/brim-burger.webp",
    "items": [
      {
        "id": "brim-burger",
        "name": "Brim Burger",
        "description": "Double American cheese, lettuce, tomatoes, gherkins, BRIM Burger Sauce & Signature Sauce in a seeded brioche bun.",
        "image": "/images/menu/brim-burger.webp",
        "categoryId": "beef-burgers",
        "badge": "The original"
      },
      {
        "id": "the-meltdown",
        "name": "The Meltdown",
        "description": "Hot cheese sauce, lettuce, onion, tomato & BRIM Burger Sauce in a seeded brioche bun.",
        "image": "/images/menu/the-meltdown.webp",
        "categoryId": "beef-burgers"
      },
      {
        "id": "fiery-brimstone",
        "name": "Fiery BRIMstone",
        "description": "Jalapeños, double cheese, lettuce, Habañero Sauce & BRIM Burger Sauce in a seeded brioche bun.",
        "image": "/images/menu/fiery-brimstone.webp",
        "categoryId": "beef-burgers",
        "badge": "Bring water"
      },
      {
        "id": "smashed-shrooms",
        "name": "Smashed Shrooms",
        "description": "Grilled mushrooms & grilled onions, double cheese, ketchup, BRIM Burger Sauce & our Signature Sauce in a seeded brioche bun.",
        "image": "/images/menu/smashed-shrooms.webp",
        "categoryId": "beef-burgers"
      },
      {
        "id": "oklahoma-onion-smash",
        "name": "Oklahoma Onion Smash",
        "description": "Onions smashed into a beef patty, cheese slice, gherkins, lettuce, caramelised onion, mustard & BRIM Burger Sauce in a brioche bun.",
        "image": "/images/menu/oklahoma-onion-smash.webp",
        "categoryId": "beef-burgers"
      },
      {
        "id": "bbq-rasher",
        "name": "BBQ Rasher",
        "description": "Double cheese, rashers of bacon, two onion rings, lettuce, caramelised onions, BBQ North & our BRIM Burger Sauce in a seeded brioche bun.",
        "image": "/images/menu/bbq-rasher.webp",
        "categoryId": "beef-burgers"
      },
      {
        "id": "brim-maniac",
        "name": "BRIM Maniac",
        "description": "20oz of patties, 5 cheese layers, caramelised onions, chilli jam, our BRIM Burger Sauce with 3 slices of turkey bacon & 2 onion rings in a seeded brioche bun.",
        "image": "/images/menu/brim-maniac.webp",
        "categoryId": "beef-burgers",
        "badge": "20oz of chaos"
      },
      {
        "id": "hawaiian-heaven",
        "name": "Hawaiian Heaven",
        "description": "Turkey rashers, grilled pineapple, lettuce, onion & tomato, topped with our BRIM Burger Sauce in a seeded brioche bun.",
        "image": "/images/menu/hawaiian-heaven.webp",
        "categoryId": "beef-burgers",
        "badge": "Pineapple belongs"
      }
    ]
  },
  {
    "id": "chicken-burgers",
    "name": "Chicken Burgers",
    "description": "Crispy, juicy and full of flavour.",
    "image": "/images/menu/the-chicken-run.webp",
    "items": [
      {
        "id": "the-chicken-run",
        "name": "The Chicken Run",
        "description": "Breaded chicken fillet, Monterey Jack cheese, lettuce, tomato & Signature Sauce in a seeded brioche bun.",
        "image": "/images/menu/the-chicken-run.webp",
        "categoryId": "chicken-burgers",
        "badge": "Crispy & golden"
      },
      {
        "id": "chicken-meltdown",
        "name": "Chicken Meltdown",
        "description": "Breaded chicken fillet, hot cheese sauce, cheese slice, lettuce, onion & tomato, Signature Sauce & BRIM Burger Sauce in a seeded brioche bun.",
        "image": "/images/menu/chicken-meltdown.webp",
        "categoryId": "chicken-burgers"
      },
      {
        "id": "chipotle-chicken",
        "name": "Chipotle Chicken",
        "description": "Breaded chicken fillet, jalapeños, cheese slice, chipotle glaze, lettuce, sliced onions, BRIM Burger Sauce & Signature Sauce in a seeded brioche bun.",
        "image": "/images/menu/chipotle-chicken.webp",
        "categoryId": "chicken-burgers",
        "badge": "Chipotle glazed"
      },
      {
        "id": "veggie-burger",
        "name": "Veggie Burger",
        "description": "A plant-based patty layered with lettuce and onion, topped with our Signature Sauce and Burger Sauce, all in a seeded bun.",
        "image": "/images/menu/veggie-burger.webp",
        "categoryId": "chicken-burgers",
        "badge": "Plant-based"
      }
    ]
  },
  {
    "id": "wings-tenders",
    "name": "Wings and Tenders",
    "description": "Pick a flavour and get stuck in.",
    "image": "/images/menu/wings.webp",
    "items": [
      {
        "id": "wings",
        "name": "Wings",
        "description": "Choose your favourite BRIM flavour.",
        "image": "/images/menu/wings.webp",
        "categoryId": "wings-tenders",
        "price": "3 pieces £3.50 · 6 pieces £6.50"
      },
      {
        "id": "chicken-tenders",
        "name": "Chicken Tenders",
        "description": "",
        "image": "/images/menu/chicken-tenders.webp",
        "categoryId": "wings-tenders"
      }
    ]
  },
  {
    "id": "sandos",
    "name": "Sandos",
    "description": "Stacked, toasted and seriously satisfying.",
    "image": "/images/menu/big-juicy-sando.webp",
    "items": [
      {
        "id": "big-juicy-sando",
        "name": "Big Juicy Sando",
        "description": "Sliced brioche loaf filled with two beef patties, cheddar cheese, grilled onions & mushrooms, Signature Sauce and BRIM Burger Sauce.",
        "image": "/images/menu/big-juicy-sando.webp",
        "categoryId": "sandos"
      },
      {
        "id": "the-hot-smoke-sando",
        "name": "The Hot Smoke Sando",
        "description": "Sliced brioche loaf filled with two beef patties, cheddar cheese, smokey BBQ sauce, Signature Sauce and jalapeños.",
        "image": "/images/menu/the-hot-smoke-sando.webp",
        "categoryId": "sandos"
      },
      {
        "id": "brim-sando",
        "name": "Brim Sando",
        "description": "Sliced brioche loaf filled with breaded chicken fillet or two beef patties, cheddar cheese, Signature Sauce, thin burger sauce and spring onions.",
        "image": "/images/menu/brim-sando.webp",
        "categoryId": "sandos"
      }
    ]
  },
  {
    "id": "hot-dogs",
    "name": "Hot Dogs",
    "description": "Classic dogs, taken properly over the top.",
    "image": "/images/menu/classic-hot-dog.webp",
    "items": [
      {
        "id": "classic-hot-dog",
        "name": "Classic Hot Dog",
        "description": "Ketchup & melted cheese in a brioche roll.",
        "image": "/images/menu/classic-hot-dog.webp",
        "categoryId": "hot-dogs"
      },
      {
        "id": "smokin-dog",
        "name": "Smokin’ Dog",
        "description": "Jalapeño, melted cheese, Habañero Hot Sauce, ketchup, chives & crispy onions in a brioche roll.",
        "image": "/images/menu/smokin-dog.webp",
        "categoryId": "hot-dogs"
      },
      {
        "id": "street-dog",
        "name": "Street Dog",
        "description": "Grilled onions, melted cheese, ketchup, chives, Wild West Sauce in a brioche roll, topped with crispy onions.",
        "image": "/images/menu/street-dog.webp",
        "categoryId": "hot-dogs"
      },
      {
        "id": "loaded-dog",
        "name": "Loaded Dog",
        "description": "Frankfurter with turkey rashers, grilled onions, melted cheese, ketchup, chives and Wild West Sauce in a brioche roll, topped with crispy onions.",
        "image": "/images/menu/loaded-dog.webp",
        "categoryId": "hot-dogs"
      }
    ]
  },
  {
    "id": "brim-fries",
    "name": "Brim Fries",
    "description": "Skin-on, curly or piled high with toppings.",
    "image": "/images/menu/skin-on-fries.webp",
    "items": [
      {
        "id": "skin-on-fries",
        "name": "Skin-On Fries",
        "description": "Our classic skin-on fries. Add a seasoning:",
        "image": "/images/menu/skin-on-fries.webp",
        "categoryId": "brim-fries"
      },
      {
        "id": "curly-fries",
        "name": "Curly Fries",
        "description": "",
        "image": "/images/menu/curly-fries.webp",
        "categoryId": "brim-fries"
      },
      {
        "id": "sweet-potato-fries",
        "name": "Sweet Potato Fries",
        "description": "",
        "image": "/images/menu/sweet-potato-fries.webp",
        "categoryId": "brim-fries"
      },
      {
        "id": "cheesy-fries",
        "name": "Cheesy Fries",
        "description": "",
        "image": "/images/menu/cheesy-fries.webp",
        "categoryId": "brim-fries"
      },
      {
        "id": "commando-fries",
        "name": "Commando Fries",
        "description": "Hot cheese sauce, Wild West Sauce, topped with crispy roasted onions.",
        "image": "/images/menu/commando-fries.webp",
        "categoryId": "brim-fries"
      },
      {
        "id": "dynamite-fries",
        "name": "Dynamite Fries",
        "description": "Hot cheese sauce, jalapeño, Habañero Hot Sauce & crispy roasted onions, topped with chives.",
        "image": "/images/menu/dynamite-fries.webp",
        "categoryId": "brim-fries",
        "badge": "Handle with care"
      },
      {
        "id": "loaded",
        "name": "Loaded",
        "description": "Fries, a beef patty covered with hot cheese sauce, burger sauce, signature sauce & American cheese, topped with crispy onions and chives.",
        "image": "/images/menu/loaded.webp",
        "categoryId": "brim-fries",
        "badge": "Fork required"
      }
    ]
  },
  {
    "id": "brim-tots",
    "name": "BRIM Tots",
    "description": "Crispy tots with plenty on top.",
    "image": "/images/menu/cheesy-tots.webp",
    "items": [
      {
        "id": "cheesy-tots",
        "name": "Cheesy Tots",
        "description": "Breaded potato tots covered in hot cheese sauce & topped with crispy onions.",
        "image": "/images/menu/cheesy-tots.webp",
        "categoryId": "brim-tots"
      },
      {
        "id": "hot-tots",
        "name": "Hot Tots",
        "description": "Breaded potato tots covered in BRIM Signature Sauce, jalapeño & cheese sauce.",
        "image": "/images/menu/hot-tots.webp",
        "categoryId": "brim-tots"
      },
      {
        "id": "loaded-tots",
        "name": "Loaded Tots",
        "description": "Crispy tots loaded with your choice of beef or chicken, hot cheese sauce, BRIM Burger Sauce & Signature Sauce, topped with crispy onions and chives.",
        "image": "/images/menu/loaded-tots.webp",
        "categoryId": "brim-tots",
        "badge": "Chicken or beef"
      }
    ]
  },
  {
    "id": "brim-sides",
    "name": "Brim Sides",
    "description": "Extra crunch for every meal.",
    "image": "/images/menu/volcanic-cheese-bites.webp",
    "items": [
      {
        "id": "volcanic-cheese-bites",
        "name": "Volcanic Cheese Bites",
        "description": "",
        "image": "/images/menu/volcanic-cheese-bites.webp",
        "categoryId": "brim-sides"
      },
      {
        "id": "onion-rings",
        "name": "Onion Rings",
        "description": "",
        "image": "/images/menu/onion-rings.webp",
        "categoryId": "brim-sides"
      },
      {
        "id": "mac-cheese-bites",
        "name": "Mac & Cheese Bites",
        "description": "",
        "image": "/images/menu/mac-cheese-bites.webp",
        "categoryId": "brim-sides"
      },
      {
        "id": "mozzarella-dippers",
        "name": "Mozzarella Dippers",
        "description": "Crispy golden mozzarella dippers with a molten cheese pull.",
        "image": "/images/menu/mozzarella-dippers.webp",
        "categoryId": "brim-sides"
      }
    ]
  },
  {
    "id": "shakes-desserts",
    "name": "Brim Shakes and Desserts",
    "description": "Thick shakes and sweet finishes.",
    "image": "/images/menu/mango-shake.webp",
    "items": [
      {
        "id": "mango-shake",
        "name": "Mango Shake",
        "description": "Creamy mango shake.",
        "image": "/images/menu/mango-shake.webp",
        "categoryId": "shakes-desserts"
      },
      {
        "id": "oreo-vanilla-shake",
        "name": "Oreo Vanilla Shake",
        "description": "Vanilla shake finished with Oreo.",
        "image": "/images/menu/oreo-vanilla-shake.webp",
        "categoryId": "shakes-desserts"
      },
      {
        "id": "strawberry-shake",
        "name": "Strawberry Shake",
        "description": "Creamy strawberry shake.",
        "image": "/images/menu/strawberry-shake.webp",
        "categoryId": "shakes-desserts"
      },
      {
        "id": "chocolate-shake",
        "name": "Chocolate Shake",
        "description": "Creamy chocolate shake.",
        "image": "/images/menu/chocolate-shake.webp",
        "categoryId": "shakes-desserts"
      },
      {
        "id": "galaxy-caramel-shake",
        "name": "Galaxy Caramel Shake",
        "description": "Caramel shake topped with Galaxy chocolate.",
        "image": "/images/menu/galaxy-caramel-shake.webp",
        "categoryId": "shakes-desserts"
      },
      {
        "id": "brim-brownie-special",
        "name": "BRIM Brownie Special",
        "description": "Hot layered brownies infused with ice cream & hot chocolate sauce.",
        "image": "/images/menu/brim-brownie-special.webp",
        "categoryId": "shakes-desserts",
        "badge": "Best warm"
      }
    ]
  },
  {
    "id": "coolers-drinks",
    "name": "Coolers and Drinks",
    "description": "Iced BRIM coolers and cold cans.",
    "image": "/images/menu/mango-cooler.webp",
    "items": [
      {
        "id": "mango-cooler",
        "name": "Mango Cooler",
        "description": "An ice-cold BRIM mango cooler.",
        "image": "/images/menu/mango-cooler.webp",
        "categoryId": "coolers-drinks"
      },
      {
        "id": "pomegranate-cooler",
        "name": "Pomegranate Cooler",
        "description": "An ice-cold BRIM pomegranate cooler.",
        "image": "/images/menu/pomegranate-cooler.webp",
        "categoryId": "coolers-drinks"
      },
      {
        "id": "sour-apple-cooler",
        "name": "Sour Apple Cooler",
        "description": "An ice-cold BRIM sour apple cooler.",
        "image": "/images/menu/sour-apple-cooler.webp",
        "categoryId": "coolers-drinks"
      },
      {
        "id": "bubble-gum-cooler",
        "name": "Bubble Gum Cooler",
        "description": "An ice-cold BRIM bubble gum cooler.",
        "image": "/images/menu/bubble-gum-cooler.webp",
        "categoryId": "coolers-drinks"
      },
      {
        "id": "rio-tropical",
        "name": "Rio Tropical",
        "description": "330ml can.",
        "image": "/images/menu/rio-tropical.webp",
        "categoryId": "coolers-drinks"
      },
      {
        "id": "coca-cola",
        "name": "Coca-Cola",
        "description": "330ml can.",
        "image": "/images/menu/coca-cola.webp",
        "categoryId": "coolers-drinks"
      },
      {
        "id": "coca-cola-zero",
        "name": "Coca-Cola Zero",
        "description": "330ml can.",
        "image": "/images/menu/coca-cola-zero.webp",
        "categoryId": "coolers-drinks"
      },
      {
        "id": "sprite",
        "name": "Sprite",
        "description": "330ml can.",
        "image": "/images/menu/sprite.webp",
        "categoryId": "coolers-drinks"
      },
      {
        "id": "fanta-lemon",
        "name": "Fanta Lemon",
        "description": "330ml can.",
        "image": "/images/menu/fanta-lemon.webp",
        "categoryId": "coolers-drinks"
      },
      {
        "id": "fanta-orange",
        "name": "Fanta Orange",
        "description": "330ml can.",
        "image": "/images/menu/fanta-orange.webp",
        "categoryId": "coolers-drinks"
      }
    ]
  }
];

export const menuItems: MenuItem[] = menuCategories.flatMap((category) => category.items);
