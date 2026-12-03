import { menuCategories, menuItems, type MenuItem } from '@/data/menu';
import { locations, openLocations, type Location } from '@/data/locations';
import { imageVariants } from '@/data/image-variants';

export type BrimmyAction = { label: string; prompt: string };
export type BrimmyLink = { label: string; href: string };
export type BrimmyCard = { title: string; detail: string; image?: string; href: string; meta?: string };
export type BrimmyReply = {
  text: string;
  actions?: BrimmyAction[];
  links?: BrimmyLink[];
  cards?: BrimmyCard[];
};

export const brimmyQuickActions: BrimmyAction[] = [
  { label: 'Find my next bite', prompt: 'Help me choose from the menu' },
  { label: 'Find a BRIM', prompt: 'Find a BRIM restaurant' },
  { label: 'Opening hours', prompt: 'What are the opening hours?' },
  { label: 'Talk to the team', prompt: 'How can I contact the team?' },
];

const menuActions: BrimmyAction[] = [
  { label: 'Smashed beef', prompt: 'Show me beef burgers' },
  { label: 'Crispy chicken', prompt: 'Show me chicken burgers' },
  { label: 'Fries & sides', prompt: 'Show me fries and sides' },
  { label: 'Something sweet', prompt: 'Show me shakes and desserts' },
];

const contactLinks: BrimmyLink[] = [
  { label: 'Contact the team', href: '/contact/' },
  { label: 'Email BRIM', href: 'mailto:info@brimburgers.com' },
];

function normalize(value: string) {
  return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

function includesPhrase(query: string, phrase: string) {
  return ` ${query} `.includes(` ${normalize(phrase)} `);
}

function branchActions(branches = openLocations): BrimmyAction[] {
  return branches.map(branch => ({ label: branch.name.replace(/^Brim /, ''), prompt: `Tell me about ${branch.name}` }));
}

function branchCard(branch: Location): BrimmyCard {
  return {
    title: branch.name,
    detail: branch.address,
    href: `/locations/?branch=${branch.id}#branch-details`,
    meta: branch.status === 'coming-soon' ? 'Coming soon' : branch.neighborhood,
  };
}

function branchReply(branch: Location): BrimmyReply {
  if (branch.status === 'coming-soon') {
    return {
      text: `${branch.name} is listed as coming soon. Opening details have not been announced on this website yet. Let’s find a restaurant you can visit instead.`,
      cards: [branchCard(branch)],
      actions: [{ label: 'Find a restaurant', prompt: 'Find a BRIM restaurant' }],
    };
  }
  const hours = branch.hours
    ? `Listed opening hours: ${branch.hours}.${branch.id === 'uk-high-barnet' ? ' Friday hours are not listed; please call the restaurant to confirm.' : ''} Please confirm current hours before visiting.`
    : 'Opening hours are not listed here. Check with the restaurant or its Google Maps listing before visiting.';
  return {
    text: `${branch.name}, ${branch.neighborhood}. ${hours}`,
    cards: [branchCard(branch)],
    links: [
      ...(branch.phone ? [{ label: `Call ${branch.phone}`, href: `tel:${branch.phone.replace(/\s/g, '')}` }] : []),
      { label: 'Get directions', href: branch.directionsUrl },
      { label: 'View on Google Maps', href: branch.mapUrl },
    ],
    actions: [{ label: 'Another restaurant', prompt: 'Find a BRIM restaurant' }],
  };
}

function foodCard(item: MenuItem): BrimmyCard {
  return {
    title: item.name,
    detail: item.description || menuCategories.find(category => category.id === item.categoryId)?.description || 'Explore this on the BRIM menu.',
    image: imageVariants[item.image]?.find(variant => variant.width === 480)?.src || item.image,
    href: `/menu/?category=${item.categoryId}`,
    meta: item.badge,
  };
}

function foodReply(text: string, ids: string[], categoryId?: string): BrimmyReply {
  const selected = ids.map(id => menuItems.find(item => item.id === id)).filter((item): item is MenuItem => Boolean(item));
  return {
    text: `${text} Availability may vary by restaurant.`,
    cards: selected.slice(0, 3).map(foodCard),
    links: [{ label: categoryId ? 'Explore this menu' : 'Explore the full menu', href: categoryId ? `/menu/?category=${categoryId}` : '/menu/' }],
    actions: menuActions,
  };
}

// Deliberately a small, local guide: answers come from the site's published data,
// not a live ordering, booking or support system. Specific concerns take priority
// over broad food keywords so e.g. a chicken-order complaint is not a recommendation.
export function getBrimmyReply(input: string): BrimmyReply {
  const query = normalize(input.slice(0, 600));
  const matchedBranches = locations.filter(branch => {
    const aliases = [branch.name, branch.name.replace(/^Brim /, ''), branch.neighborhood];
    if (branch.city !== 'London') aliases.push(branch.city);
    if (branch.id === 'uk-hemel-hempstead') aliases.push('Hemel');
    if (branch.id === 'uk-edgware-road') aliases.push('Edgware');
    return aliases.some(alias => includesPhrase(query, alias));
  });

  const orderHelp = (): BrimmyReply => ({
    text: 'For ordering, delivery or an existing order, please contact your restaurant or the service you ordered through. I can help you find the right contact, but I can’t place, track, change or refund orders.',
    cards: matchedBranches.filter(branch => branch.status === 'open').slice(0, 3).map(branchCard),
    links: contactLinks,
    actions: [{ label: 'Find my restaurant', prompt: 'Find a BRIM restaurant' }],
  });

  if (/\b(refund\w*|complain\w*|payment|charged|cancel\w*|missing|wrong|late|delayed|track\w*|status|delivery|deliveroo|uber|ubereats|just eat|paisa|paise|pese)\b/.test(query)) {
    return orderHelp();
  }

  if (/\b(allerg\w*|intoleran\w*|gluten|coeliac|celiac|nuts?|peanuts?|dairy|lactose|sesame|egg|eggs|soy|soya|halal|haraam|haram|vegan|vegetarian|veggie|plant based|diet\w*|calories|calorie|kcal|nutrition\w*|healthy)\b/.test(query)) {
    return {
      text: 'For allergies, ingredients, halal status or dietary requirements, please check directly with your restaurant before ordering. I don’t have verified allergen, certification or nutrition information, and menu descriptions don’t confirm suitability.',
      links: [{ label: 'Find your restaurant', href: '/locations/' }, ...contactLinks.slice(0, 1)],
      actions: [{ label: 'Choose a restaurant', prompt: 'Find a BRIM restaurant' }],
    };
  }

  if (/\b(what should i order|what can i order|what to order|what shall i order|kya order karun|kia order karun)\b/.test(query)) {
    return {
      text: 'Let’s find your next favourite. What are you in the mood for?',
      actions: menuActions,
      links: [{ label: 'See the full menu', href: '/menu/' }],
    };
  }

  if (/\b(takeaway|take away|collection|collect|pickup|pick up|order\w*)\b/.test(query)) return orderHelp();

  if (/\b(price\w*|cost\w*|expensive|cheap|budget|deal\w*|discount\w*|offer\w*|coupon\w*|kitne ka|kitnay ka|kitna|mehnga|sasta)\b/.test(query)) {
    return {
      text: 'You can browse the published menu below. I don’t have live restaurant prices or offers, so please confirm those with your chosen BRIM before ordering.',
      links: [{ label: 'Browse the menu', href: '/menu/' }, { label: 'Find your restaurant', href: '/locations/' }],
    };
  }

  if (/\b(franchis\w*|business|partnership\w*|invest\w*)\b/.test(query)) {
    return {
      text: 'Got an appetite for something bigger? Explore BRIM franchising and tell the team about your plans and proposed location.',
      links: [{ label: 'Explore franchising', href: '/franchising/' }, { label: 'Make a franchise enquiry', href: '/franchising/#franchise-enquiry' }],
    };
  }

  if (/\b(head office|office hours|office|email|e mail)\b/.test(query)) {
    return {
      text: 'Email the BRIM team at info@brimburgers.com. Head office enquiry hours are Monday–Friday, 9am–5pm. Restaurant opening hours are different for each branch.',
      links: contactLinks,
      actions: [{ label: 'Restaurant hours', prompt: 'What are the opening hours?' }],
    };
  }

  if (/\b(book\w*|reserv\w*|table|party|parties|birthday|catering)\b/.test(query)) {
    return {
      text: 'Planning a visit or a get-together? Please contact your restaurant to check arrangements and availability. I can help you find it; bookings aren’t made through this chat.',
      cards: matchedBranches.filter(branch => branch.status === 'open').slice(0, 3).map(branchCard),
      actions: [{ label: 'Find my restaurant', prompt: 'Find a BRIM restaurant' }],
      links: contactLinks.slice(0, 1),
    };
  }

  if (matchedBranches.length === 1) return branchReply(matchedBranches[0]);
  if (matchedBranches.length > 1 || includesPhrase(query, 'London')) {
    return {
      text: 'Which BRIM would you like to check?',
      actions: branchActions(matchedBranches.length ? matchedBranches : openLocations.filter(branch => branch.city === 'London')),
      links: [{ label: 'All restaurants', href: '/locations/' }],
    };
  }

  if (/\b(coming soon|new branch|new restaurant|new location)\b/.test(query)) {
    const upcoming = locations.filter(branch => branch.status === 'coming-soon');
    return { text: 'These restaurants are listed as coming soon. Opening dates haven’t been announced here yet.', cards: upcoming.slice(0, 3).map(branchCard), links: [{ label: 'All restaurants', href: '/locations/' }] };
  }

  if (/\b(hour\w*|timing\w*|time|open\w*|close\w*|aaj|kab|waqt|baje)\b/.test(query)) {
    return {
      text: 'Opening hours depend on the restaurant. Choose your BRIM to see the hours listed on this website. I can’t confirm live opening status or holiday changes.',
      actions: branchActions(),
      links: [{ label: 'All restaurant details', href: '/locations/' }],
    };
  }

  if (/\b(location\w*|branch\w*|restaurant\w*|near\w*|nearest|address|direction\w*|map|visit|kahan|kidhar|qareeb|nazdeek)\b/.test(query)) {
    return {
      text: 'Let’s find your BRIM. Pick a restaurant below for its address, listed hours and directions.',
      actions: branchActions(),
      links: [{ label: 'Explore all locations', href: '/locations/' }],
    };
  }

  if (/\b(contact|team|human|person|staff|support|help desk|talk|speak|call|phone|number|whatsapp|feedback|job\w*|career\w*|rabta|baat)\b/.test(query)) {
    return {
      text: 'The BRIM team can help with questions, feedback and enquiries. Email info@brimburgers.com or use the contact page to prepare an email. For a restaurant question, choose your local branch.',
      links: contactLinks,
      actions: [{ label: 'Find my restaurant', prompt: 'Find a BRIM restaurant' }, { label: 'Franchising', prompt: 'Tell me about franchising' }],
    };
  }

  const namedItem = [...menuItems].sort((a, b) => b.name.length - a.name.length).find(item => includesPhrase(query, item.name));
  if (namedItem) return foodReply(`Here’s ${namedItem.name} from the BRIM menu.`, [namedItem.id], namedItem.categoryId);

  if (/\b(shakes?|milkshakes?|desserts?|sweet|brownies?|meetha)\b/.test(query)) {
    return foodReply('A sweet finish? These are a good place to start.', ['oreo-vanilla-shake', 'mango-shake', 'brim-brownie-special'], 'shakes-desserts');
  }
  if (/\b(fries|chips|sides?|loaded|side dish)\b/.test(query)) {
    return foodReply('Something on the side, or the main event. Take a look at these.', ['skin-on-fries', 'commando-fries', 'loaded'], 'brim-fries');
  }
  if (/\b(spicy|spice|hot|fiery|mirch|mirchi|teekha|tikha)\b/.test(query) && !/\b(hot dogs?|hot dog)\b/.test(query)) {
    return foodReply('Fancy a little heat? These menu picks bring jalapeños and bold sauces.', ['fiery-brimstone', 'chipotle-chicken', 'dynamite-fries']);
  }
  if (/\b(wings?|tenders?)\b/.test(query)) {
    return foodReply('Wings or tenders? Pick your favourite and check available flavours with the restaurant.', ['wings', 'chicken-tenders'], 'wings-tenders');
  }
  if (/\b(chicken|crispy)\b/.test(query)) {
    return foodReply('Team chicken. Here are three crispy picks from the menu.', ['the-chicken-run', 'chicken-meltdown', 'chipotle-chicken'], 'chicken-burgers');
  }
  if (/\b(beef|smashed|smash)\b/.test(query)) {
    return foodReply('Big on beef. Start with one of these smashed favourites.', ['brim-burger', 'oklahoma-onion-smash', 'the-meltdown'], 'beef-burgers');
  }
  const categories: [RegExp, string][] = [
    [/\b(sandos?|sandwich\w*)\b/, 'sandos'],
    [/\b(hot dogs?|dogs?)\b/, 'hot-dogs'],
    [/\b(tots?)\b/, 'brim-tots'],
    [/\b(drinks?|coolers?|soda|cola|thirsty|pyaas)\b/, 'coolers-drinks'],
  ];
  const category = categories.find(([pattern]) => pattern.test(query));
  if (category) {
    const entry = menuCategories.find(item => item.id === category[1]);
    if (entry) return foodReply(entry.description, entry.items.slice(0, 3).map(item => item.id), entry.id);
  }
  if (/\b(menu|burgers?|food|eat|bite|hungry|recommend\w*|suggest\w*|choose|favourit\w*|best|kha\w*|bhook|bhuk|pasand)\b/.test(query)) {
    return {
      text: 'Let’s find your next favourite. What are you in the mood for?',
      actions: menuActions,
      links: [{ label: 'See the full menu', href: '/menu/' }],
    };
  }
  if (/\b(thanks|thank you|cheers|shukriya)\b/.test(query)) {
    return { text: 'You’re welcome. Come hungry!', actions: brimmyQuickActions.slice(0, 2) };
  }
  if (/^(hi|hello|hey|salam|assalam o alaikum|assalamualaikum|aoa|hey brimmy|hi brimmy)$/.test(query)) {
    return { text: 'Hey, I’m Brimmy! Hungry? Let’s find your next favourite. I can help with the menu, restaurant details and getting in touch.', actions: brimmyQuickActions };
  }
  return {
    text: 'I’m Brimmy, BRIM’s quick-answer guide. I can help with menu picks, restaurant details and contacting the team. Try one of these, or type a restaurant or menu item name.',
    actions: brimmyQuickActions,
    links: contactLinks.slice(0, 1),
  };
}
