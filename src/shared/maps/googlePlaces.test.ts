import { type AddressComponent, addressFromComponents } from './googlePlaces';

const component = (types: string[], longText: string, shortText = longText): AddressComponent => ({ types, longText, shortText });
const at = (lat: number, lng: number) => ({ lat: () => lat, lng: () => lng });

describe('addressFromComponents', () => {
  it('splits a Google address into line 1, line 2, city, state, ZIP and position', () => {
    const address = addressFromComponents(
      [
        component(['street_number'], '352'),
        component(['route'], 'Lafayette Street', 'Lafayette St'),
        component(['subpremise'], 'Suite 4'),
        component(['locality', 'political'], 'Salem'),
        component(['administrative_area_level_1', 'political'], 'Massachusetts', 'MA'),
        component(['postal_code'], '01970'),
        component(['country', 'political'], 'United States', 'US'),
      ],
      at(42.504812, -70.891536),
    );

    expect(address).toEqual({
      line1: '352 Lafayette Street',
      line2: 'Suite 4',
      city: 'Salem',
      state: 'MA',
      postalCode: '01970',
      latitude: 42.504812,
      longitude: -70.891536,
    });
  });

  it('uses the town or neighborhood when there is no locality, and leaves missing parts empty', () => {
    const address = addressFromComponents(
      [component(['route'], 'Main Street'), component(['administrative_area_level_3', 'political'], 'Bridgewater')],
      null,
    );

    expect(address).toEqual({ line1: 'Main Street', line2: '', city: 'Bridgewater', state: '', postalCode: '', latitude: null, longitude: null });
  });
});
