/** Official location details. Hours are shown only where the source supplies them.
 * Photos retain the existing website mapping; several branches share brand photography.
 * Reviews and ratings are intentionally excluded because live verification is unavailable.
 */
export interface Location {
  id: string;
  name: string;
  city: string;
  neighborhood: string;
  address: string;
  status: 'open' | 'coming-soon';
  image: string;
  hours?: string;
  phone?: string;
  lat: number;
  lng: number;
  mapUrl: string;
  directionsUrl: string;
}

export const locations: Location[] = [
  {
    "id": "uk-hemel-hempstead",
    "name": "Brim Hemel Hempstead",
    "city": "Hemel Hempstead",
    "neighborhood": "Lawn Lane",
    "address": "30 Lawn Lane, Hemel Hempstead, HP3 9HL",
    "status": "open",
    "image": "/images/locations/store-exterior.jpg",
    "hours": "Sun–Thu 12:00 – 23:00 · Fri–Sat 12:00 – 00:00",
    "phone": "01442 768 200",
    "lat": 51.74494,
    "lng": -0.47157,
    "mapUrl": "https://www.google.com/maps/search/?api=1&query=Brim%20Burgers%20Hemel%20Hempstead",
    "directionsUrl": "https://www.google.com/maps/dir/?api=1&destination=51.74494,-0.47157"
  },
  {
    "id": "uk-luton",
    "name": "Brim Luton",
    "city": "Luton",
    "neighborhood": "Kimpton Road",
    "address": "32 Kimpton Rd, Luton, LU2 0SX",
    "status": "open",
    "image": "/images/locations/store-counter.jpg",
    "hours": "12:00 – 23:00 · Mon–Sun",
    "phone": "01582 958 860",
    "lat": 51.8749,
    "lng": -0.3982,
    "mapUrl": "https://www.google.com/maps/search/?api=1&query=Brim%20Burgers%20Luton",
    "directionsUrl": "https://www.google.com/maps/dir/?api=1&destination=51.8749,-0.3982"
  },
  {
    "id": "uk-high-barnet",
    "name": "Brim High Barnet",
    "city": "Barnet",
    "neighborhood": "High Street",
    "address": "119 High Street, Barnet, EN5 5UZ",
    "status": "open",
    "image": "/images/locations/store-classic.jpg",
    "hours": "Mon–Thu 12:00 – 23:00 · Sat–Sun 12:00 – 00:00",
    "phone": "0208 922 4832",
    "lat": 51.65577,
    "lng": -0.20219,
    "mapUrl": "https://www.google.com/maps/search/?api=1&query=Brim%20Burgers%20High%20Barnet",
    "directionsUrl": "https://www.google.com/maps/dir/?api=1&destination=51.65577,-0.20219"
  },
  {
    "id": "uk-hammersmith",
    "name": "Brim Hammersmith",
    "city": "London",
    "neighborhood": "King Street",
    "address": "130 King Street, Hammersmith, London, W6 0QU",
    "status": "open",
    "image": "/images/locations/store-flagship.jpg",
    "lat": 51.49292,
    "lng": -0.23301,
    "mapUrl": "https://www.google.com/maps/search/?api=1&query=Brim%20Burgers%20Hammersmith%20London",
    "directionsUrl": "https://www.google.com/maps/dir/?api=1&destination=51.49292,-0.23301"
  },
  {
    "id": "uk-edgware-road",
    "name": "Brim Edgware Road",
    "city": "London",
    "neighborhood": "Edgware Road",
    "address": "171 Edgware Road, London, W2 2HR",
    "status": "open",
    "image": "/images/locations/store-dining.jpg",
    "lat": 51.51731,
    "lng": -0.16664,
    "mapUrl": "https://www.google.com/maps/search/?api=1&query=Brim%20Burgers%20Edgware%20Road%20London",
    "directionsUrl": "https://www.google.com/maps/dir/?api=1&destination=51.51731,-0.16664"
  },
  {
    "id": "uk-edinburgh",
    "name": "Brim Edinburgh",
    "city": "Edinburgh",
    "neighborhood": "Nicolson Street",
    "address": "99 Nicolson Street, Edinburgh, EH8 9BY",
    "status": "open",
    "image": "/images/locations/store-exterior.jpg",
    "lat": 55.94473,
    "lng": -3.18407,
    "mapUrl": "https://www.google.com/maps/search/?api=1&query=Brim%20Burgers%20Edinburgh",
    "directionsUrl": "https://www.google.com/maps/dir/?api=1&destination=55.94473,-3.18407"
  },
  {
    "id": "uk-ilford-lane",
    "name": "Brim Ilford Lane",
    "city": "Ilford",
    "neighborhood": "Ilford Lane",
    "address": "Ilford Lane, Ilford, London",
    "status": "coming-soon",
    "image": "/images/locations/store-counter.jpg",
    "lat": 51.55524,
    "lng": 0.07156,
    "mapUrl": "https://www.google.com/maps/search/?api=1&query=Brim%20Burgers%20Ilford%20Lane",
    "directionsUrl": "https://www.google.com/maps/dir/?api=1&destination=51.55524,0.07156"
  },
  {
    "id": "uk-leicester",
    "name": "Brim Leicester",
    "city": "Leicester",
    "neighborhood": "City centre",
    "address": "Leicester",
    "status": "coming-soon",
    "image": "/images/locations/store-classic.jpg",
    "lat": 52.63423,
    "lng": -1.13465,
    "mapUrl": "https://www.google.com/maps/search/?api=1&query=Brim%20Burgers%20Leicester",
    "directionsUrl": "https://www.google.com/maps/dir/?api=1&destination=52.63423,-1.13465"
  }
];

export const openLocations = locations.filter((location) => location.status === 'open');
