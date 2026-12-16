// Direct menus are linked from https://www.brimluton.com/ and were checked
// against each branch address on 16 December 2026. Partner URLs below are
// the restaurant listings themselves, cross-checked with BRIM's branch pages
// (https://brimburgers.com/find-luton/ and https://brimburgers.com/find-hemel/)
// and https://www.just-eat.co.uk/takeaway/brands/brim where listed.
type OrderLinks = {
  direct: string;
  partners: Record<string, string>;
};

export const ordering: Partial<Record<string, OrderLinks>> = {
  'uk-hemel-hempstead': {
    direct: 'https://www.brimhemel.com/',
    partners: {
      'Uber Eats': 'https://www.ubereats.com/gb/store/brim-hemel-hempstead/p3IKCc_pRUCtUg7WTjaJ6Q',
      Deliveroo: 'https://deliveroo.co.uk/menu/st-albans/hemel-hempstead/toraabs-karahi-house',
      'Just Eat': 'https://www.just-eat.co.uk/restaurants---brim-hemel-hempstead/menu',
    },
  },
  'uk-luton': {
    direct: 'https://www.brimluton.com/',
    partners: {
      'Uber Eats': 'https://www.ubereats.com/gb/store/brim-luton/cFOoSQdjU0GsyDsoc_Ceww',
      Deliveroo: 'https://deliveroo.co.uk/menu/london/luton/brim-luton/',
      'Just Eat': 'https://www.just-eat.co.uk/restaurants-brim-luton/menu',
    },
  },
  'uk-high-barnet': {
    direct: 'https://www.brimbarnet.com/',
    partners: {
      'Uber Eats': 'https://www.ubereats.com/gb/store/brim-barnet/L81NR6-NUyaqKQNXLwdJ8w',
      Deliveroo: 'https://deliveroo.co.uk/menu/london/barnet/brim-burgers-barnet-119-high-street',
      'Just Eat': 'https://www.just-eat.co.uk/restaurants-brim-burger-barnet/menu',
    },
  },
  'uk-hammersmith': {
    direct: 'https://www.brimhammersmith.com/',
    partners: {
      'Uber Eats': 'https://www.ubereats.com/gb/store/brim-hammersmith/eixiBu_dWwWkuo-0eMoa3A',
      Deliveroo: 'https://deliveroo.co.uk/menu/London/hammersmith/brim-hammersmith',
      'Just Eat': 'https://www.just-eat.co.uk/restaurants-brim-burgers---hammersmith-hammersmith/menu',
    },
  },
  'uk-edgware-road': {
    direct: 'https://www.brimedgwarerd.com/',
    partners: {
      'Uber Eats': 'https://www.ubereats.com/gb/store/brim-edgware-road/Dzo1CJ3kXdyKOJ0bmJABGw',
      Deliveroo: 'https://deliveroo.co.uk/menu/London/paddington/brim-burgers-edgeware-road',
      'Just Eat': 'https://www.just-eat.co.uk/restaurants-brim-burgers-edgeware-road-paddington/menu',
    },
  },
  'uk-edinburgh': {
    direct: 'https://www.brimedinburgh.com/',
    partners: {
      'Uber Eats': 'https://www.ubereats.com/gb/store/brim-edinburgh/gHV9My7SXhyAFdZ6NkYP1g',
      Deliveroo: 'https://deliveroo.co.uk/menu/edinburgh/edinburgh-uni/brim-burgers-edinburgh',
      'Just Eat': 'https://www.just-eat.co.uk/restaurants-brim-burgers-edinburgh-edinburgh/menu',
    },
  },
};
