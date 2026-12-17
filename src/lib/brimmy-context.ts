import { brimmyQuickActions, getBrimmyReply, type BrimmyAction, type BrimmyReply } from './brimmy';
import { locations, openLocations, type Location } from '@/data/locations';
import { menuCategories, menuItems, type MenuItem } from '@/data/menu';
import { imageVariants } from '@/data/image-variants';

export type BrimmyHistoryMessage = { role: 'user' | 'assistant'; content: string };

const normalize = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const has = (text: string, phrase: string) => ` ${text} `.includes(` ${normalize(phrase)} `);
const romanPattern = /\b(mujhe|mujhay|kya|kia|hai|hain|kahan|kidhar|chahiye|batao|btao|kitne|kitna|kaise|shukriya|salam|assalamualaikum|aoa|nahi|nahin|kaunsa|konsa|acha|achha|uska|iska|wahan|mirch|teekha|tikha|bhook|bhuk|meetha|rabta|farq|kuch|karo)\b/;
const allergyPattern = /\b(allerg\w*|intoleran\w*|gluten|coeliac|celiac|nuts?|peanuts?|dairy|lactose|sesame|egg|eggs|soy|soya|halal|haraam|haram|vegan|vegetarian|veggie|plant based|diet\w*|calories|calorie|kcal|nutrition\w*|healthy)\b/;
const categoryPatterns: [string, RegExp][] = [
  ['chicken-burgers', /\b(chicken|crispy chicken)\b/], ['beef-burgers', /\b(beef|smash\w*)\b/],
  ['brim-fries', /\b(fries|chips)\b/], ['shakes-desserts', /\b(shakes?|milkshakes?|desserts?|sweet|meetha|brownie\w*)\b/],
  ['wings-tenders', /\b(wings?|tenders?)\b/], ['sandos', /\b(sandos?|sandwich\w*)\b/],
  ['hot-dogs', /\b(hot dogs?)\b/], ['brim-tots', /\b(tots?)\b/], ['brim-sides', /\b(sides?|onion rings)\b/],
  ['coolers-drinks', /\b(drinks?|coolers?|soda|cola|thirsty|pyaas)\b/],
];
const spicyIds = ['fiery-brimstone', 'chipotle-chicken', 'dynamite-fries', 'the-hot-smoke-sando', 'smokin-dog', 'hot-tots'];
const londonBranches = openLocations.filter(branch => branch.city === 'London');
const branchSearch = locations.map(branch => {
  const aliases = [branch.name, branch.name.replace(/^Brim /, ''), branch.neighborhood];
  if (branch.city !== 'London') aliases.push(branch.city);
  if (branch.id === 'uk-hemel-hempstead') aliases.push('Hemel');
  if (branch.id === 'uk-edgware-road') aliases.push('Edgware');
  return { branch, aliases: [...new Set(aliases.map(normalize))] };
});
const itemSearch = menuItems.map(item => ({ item, aliases: [...new Set([item.name, item.name.replace(/^The /, ''), ...(item.id === 'oklahoma-onion-smash' ? ['Oklahoma'] : [])].map(normalize))] }));
const categoryById = new Map(menuCategories.map(category => [category.id, category]));
const categories = (query: string) => categoryPatterns.filter(([, pattern]) => pattern.test(query)).map(([id]) => id);
function dislikedCategories(query: string) {
  return categoryPatterns.filter(([, pattern]) => {
    const token = query.match(pattern)?.[0];
    return token && ([`no ${token}`, `not ${token}`, `avoid ${token}`, `without ${token}`, `don t like ${token}`, `do not like ${token}`, `don t want ${token}`, `do not want ${token}`, `don t eat ${token}`, `do not eat ${token}`, `${token} nahi`, `${token} nahin`, `${token} pasand nahi`, `${token} ke baghair`, `${token} ke bina`].some(phrase => has(query, phrase)));
  }).map(([id]) => id);
}

function findBranches(query: string) {
  const padded = ` ${query} `;
  return branchSearch.filter(({ aliases }) => aliases.some(alias => padded.includes(` ${alias} `))).map(({ branch }) => branch);
}

function findItems(query: string): MenuItem[] {
  const padded = ` ${query} `;
  const matches = itemSearch.flatMap(({ item, aliases }) => {
    return aliases.flatMap(alias => {
      const start = padded.indexOf(` ${alias} `);
      return start < 0 ? [] : [{ item, start, end: start + alias.length + 1 }];
    });
  });
  return matches.filter(match => !matches.some(other => other.item.id !== match.item.id && other.start <= match.start && other.end >= match.end && other.end - other.start > match.end - match.start))
    .sort((a, b) => a.start - b.start).map(match => match.item).filter((item, index, all) => all.findIndex(entry => entry.id === item.id) === index);
}

function menuChoices(roman: boolean, excluded: string[] = []): BrimmyAction[] {
  return [
    { id: 'beef-burgers', label: 'Smashed beef', prompt: roman ? 'Mujhe beef burgers dikhao' : 'Show me beef burgers' },
    { id: 'chicken-burgers', label: 'Crispy chicken', prompt: roman ? 'Mujhe chicken burgers dikhao' : 'Show me chicken burgers' },
    { id: 'brim-fries', label: 'Fries & sides', prompt: roman ? 'Mujhe fries dikhao' : 'Show me fries' },
    { id: 'shakes-desserts', label: roman ? 'Kuch meetha' : 'Something sweet', prompt: roman ? 'Mujhe shakes dikhao' : 'Show me shakes' },
  ].filter(action => !excluded.includes(action.id)).map(({ label, prompt }) => ({ label, prompt }));
}

function foodReply(items: MenuItem[], text: string, roman: boolean, excluded: string[] = []): BrimmyReply {
  return {
    text,
    cards: items.slice(0, 3).map(item => ({ title: item.name, detail: item.description || 'See the published menu for this item.', meta: item.badge, image: imageVariants[item.image]?.find(variant => variant.width === 480)?.src || item.image, href: `/menu/?category=${item.categoryId}` })),
    links: [{ label: roman ? 'Poora menu dekhein' : 'Explore the full menu', href: '/menu/' }],
    actions: menuChoices(roman, excluded),
  };
}

function branchReply(branch: Location, intent: 'hours' | 'phone' | 'address' | 'general', roman: boolean, liveStatus = false): BrimmyReply {
  const base = getBrimmyReply(branch.name);
  if (branch.status === 'coming-soon') return { ...base, text: roman ? `${branch.name} abhi coming soon hai. Opening date yahan announce nahi hui.` : base.text };
  if (intent === 'phone') return {
    ...base,
    text: branch.phone
      ? roman ? `${branch.name} ka phone number: ${branch.phone}.` : `${branch.name}: ${branch.phone}.`
      : roman ? `${branch.name} ka number listed nahi. Maps listing ya BRIM team se rabta karein.` : `${branch.name} has no phone number listed here. Try its Maps listing or the BRIM team.`,
    links: [...(base.links || []), ...(!branch.phone ? [{ label: roman ? 'Team se rabta' : 'Contact the team', href: '/contact/' }] : [])],
  };
  if (intent === 'address') return { ...base, text: roman ? `${branch.name} ka address: ${branch.address}.` : `${branch.name}: ${branch.address}.` };
  const hours = branch.hours
    ? `${branch.hours}.${branch.id === 'uk-high-barnet' ? roman ? ' Friday ki timing listed nahi; restaurant ko call karein.' : ' Friday hours are not listed; please call the restaurant.' : ''}`
    : roman ? 'Opening hours website par listed nahi hain.' : 'Opening hours are not listed on this website.';
  return { ...base, text: roman ? `${liveStatus ? 'Live open/closed status mere paas nahi. ' : ''}${branch.name} ki listed timing: ${hours} Jaane se pehle confirm karein.` : `${liveStatus ? 'Live opening status is unavailable. ' : ''}Listed hours for ${branch.name}: ${hours} Confirm before visiting.` };
}

/** A bounded, local conversation guide. Context comes only from recent user messages;
 * it never treats generated answers as new facts or calls an external service. */
export function getContextualBrimmyReply(input: string, history: BrimmyHistoryMessage[] = []): BrimmyReply {
  const query = normalize(input.slice(0, 600));
  const previous = history.filter(message => message.role === 'user').slice(-8).map(message => normalize(message.content.slice(0, 600)));
  let roman = false;
  for (const turn of [...previous, query]) {
    if (/\b(in english|english please|english mein|english me)\b/.test(turn)) roman = false;
    else if (romanPattern.test(turn) || /\b(roman urdu|urdu mein|urdu me)\b/.test(turn)) roman = true;
    else if (/^(what|where|when|how|can you|could you|please|i would|i want)\b/.test(turn)) roman = false;
  }
  const say = (english: string, urdu: string) => roman ? urdu : english;
  const contact = [{ label: say('Contact the team', 'Team se rabta'), href: '/contact/' }, { label: 'Email BRIM', href: 'mailto:info@brimburgers.com' }];
  const currentBranches = findBranches(query);
  const currentItems = findItems(query);
  const currentCategories = categories(query);
  const dislikes = dislikedCategories(query);
  const excluded = new Set<string>();
  let priorBranch: Location | undefined;
  let priorBranchChoices: Location[] | undefined;
  let priorCategory: string | undefined;
  let priorItem: MenuItem | undefined;
  for (const turn of previous) {
    const branches = findBranches(turn);
    if (branches.length) {
      priorBranch = branches.length === 1 ? branches[0] : undefined;
      priorBranchChoices = branches.length > 1 ? branches : undefined;
    } else if (has(turn, 'London')) { priorBranch = undefined; priorBranchChoices = londonBranches; }
    if (/\b(another restaurant|different restaurant|all restaurants|all locations|find a brim restaurant|find my restaurant|new chat|start over)\b/.test(turn)) { priorBranch = undefined; priorBranchChoices = undefined; }
    const items = findItems(turn);
    const foundCategories = categories(turn);
    const denied = dislikedCategories(turn);
    for (const id of foundCategories) { if (denied.includes(id)) excluded.add(id); else excluded.delete(id); }
    if (items.length || foundCategories.length) priorItem = items.length === 1 && !denied.includes(items[0].categoryId) ? items[0] : undefined;
    if (foundCategories.length || items.length) priorCategory = items.length === 1 && !denied.includes(items[0].categoryId) ? items[0].categoryId : foundCategories.filter(id => !denied.includes(id)).length === 1 ? foundCategories.find(id => !denied.includes(id)) : undefined;
  }
  for (const id of currentCategories) { if (dislikes.includes(id)) excluded.add(id); else excluded.delete(id); }
  const foodQuestion = currentItems.length || currentCategories.length || /\b(menu|burgers?|spicy|spice|mirch|teekha|tikha|recommend\w*|suggest\w*|eat|craving|bhook|bhuk|khaun|khaon|which one|that one)\b/.test(query);
  const recommendation = /\b(what (should|can|shall) i order|what to order|kya order karun|kia order karun)\b/.test(query);
  const wantsSuggestion = recommendation || /\b(recommend\w*|suggest\w*|pick|choose|favourite|favorite|best|pasand)\b/.test(query);
  const orderConcern = /\b(refund\w*|complain\w*|payment|charged|cancel\w*|missing|wrong|late|delayed|track\w*|delivery|deliveroo|uber|ubereats|just eat|paisa|paise|pese)\b/.test(query) || (!recommendation && /\b(takeaway|take away|collection|collect|pickup|pick up|order\w*)\b/.test(query));
  const priceConcern = /\b(price\w*|cost\w*|how much|expensiv\w*|cheap\w*|budget|deal\w*|discount\w*|offer\w*|coupon\w*|kitne ka|kitnay ka|kitna hai|mehnga|sasta)\b/.test(query);
  if (allergyPattern.test(query) || ((foodQuestion || wantsSuggestion) && !orderConcern && !priceConcern && previous.some(turn => allergyPattern.test(turn)))) return {
    text: say('I cannot confirm dietary suitability. Please ask your restaurant about allergens, halal certification or nutrition before ordering.', 'Dietary suitability confirm nahi kar sakta. Allergens, halal certification ya nutrition restaurant se confirm karein.'),
    links: [{ label: say('Find your restaurant', 'Apna restaurant dekhein'), href: '/locations/' }, ...contact.slice(0, 1)],
  };
  if (orderConcern) return {
    text: say('Please contact your restaurant or delivery service. I cannot place, track, change or refund orders.', 'Restaurant ya delivery service se rabta karein. Main order place, track, change ya refund nahi kar sakta.'),
    links: contact,
    actions: [{ label: say('Find my restaurant', 'Mera restaurant'), prompt: currentBranches[0]?.name || priorBranch?.name || 'Find a BRIM restaurant' }],
  };
  if (priceConcern) return {
    text: say('Current prices and offers are not available here. Please confirm with your restaurant.', 'Current prices aur offers mere paas nahi. Apne restaurant se confirm karein.'),
    links: [{ label: say('Browse the menu', 'Menu dekhein'), href: '/menu/' }, { label: say('Find a restaurant', 'Restaurant dekhein'), href: '/locations/' }],
  };
  if (/\b(franchis\w*|business|partnership\w*|invest\w*)\b/.test(query)) return { text: say('Share your experience and proposed location with the team through BRIM franchising.', 'BRIM franchising par apna experience aur proposed location team ko batayein.'), links: [{ label: 'BRIM franchising', href: '/franchising/' }, { label: say('Make an enquiry', 'Enquiry karein'), href: '/franchising/#franchise-enquiry' }] };
  if (/\b(head office|office|email|e mail)\b/.test(query)) return { text: say('Email info@brimburgers.com. Head office enquiry hours are Monday–Friday, 9am–5pm; restaurant opening hours are separate.', 'Email info@brimburgers.com par karein. Head office enquiry hours Monday–Friday, 9am–5pm hain; restaurants ki timing alag hai.'), links: contact };
  if (/\b(book\w*|reserv\w*|table|party|parties|birthday|catering)\b/.test(query)) return { text: say('Please check visit arrangements and availability directly with your restaurant. Bookings are not made through this chat.', 'Visit, table ya party arrangements apne restaurant se confirm karein. Is chat se booking nahi hoti.'), links: [{ label: say('Find your restaurant', 'Apna restaurant dekhein'), href: '/locations/' }, ...contact.slice(0, 1)] };
  if (/\b(customi[sz]\w*|(without|no|remove|leave out|hold|extra|add) (the )?(cheese|onions?|sauces?|tomatoes|tomato|lettuce|pickles?|gherkins?|mushrooms?|bacon|jalapenos?|chilli)|(cheese|onion|sauce|tomato|lettuce) (ke baghair|ke bina|nahi|nahin|hata))\b/.test(query)) return {
    text: say('Ask the restaurant about ingredient changes. I cannot confirm customisations or allergen safety after a change.', 'Ingredient changes restaurant se pooch lein. Customisation ya uske baad allergen safety confirm nahi kar sakta.'),
    links: [{ label: say('Find your restaurant', 'Apna restaurant dekhein'), href: '/locations/' }],
  };
  if (/\b(parking|park|seating|seats?|wheelchair|accessible|accessibility|disabled|toilets?|bathroom|wifi|wi fi|prayer|namaz|drive through|drive thru|pet friendly|dog friendly|highchairs?|high chairs?)\b/.test(query)) return {
    text: say(`These facilities are not verified here. Please check with ${currentBranches.length === 1 ? currentBranches[0].name : priorBranch?.name || 'the restaurant'}.`, 'In facilities ki verified details mere paas nahi. Restaurant se confirm karein.'),
    links: [{ label: say('Restaurant details', 'Restaurant ki details'), href: currentBranches.length === 1 ? `/locations/?branch=${currentBranches[0].id}#branch-details` : priorBranch ? `/locations/?branch=${priorBranch.id}#branch-details` : '/locations/' }, ...contact.slice(0, 1)],
  };
  if (/\b(coming soon|new branch|new restaurant|new location)\b/.test(query) && !currentBranches.length) {
    const reply = getBrimmyReply('coming soon');
    return { ...reply, text: say(reply.text, 'Yeh restaurants coming soon listed hain. Opening dates abhi yahan announce nahi hui hain.') };
  }

  const phone = /\b(phone|number|telephone|call|contact number|rabta number)\b/.test(query);
  const hours = /\b(hours?|timings?|time|open\w*|clos\w*|kab|baje|waqt)\b/.test(query);
  const address = /\b(address|directions?|map|where|kahan|kidhar|location)\b/.test(query);
  // An unknown place name must not silently reuse a previous restaurant.
  const simpleFollowup = query.replace(/\b(and|or|what|whats|s|are|what is|what are|when|where|there|how|can|could|you|tell|me|please|its|their|the|is|it|do|does|they|that|this|branch|restaurant|at|in|on|for|a|have|i|need|want|your|english|roman|urdu|mein|uska|iska|wahan|unka|ka|ki|batao|btao|mujhe|mujhay|hai|hain|kya|kia|aur|zara|kab|kitne|baje|waqt|open\w*|clos\w*|hours?|time|timings?|phone|number|contact|address|location|directions?|map|call|today|tomorrow|now|kahan|kidhar|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/g, '').trim();
  const branch = currentBranches.length === 1 ? currentBranches[0] : !currentBranches.length && !simpleFollowup && (phone || hours || address) ? priorBranch : undefined;
  if (branch && (phone || hours || address || (!foodQuestion && !dislikes.length))) return branchReply(branch, phone ? 'phone' : address ? 'address' : hours ? 'hours' : 'general', roman, /\b(now|today|currently|abhi|aaj)\b/.test(query));
  if (!foodQuestion && (currentBranches.length > 1 || has(query, 'London') || phone || hours || address || /\b(locations?|branches|branch|restaurants?|nearest|near me|qareeb|nazdeek)\b/.test(query))) return {
    text: say('Which BRIM restaurant?', 'Kaunsa BRIM restaurant?'),
    actions: (currentBranches.length ? currentBranches : has(query, 'London') ? londonBranches : !simpleFollowup && priorBranchChoices ? priorBranchChoices : openLocations).map(entry => ({ label: entry.name.replace(/^Brim /, ''), prompt: `${entry.name} ${phone ? 'phone number' : hours ? 'opening hours' : 'address'}${roman ? ' batao' : ''}` })),
    links: [{ label: say('All restaurants', 'Saare restaurants'), href: '/locations/' }],
  };
  if (/\b(contact|team|human|person|staff|support|talk|speak|whatsapp|feedback|job\w*|career\w*|rabta|baat)\b/.test(query)) return { text: say('Email info@brimburgers.com or use the contact form. For a restaurant’s details, tell me its name.', 'info@brimburgers.com par email karein ya contact form use karein. Restaurant ki details ke liye branch ka naam batayein.'), links: contact };

  const activeCategory = currentCategories.find(id => !excluded.has(id)) || (currentItems.length === 1 && !excluded.has(currentItems[0].categoryId) ? currentItems[0].categoryId : priorCategory && !excluded.has(priorCategory) ? priorCategory : undefined);
  const rejectedItems = currentItems.filter(item => [item.name, item.name.replace(/^The /, '')].some(name => [`not ${name}`, `no ${name}`, `don t want ${name}`, `do not want ${name}`, `anything but ${name}`, `${name} nahi`, `${name} nahin`].some(phrase => has(query, phrase))));
  if (rejectedItems.length) {
    const alternatives = currentItems.filter(item => !rejectedItems.includes(item));
    const picks = alternatives.length ? alternatives : menuItems.filter(item => item.categoryId === rejectedItems[0].categoryId && !rejectedItems.includes(item) && item.id !== 'veggie-burger').slice(0, 3);
    return foodReply(picks, say('Try one of these instead.', 'Yeh doosre options dekh lein.'), roman, [...excluded]);
  }
  if (dislikes.length && !currentCategories.some(id => !dislikes.includes(id))) return { text: say('Got it. What would you prefer instead?', 'Theek hai. Iske bajaye aap kya pasand karein ge?'), actions: menuChoices(roman, dislikes), links: [{ label: say('Full menu', 'Poora menu'), href: '/menu/' }] };
  const comparing = /\b(compare|comparison|difference|different|vs|versus|better|farq|behtar|or|ya)\b/.test(query);
  if (currentItems.length >= 2 || (comparing && currentItems.length === 1 && priorItem && priorItem.id !== currentItems[0].id)) {
    const items = currentItems.length >= 2 ? currentItems.slice(0, 2) : [priorItem!, currentItems[0]];
    return foodReply(items, say(`Compare ${items.map(item => item.name).join(' and ')} below.`, `${items.map(item => item.name).join(' aur ')} ki details compare kar lein.`), roman, [...excluded]);
  }
  const notSpicy = /\b(not spicy|not too spicy|non spicy|no spicy|no spice|without spice|not hot|mild|(don t|do not) (want|like) (spicy|spice|hot)|spicy nahi|spicy nahin|spice nahi|mirch nahi|mirch nahin|kam mirch)\b/.test(query);
  if (notSpicy) return { text: say('Ask your restaurant for a mild option. Heat levels and sauce changes are not confirmed here.', 'Mild option restaurant se pooch lein. Exact spice levels ya sauce changes yahan confirm nahi hain.'), links: [{ label: say('Find your restaurant', 'Apna restaurant dekhein'), href: '/locations/' }], actions: menuChoices(roman, [...excluded]) };
  if (/\b(spicy|spice|fiery|mirch|mirchi|teekha|tikha)\b/.test(query)) {
    const picks = menuItems.filter(item => spicyIds.includes(item.id) && !excluded.has(item.categoryId) && (!activeCategory || item.categoryId === activeCategory));
    if (picks.length) return foodReply(picks, say('For some heat: these list jalapeños or chilli sauces.', 'Kuch teekha: in options mein jalapeños ya chilli sauces listed hain.'), roman, [...excluded]);
    return { text: say('I do not have a confirmed spicy choice in that category. Would you like chicken, beef or fries?', 'Is category mein confirmed spicy choice mere paas nahi. Chicken, beef ya fries dekhna chahenge?'), actions: menuChoices(roman) };
  }
  if (currentItems.length === 1) return foodReply(currentItems, say(`Here’s ${currentItems[0].name}.`, `${currentItems[0].name} ki details yeh hain.`), roman, [...excluded]);
  if (priorItem && /\b(what s in it|what is in it|ingredients?|tell me more|more about it|isme|is mein|iske andar|detail\w*)\b/.test(query)) return foodReply([priorItem], say(`${priorItem.name}’s menu description is below; it is not a complete allergen list.`, `${priorItem.name} ki menu description neeche hai; yeh complete allergen list nahi.`), roman, [...excluded]);
  const generalSuggestion = /^(?:(?:please|can|could|would|do|you|your|have|any|recommend\w*|suggest\w*|pick|choose|best|favourite|favorite|me|something|anything|one|a|good|option|what|s|should|shall|i|order|my|for|next|meal|kuch|koi|mujhe|mujhay|karo|karein|batao|btao|acha|achha|sa|kya|kia|karun|karoon)\s*)+$/.test(query);
  if (wantsSuggestion && activeCategory && (currentCategories.length || generalSuggestion)) {
    const pick = categoryById.get(activeCategory)?.items.find(item => item.id !== 'veggie-burger');
    if (pick) return foodReply([pick], say(`Try ${pick.name}.`, `${pick.name} try karein.`), roman, [...excluded]);
  }
  if (currentCategories.some(id => !dislikes.includes(id))) {
    const category = activeCategory ? categoryById.get(activeCategory) : undefined;
    if (category) return foodReply(category.items.filter(item => item.id !== 'veggie-burger').slice(0, 3), say(`${category.name}: start with these menu picks.`, `${category.name}: yeh menu options dekh lein.`), roman, [...excluded]);
  }
  if (recommendation || foodQuestion || /\b(choose|favourite|favorite|best|pasand|khaun|khaon)\b/.test(query)) return { text: say('What are you in the mood for? Choose a category, or tell me the name of a menu item.', 'Aap ka kya khane ka dil hai? Category choose karein, ya menu item ka naam batayein.'), actions: menuChoices(roman, [...excluded]), links: [{ label: say('Full menu', 'Poora menu'), href: '/menu/' }] };
  if (/\b(thanks|thank you|cheers|shukriya)\b/.test(query)) return { text: say('You’re welcome. Come hungry!', 'Khushi hui madad karke. Bhook saath le kar aaiye!'), actions: brimmyQuickActions.slice(0, 2) };
  if (/^(?:(?:hi|hello|hey)(?: brimmy)? )?(?:how are you|how s it going|kaise ho|kese ho|kya haal hai)(?: today)?$/.test(query)) return { text: say('Ready to help you find a good bite! What are you craving?', 'Aapki next favourite bite dhoondne ke liye tayyar! Kya khane ka dil hai?'), actions: brimmyQuickActions };
  if (/^(hi|hello|hey|salam|assalam o alaikum|assalamualaikum|aoa|hey brimmy|hi brimmy|hello brimmy)$/.test(query)) return { text: say('Hey, I’m Brimmy! Menu, restaurants or getting in touch—what can I help with?', 'Salam! Main Brimmy hoon. Menu, restaurant ya team se rabta—kya janna chahenge?'), actions: brimmyQuickActions };
  if (/\b(coming soon|new branch|new restaurant|new location)\b/.test(query)) return getBrimmyReply(input);
  return {
    text: say('I’m not sure what you mean. Try a menu item, branch name or one of these options.', 'Sawal clear nahi hua. Menu item ya branch ka naam batayein, ya neeche option choose karein.'),
    actions: brimmyQuickActions, links: contact.slice(0, 1),
  };
}
