import type { Place } from "@ridon/shared";

/**
 * Curated Kumasi/Accra landmarks used for pickup/destination selection.
 * Stands in for Mapbox Geocoding autocomplete until a token is configured
 * (spec §11); coordinates feed the same /rides/quote + booking flow.
 */
export interface NamedPlace extends Place {
  id: string;
  label: string;
  city: "Kumasi" | "Accra";
}

export const PLACES: NamedPlace[] = [
  { id: "ksi-adum", label: "Adum (CBD)", city: "Kumasi", lat: 6.6906, lng: -1.6166, address: "Adum, Kumasi" },
  { id: "ksi-kejetia", label: "Kejetia Market", city: "Kumasi", lat: 6.6989, lng: -1.6228, address: "Kejetia, Kumasi" },
  { id: "ksi-knust", label: "KNUST Campus", city: "Kumasi", lat: 6.6745, lng: -1.5716, address: "KNUST, Kumasi" },
  { id: "ksi-airport", label: "Kumasi Airport", city: "Kumasi", lat: 6.7146, lng: -1.5907, address: "Kumasi Airport" },
  { id: "ksi-tech", label: "Tech Junction", city: "Kumasi", lat: 6.6831, lng: -1.5746, address: "Tech Junction, Kumasi" },
  { id: "acc-osu", label: "Osu Oxford St", city: "Accra", lat: 5.5573, lng: -0.182, address: "Osu, Accra" },
  { id: "acc-circle", label: "Kwame Nkrumah Circle", city: "Accra", lat: 5.5709, lng: -0.2074, address: "Circle, Accra" },
  { id: "acc-airport", label: "Kotoka Airport", city: "Accra", lat: 5.6052, lng: -0.1668, address: "Kotoka Intl Airport, Accra" },
  { id: "acc-airportcity", label: "Airport City", city: "Accra", lat: 5.6037, lng: -0.1719, address: "Airport City, Accra" },
  { id: "acc-legon", label: "University of Ghana, Legon", city: "Accra", lat: 5.6505, lng: -0.1869, address: "Legon, Accra" },
];

export const placeById = (id: string) => PLACES.find((p) => p.id === id);
