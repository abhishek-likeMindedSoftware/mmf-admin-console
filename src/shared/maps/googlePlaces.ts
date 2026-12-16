// Address lookup with Google Places API (New): the browser asks Google for suggestions as the user types, then for the
// chosen place's address parts. The key is a browser key restricted by HTTP referrer to the app's own addresses and to
// the Places API (New); it is passed in by the app, never stored here. Only the types this lookup uses are declared.

export interface LatLngBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

interface FormattableText {
  text: string;
}

export interface AddressComponent {
  longText: string | null;
  shortText: string | null;
  types: string[];
}

interface LatLng {
  lat(): number;
  lng(): number;
}

interface Place {
  addressComponents?: AddressComponent[] | null;
  location?: LatLng | null;
  fetchFields(options: { fields: string[] }): Promise<{ place: Place }>;
}

export interface PlacePrediction {
  placeId: string;
  text: FormattableText;
  mainText: FormattableText | null;
  secondaryText: FormattableText | null;
  toPlace(): Place;
}

/** A per-lookup token: Google bills the suggestions and the chosen place's details as one session. */
export type AutocompleteSessionToken = object;

interface PlacesLibrary {
  AutocompleteSessionToken: new () => AutocompleteSessionToken;
  AutocompleteSuggestion: {
    fetchAutocompleteSuggestions(request: {
      input: string;
      sessionToken: AutocompleteSessionToken;
      includedRegionCodes?: string[];
      locationBias?: LatLngBounds;
    }): Promise<{ suggestions: { placePrediction: PlacePrediction | null }[] }>;
  };
}

declare global {
  interface Window {
    google?: { maps?: { importLibrary?: (name: 'places') => Promise<unknown> } };
    mmfGoogleMapsReady?: () => void;
  }
}

const SCRIPT_URL = 'https://maps.googleapis.com/maps/api/js';
const READY_CALLBACK = 'mmfGoogleMapsReady';
/** The address parts the chosen place is asked for (each field is billed, so only these). */
const PLACE_FIELDS = ['addressComponents', 'location'];

let loading: Promise<PlacesLibrary> | null = null;

/** Loads the Maps JavaScript API once per page and returns its Places library. A failed load can be tried again. */
export function loadPlacesLibrary(apiKey: string): Promise<PlacesLibrary> {
  loading ??= new Promise<void>((resolve, reject) => {
    if (window.google?.maps?.importLibrary) {
      resolve();
      return;
    }
    const params = new URLSearchParams({ key: apiKey, v: 'weekly', loading: 'async', callback: READY_CALLBACK });
    const script = document.createElement('script');
    script.src = `${SCRIPT_URL}?${params.toString()}`;
    script.async = true;
    window[READY_CALLBACK] = () => resolve();
    script.onerror = () => reject(new Error('The Google Maps script did not load.'));
    document.head.append(script);
  })
    .then(async () => {
      const importLibrary = window.google?.maps?.importLibrary;
      if (!importLibrary) throw new Error('The Google Maps script loaded without importLibrary.');
      return (await importLibrary('places')) as PlacesLibrary;
    })
    .catch((error: unknown) => {
      loading = null;
      throw error;
    });
  return loading;
}

export interface AddressSearch {
  input: string;
  sessionToken: AutocompleteSessionToken;
  regionCodes: string[];
  bounds?: LatLngBounds;
}

/** The address suggestions for what the user typed. */
export async function fetchAddressSuggestions(places: PlacesLibrary, search: AddressSearch): Promise<PlacePrediction[]> {
  const { suggestions } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input: search.input,
    sessionToken: search.sessionToken,
    includedRegionCodes: search.regionCodes,
    ...(search.bounds ? { locationBias: search.bounds } : {}),
  });
  return suggestions.flatMap((suggestion) => (suggestion.placePrediction ? [suggestion.placePrediction] : []));
}

/** A looked-up address. An empty part was not in Google's answer, so the form keeps what it had. */
export interface LookedUpAddress {
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  latitude: number | null;
  longitude: number | null;
}

/** Loads the chosen suggestion's address parts. */
export async function fetchAddress(prediction: PlacePrediction): Promise<LookedUpAddress> {
  const { place } = await prediction.toPlace().fetchFields({ fields: PLACE_FIELDS });
  return addressFromComponents(place.addressComponents ?? [], place.location ?? null);
}

/** Towns and cities are typed differently across the US (Boston neighborhoods, New England towns): the first found wins. */
const CITY_TYPES = ['locality', 'postal_town', 'sublocality_level_1', 'sublocality', 'administrative_area_level_3', 'neighborhood'];

/** Turns Google's address parts into address line 1, line 2, city, state and ZIP. */
export function addressFromComponents(components: readonly AddressComponent[], location: LatLng | null): LookedUpAddress {
  const part = (type: string, short = false) => {
    const component = components.find((c) => c.types.includes(type));
    return ((short ? component?.shortText : component?.longText) ?? '').trim();
  };
  const street = [part('street_number'), part('route')].filter(Boolean).join(' ');
  return {
    line1: street || part('premise'),
    line2: part('subpremise'),
    city: CITY_TYPES.map((type) => part(type)).find(Boolean) ?? '',
    state: part('administrative_area_level_1', true),
    postalCode: part('postal_code'),
    latitude: location ? location.lat() : null,
    longitude: location ? location.lng() : null,
  };
}
